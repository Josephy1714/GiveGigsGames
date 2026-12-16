// Temple of Lost Revenue - Procedural Multi-Floor 3D Maze & Patrol Guardians
'use strict';

let scene, camera, renderer, clock;
let player, playerTorch, exitPortalMesh, pulseRingMesh, pulseRingOuter;
let mazeGroup = null;
let mazeGrid = [];
let gridRows = 11;
let gridCols = 11;
const cellSize = 3;

let items = [];
let guardians = [];
let particles = [];
let atmos = [];
let torchLights = [];
let decorMeshes = [];

let floorNum = 1;
let collectedCount = 0;
const totalItems = 5;
let revenue = 0;
let hearts = 3;
let timeLeft = 60;
let pulseCooldown = 0;
let invulnTimer = 0;
let shakeTime = 0;
let fovKick = 0;
let gameActive = false;
let isMuted = false;

let playerGridPos = { r: 1, c: 1 };
let exitPos = { r: 9, c: 9 };
let playerTargetPos = new THREE.Vector3();
let hopAnim = 0;
let templeMapCanvas = null;
let sunLight = null;
let hemiLight = null;
let portalBeam = null;
let portalInner = null;
let baseFov = 52;

const SAVE_KEY = 'temple-of-lost-revenue:best';
let bestRevenue = readBest();

const startScreen = document.getElementById('TEMPLATE-4weird-start-screen');
const pauseScreen = document.getElementById('TEMPLATE-4weird-pause-screen');
const gameOverScreen = document.getElementById('TEMPLATE-4weird-game-over-screen');
const startBtn = document.getElementById('TEMPLATE-4weird-start-btn');
const resumeBtn = document.getElementById('TEMPLATE-4weird-resume-btn');
const restartBtn = document.getElementById('TEMPLATE-4weird-restart-btn');
const playAgainBtn = document.getElementById('TEMPLATE-4weird-play-again-btn');

const floorSpan = document.getElementById('game-floor');
const leadsSpan = document.getElementById('game-leads');
const revSpan = document.getElementById('game-rev');
const heartsSpan = document.getElementById('game-hearts');
const timeSpan = document.getElementById('game-time');
const pulseSpan = document.getElementById('game-pulse');
const bestSpan = document.getElementById('game-best');
const bannerEl = document.getElementById('temple-banner');
const finalRevSpan = document.getElementById('final-rev-val');
const finalFloorSpan = document.getElementById('final-floor-val');
const endTitle = document.getElementById('end-title');
const endDesc = document.getElementById('end-desc');

window.gameState = { title: 'temple-of-lost-revenue', get active() { return gameActive; } };
window.game = window.gameState;

let wallGeo, floorGeo, floorGeoAlt, corniceGeo, pillarGeo, runeGeo, sparkGeo, emberGeo;
let wallMat, wallMatDark, floorMat, floorMatAlt, corniceMat, pillarMat, runeMat, itemMat, portalMat;
let texWall, texFloor;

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
        if (kind === 'step') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(220, now);
            gain.gain.setValueAtTime(0.03, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
            osc.start(now); osc.stop(now + 0.04);
        } else if (kind === 'lead') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(523, now);
            osc.frequency.setValueAtTime(784, now + 0.06);
            gain.gain.setValueAtTime(0.11, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
            osc.start(now); osc.stop(now + 0.2);
        } else if (kind === 'pulse') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(760, now);
            osc.frequency.exponentialRampToValueAtTime(260, now + 0.28);
            gain.gain.setValueAtTime(0.11, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
            osc.start(now); osc.stop(now + 0.3);
        } else if (kind === 'hit') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.linearRampToValueAtTime(65, now + 0.22);
            gain.gain.setValueAtTime(0.13, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
            osc.start(now); osc.stop(now + 0.24);
        } else if (kind === 'floor') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.setValueAtTime(554, now + 0.09);
            osc.frequency.setValueAtTime(659, now + 0.18);
            gain.gain.setValueAtTime(0.12, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
            osc.start(now); osc.stop(now + 0.35);
        }
    } catch (_) {}
}

function readBest() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return 0;
        const d = JSON.parse(raw);
        return Number.isFinite(d?.rev) ? d.rev : (Number(raw) || 0);
    } catch (_) { return 0; }
}
function saveBest() {
    if (revenue > bestRevenue) bestRevenue = revenue;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ rev: bestRevenue, floor: floorNum })); } catch (_) {}
    if (bestSpan) bestSpan.textContent = '$' + bestRevenue;
}

function makeNoiseTexture(size, opts) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const d = img.data;
    const base = opts.base || [60, 40, 28];
    const varAmt = opts.var || 28;
    const grain = opts.grain || 1;
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const i = (y * size + x) * 4;
            const n = (Math.sin(x * 0.37 + y * 0.19) * 0.5 + Math.sin(x * 0.11 - y * 0.29) * 0.5) * 0.5 + 0.5;
            const g = (Math.random() - 0.5) * varAmt * grain;
            const mortar = (x % 16 < 1 || y % 12 < 1) ? -22 : 0;
            d[i] = Math.max(0, Math.min(255, base[0] + n * varAmt + g + mortar));
            d[i + 1] = Math.max(0, Math.min(255, base[1] + n * varAmt * 0.7 + g * 0.8 + mortar));
            d[i + 2] = Math.max(0, Math.min(255, base[2] + n * varAmt * 0.45 + g * 0.5 + mortar));
            d[i + 3] = 255;
        }
    }
    // Gold flecks / moss accents
    for (let k = 0; k < size * 2; k++) {
        const x = (Math.random() * size) | 0;
        const y = (Math.random() * size) | 0;
        const i = (y * size + x) * 4;
        if (opts.flecks === 'gold') {
            d[i] = 210; d[i + 1] = 160; d[i + 2] = 60;
        } else {
            d[i] = 70; d[i + 1] = 95; d[i + 2] = 45;
        }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.repeat.set(opts.repeat || 1, opts.repeat || 1);
    if (tex.anisotropy !== undefined && renderer) {
        tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy?.() || 1);
    }
    return tex;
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
    scene.background = new THREE.Color(0x0a0604);
    scene.fog = new THREE.FogExp2(0x0a0604, 0.028);

    camera = new THREE.PerspectiveCamera(baseFov, 800 / 600, 0.1, 140);
    camera.position.set(0, 18, 12);

    const canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    const isMobile = window.matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints || 0) > 0;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.15 : 2));
    renderer.shadowMap.enabled = !isMobile;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (renderer.outputEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
    clock = new THREE.Clock();

    scene.add(new THREE.AmbientLight(0xfef3c7, 0.28));
    hemiLight = new THREE.HemisphereLight(0xffc98a, 0x1a0e08, 0.48);
    scene.add(hemiLight);

    sunLight = new THREE.DirectionalLight(0xffb74d, 0.75);
    sunLight.position.set(12, 28, 10);
    sunLight.castShadow = renderer.shadowMap.enabled;
    sunLight.shadow.mapSize.width = 512;
    sunLight.shadow.mapSize.height = 512;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 80;
    sunLight.shadow.camera.left = -28;
    sunLight.shadow.camera.right = 28;
    sunLight.shadow.camera.top = 28;
    sunLight.shadow.camera.bottom = -28;
    sunLight.shadow.bias = -0.0009;
    scene.add(sunLight);

    const fill = new THREE.DirectionalLight(0x67e8f9, 0.18);
    fill.position.set(-10, 8, -6);
    scene.add(fill);

    texWall = makeNoiseTexture(128, { base: [78, 52, 36], var: 34, flecks: 'moss', repeat: 1 });
    texFloor = makeNoiseTexture(128, { base: [36, 26, 18], var: 22, flecks: 'gold', repeat: 1 });

    wallGeo = new THREE.BoxGeometry(cellSize * 0.98, 3.1, cellSize * 0.98);
    floorGeo = new THREE.BoxGeometry(cellSize, 0.28, cellSize);
    floorGeoAlt = floorGeo;
    corniceGeo = new THREE.BoxGeometry(cellSize * 1.02, 0.22, cellSize * 1.02);
    pillarGeo = new THREE.CylinderGeometry(0.28, 0.34, 3.2, 8);
    runeGeo = new THREE.PlaneGeometry(0.7, 0.9);
    sparkGeo = new THREE.SphereGeometry(0.09, 6, 6);
    emberGeo = new THREE.SphereGeometry(0.045, 5, 5);

    wallMat = new THREE.MeshStandardMaterial({
        color: 0x8a6a52, map: texWall, roughness: 0.9, metalness: 0.06
    });
    wallMatDark = new THREE.MeshStandardMaterial({
        color: 0x6e4f38, map: texWall, roughness: 0.92, metalness: 0.1,
        emissive: 0x1a1008, emissiveIntensity: 0.08
    });
    floorMat = new THREE.MeshStandardMaterial({
        color: 0x6b4e38, map: texFloor, roughness: 0.92, metalness: 0.04
    });
    floorMatAlt = new THREE.MeshStandardMaterial({
        color: 0x5a3f2c, map: texFloor, roughness: 0.9, metalness: 0.06
    });
    corniceMat = new THREE.MeshStandardMaterial({
        color: 0x5c4030, roughness: 0.7, metalness: 0.25,
        emissive: 0x2a1a08, emissiveIntensity: 0.12
    });
    pillarMat = new THREE.MeshStandardMaterial({
        color: 0x4a3224, roughness: 0.8, metalness: 0.15
    });
    runeMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24, transparent: true, opacity: 0.85, side: THREE.DoubleSide
    });
    itemMat = new THREE.MeshPhongMaterial({
        color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 1.1, shininess: 140, specular: 0xffe8a3
    });
    portalMat = new THREE.MeshBasicMaterial({
        color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.35
    });

    createPlayer();
    buildFloorMaze(1);
    spawnAtmosphere();
    installSessionControls();

    window.addEventListener('keydown', onKeyDown);
    startBtn.addEventListener('click', function () { initAudio(); window.resetGame(); });
    resumeBtn.addEventListener('click', function () { window.resumeGame(); });
    restartBtn.addEventListener('click', function () { window.resetGame(); });
    playAgainBtn.addEventListener('click', function () { window.resetGame(); });

    [['btn-up', -1, 0], ['btn-down', 1, 0], ['btn-left', 0, -1], ['btn-right', 0, 1]].forEach(function (cfg) {
        var btn = document.getElementById(cfg[0]);
        if (!btn) return;
        btn.addEventListener('click', function () { initAudio(); movePlayer(cfg[1], cfg[2]); });
        btn.addEventListener('touchstart', function (e) { e.preventDefault(); initAudio(); movePlayer(cfg[1], cfg[2]); }, { passive: false });
    });
    const pulseBtn = document.getElementById('btn-pulse');
    if (pulseBtn) {
        pulseBtn.addEventListener('click', function (e) { e.preventDefault(); initAudio(); window.triggerPulse(); });
    }

    window.addEventListener('resize', onWindowResize);
    onWindowResize();
    updateHUD();
    animate();
}

function createPlayer() {
    player = new THREE.Group();

    const fur = new THREE.MeshPhongMaterial({
        color: 0x3b82f6, emissive: 0x1e3a8a, emissiveIntensity: 0.35, shininess: 90, specular: 0x93c5fd
    });
    const belly = new THREE.MeshPhongMaterial({
        color: 0x93c5fd, emissive: 0x1e40af, emissiveIntensity: 0.2, shininess: 70
    });
    const noseMat = new THREE.MeshPhongMaterial({ color: 0xf9a8d4, shininess: 120 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.78, 0.78), fur);
    body.position.y = 0.42;
    body.castShadow = true;
    body.receiveShadow = true;
    body.name = 'body';
    player.add(body);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.62), belly);
    chest.position.set(0.12, 0.4, 0);
    player.add(chest);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 16), fur);
    head.position.set(0.42, 0.9, 0);
    head.castShadow = true;
    head.name = 'head';
    player.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.28), belly);
    snout.position.set(0.66, 0.82, 0);
    player.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), noseMat);
    nose.position.set(0.8, 0.86, 0);
    player.add(nose);

    [[0.55, 1.0, 0.16], [0.55, 1.0, -0.16]].forEach(function (p) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeMat);
        eye.position.set(p[0], p[1], p[2]);
        player.add(eye);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), pupilMat);
        pupil.position.set(p[0] + 0.05, p[1], p[2]);
        player.add(pupil);
    });

    const earGeo = new THREE.ConeGeometry(0.14, 0.38, 5);
    const leftEar = new THREE.Mesh(earGeo, fur);
    leftEar.position.set(0.38, 1.28, 0.2);
    leftEar.name = 'earL';
    const rightEar = leftEar.clone();
    rightEar.position.z = -0.2;
    rightEar.name = 'earR';
    player.add(leftEar);
    player.add(rightEar);

    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.7, 6), fur);
    tail.position.set(-0.55, 0.55, 0);
    tail.rotation.z = Math.PI / 3;
    tail.name = 'tail';
    player.add(tail);

    // Soft ground blob shadow
    const blob = new THREE.Mesh(
        new THREE.CircleGeometry(0.55, 16),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.02;
    player.add(blob);

    playerTorch = new THREE.PointLight(0xfbbf24, 1.55, 16, 1.4);
    playerTorch.position.set(0, 2.1, 0);
    player.add(playerTorch);

    pulseRingMesh = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.75, 36),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    pulseRingMesh.rotation.x = -Math.PI / 2;
    pulseRingMesh.position.y = 0.28;
    pulseRingMesh.visible = false;
    player.add(pulseRingMesh);

    pulseRingOuter = new THREE.Mesh(
        new THREE.RingGeometry(0.7, 0.95, 36),
        new THREE.MeshBasicMaterial({ color: 0xa5f3fc, side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    pulseRingOuter.rotation.x = -Math.PI / 2;
    pulseRingOuter.position.y = 0.3;
    pulseRingOuter.visible = false;
    player.add(pulseRingOuter);

    scene.add(player);
}

function generateMazeGrid(rows, cols) {
    const g = Array.from({ length: rows }, function () { return Array(cols).fill(1); });
    function carve(r, c) {
        g[r][c] = 0;
        const dirs = [[-2, 0], [2, 0], [0, -2], [0, 2]].sort(function () { return Math.random() - 0.5; });
        for (const d of dirs) {
            const nr = r + d[0], nc = c + d[1];
            if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1 && g[nr][nc] === 1) {
                g[r + d[0] / 2][c + d[1] / 2] = 0;
                carve(nr, nc);
            }
        }
    }
    carve(1, 1);

    for (let r = 2; r < rows - 2; r++) {
        for (let c = 2; c < cols - 2; c++) {
            if (g[r][c] === 1 && Math.random() < 0.16) {
                const vertOpen = g[r - 1][c] === 0 && g[r + 1][c] === 0 && g[r][c - 1] === 1 && g[r][c + 1] === 1;
                const horizOpen = g[r][c - 1] === 0 && g[r][c + 1] === 0 && g[r - 1][c] === 1 && g[r + 1][c] === 1;
                if (vertOpen || horizOpen) g[r][c] = 0;
            }
        }
    }
    return g;
}

function cellToWorld(r, c) {
    const startX = -(gridCols * cellSize) / 2 + cellSize / 2;
    const startZ = -(gridRows * cellSize) / 2 + cellSize / 2;
    return { x: startX + c * cellSize, z: startZ + r * cellSize };
}

function clearFloorScene() {
    if (mazeGroup) { scene.remove(mazeGroup); mazeGroup = null; }
    for (const it of items) {
        scene.remove(it.mesh);
        if (it.light) scene.remove(it.light);
    }
    for (const gd of guardians) {
        scene.remove(gd.mesh);
        if (gd.light) scene.remove(gd.light);
    }
    for (const sp of particles) { scene.remove(sp.mesh); if (sp.mesh.material) sp.mesh.material.dispose(); }
    for (const t of torchLights) { scene.remove(t.light); if (t.mesh) scene.remove(t.mesh); }
    for (const d of decorMeshes) { scene.remove(d); }
    if (exitPortalMesh) { scene.remove(exitPortalMesh); exitPortalMesh = null; }
    if (portalBeam) { scene.remove(portalBeam); portalBeam = null; }
    if (portalInner) { scene.remove(portalInner); portalInner = null; }
    items = [];
    guardians = [];
    particles = [];
    torchLights = [];
    decorMeshes = [];
}

function addTorchAt(x, z) {
    if (torchLights.length >= 10) return;
    const group = new THREE.Group();
    const bracket = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.55, 0.18),
        new THREE.MeshStandardMaterial({ color: 0x4a3728, metalness: 0.4, roughness: 0.55 })
    );
    bracket.position.y = 1.7;
    group.add(bracket);
    const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.42, 6),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.92 })
    );
    flame.position.y = 2.15;
    flame.name = 'flame';
    group.add(flame);
    const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffedd5, transparent: true, opacity: 0.55 })
    );
    glow.position.y = 2.05;
    group.add(glow);
    group.position.set(x, 0, z);
    scene.add(group);
    decorMeshes.push(group);

    const light = new THREE.PointLight(0xff9f43, 1.1, 11, 1.6);
    light.position.set(x, 2.2, z);
    scene.add(light);
    torchLights.push({ light: light, mesh: group, base: 1.1, phase: Math.random() * Math.PI * 2 });
}

function buildFloorMaze(fNum) {
    clearFloorScene();
    const size = Math.min(15, 9 + fNum * 2);
    gridRows = size;
    gridCols = size;
    mazeGrid = generateMazeGrid(gridRows, gridCols);
    mazeGroup = new THREE.Group();

    // Depth-tinted fog & sky as floors deepen
    const depthT = Math.min(1, (fNum - 1) / 8);
    const bg = new THREE.Color().setHSL(0.07 - depthT * 0.03, 0.45, 0.045 - depthT * 0.01);
    scene.background.copy(bg);
    scene.fog.color.copy(bg);
    scene.fog.density = 0.024 + depthT * 0.012;

    const openCells = [];
    for (let r = 0; r < gridRows; r++) {
        for (let c = 0; c < gridCols; c++) {
            const pos = cellToWorld(r, c);
            const useAlt = ((r + c) % 2 === 0);
            const fl = new THREE.Mesh(floorGeo, useAlt ? floorMatAlt : floorMat);
            fl.position.set(pos.x, -0.14, pos.z);
            fl.receiveShadow = true;
            mazeGroup.add(fl);

            if (mazeGrid[r][c] === 1) {
                const isAccent = ((r * 3 + c * 7) % 5 === 0);
                const wl = new THREE.Mesh(wallGeo, isAccent ? wallMatDark : wallMat);
                wl.position.set(pos.x, 1.55, pos.z);
                wl.castShadow = true;
                wl.receiveShadow = true;
                mazeGroup.add(wl);

                // Stone lintel + sparse gold inlay (not every cell — keeps top-down readable)
                if (((r + c) % 2) === 0) {
                    const cornice = new THREE.Mesh(corniceGeo, corniceMat);
                    cornice.position.set(pos.x, 3.18, pos.z);
                    mazeGroup.add(cornice);
                }
                if (((r * 5 + c * 3) % 7) === 0) {
                    const inlay = new THREE.Mesh(
                        new THREE.BoxGeometry(cellSize * 0.55, 0.08, cellSize * 0.55),
                        new THREE.MeshStandardMaterial({
                            color: 0xd4a017, roughness: 0.4, metalness: 0.65,
                            emissive: 0x7c4a0a, emissiveIntensity: 0.35
                        })
                    );
                    inlay.position.set(pos.x, 3.28, pos.z);
                    mazeGroup.add(inlay);
                }

                // Corner pillars on outer walls
                const edge = r === 0 || c === 0 || r === gridRows - 1 || c === gridCols - 1;
                if (edge && ((r + c) % 3 === 0)) {
                    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
                    pillar.position.set(pos.x + 1.1, 1.6, pos.z + 1.1);
                    pillar.castShadow = true;
                    mazeGroup.add(pillar);
                }

                // Glowing rune plaques on some interior faces
                if (!edge && Math.random() < 0.18) {
                    const rune = new THREE.Mesh(runeGeo, runeMat.clone());
                    rune.material.opacity = 0.55 + Math.random() * 0.35;
                    rune.position.set(pos.x, 1.6, pos.z + cellSize * 0.5 + 0.02);
                    mazeGroup.add(rune);
                }
            } else if (!(r === 1 && c === 1)) {
                openCells.push({ r: r, c: c, dist: r + c });
            }
        }
    }
    scene.add(mazeGroup);

    // Place exit at farthest open cell
    openCells.sort(function (a, b) { return b.dist - a.dist; });
    exitPos = openCells[0] || { r: gridRows - 2, c: gridCols - 2 };
    const exitWorld = cellToWorld(exitPos.r, exitPos.c);

    exitPortalMesh = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.15, 40), portalMat);
    exitPortalMesh.rotation.x = -Math.PI / 2;
    exitPortalMesh.position.set(exitWorld.x, 0.18, exitWorld.z);
    scene.add(exitPortalMesh);

    portalInner = new THREE.Mesh(
        new THREE.RingGeometry(0.25, 0.55, 32),
        new THREE.MeshBasicMaterial({ color: 0x6ee7b7, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    portalInner.rotation.x = -Math.PI / 2;
    portalInner.position.set(exitWorld.x, 0.22, exitWorld.z);
    scene.add(portalInner);

    portalBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.45, 4.5, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.12, side: THREE.DoubleSide })
    );
    portalBeam.position.set(exitWorld.x, 2.3, exitWorld.z);
    scene.add(portalBeam);

    // Torches in open corridors (spread out)
    const torchPool = openCells.filter(function (c) { return c.dist >= 3; }).sort(function () { return Math.random() - 0.5; });
    for (let i = 0; i < Math.min(8, 3 + fNum) && i < torchPool.length; i++) {
        const cell = torchPool[i];
        const w = cellToWorld(cell.r, cell.c);
        addTorchAt(w.x, w.z);
    }

    // Place 5 leads across distinct cells
    collectedCount = 0;
    const leadPool = openCells.slice(1).sort(function () { return Math.random() - 0.5; });
    for (let i = 0; i < totalItems && i < leadPool.length; i++) {
        const cell = leadPool[i];
        const w = cellToWorld(cell.r, cell.c);
        const gem = new THREE.Group();
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), itemMat.clone());
        core.castShadow = true;
        gem.add(core);
        const halo = new THREE.Mesh(
            new THREE.SphereGeometry(0.62, 12, 12),
            new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.18 })
        );
        gem.add(halo);
        for (let s = 0; s < 3; s++) {
            const spark = new THREE.Mesh(
                emberGeo,
                new THREE.MeshBasicMaterial({ color: 0xfff7ed, transparent: true, opacity: 0.9 })
            );
            spark.position.set(Math.cos(s * 2.1) * 0.7, 0.1, Math.sin(s * 2.1) * 0.7);
            spark.name = 'orbit' + s;
            gem.add(spark);
        }
        gem.position.set(w.x, 1.05, w.z);
        scene.add(gem);
        const leadLight = new THREE.PointLight(0xfacc15, 0.7, 7, 2);
        leadLight.position.set(w.x, 1.4, w.z);
        scene.add(leadLight);
        items.push({ mesh: gem, gridR: cell.r, gridC: cell.c, light: leadLight, phase: Math.random() * 6 });
    }

    // Spawn patrol guardians away from spawn (1,1)
    const guardCount = Math.min(4, fNum);
    const guardPool = openCells.filter(function (c) { return c.dist >= 6; }).sort(function () { return Math.random() - 0.5; });
    for (let i = 0; i < guardCount && i < guardPool.length; i++) {
        const cell = guardPool[i];
        const w = cellToWorld(cell.r, cell.c);
        const golem = createGolemMesh();
        golem.position.set(w.x, 0, w.z);
        scene.add(golem);
        const gLight = new THREE.PointLight(0xef4444, 0.55, 6, 2);
        gLight.position.set(w.x, 1.6, w.z);
        scene.add(gLight);
        guardians.push({
            mesh: golem,
            light: gLight,
            r: cell.r,
            c: cell.c,
            dirR: 0,
            dirC: 1,
            moveTimer: 0.4 + Math.random() * 0.4,
            stunTimer: 0,
            bobPhase: Math.random() * Math.PI * 2,
            stars: golem.userData.stars || []
        });
    }

    playerGridPos = { r: 1, c: 1 };
    const startW = cellToWorld(1, 1);
    player.position.set(startW.x, 0, startW.z);
    playerTargetPos.set(startW.x, 0, startW.z);
    camera.position.set(startW.x, 16, startW.z + 10);
    updatePortalAppearance();
}

function createGolemMesh() {
    const g = new THREE.Group();
    const stone = new THREE.MeshPhongMaterial({
        color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.7, shininess: 80
    });
    const dark = new THREE.MeshPhongMaterial({
        color: 0x7f1d1d, emissive: 0x450a0a, emissiveIntensity: 0.4, shininess: 40
    });
    const eye = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.1, 0.7), stone);
    torso.position.y = 1.0;
    torso.castShadow = true;
    torso.name = 'torso';
    g.add(torso);

    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), stone);
    head.position.y = 1.85;
    head.castShadow = true;
    head.name = 'head';
    g.add(head);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eye);
    eyeL.position.set(0.18, 1.9, 0.32);
    const eyeR = eyeL.clone();
    eyeR.position.x = -0.18;
    g.add(eyeL);
    g.add(eyeR);

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, 0.28), dark);
    armL.position.set(0.65, 1.0, 0);
    armL.name = 'armL';
    const armR = armL.clone();
    armR.position.x = -0.65;
    armR.name = 'armR';
    g.add(armL);
    g.add(armR);

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.55, 0.35), dark);
    legL.position.set(0.25, 0.28, 0);
    const legR = legL.clone();
    legR.position.x = -0.25;
    g.add(legL);
    g.add(legR);

    // Stun stars (hidden until stunned)
    const stars = [];
    for (let i = 0; i < 3; i++) {
        const star = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.1, 0),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 })
        );
        star.position.y = 2.35;
        g.add(star);
        stars.push(star);
    }
    g.userData.stars = stars;
    g.userData.stone = stone;
    g.userData.dark = dark;
    return g;
}

function spawnAtmosphere() {
    for (const a of atmos) { scene.remove(a.mesh); }
    atmos = [];
    for (let i = 0; i < 48; i++) {
        const isEmber = i % 3 === 0;
        const m = new THREE.Mesh(
            emberGeo,
            new THREE.MeshBasicMaterial({
                color: isEmber ? 0xfbbf24 : 0xd6d3d1,
                transparent: true,
                opacity: isEmber ? 0.55 : 0.22
            })
        );
        m.position.set(
            (Math.random() - 0.5) * 40,
            0.4 + Math.random() * 5,
            (Math.random() - 0.5) * 40
        );
        scene.add(m);
        atmos.push({
            mesh: m,
            vx: (Math.random() - 0.5) * 0.35,
            vy: 0.08 + Math.random() * 0.2,
            vz: (Math.random() - 0.5) * 0.35,
            phase: Math.random() * Math.PI * 2,
            ember: isEmber
        });
    }
}

function updatePortalAppearance() {
    const unlocked = collectedCount >= totalItems;
    portalMat.color.setHex(unlocked ? 0x34d399 : 0x64748b);
    portalMat.opacity = unlocked ? 0.95 : 0.28;
    if (portalInner) {
        portalInner.material.color.setHex(unlocked ? 0xa7f3d0 : 0x475569);
        portalInner.material.opacity = unlocked ? 0.7 : 0.2;
    }
    if (portalBeam) {
        portalBeam.material.color.setHex(unlocked ? 0x6ee7b7 : 0x334155);
        portalBeam.material.opacity = unlocked ? 0.28 : 0.06;
    }
}

function spawnBurst(pos, color, count) {
    for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 1 }));
        m.position.copy(pos);
        m.position.y += 0.5;
        scene.add(m);
        particles.push({
            mesh: m,
            vx: (Math.random() - 0.5) * 7,
            vy: 2 + Math.random() * 5,
            vz: (Math.random() - 0.5) * 7,
            life: 0.55 + Math.random() * 0.25,
            maxLife: 0.7,
            spin: (Math.random() - 0.5) * 8
        });
    }
}

function triggerPulse() {
    if (!gameActive || pulseCooldown > 0) return;
    pulseCooldown = 5.0;
    playSfx('pulse');
    pulseRingMesh.visible = true;
    pulseRingMesh.scale.setScalar(1);
    pulseRingMesh.material.opacity = 0.95;
    pulseRingOuter.visible = true;
    pulseRingOuter.scale.setScalar(1);
    pulseRingOuter.material.opacity = 0.7;
    fovKick = 8;
    spawnBurst(player.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0x67e8f9, 14);

    let stunned = 0;
    for (const g of guardians) {
        if (g.mesh.position.distanceTo(player.position) <= 9.2) {
            g.stunTimer = 2.6;
            setGolemStunLook(g, true);
            stunned++;
        }
    }
    bannerEl.textContent = stunned > 0
        ? 'DECIPHER PULSE! Stunned ' + stunned + ' Audit Golem(s) for 2.6s — they cannot be destroyed, only paused. Grab leads and reach the emerald Exit Portal.'
        : 'Decipher Pulse scanned nearby corridors! Golems stay active unless the pulse hits them.';
    updateHUD();
}

function setGolemStunLook(g, stunned) {
    const stone = g.mesh.userData.stone;
    if (stone) {
        if (stunned) {
            stone.color.setHex(0x38bdf8);
            stone.emissive.setHex(0x0c4a6e);
            if (stone.emissiveIntensity !== undefined) stone.emissiveIntensity = 1.1;
        } else {
            stone.color.setHex(0xef4444);
            stone.emissive.setHex(0x7f1d1d);
            if (stone.emissiveIntensity !== undefined) stone.emissiveIntensity = 0.7;
        }
    }
    for (const star of (g.stars || g.mesh.userData.stars || [])) {
        star.material.opacity = stunned ? 0.95 : 0;
    }
    if (g.light) g.light.color.setHex(stunned ? 0x38bdf8 : 0xef4444);
}

function movePlayer(dr, dc) {
    if (!gameActive) return;
    // Ignore repeated stick/key steps until the current tile movement has landed.
    if (Math.hypot(playerTargetPos.x - player.position.x, playerTargetPos.z - player.position.z) > 0.12) return;
    const nr = playerGridPos.r + dr;
    const nc = playerGridPos.c + dc;
    if (nr < 0 || nr >= gridRows || nc < 0 || nc >= gridCols) return;
    if (mazeGrid[nr][nc] === 1) return;

    playerGridPos.r = nr;
    playerGridPos.c = nc;
    const w = cellToWorld(nr, nc);
    playerTargetPos.set(w.x, 0, w.z);
    hopAnim = 1.0;

    if (dr === 0 && dc > 0) player.rotation.y = 0;
    else if (dr === 0 && dc < 0) player.rotation.y = Math.PI;
    else if (dr > 0 && dc === 0) player.rotation.y = -Math.PI / 2;
    else if (dr < 0 && dc === 0) player.rotation.y = Math.PI / 2;

    playSfx('step');
    checkCellEvents();
}
window.movePlayer = movePlayer;

function checkCellEvents() {
    for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.gridR === playerGridPos.r && it.gridC === playerGridPos.c) {
            spawnBurst(it.mesh.position, 0xfacc15, 16);
            scene.remove(it.mesh);
            if (it.light) scene.remove(it.light);
            items.splice(i, 1);
            collectedCount++;
            revenue += 500;
            playSfx('lead');
            saveBest();
            updatePortalAppearance();
            if (collectedCount >= totalItems) {
                bannerEl.textContent = 'ALL 5 LEADS SECURED! Step into the emerald Exit Portal!';
                spawnBurst(exitPortalMesh.position.clone().add(new THREE.Vector3(0, 1, 0)), 0x34d399, 20);
            }
        }
    }

    if (collectedCount >= totalItems && playerGridPos.r === exitPos.r && playerGridPos.c === exitPos.c) {
        const clearBonus = 500 * floorNum;
        revenue += clearBonus;
        floorNum++;
        timeLeft = Math.min(80, timeLeft + 14);
        playSfx('floor');
        saveBest();
        window.buildFloorMaze(floorNum);
        bannerEl.textContent = 'Floor ' + floorNum + ' Entered! (+$' + clearBonus + ' & +14s bonus!)';
    }
    updateHUD();
}

function stepGuardians(dt) {
    const stepPeriod = Math.max(0.24, 0.56 - floorNum * 0.045);
    const t = performance.now() * 0.001;
    for (const g of guardians) {
        if (g.stunTimer > 0) {
            g.stunTimer -= dt;
            // Orbit stun stars
            const stars = g.stars || g.mesh.userData.stars || [];
            for (let i = 0; i < stars.length; i++) {
                const ang = t * 3 + i * (Math.PI * 2 / 3);
                stars[i].position.set(Math.cos(ang) * 0.55, 2.35, Math.sin(ang) * 0.55);
                stars[i].rotation.y += dt * 6;
                stars[i].material.opacity = 0.95;
            }
            if (g.stunTimer <= 0) setGolemStunLook(g, false);
            continue;
        }
        g.bobPhase += dt * 5;
        g.mesh.rotation.y += dt * 2.2;
        const armL = g.mesh.getObjectByName('armL');
        const armR = g.mesh.getObjectByName('armR');
        if (armL) armL.rotation.x = Math.sin(g.bobPhase) * 0.35;
        if (armR) armR.rotation.x = Math.sin(g.bobPhase + Math.PI) * 0.35;
        g.mesh.position.y = Math.sin(g.bobPhase) * 0.06;

        g.moveTimer -= dt;
        if (g.moveTimer <= 0) {
            g.moveTimer = stepPeriod;
            const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
            const valid = dirs.filter(function (d) {
                const rr = g.r + d[0], cc = g.c + d[1];
                return rr > 0 && rr < gridRows - 1 && cc > 0 && cc < gridCols - 1 && mazeGrid[rr][cc] === 0;
            });
            if (valid.length) {
                const nonReverse = valid.filter(function (d) { return !(d[0] === -g.dirR && d[1] === -g.dirC); });
                const choices = nonReverse.length ? nonReverse : valid;
                const pick = choices[Math.floor(Math.random() * choices.length)];
                g.dirR = pick[0];
                g.dirC = pick[1];
                g.r += g.dirR;
                g.c += g.dirC;
            }
        }
        const targetW = cellToWorld(g.r, g.c);
        g.mesh.position.x += (targetW.x - g.mesh.position.x) * Math.min(1, dt * 10);
        g.mesh.position.z += (targetW.z - g.mesh.position.z) * Math.min(1, dt * 10);
        if (g.light) {
            g.light.position.x = g.mesh.position.x;
            g.light.position.z = g.mesh.position.z;
            g.light.intensity = 0.45 + Math.sin(t * 4 + g.bobPhase) * 0.12;
        }

        if (invulnTimer <= 0 && g.r === playerGridPos.r && g.c === playerGridPos.c) {
            if (!(window.frameElement?.id === "game-frame" && window.parent.GGGTestCheats?.isGodMode(window))) hearts--;
            invulnTimer = 1.6;
            shakeTime = 0.28;
            spawnBurst(player.position, 0xef4444, 16);
            playSfx('hit');
            bannerEl.textContent = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
                ? 'Audit Golem hit! Tap PULSE to stun nearby golems — they cannot be destroyed.'
                : 'Audit Golem hit! Press Space/Shift for Decipher Pulse!';
            updateHUD();
            if (hearts <= 0) {
                window.endGame('Audit Golems Overwhelmed You!');
                return;
            }
        }
    }
}

function updateHUD() {
    floorSpan.textContent = String(floorNum);
    leadsSpan.textContent = collectedCount + '/' + totalItems;
    revSpan.textContent = '$' + revenue;
    heartsSpan.textContent = hearts > 0 ? '❤️'.repeat(hearts) : '💔';
    timeSpan.textContent = Math.max(0, Math.ceil(timeLeft)) + 's';
    pulseSpan.textContent = pulseCooldown > 0 ? Math.ceil(pulseCooldown) + 's' : 'READY';
    bestSpan.textContent = '$' + bestRevenue;
}

function startGame() {
    const jumpBtn = document.getElementById('madi-btn-jump');
    const actBtn = document.getElementById('madi-btn-act');
    if (jumpBtn) jumpBtn.textContent = 'PULSE';
    if (actBtn) actBtn.textContent = 'PULSE';
    window.jump = function () { window.triggerPulse && window.triggerPulse(); };
    pauseScreen.classList.add('hidden');
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    clock.getDelta();
    gameActive = true;
}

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

function resetGame() {
    floorNum = 1;
    revenue = 0;
    hearts = 3;
    timeLeft = 60;
    pulseCooldown = 0;
    invulnTimer = 0;
    shakeTime = 0;
    fovKick = 0;
    window.buildFloorMaze(1);
    spawnAtmosphere();
    bannerEl.textContent = 'Floor 1: Collect 5 gold leads, then reach the emerald Exit Portal!';
    updateHUD();
    window.startGame();
}

function endGame(reason) {
    gameActive = false;
    saveBest();
    endTitle.textContent = 'Temple Run Ended';
    endDesc.textContent = (reason || 'Time expired!') + ' Best Revenue: $' + bestRevenue;
    finalRevSpan.textContent = '$' + revenue;
    finalFloorSpan.textContent = String(floorNum);
    gameOverScreen.classList.remove('hidden');
    playSfx('hit');
}

function onKeyDown(e) {
    if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
    if (e.repeat && ['Escape', 'KeyP', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE'].includes(e.code)) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.code === 'ArrowUp' || e.code === 'KeyW') movePlayer(-1, 0);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') movePlayer(1, 0);
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') movePlayer(0, -1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') movePlayer(0, 1);
    else if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') window.triggerPulse();
    else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameActive) window.pauseGame();
        else if (!pauseScreen.classList.contains('hidden')) window.resumeGame();
    }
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

function drawTempleMap() {
    if (!gameActive) {
        if (templeMapCanvas) templeMapCanvas.hidden = true;
        return;
    }
    if (!templeMapCanvas) {
        templeMapCanvas = document.createElement('canvas');
        templeMapCanvas.width = 164;
        templeMapCanvas.height = 182;
        templeMapCanvas.setAttribute('role', 'img');
        templeMapCanvas.setAttribute('aria-label', 'Maze map: cyan you, gold leads, red golems, green exit.');
        Object.assign(templeMapCanvas.style, {
            position: 'absolute', right: '12px', top: '76px', zIndex: '8',
            width: 'clamp(92px, 19vw, 158px)', height: 'auto', pointerEvents: 'none',
            border: '1px solid #977443', borderRadius: '8px', background: '#100e17e8',
            boxShadow: '0 0 18px rgba(251,191,36,0.25)'
        });
        renderer.domElement.parentElement.appendChild(templeMapCanvas);
    }
    templeMapCanvas.hidden = false;
    const map = templeMapCanvas.getContext('2d');
    map.clearRect(0, 0, 164, 182);
    map.fillStyle = '#100e17';
    map.fillRect(0, 0, 164, 182);

    const tile = Math.floor(142 / gridCols);
    const pad = Math.floor((164 - tile * gridCols) / 2);
    for (let r = 0; r < gridRows; r++) {
        for (let c = 0; c < gridCols; c++) {
            map.fillStyle = mazeGrid[r][c] === 1 ? '#6c5140' : '#211b27';
            map.fillRect(pad + c * tile, 10 + r * tile, Math.max(2, tile - 1), Math.max(2, tile - 1));
        }
    }
    map.fillStyle = collectedCount >= totalItems ? '#34d399' : '#475569';
    map.fillRect(pad + exitPos.c * tile + 1, 10 + exitPos.r * tile + 1, Math.max(3, tile - 2), Math.max(3, tile - 2));
    map.fillStyle = '#ffc857';
    for (const item of items) {
        map.fillRect(pad + item.gridC * tile + 2, 10 + item.gridR * tile + 2, Math.max(3, tile - 4), Math.max(3, tile - 4));
    }
    for (const g of guardians) {
        map.fillStyle = g.stunTimer > 0 ? '#38bdf8' : '#ef4444';
        map.fillRect(pad + g.c * tile + 1, 10 + g.r * tile + 1, Math.max(3, tile - 2), Math.max(3, tile - 2));
    }
    map.fillStyle = '#67e8f9';
    map.fillRect(pad + playerGridPos.c * tile + 1, 10 + playerGridPos.r * tile + 1, Math.max(4, tile - 2), Math.max(4, tile - 2));

    map.font = '10px system-ui';
    map.textAlign = 'center';
    map.fillStyle = '#67e8f9'; map.fillText('YOU', 36, 170);
    map.fillStyle = '#ffc857'; map.fillText('LEAD', 82, 170);
    map.fillStyle = '#ef4444'; map.fillText('FOE', 128, 170);
}

function animatePlayer(dt, t) {
    const moveEase = 1 - Math.exp(-dt * 18);
    player.position.x += (playerTargetPos.x - player.position.x) * moveEase;
    player.position.z += (playerTargetPos.z - player.position.z) * moveEase;
    if (Math.hypot(playerTargetPos.x - player.position.x, playerTargetPos.z - player.position.z) < 0.025) {
        player.position.x = playerTargetPos.x;
        player.position.z = playerTargetPos.z;
    }

    const body = player.getObjectByName('body');
    const head = player.getObjectByName('head');
    const earL = player.getObjectByName('earL');
    const earR = player.getObjectByName('earR');
    const tail = player.getObjectByName('tail');

    if (hopAnim > 0) {
        hopAnim = Math.max(0, hopAnim - dt * 5.5);
        const s = Math.sin(hopAnim * Math.PI);
        player.position.y = s * 0.5;
        if (body) {
            body.scale.set(1 + s * 0.12, 1 - s * 0.18, 1 + s * 0.08);
        }
    } else {
        player.position.y = Math.sin(t * 3.2) * 0.03;
        if (body) body.scale.set(1, 1, 1);
    }

    if (earL) earL.rotation.z = Math.sin(t * 2.4) * 0.12;
    if (earR) earR.rotation.z = Math.sin(t * 2.4 + 1) * -0.12;
    if (tail) tail.rotation.y = Math.sin(t * 4) * 0.45;
    if (head) head.rotation.z = Math.sin(t * 1.6) * 0.04;

    // Torch flicker
    if (playerTorch) {
        playerTorch.intensity = 1.35 + Math.sin(t * 11) * 0.25 + Math.sin(t * 23) * 0.12;
        playerTorch.position.x = Math.sin(t * 7) * 0.05;
    }

    player.visible = invulnTimer <= 0 || Math.floor(invulnTimer * 14) % 2 === 0;
}

function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = performance.now() * 0.001;

    if (gameActive) {
        timeLeft -= dt;
        if (pulseCooldown > 0) pulseCooldown = Math.max(0, pulseCooldown - dt);
        if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);

        animatePlayer(dt, t);

        // Pulse shockwave rings
        if (pulseRingMesh.visible) {
            pulseRingMesh.scale.addScalar(dt * 15);
            pulseRingMesh.material.opacity -= dt * 2.0;
            if (pulseRingMesh.material.opacity <= 0) pulseRingMesh.visible = false;
        }
        if (pulseRingOuter && pulseRingOuter.visible) {
            pulseRingOuter.scale.addScalar(dt * 18);
            pulseRingOuter.material.opacity -= dt * 2.4;
            if (pulseRingOuter.material.opacity <= 0) pulseRingOuter.visible = false;
        }

        // Lead gems: spin, bob, orbit sparks
        items.forEach(function (it) {
            it.mesh.rotation.y += dt * 2.6;
            it.mesh.position.y = 1.05 + Math.sin(t * 4 + it.phase) * 0.18;
            it.mesh.scale.setScalar(1 + Math.sin(t * 5 + it.phase) * 0.06);
            for (let s = 0; s < 3; s++) {
                const spark = it.mesh.getObjectByName('orbit' + s);
                if (spark) {
                    const ang = t * 2.5 + s * 2.1 + it.phase;
                    spark.position.set(Math.cos(ang) * 0.75, Math.sin(ang * 1.3) * 0.25, Math.sin(ang) * 0.75);
                }
            }
            if (it.light) {
                it.light.intensity = 0.55 + Math.sin(t * 6 + it.phase) * 0.25;
                it.light.position.y = it.mesh.position.y + 0.35;
            }
        });

        if (exitPortalMesh) {
            exitPortalMesh.rotation.z += dt * 1.6;
            const pulse = 1 + Math.sin(t * 3) * 0.06;
            exitPortalMesh.scale.set(pulse, pulse, 1);
        }
        if (portalInner) {
            portalInner.rotation.z -= dt * 2.4;
            portalInner.scale.setScalar(1 + Math.sin(t * 4) * 0.1);
        }
        if (portalBeam && collectedCount >= totalItems) {
            portalBeam.material.opacity = 0.18 + Math.sin(t * 5) * 0.1;
            portalBeam.rotation.y += dt * 0.8;
        }

        // Torch flicker
        for (const tr of torchLights) {
            const flick = 0.85 + Math.sin(t * 14 + tr.phase) * 0.2 + Math.sin(t * 31 + tr.phase) * 0.1;
            tr.light.intensity = tr.base * flick;
            const flame = tr.mesh.getObjectByName('flame');
            if (flame) {
                flame.scale.set(0.9 + flick * 0.2, 0.85 + flick * 0.35, 0.9 + flick * 0.2);
                flame.rotation.y += dt * 4;
            }
        }

        stepGuardians(dt);

        const targetCamX = player.position.x;
        const targetCamY = 16;
        const targetCamZ = player.position.z + 9.5;
        const cameraEase = 1 - Math.exp(-dt * 8);
        camera.position.x += (targetCamX - camera.position.x) * cameraEase;
        camera.position.y += (targetCamY - camera.position.y) * cameraEase;
        camera.position.z += (targetCamZ - camera.position.z) * cameraEase;
        if (shakeTime > 0) {
            shakeTime = Math.max(0, shakeTime - dt);
            camera.position.x += (Math.random() - 0.5) * 0.4;
            camera.position.y += (Math.random() - 0.5) * 0.15;
        }
        if (fovKick > 0) {
            fovKick = Math.max(0, fovKick - dt * 22);
            camera.fov = baseFov + fovKick;
            camera.updateProjectionMatrix();
        } else if (Math.abs(camera.fov - baseFov) > 0.05) {
            camera.fov += (baseFov - camera.fov) * 0.15;
            camera.updateProjectionMatrix();
        }
        camera.lookAt(player.position.x, player.position.y + 0.6, player.position.z);

        if (!window.__templeHudTick || (performance.now() - window.__templeHudTick) > 80) {
            window.__templeHudTick = performance.now();
            updateHUD();
        }
        if (timeLeft <= 0) {
            window.endGame('The temple lockdown timer expired!');
        }
    } else {
        // Idle title sway
        if (player) {
            player.rotation.y += dt * 0.35;
            if (playerTorch) playerTorch.intensity = 1.1 + Math.sin(t * 5) * 0.2;
        }
        items.forEach(function (it) {
            it.mesh.rotation.y += dt * 1.2;
            it.mesh.position.y = 1.05 + Math.sin(t * 2 + it.phase) * 0.12;
        });
        if (exitPortalMesh) exitPortalMesh.rotation.z += dt * 0.6;
    }

    // Atmosphere motes / embers
    for (const a of atmos) {
        a.mesh.position.x += a.vx * dt;
        a.mesh.position.y += a.vy * dt;
        a.mesh.position.z += a.vz * dt;
        a.mesh.position.x += Math.sin(t + a.phase) * 0.01;
        if (a.mesh.position.y > 6) a.mesh.position.y = 0.3;
        if (Math.abs(a.mesh.position.x) > 22) a.vx *= -1;
        if (Math.abs(a.mesh.position.z) > 22) a.vz *= -1;
        if (a.ember) a.mesh.material.opacity = 0.35 + Math.sin(t * 6 + a.phase) * 0.25;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        const sp = particles[i];
        sp.life -= dt;
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        sp.vy -= 10 * dt;
        sp.mesh.rotation.x += (sp.spin || 0) * dt;
        sp.mesh.rotation.z += (sp.spin || 0) * dt * 0.7;
        const lifeRatio = Math.max(0, sp.life / (sp.maxLife || 0.55));
        sp.mesh.material.opacity = lifeRatio;
        sp.mesh.scale.setScalar(0.6 + lifeRatio * 0.6);
        if (sp.life <= 0) {
            scene.remove(sp.mesh);
            sp.mesh.material.dispose();
            particles.splice(i, 1);
        }
    }

    renderer.render(scene, camera);
    if (!window.__templeMapTick || (performance.now() - window.__templeMapTick) > 120) {
        window.__templeMapTick = performance.now();
        drawTempleMap();
    }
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
        try {
            if (window.__templeRevenueMusic && typeof window.__templeRevenueMusic.setMuted === 'function') {
                window.__templeRevenueMusic.setMuted(isMuted);
            }
        } catch (_) {}
    });

    const pause = document.createElement('button');
    pause.type = 'button';
    pause.textContent = 'Ⅱ Pause';
    pause.setAttribute('aria-label', 'Pause game');
    Object.assign(pause.style, {
        minHeight: '40px', padding: '7px 12px', border: '1px solid #64748b',
        borderRadius: '8px', color: '#f8fafc', background: '#0f172ae8', font: '600 13px system-ui', cursor: 'pointer'
    });
    pause.addEventListener('click', function (e) {
        e.stopPropagation();
        if (gameActive) { window.pauseGame(); resumeBtn.focus({ preventScroll: true }); }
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
        if (gameActive) { window.pauseGame(); resumeBtn.focus({ preventScroll: true }); }
    }
    window.addEventListener('blur', suspend);
    window.addEventListener('pagehide', suspend);
    document.addEventListener('visibilitychange', function () { if (document.hidden) suspend(); });
})();

// Expose hookable API for DLC modules (looked up at call-time via window.*)
window.buildFloorMaze = buildFloorMaze;
window.resetGame = resetGame;
window.endGame = endGame;
window.triggerPulse = triggerPulse;
window.startGame = startGame;
window.pauseGame = pauseGame;
window.resumeGame = resumeGame;
window.playSfx = playSfx;
window.onWindowResize = onWindowResize;

if (window.frameElement?.id === "game-frame" && new URLSearchParams(location.search).get("ggTester") === "1") {
  window.parent.GGGTestCheats?.register(window, {
    time: ["Add 60 seconds", () => {
      if (!(gameActive)) throw new Error("Start a run first.");
      timeLeft += 60;
    }],
    heal: ["Restore hearts", () => {
      if (!(gameActive)) throw new Error("Start a run first.");
      hearts = 3;
    }],
  }, () => {
    if (gameActive) {
      timeLeft = Math.max(timeLeft, 30);
      hearts = 3;
    }
  });
}
