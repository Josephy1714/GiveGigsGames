// The Revenue Dragon - Volcano Corridor Boss Rush (endless-runner feel)
'use strict';

let scene, camera, renderer, clock;
let player, blueCat, greenCat, dragon, dragonCoreMat;
let playerBeacon = null, playerShield = null;
let breathTelegraph, breathBeam, breathTelegraph2, breathBeam2;
let volcanicGrid, gridScroll = 0, lavaGlowLight, volcanoMesh, skyDome, tunnelCeiling;
let sunLight, fillLight, ashParticles = [], heatShimmer = null, sharedLavaMat = null, sharedRockMat = null;
let pathGems = [];
let beams = [];
let fireballs = [];
let powerOrbs = [];
let particles = [];
let arenaEmbers = [];
let exhaustFlames = [];
let lavaHazards = [];
let zoneGroups = {};
let cliffOpen = null;
let cliffTube = null;
let currentZone = 0;
let lavaSpawnTimer = 2.8;
let zoneAnnounceTimer = 0;

const ZONES = [
    { id: 'exterior', name: 'Crater Exterior', open: true, sky: 0x2a1018, fog: 0x1a080c, fogDen: 0.018, lavaRate: 3.6, cue: '🌋 Open crater air — lava pools slide under the neon path!' },
    { id: 'ridge', name: 'Ash Ridge', open: true, sky: 0x3a1208, fog: 0x2a0c08, fogDen: 0.022, lavaRate: 2.9, cue: '🌋 Ash Ridge — open sky, braided lava seams ahead!' },
    { id: 'tubes', name: 'Magma Tubes', open: false, sky: 0x120406, fog: 0x1a0608, fogDen: 0.038, lavaRate: 2.3, cue: '🕳️ Magma Tubes — enclosed tunnels, watch ceiling drips & floor surges!' },
    { id: 'heart', name: 'Heart Chamber', open: false, sky: 0x1a0404, fog: 0x2a0808, fogDen: 0.045, lavaRate: 1.85, cue: '🔥 Heart Chamber — deep interior, rising lava surges!' }
];

let score = 0;
let tier = 1;
let dragonHP = 100;
let dragonMaxHP = 100;
let hearts = 3;
let gameActive = false;
let dragonShell;
let isMuted = false;
let battleTime = 0;
let fireHeld = false;
window.fireHeld = false;

let playerX = 0;
let camX = 0;
let moveDir = 0;
let leftHeld = false;
let rightHeld = false;
window.moveDir = 0;
const speed = 16.4; // snappier mobile strafe
let fireCooldown = 0;
let spawnTimer = 0;
let orbTimer = 6.5;
let tripleTimer = 0;
let invulnTimer = 0;
let flashTimer = 0;
let shakeTime = 0;
let breathTimer = 5.2;
let breathPhase = 'idle';
let breathX = 0;
let breathX2 = null;
let specialTimer = 4.0;
let formation = 'tight';
let bestTier = 1;

// Corridor layout (Z forward into the volcano; player near camera)
const PLAYER_Z = 7.2;
const PLAYER_Y = 0.55;
const DRAGON_Z = -11.5;
const DRAGON_Y = 2.4;
const FLOOR_Y = -0.35;
const LANE_HALF = 3.8;
const LANE_HALF_WIDE = 3.15;

const BOSS_NAMES = ['Dragon of Delay', 'Hydra of Silos', 'Emperor of Legacy'];
const BOSS_HINTS = [
    'Lag Spike Barrage — delayed bursts after a pause.',
    'Triple-head silos — dual Flame Breath columns & wide spreads.',
    'Legacy spokes — radial fireballs and sweeping laser lanes.'
];
const SAVE_KEY = 'the-revenue-dragon:best';
let bestScore = 0;
({ score: bestScore, tier: bestTier } = readBest());

const startScreen = document.getElementById('TEMPLATE-4weird-start-screen');
const pauseScreen = document.getElementById('TEMPLATE-4weird-pause-screen');
const gameOverScreen = document.getElementById('TEMPLATE-4weird-game-over-screen');
const startBtn = document.getElementById('TEMPLATE-4weird-start-btn');
const resumeBtn = document.getElementById('TEMPLATE-4weird-resume-btn');
const restartBtn = document.getElementById('TEMPLATE-4weird-restart-btn');
const playAgainBtn = document.getElementById('TEMPLATE-4weird-play-again-btn');
const nextTierBtn = document.getElementById('next-tier-btn');

const bossNameSpan = document.getElementById('boss-name');
const dragonHPBar = document.getElementById('dragon-hp-bar');
const tierSpan = document.getElementById('game-tier');
const heartsSpan = document.getElementById('game-hearts');
const scoreSpan = document.getElementById('game-score');
const bestSpan = document.getElementById('game-best');
const bestTierSpan = document.getElementById('game-best-tier');
const formationSpan = document.getElementById('game-formation');
const zoneSpan = document.getElementById('game-zone');
const feedEl = document.getElementById('dragon-feed');
const endTitle = document.getElementById('end-title');
const endDesc = document.getElementById('end-desc');
const finalScoreSpan = document.getElementById('final-score-val');
const finalTierSpan = document.getElementById('final-tier-val');
const finalBestTierSpan = document.getElementById('final-best-tier-val');

window.gameState = {
    title: 'the-revenue-dragon',
    get active() { return gameActive; },
    get playerX() { return playerX; },
    get formation() { return formation; },
    getEffectiveLaneHalf: function () { return getEffectiveLaneHalf(); },
    getPlayerScreenBounds: function () {
        if (!camera || !player) return null;
        camera.updateMatrixWorld();
        const gap = formation === 'wide' ? 1.15 : 0.42;
        const halfSpan = (gap + 1.05) * (player.scale ? player.scale.x : 1.05);
        const pts = [
            new THREE.Vector3(playerX - halfSpan, PLAYER_Y, PLAYER_Z).project(camera),
            new THREE.Vector3(playerX, PLAYER_Y, PLAYER_Z).project(camera),
            new THREE.Vector3(playerX + halfSpan, PLAYER_Y, PLAYER_Z).project(camera)
        ];
        return {
            leftNdcX: pts[0].x,
            centerNdcX: pts[1].x,
            rightNdcX: pts[2].x,
            centerNdcY: pts[1].y,
            onScreen: pts[0].x >= -1 && pts[2].x <= 1 && pts[1].y >= -1 && pts[1].y <= 1
        };
    }
};
window.game = window.gameState;

let beamGeo, fireballGeo, orbGeo, sparkGeo, miniFireGeo;
let beamMat, megaBeamMat, fireballMat, miniFireMat;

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
        if (kind === 'shoot') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(620, now);
            osc.frequency.exponentialRampToValueAtTime(280, now + 0.08);
            gain.gain.setValueAtTime(0.06, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
            osc.start(now); osc.stop(now + 0.09);
        } else if (kind === 'hitBoss') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.exponentialRampToValueAtTime(140, now + 0.06);
            gain.gain.setValueAtTime(0.06, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
            osc.start(now); osc.stop(now + 0.07);
        } else if (kind === 'damage') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(55, now + 0.25);
            gain.gain.setValueAtTime(0.14, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
            osc.start(now); osc.stop(now + 0.26);
        } else if (kind === 'orb') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(587, now);
            osc.frequency.setValueAtTime(880, now + 0.06);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
            osc.start(now); osc.stop(now + 0.18);
        } else if (kind === 'roar') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(240, now);
            osc.frequency.exponentialRampToValueAtTime(90, now + 0.35);
            gain.gain.setValueAtTime(0.12, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
            osc.start(now); osc.stop(now + 0.36);
        } else if (kind === 'win') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.setValueAtTime(554, now + 0.09);
            osc.frequency.setValueAtTime(659, now + 0.18);
            gain.gain.setValueAtTime(0.12, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
            osc.start(now); osc.stop(now + 0.38);
        } else if (kind === 'form') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(480, now);
            osc.frequency.setValueAtTime(720, now + 0.05);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            osc.start(now); osc.stop(now + 0.12);
        }
    } catch (_) {}
}

function readBest() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return { score: 0, tier: 1 };
        const d = JSON.parse(raw);
        if (d && typeof d === 'object') {
            return {
                score: Number.isFinite(d.score) ? d.score : 0,
                tier: Number.isFinite(d.tier) && d.tier > 0 ? d.tier : 1
            };
        }
        return { score: Number(raw) || 0, tier: 1 };
    } catch (_) { return { score: 0, tier: 1 }; }
}
function saveBest() {
    if (score > bestScore) bestScore = score;
    if (tier > bestTier) bestTier = tier;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ score: bestScore, tier: bestTier })); } catch (_) {}
    if (bestSpan) bestSpan.textContent = String(bestScore);
    if (bestTierSpan) bestTierSpan.textContent = String(bestTier);
}

function bossKind() {
    return ((tier - 1) % 3) + 1;
}

function syncFireHeld(v) {
    fireHeld = !!v;
    window.fireHeld = fireHeld;
}
window.setFireHeld = function (v) { syncFireHeld(v); };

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
    scene.background = new THREE.Color(0x120508);
    scene.fog = new THREE.FogExp2(0x1c0a0c, 0.024);

    camera = new THREE.PerspectiveCamera(58, 800 / 600, 0.1, 140);
    updateCamera(0, true);

    const canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (renderer.outputEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
    if (THREE.GammaEncoding) { /* r128 fallback */ }
    clock = new THREE.Clock();

    if (window.RDReal) window.RDReal.ready();
    sharedRockMat = window.RDReal ? window.RDReal.rockMat({ bump: 0.45 }) : null;
    sharedLavaMat = window.RDReal ? window.RDReal.lavaMat(1.55) : null;

    // Cinematic volcanic lighting
    scene.add(new THREE.AmbientLight(0xffc4a8, 0.28));
    scene.add(new THREE.HemisphereLight(0xff9a6a, 0x1a0608, 0.55));

    sunLight = new THREE.DirectionalLight(0xffb089, 1.15);
    sunLight.position.set(6, 14, 8);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 60;
    sunLight.shadow.camera.left = -18;
    sunLight.shadow.camera.right = 18;
    sunLight.shadow.camera.top = 18;
    sunLight.shadow.camera.bottom = -18;
    sunLight.shadow.bias = -0.0008;
    scene.add(sunLight);

    fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.28);
    fillLight.position.set(-8, 4, 6);
    scene.add(fillLight);

    lavaGlowLight = new THREE.PointLight(0xff5a14, 2.8, 48, 1.6);
    lavaGlowLight.position.set(0, 1.2, -3);
    lavaGlowLight.castShadow = true;
    scene.add(lavaGlowLight);

    const craterLight = new THREE.PointLight(0xff4500, 2.4, 50, 1.4);
    craterLight.position.set(0, 7, -22);
    scene.add(craterLight);

    const pathGlowL = new THREE.PointLight(0xff6a1a, 1.1, 18, 2);
    pathGlowL.position.set(-3.5, 0.8, 2);
    scene.add(pathGlowL);
    const pathGlowR = new THREE.PointLight(0xff6a1a, 1.1, 18, 2);
    pathGlowR.position.set(3.5, 0.8, 2);
    scene.add(pathGlowR);

    beamGeo = new THREE.CylinderGeometry(0.055, 0.09, 1.05, 10);
    beamGeo.rotateX(Math.PI / 2);
    fireballGeo = new THREE.SphereGeometry(0.3, 20, 18);
    miniFireGeo = new THREE.SphereGeometry(0.17, 14, 12);
    orbGeo = new THREE.OctahedronGeometry(0.32, 1);
    sparkGeo = new THREE.SphereGeometry(0.07, 6, 6);

    beamMat = new THREE.MeshPhongMaterial({
        color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 1.2, shininess: 140, specular: 0xffffff
    });
    megaBeamMat = new THREE.MeshPhongMaterial({
        color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 1.3, shininess: 140, specular: 0xffffff
    });
    fireballMat = sharedLavaMat
        ? sharedLavaMat.clone()
        : new THREE.MeshPhongMaterial({ color: 0xff6a1a, emissive: 0xc2410c, shininess: 100 });
    if (fireballMat.emissiveIntensity !== undefined) fireballMat.emissiveIntensity = 1.8;
    miniFireMat = new THREE.MeshPhongMaterial({
        color: 0xfb923c, emissive: 0xea580c, emissiveIntensity: 1.5, shininess: 90, specular: 0xffcc88
    });

    buildVolcanoCorridor();
    createPlayer();
    createDragon();
    installSessionControls();
    wireFormationButtons();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    startBtn.addEventListener('click', function () { initAudio(); resetRun(1, 0); });
    resumeBtn.addEventListener('click', resumeGame);
    restartBtn.addEventListener('click', function () { resetRun(1, 0); });
    playAgainBtn.addEventListener('click', function () { resetRun(1, 0); });
    nextTierBtn.addEventListener('click', function () { resetRun(tier + 1, score); });

    const btnLeft = document.getElementById('btn-left');
    const btnRight = document.getElementById('btn-right');
    const btnFire = document.getElementById('btn-fire');
    const btnForm = document.getElementById('btn-form');
    if (btnFire) {
        btnFire.addEventListener('pointerdown', function () { initAudio(); syncFireHeld(gameActive); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
            btnFire.addEventListener(ev, function () { syncFireHeld(false); });
        });
        btnFire.addEventListener('click', function (e) { e.preventDefault(); initAudio(); fireBeam(); });
        btnFire.addEventListener('touchstart', function (e) { e.preventDefault(); initAudio(); syncFireHeld(gameActive); fireBeam(); }, { passive: false });
        btnFire.addEventListener('touchend', function () { syncFireHeld(false); });
    }
    if (btnForm) {
        btnForm.addEventListener('click', function (e) { e.preventDefault(); toggleFormation(); });
        btnForm.addEventListener('touchstart', function (e) { e.preventDefault(); toggleFormation(); }, { passive: false });
    }

    const setLeft = function (e) { e.preventDefault(); moveDir = -1; window.moveDir = -1; };
    const setRight = function (e) { e.preventDefault(); moveDir = 1; window.moveDir = 1; };
    const clearMove = function (e) { e.preventDefault(); moveDir = 0; window.moveDir = 0; };

    if (btnLeft) {
        btnLeft.addEventListener('mousedown', setLeft);
        btnLeft.addEventListener('touchstart', setLeft, { passive: false });
        btnLeft.addEventListener('mouseup', clearMove);
        btnLeft.addEventListener('touchend', clearMove);
        btnLeft.addEventListener('touchcancel', clearMove);
        btnLeft.addEventListener('mouseleave', clearMove);
    }
    if (btnRight) {
        btnRight.addEventListener('mousedown', setRight);
        btnRight.addEventListener('touchstart', setRight, { passive: false });
        btnRight.addEventListener('mouseup', clearMove);
        btnRight.addEventListener('touchend', clearMove);
        btnRight.addEventListener('touchcancel', clearMove);
        btnRight.addEventListener('mouseleave', clearMove);
    }

    window.addEventListener('resize', onWindowResize);
    onWindowResize();
    updateHUD();
    animate();
}

function makeLavaCliff(side, style) {
    // style: 'open' = exterior ridges; 'tube' = tight tunnel walls
    const g = new THREE.Group();
    const rockMat = sharedRockMat
        ? sharedRockMat.clone()
        : new THREE.MeshPhongMaterial({ color: style === 'tube' ? 0x2a0c0a : 0x3f1510, emissive: 0x1a0604, shininess: 18 });
    if (style === 'tube' && rockMat.color) rockMat.color.offsetHSL(0, 0, -0.05);
    const lavaMat = sharedLavaMat || new THREE.MeshBasicMaterial({ color: 0xff5a12 });
    const count = style === 'tube' ? 14 : 12;
    const xBase = style === 'tube' ? 5.6 : 6.4;
    for (let i = 0; i < count; i++) {
        const z = 14 - i * 3.0;
        const h = (style === 'tube' ? 6.5 : 4.5) + (i % 3) * 1.2;
        const w = 2.2 + (i % 2) * 0.7;
        const geo = window.RDReal
            ? window.RDReal.jaggedRock(w, h, 2.7, 4)
            : new THREE.BoxGeometry(w, h, 2.7, 3, 4, 3);
        const rock = new THREE.Mesh(geo, rockMat);
        rock.position.set(side * (xBase + (i % 3) * 0.25), FLOOR_Y + h * 0.5 - 0.2, z);
        rock.castShadow = true;
        rock.receiveShadow = true;
        g.add(rock);
        // Cascading lava falls
        const riv = new THREE.Mesh(
            new THREE.PlaneGeometry(0.45, h * 0.85),
            lavaMat
        );
        riv.position.set(side * (xBase - 1.05), FLOOR_Y + h * 0.42, z + 0.9);
        riv.rotation.y = side > 0 ? -0.35 : 0.35;
        g.add(riv);
        if (style === 'tube' && i % 2 === 0) {
            const dripGeo = window.RDReal
                ? window.RDReal.displaceSphere(0.22, 12, 0.35)
                : new THREE.ConeGeometry(0.18, 0.7, 8);
            const drip = new THREE.Mesh(dripGeo, lavaMat);
            drip.position.set(side * 3.6, 4.2, z);
            if (!window.RDReal) drip.rotation.x = Math.PI;
            else drip.scale.set(0.7, 1.4, 0.7);
            g.add(drip);
        }
    }
    return g;
}

function buildVolcanoCorridor() {
    // Photoreal ash-sky dome
    skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(60, 32, 20),
        window.RDReal ? window.RDReal.skyMat() : new THREE.MeshBasicMaterial({ color: 0x2a1018, side: THREE.BackSide })
    );
    scene.add(skyDome);

    const floorMat = window.RDReal
        ? window.RDReal.groundMat()
        : new THREE.MeshPhongMaterial({ color: 0x1c0a08, emissive: 0x2a0c08, shininess: 8 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 58, 24, 56), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, FLOOR_Y, -5);
    floor.receiveShadow = true;
    // Subtle terrain undulation
    if (floor.geometry.attributes && floor.geometry.attributes.position) {
        const pos = floor.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), z = pos.getZ(i);
            pos.setY(i, Math.sin(x * 0.7) * 0.04 + Math.cos(z * 0.45) * 0.05);
        }
        pos.needsUpdate = true;
        floor.geometry.computeVertexNormals();
    }
    scene.add(floor);

    // Soft neon lane lines (less arcade, more molten cracks)
    volcanicGrid = new THREE.GridHelper(56, 28, 0xff6a1a, 0x7c2d12);
    volcanicGrid.position.set(0, FLOOR_Y + 0.03, -4);
    if (volcanicGrid.material) {
        const mats = Array.isArray(volcanicGrid.material) ? volcanicGrid.material : [volcanicGrid.material];
        mats.forEach(function (m) { m.opacity = 0.35; m.transparent = true; });
    }
    scene.add(volcanicGrid);

    // Molten edge cracks instead of flat rails
    const crackMat = sharedLavaMat || new THREE.MeshBasicMaterial({ color: 0xff7a1a });
    for (const sx of [-4.6, 4.6]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 54), crackMat);
        rail.position.set(sx, FLOOR_Y + 0.05, -4);
        scene.add(rail);
    }

    // Volumetric heat shafts (transparent cones)
    for (let i = 0; i < 4; i++) {
        const shaft = new THREE.Mesh(
            new THREE.CylinderGeometry(0.4 + i * 0.15, 1.6 + i * 0.3, 9, 12, 1, true),
            new THREE.MeshBasicMaterial({
                color: 0xff6a1a, transparent: true, opacity: 0.06 + i * 0.015,
                side: THREE.DoubleSide, depthWrite: false
            })
        );
        shaft.position.set((i - 1.5) * 2.2, 3.5, -8 - i * 2);
        scene.add(shaft);
    }

    // Floating ash / ember field
    const ashGeo = new THREE.BufferGeometry();
    const ashCount = 220;
    const ashPos = new Float32Array(ashCount * 3);
    for (let i = 0; i < ashCount; i++) {
        ashPos[i * 3] = (Math.random() - 0.5) * 16;
        ashPos[i * 3 + 1] = Math.random() * 10;
        ashPos[i * 3 + 2] = (Math.random() - 0.5) * 36;
    }
    ashGeo.setAttribute('position', new THREE.BufferAttribute(ashPos, 3));
    const ashMat = new THREE.PointsMaterial({
        color: 0xffb38a, size: 0.08, transparent: true, opacity: 0.55,
        depthWrite: false, sizeAttenuation: true
    });
    const ashSystem = new THREE.Points(ashGeo, ashMat);
    scene.add(ashSystem);
    ashParticles.push({ points: ashSystem, geo: ashGeo });

    // Heat shimmer plane ahead of player
    heatShimmer = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 3),
        new THREE.MeshBasicMaterial({
            color: 0xff8a4a, transparent: true, opacity: 0.04,
            depthWrite: false, side: THREE.DoubleSide
        })
    );
    heatShimmer.position.set(0, 1.2, 4.5);
    scene.add(heatShimmer);

    // Open-air exterior cliffs
    cliffOpen = new THREE.Group();
    cliffOpen.add(makeLavaCliff(-1, 'open'));
    cliffOpen.add(makeLavaCliff(1, 'open'));
    scene.add(cliffOpen);

    // Enclosed tube walls (tighter)
    cliffTube = new THREE.Group();
    cliffTube.add(makeLavaCliff(-1, 'tube'));
    cliffTube.add(makeLavaCliff(1, 'tube'));
    cliffTube.visible = false;
    scene.add(cliffTube);

    // Tunnel ceiling for enclosed zones
    tunnelCeiling = new THREE.Group();
    const ceilMat = sharedRockMat
        ? sharedRockMat.clone()
        : new THREE.MeshPhongMaterial({ color: 0x1a0808, emissive: 0x3b0a0a, shininess: 10 });
    const ceiling = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, 46, 24, 1, true, 0, Math.PI), ceilMat);
    ceiling.rotation.z = Math.PI / 2;
    ceiling.rotation.y = Math.PI / 2;
    ceiling.position.set(0, 5.2, -2);
    ceiling.receiveShadow = true;
    tunnelCeiling.add(ceiling);
    for (let i = 0; i < 9; i++) {
        const rib = new THREE.Mesh(
            new THREE.TorusGeometry(5.5, 0.28, 8, 24, Math.PI),
            sharedRockMat || new THREE.MeshPhongMaterial({ color: 0x3f1510, emissive: 0x1a0604 })
        );
        rib.rotation.z = Math.PI;
        rib.position.set(0, 5.0, 9 - i * 3.5);
        rib.castShadow = true;
        tunnelCeiling.add(rib);
        const drip = new THREE.Mesh(
            window.RDReal ? window.RDReal.displaceSphere(0.22, 10, 0.4) : new THREE.SphereGeometry(0.2, 10, 10),
            sharedLavaMat || new THREE.MeshBasicMaterial({ color: 0xff5a12 })
        );
        drip.position.set((i % 2 ? -1.2 : 1.2), 4.35, 9 - i * 3.5);
        tunnelCeiling.add(drip);
    }
    tunnelCeiling.visible = false;
    scene.add(tunnelCeiling);

    // Far volcano — displaced rocky cone
    volcanoMesh = new THREE.Group();
    const coneMat = sharedRockMat
        ? sharedRockMat.clone()
        : new THREE.MeshPhongMaterial({ color: 0x4a1810, emissive: 0x2a0808, shininess: 12 });
    let coneGeo = new THREE.ConeGeometry(9, 14, 32, 12);
    if (coneGeo.attributes && coneGeo.attributes.position) {
        const pos = coneGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
            const n = Math.sin(x * 1.3 + z * 0.9) * 0.35 + Math.cos(y * 0.5) * 0.2;
            pos.setXYZ(i, x * (1 + n * 0.08), y, z * (1 + n * 0.08));
        }
        pos.needsUpdate = true;
        coneGeo.computeVertexNormals();
    }
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(0, 5.5, -26);
    cone.castShadow = true;
    cone.receiveShadow = true;
    volcanoMesh.add(cone);
    // Secondary shoulder ridges
    for (const sx of [-5.5, 5.5]) {
        const shoulder = new THREE.Mesh(
            window.RDReal ? window.RDReal.jaggedRock(4, 7, 5, 4) : new THREE.BoxGeometry(4, 7, 5),
            coneMat
        );
        shoulder.position.set(sx, 3.2, -24);
        shoulder.castShadow = true;
        volcanoMesh.add(shoulder);
    }
    const mouth = new THREE.Mesh(
        new THREE.CylinderGeometry(2.0, 3.6, 1.4, 20),
        sharedLavaMat || new THREE.MeshBasicMaterial({ color: 0xff4500 })
    );
    mouth.position.set(0, 11.9, -26);
    volcanoMesh.add(mouth);
    const glow = new THREE.Mesh(
        new THREE.SphereGeometry(3.0, 20, 16),
        new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.38 })
    );
    glow.position.set(0, 12.6, -26);
    volcanoMesh.add(glow);
    // Plume
    for (let i = 0; i < 7; i++) {
        const smoke = new THREE.Mesh(
            window.RDReal ? window.RDReal.displaceSphere(1.2 + i * 0.28, 14, 0.5) : new THREE.SphereGeometry(1.2 + i * 0.28, 12, 10),
            new THREE.MeshPhongMaterial({
                color: 0x6b7280, emissive: 0x1f2937, transparent: true,
                opacity: 0.22 + i * 0.03, depth: THREE.DoubleSide
            })
        );
        smoke.position.set((i - 3) * 0.55, 14.2 + i * 0.85, -26 - i * 0.35);
        volcanoMesh.add(smoke);
        arenaEmbers.push({ mesh: smoke, baseY: smoke.position.y, speed: 0.2 + i * 0.04, phase: i, kind: 'smoke' });
    }
    scene.add(volcanoMesh);

    // Crystallized amber ore along path
    const gemMat = new THREE.MeshPhongMaterial({
        color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.9,
        shininess: 160, specular: 0xffe8a3, transparent: true, opacity: 0.92
    });
    const gemGeo = new THREE.OctahedronGeometry(0.26, 1);
    for (let i = 0; i < 18; i++) {
        for (const sx of [-3.5, 3.5]) {
            const gem = new THREE.Mesh(gemGeo, gemMat);
            gem.position.set(sx, FLOOR_Y + 0.45, 6 - i * 1.6);
            gem.castShadow = true;
            scene.add(gem);
            pathGems.push({ mesh: gem, baseZ: gem.position.z, phase: i * 0.4 });
        }
    }

    for (let i = 0; i < 50; i++) {
        const ember = new THREE.Mesh(
            sparkGeo,
            new THREE.MeshPhongMaterial({
                color: 0xff6a1a, emissive: 0xff4500, emissiveIntensity: 1.4,
                transparent: true, opacity: 0.7
            })
        );
        ember.position.set((Math.random() - 0.5) * 12, 0.5 + Math.random() * 7, (Math.random() - 0.5) * 28);
        scene.add(ember);
        arenaEmbers.push({
            mesh: ember,
            baseY: ember.position.y,
            speed: 0.5 + Math.random(),
            phase: Math.random() * Math.PI * 2,
            kind: 'ember'
        });
    }

    const teleMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15, transparent: true, opacity: 0.32, side: THREE.DoubleSide
    });
    breathTelegraph = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 18), teleMat);
    breathTelegraph.rotation.x = -Math.PI / 2;
    breathTelegraph.position.set(0, FLOOR_Y + 0.05, -2);
    breathTelegraph.visible = false;
    scene.add(breathTelegraph);

    breathTelegraph2 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 18), teleMat.clone());
    breathTelegraph2.rotation.x = -Math.PI / 2;
    breathTelegraph2.position.set(0, FLOOR_Y + 0.05, -2);
    breathTelegraph2.visible = false;
    scene.add(breathTelegraph2);

    const beamMat3 = new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.82 });
    breathBeam = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.2, 16), beamMat3);
    breathBeam.position.set(0, 1.2, -2);
    breathBeam.visible = false;
    scene.add(breathBeam);

    breathBeam2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.2, 16), beamMat3.clone());
    breathBeam2.position.set(0, 1.2, -2);
    breathBeam2.visible = false;
    scene.add(breathBeam2);

    applyZone(0, true);
}

function zoneIndexForRun() {
    // Advance zones as the fight continues; higher tiers start deeper
    const t = battleTime + (tier - 1) * 8;
    if (t < 18) return 0;
    if (t < 38) return 1;
    if (t < 62) return 2;
    return 3;
}

function applyZone(idx, silent) {
    currentZone = Math.max(0, Math.min(ZONES.length - 1, idx));
    const z = ZONES[currentZone];
    scene.background = new THREE.Color(z.sky);
    scene.fog = new THREE.FogExp2(z.fog, z.fogDen);
    if (skyDome) {
        // Tint mapped sky without wiping the texture
        if (skyDome.material.map) skyDome.material.color.setHex(z.open ? 0xffffff : z.sky);
        else skyDome.material.color.setHex(z.sky);
        skyDome.visible = z.open;
    }
    if (volcanoMesh) volcanoMesh.visible = z.open;
    if (cliffOpen) cliffOpen.visible = z.open;
    if (cliffTube) cliffTube.visible = !z.open;
    if (tunnelCeiling) tunnelCeiling.visible = !z.open;
    if (lavaGlowLight) {
        lavaGlowLight.intensity = z.open ? 2.4 : 3.6;
        lavaGlowLight.distance = z.open ? 52 : 34;
    }
    if (sunLight) sunLight.intensity = z.open ? 1.2 : 0.45;
    if (heatShimmer) heatShimmer.visible = true;
    if (zoneSpan) zoneSpan.textContent = z.name;
    if (!silent && feedEl) {
        feedEl.textContent = z.cue;
        zoneAnnounceTimer = 2.4;
    }
}

function clearLavaHazards() {
    for (const h of lavaHazards) {
        try { scene.remove(h.mesh); } catch (_) {}
        if (h.warn) { try { scene.remove(h.warn); } catch (_) {} }
    }
    lavaHazards = [];
}

function spawnLavaHazard() {
    const z = ZONES[currentZone];
    const roll = Math.random();
    let kind = 'pool';
    if (roll < 0.38) kind = 'seam';
    else if (roll < 0.62 && !z.open) kind = 'surge';
    else if (roll < 0.72) kind = 'surge';

    const lavaMat = sharedLavaMat
        ? sharedLavaMat.clone()
        : new THREE.MeshPhongMaterial({ color: 0xff4500, emissive: 0xff4500, emissiveIntensity: 1.4, transparent: true, opacity: 0.95 });
    if (lavaMat.transparent !== undefined) { lavaMat.transparent = true; lavaMat.opacity = 0.94; }
    const warnMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    let mesh, warn = null, halfW = 0.9, halfD = 0.9, activeDelay = 0;

    if (kind === 'pool') {
        halfW = 0.85 + Math.random() * 0.55;
        halfD = 1.1 + Math.random() * 0.7;
        const r = Math.max(halfW, halfD);
        mesh = new THREE.Mesh(new THREE.CircleGeometry(r, 28), lavaMat);
        mesh.rotation.x = -Math.PI / 2;
        const px = Math.max(-3.3, Math.min(3.3, (Math.random() - 0.5) * 6.4));
        mesh.position.set(px, FLOOR_Y + 0.05, -14 - Math.random() * 4);
        if (Math.random() < 0.5) mesh.position.x = (mesh.position.x < 0 ? -1 : 1) * (1.8 + Math.random() * 1.4);
        // Crust rim
        const rim = new THREE.Mesh(
            new THREE.RingGeometry(r * 0.82, r * 1.08, 24),
            sharedRockMat || new THREE.MeshPhongMaterial({ color: 0x3f1510, emissive: 0x1a0604 })
        );
        rim.rotation.x = -Math.PI / 2;
        rim.position.z = 0.01;
        mesh.add(rim);
    } else if (kind === 'seam') {
        halfW = 0.55;
        halfD = 2.4 + Math.random() * 1.2;
        mesh = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, halfD * 2), lavaMat);
        mesh.rotation.x = -Math.PI / 2;
        const lane = Math.floor(Math.random() * 3) - 1;
        mesh.position.set(lane * 2.3, FLOOR_Y + 0.05, -14 - Math.random() * 3);
    } else {
        halfW = 0.7;
        halfD = 0.7;
        activeDelay = 0.85;
        warn = new THREE.Mesh(new THREE.CircleGeometry(0.95, 20), warnMat);
        warn.rotation.x = -Math.PI / 2;
        const sx = (Math.random() - 0.5) * 6.4;
        warn.position.set(sx, FLOOR_Y + 0.06, -12);
        scene.add(warn);
        mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.5, 0.72, 0.25, 16),
            lavaMat
        );
        mesh.position.set(sx, FLOOR_Y + 0.12, -12);
        mesh.visible = false;
        mesh.scale.y = 0.2;
        mesh.castShadow = true;
    }

    scene.add(mesh);
    lavaHazards.push({
        mesh: mesh,
        warn: warn,
        kind: kind,
        halfW: halfW,
        halfD: halfD,
        activeDelay: activeDelay,
        life: kind === 'surge' ? 2.6 : 8,
        armed: kind !== 'surge'
    });
}

function updateLavaHazards(dt) {
    const scroll = gameActive ? 8.2 : 2.0;
    for (let i = lavaHazards.length - 1; i >= 0; i--) {
        const h = lavaHazards[i];
        h.life -= dt;
        h.mesh.position.z += scroll * dt;
        if (h.warn) h.warn.position.z = h.mesh.position.z;

        if (h.kind === 'surge') {
            if (!h.armed) {
                h.activeDelay -= dt;
                if (h.warn) h.warn.material.opacity = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(battleTime * 16));
                if (h.activeDelay <= 0) {
                    h.armed = true;
                    h.mesh.visible = true;
                    if (h.warn) h.warn.visible = false;
                    playSfx('roar');
                }
            } else {
                // Rise then settle
                const rise = Math.min(2.4, h.mesh.scale.y + dt * 6);
                h.mesh.scale.y = rise;
                h.mesh.position.y = FLOOR_Y + rise * 0.5;
            }
        } else {
            h.mesh.material.opacity = 0.75 + 0.2 * Math.sin(battleTime * 5 + i);
        }

        // Player collision — fair, slightly smaller than visuals
        if (h.armed && gameActive && invulnTimer <= 0) {
            const dx = Math.abs(h.mesh.position.x - playerX);
            const dz = Math.abs(h.mesh.position.z - PLAYER_Z);
            const hitW = h.kind === 'surge' ? 0.7 : h.halfW * 0.82;
            const hitD = h.kind === 'surge' ? 0.7 : h.halfD * 0.75;
            if (dx < hitW && dz < hitD) {
                damagePlayer(h.kind === 'seam' ? 'Burned by a lava seam!' : h.kind === 'surge' ? 'Hit by a lava surge!' : 'Stepped in a lava pool!');
                if (!gameActive) return;
            }
        }

        if (h.life <= 0 || h.mesh.position.z > PLAYER_Z + 5) {
            scene.remove(h.mesh);
            if (h.warn) scene.remove(h.warn);
            lavaHazards.splice(i, 1);
        }
    }
}

function makeCatShip(hullColor, accentColor) {
    const g = new THREE.Group();
    const hullMat = window.RDReal
        ? window.RDReal.metalMat(hullColor, accentColor)
        : new THREE.MeshPhongMaterial({ color: hullColor, emissive: accentColor, shininess: 110, specular: 0xffffff });
    // Rounded fuselage
    const hull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), hullMat);
    hull.scale.set(1.15, 0.78, 1.35);
    hull.castShadow = true;
    hull.receiveShadow = true;
    g.add(hull);
    const cabin = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), hullMat);
    cabin.position.set(0, 0.22, 0.05);
    cabin.scale.set(1.1, 0.85, 1);
    cabin.castShadow = true;
    g.add(cabin);
    // Cat ears
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 10), hullMat);
    earL.position.set(-0.2, 0.48, -0.05);
    earL.castShadow = true;
    const earR = earL.clone(); earR.position.x = 0.2;
    g.add(earL); g.add(earR);
    // Cockpit glass with fresnel-ish cyan
    const face = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshPhongMaterial({
            color: 0x67e8f9, emissive: 0x0891b2, emissiveIntensity: 0.85,
            shininess: 200, specular: 0xffffff, transparent: true, opacity: 0.85
        })
    );
    face.position.set(0, 0.12, 0.38);
    face.rotation.x = 0.4;
    g.add(face);
    // Wings
    const wingMat = window.RDReal
        ? window.RDReal.metalMat(0xcbd5e1, 0x334155)
        : new THREE.MeshPhongMaterial({ color: 0xe2e8f0, emissive: 0x334155, shininess: 90 });
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.45), wingMat);
    wingL.position.set(-0.7, -0.02, 0.02);
    wingL.rotation.z = 0.28;
    wingL.castShadow = true;
    const wingR = wingL.clone(); wingR.position.x = 0.7; wingR.rotation.z = -0.28;
    g.add(wingL); g.add(wingR);
    // Twin thrusters
    const thrusterMat = new THREE.MeshPhongMaterial({
        color: 0x334155, emissive: 0x0ea5e9, emissiveIntensity: 0.6, shininess: 100
    });
    for (const tx of [-0.16, 0.16]) {
        const thr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.28, 12), thrusterMat);
        thr.rotation.x = Math.PI / 2;
        thr.position.set(tx, -0.04, -0.55);
        g.add(thr);
    }
    const jet = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.65, 12),
        new THREE.MeshPhongMaterial({
            color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 1.6,
            transparent: true, opacity: 0.85, shininess: 120
        })
    );
    jet.rotation.x = Math.PI / 2;
    jet.position.set(0, -0.04, -0.85);
    g.add(jet);
    exhaustFlames.push({ mesh: jet, baseScale: 1, phase: Math.random() * Math.PI * 2 });
    return g;
}

function createPlayer() {
    player = new THREE.Group();
    blueCat = makeCatShip(0xf8fafc, 0x3b82f6);
    greenCat = makeCatShip(0xfce7f3, 0xec4899);
    player.add(blueCat);
    player.add(greenCat);

    // Local ship light so the character stays crisp even in dark magma tubes
    const playerLight = new THREE.PointLight(0x38bdf8, 1.35, 7);
    playerLight.position.set(0, 0.85, 0.25);
    player.add(playerLight);

    // Translucent invulnerability bubble (replaces blinking invisible)
    playerShield = new THREE.Mesh(
        new THREE.SphereGeometry(1.1, 20, 14),
        new THREE.MeshBasicMaterial({
            color: 0x38bdf8, transparent: true, opacity: 0.24,
            wireframe: false, depthWrite: false
        })
    );
    playerShield.scale.set(1.25, 0.72, 1.0);
    playerShield.visible = false;
    player.add(playerShield);

    player.scale.set(1.05, 1.05, 1.05);
    applyFormationVisual();
    player.position.set(0, PLAYER_Y, PLAYER_Z);
    scene.add(player);

    // Grounded cyan holo-ring beacon directly beneath the player for instant tracking
    playerBeacon = new THREE.Group();
    const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.76, 0.96, 32),
        new THREE.MeshBasicMaterial({
            color: 0x38bdf8, transparent: true, opacity: 0.82,
            side: THREE.DoubleSide, depthWrite: false
        })
    );
    ring.rotation.x = -Math.PI / 2;
    const disc = new THREE.Mesh(
        new THREE.CircleGeometry(0.76, 24),
        new THREE.MeshBasicMaterial({
            color: 0x0ea5e9, transparent: true, opacity: 0.18,
            side: THREE.DoubleSide, depthWrite: false
        })
    );
    disc.rotation.x = -Math.PI / 2;
    playerBeacon.add(ring);
    playerBeacon.add(disc);
    playerBeacon.userData.ringMat = ring.material;
    playerBeacon.userData.discMat = disc.material;
    playerBeacon.position.set(0, FLOOR_Y + 0.08, PLAYER_Z);
    scene.add(playerBeacon);
}

function applyFormationVisual() {
    const gap = formation === 'wide' ? 1.15 : 0.42;
    if (blueCat) blueCat.position.x = -gap;
    if (greenCat) greenCat.position.x = gap;
    if (playerBeacon) playerBeacon.scale.x = formation === 'wide' ? 1.55 : 1.0;
    if (formationSpan) formationSpan.textContent = formation === 'wide' ? 'WIDE' : 'TIGHT';
    const touchAct = document.getElementById('madi-btn-act');
    if (touchAct && touchAct.getAttribute('data-rd-form') === '1') {
        touchAct.textContent = 'FORM\n' + (formation === 'wide' ? 'WIDE' : 'TIGHT');
        touchAct.setAttribute('aria-pressed', formation === 'wide' ? 'true' : 'false');
    }
}

function toggleFormation() {
    formation = formation === 'tight' ? 'wide' : 'tight';
    const effHalf = getEffectiveLaneHalf();
    playerX = Math.max(-effHalf, Math.min(effHalf, playerX));
    if (player) player.position.x = playerX;
    if (playerBeacon) playerBeacon.position.x = playerX;
    applyFormationVisual();
    playSfx('form');
    if (feedEl) {
        feedEl.textContent = formation === 'wide'
            ? 'WIDE FORMATION — twin beams for coverage!'
            : 'TIGHT FORMATION — focused twin-beam fire!';
    }
    updateHUD();
}
window.toggleFormation = toggleFormation;

function createDragon() {
    dragon = new THREE.Group();
    restyleDragon(1);
    dragon.position.set(0, DRAGON_Y, DRAGON_Z);
    // Face the player (toward +Z)
    dragon.rotation.y = Math.PI;
    scene.add(dragon);
}

function clearDragonParts() {
    while (dragon.children.length) {
        const c = dragon.children[0];
        dragon.remove(c);
        if (c.geometry) c.geometry.dispose();
    }
}

function restyleDragon(kind) {
    clearDragonParts();
    const coreHex = kind === 2 ? 0x22c55e : kind === 3 ? 0xa855f7 : 0xef4444;
    const wingHex = kind === 2 ? 0x15803d : kind === 3 ? 0x6b21a8 : 0xb91c1c;
    const emitHex = kind === 2 ? 0x052e16 : kind === 3 ? 0x3b0764 : 0x7f1d1d;
    dragonCoreMat = window.RDReal
        ? window.RDReal.scaleMat(coreHex, emitHex)
        : new THREE.MeshPhongMaterial({ color: coreHex, emissive: emitHex, shininess: 95 });
    const wingMat = window.RDReal
        ? window.RDReal.scaleMat(wingHex, emitHex)
        : new THREE.MeshPhongMaterial({ color: wingHex, emissive: emitHex, shininess: 70 });

    // Organic body from displaced sphere
    const bodyGeo = window.RDReal
        ? window.RDReal.displaceSphere(1.15, 28, 0.28)
        : new THREE.SphereGeometry(1.15, 24, 18);
    const body = new THREE.Mesh(bodyGeo, dragonCoreMat);
    body.scale.set(1.15, 0.95, 1.05);
    body.castShadow = true;
    body.receiveShadow = true;
    dragon.add(body);

    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 1.6, 1, 1, 3), wingMat);
    leftWing.position.set(-2.5, 0.5, -0.15);
    leftWing.rotation.z = 0.4;
    leftWing.castShadow = true;
    dragon.add(leftWing);
    const rightWing = leftWing.clone();
    rightWing.position.x = 2.5;
    rightWing.rotation.z = -0.4;
    dragon.add(rightWing);

    // Membrane spar details
    for (const side of [-1, 1]) {
        const spar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.04, 0.04, 2.8, 6),
            wingMat
        );
        spar.rotation.z = side * 0.5;
        spar.position.set(side * 1.8, 0.55, -0.1);
        dragon.add(spar);
    }

    const snout = new THREE.Mesh(
        window.RDReal ? window.RDReal.displaceSphere(0.55, 16, 0.2) : new THREE.SphereGeometry(0.55, 14, 12),
        dragonCoreMat
    );
    snout.scale.set(1.1, 0.75, 1.35);
    snout.position.set(0, -0.1, 1.15);
    snout.castShadow = true;
    dragon.add(snout);

    const maw = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 14, 12),
        sharedLavaMat
            ? sharedLavaMat.clone()
            : new THREE.MeshPhongMaterial({ color: 0xff6a1a, emissive: 0xff4500, emissiveIntensity: 1.6 })
    );
    if (maw.material.emissiveIntensity !== undefined) maw.material.emissiveIntensity = 2.0;
    maw.position.set(0, -0.28, 1.6);
    dragon.add(maw);

    const eyeGeo = new THREE.SphereGeometry(0.17, 12, 10);
    const eyeMat = new THREE.MeshPhongMaterial({
        color: kind === 3 ? 0xe879f9 : 0xfacc15,
        emissive: kind === 3 ? 0xc026d3 : 0xf59e0b,
        emissiveIntensity: 1.3,
        shininess: 200,
        specular: 0xffffff
    });
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat); eyeL.position.set(-0.48, 0.38, 0.95);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.48;
    dragon.add(eyeL); dragon.add(eyeR);
    // Pupils
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const pL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), pupilMat);
    pL.position.set(-0.48, 0.38, 1.08);
    const pR = pL.clone(); pR.position.x = 0.48;
    dragon.add(pL); dragon.add(pR);

    const hornMat = new THREE.MeshPhongMaterial({
        color: kind === 2 ? 0x4ade80 : kind === 3 ? 0xd8b4fe : 0xffedd5,
        emissive: kind === 2 ? 0x166534 : kind === 3 ? 0x6b21a8 : 0x9a3412,
        emissiveIntensity: 0.5,
        shininess: 90
    });
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15, 10), hornMat);
    hornL.position.set(-0.5, 1.2, 0.15);
    hornL.rotation.z = -0.2;
    hornL.castShadow = true;
    const hornR = hornL.clone(); hornR.position.x = 0.5; hornR.rotation.z = 0.2;
    dragon.add(hornL); dragon.add(hornR);

    if (kind === 2) {
        for (const sx of [-1.7, 1.7]) {
            const head = new THREE.Mesh(
                window.RDReal ? window.RDReal.displaceSphere(0.48, 14, 0.25) : new THREE.SphereGeometry(0.48, 14, 12),
                dragonCoreMat
            );
            head.position.set(sx, 0.5, 0.55);
            head.castShadow = true;
            dragon.add(head);
            const he = new THREE.Mesh(eyeGeo, eyeMat);
            he.position.set(sx, 0.55, 0.95);
            dragon.add(he);
        }
    }
    if (kind === 3) {
        const crown = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.72, 0.7, 8),
            new THREE.MeshPhongMaterial({
                color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.8, shininess: 140, specular: 0xffe8a3
            })
        );
        crown.position.set(0, 1.4, 0);
        crown.castShadow = true;
        dragon.add(crown);
    }

    dragon.userData.kind = kind;
    dragon.userData.wingL = leftWing;
    dragon.userData.wingR = rightWing;
    dragon.userData.maw = maw;
}

function clearDynamic() {
    for (const b of beams) scene.remove(b.mesh);
    for (const f of fireballs) scene.remove(f.mesh);
    for (const o of powerOrbs) { scene.remove(o.mesh); o.mesh.material.dispose(); }
    for (const p of particles) { scene.remove(p.mesh); p.mesh.material.dispose(); }
    beams = []; fireballs = []; powerOrbs = []; particles = [];
    clearLavaHazards();
}

function fireBeam() {
    if (!gameActive || fireCooldown > 0) return;
    fireCooldown = tripleTimer > 0 ? 0.18 : 0.22;
    const dmg = tripleTimer > 0 ? 5 : 4;
    const mat = tripleTimer > 0 ? megaBeamMat : beamMat;
    const origins = formation === 'wide'
        ? [playerX + (blueCat ? blueCat.position.x : -1.15), playerX + (greenCat ? greenCat.position.x : 1.15)]
        : [playerX];
    const spread = tripleTimer > 0 ? [-0.22, 0, 0.22] : [0];
    for (const ox of origins) {
        for (const ang of spread) {
            const mesh = new THREE.Mesh(beamGeo, mat);
            mesh.position.set(ox, PLAYER_Y + 0.15, PLAYER_Z - 0.6);
            scene.add(mesh);
            beams.push({
                mesh: mesh,
                vx: Math.sin(ang) * 10,
                vz: -22,
                dmg: dmg
            });
        }
    }
    playSfx('shoot');
}
window.fireBeam = fireBeam;

function spawnFireball(vx, vz, px, mini) {
    const ball = new THREE.Mesh(mini ? miniFireGeo : fireballGeo, mini ? miniFireMat : fireballMat);
    const x = px !== undefined ? px : dragon.position.x;
    ball.position.set(x, DRAGON_Y - 0.4, dragon.position.z + 1.2);
    scene.add(ball);
    // Soft aim: only partial tracking so dodging is readable
    fireballs.push({ mesh: ball, vx: vx * 0.55, vz: vz, mini: !!mini });
}

function spawnPowerOrb() {
    const roll = Math.random();
    let kind = 'triple', color = 0x38bdf8;
    if (roll < 0.34) { kind = 'shield'; color = 0x34d399; }
    else if (roll < 0.66) { kind = 'mega'; color = 0xfacc15; }
    const mesh = new THREE.Mesh(orbGeo, new THREE.MeshPhongMaterial({ color: color, emissive: color, shininess: 110 }));
    mesh.position.set((Math.random() - 0.5) * 6.4, 1.6, -2 + Math.random() * 4);
    scene.add(mesh);
    powerOrbs.push({ mesh: mesh, kind: kind, color: color });
}

function spawnBurst(pos, color, count) {
    for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 1 }));
        m.position.copy(pos);
        scene.add(m);
        particles.push({
            mesh: m,
            vx: (Math.random() - 0.5) * 6.5,
            vy: (Math.random() - 0.5) * 6.5,
            vz: (Math.random() - 0.5) * 6.5,
            life: 0.42
        });
    }
}
window.spawnBurst = spawnBurst;

function hideBreathVisuals() {
    breathTelegraph.visible = false;
    breathBeam.visible = false;
    if (breathTelegraph2) breathTelegraph2.visible = false;
    if (breathBeam2) breathBeam2.visible = false;
    breathX2 = null;
}

function syncDragonHealth() {
    const track = document.getElementById('dragon-hp-container');
    if (!track) return;
    let value = document.getElementById('dragon-health-value');
    if (!value) {
        value = document.createElement('span');
        value.id = 'dragon-health-value';
        track.style.position = 'relative';
        Object.assign(value.style, {
            position: 'absolute', inset: '0', textAlign: 'center',
            font: '700 11px/15px system-ui', color: '#fff', textShadow: '0 1px 2px #000'
        });
        track.appendChild(value);
    }
    const pct = Math.max(0, Math.min(100, Math.round((dragonHP / dragonMaxHP) * 100)));
    dragonHPBar.style.width = pct + '%';
    value.textContent = pct + '%';
    if (pct <= 32) dragonHPBar.style.background = 'linear-gradient(90deg,#f97316,#facc15)';
    else if (pct <= 65) dragonHPBar.style.background = 'linear-gradient(90deg,#ef4444,#f97316)';
    else dragonHPBar.style.background = 'linear-gradient(90deg,#dc2626,#ef4444)';
}

function updateHUD() {
    const kind = bossKind();
    bossNameSpan.textContent = BOSS_NAMES[kind - 1];
    tierSpan.textContent = String(tier);
    heartsSpan.textContent = hearts > 0 ? '❤️'.repeat(hearts) : '💔';
    scoreSpan.textContent = String(score);
    bestSpan.textContent = String(bestScore);
    if (bestTierSpan) bestTierSpan.textContent = String(bestTier);
    if (formationSpan) formationSpan.textContent = formation === 'wide' ? 'WIDE' : 'TIGHT';
    if (zoneSpan) zoneSpan.textContent = ZONES[currentZone].name;
    syncDragonHealth();
}
window.updateHUD = updateHUD;

function startGame() {
    syncFireHeld(false);
    pauseScreen.classList.add('hidden');
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    clock.getDelta();
    gameActive = true;
    dragonShell?.update("start");
}
window.startGame = startGame;

function pauseGame() {
    syncFireHeld(false);
    leftHeld = false;
    rightHeld = false;
    moveDir = 0;
    window.moveDir = 0;
    if (!gameActive) return;
    gameActive = false;
    pauseScreen.classList.remove('hidden');
    dragonShell?.update("pause");
}
window.pauseGame = pauseGame;

function resumeGame() {
    if (pauseScreen.classList.contains('hidden')) return;
    clock.getDelta();
    pauseScreen.classList.add('hidden');
    gameActive = true;
    dragonShell?.update("resume");
}
window.resumeGame = resumeGame;

function resetRun(newTier, keepScore) {
    clearDynamic();
    hideBreathVisuals();
    tier = newTier || 1;
    score = keepScore || 0;
    dragonMaxHP = 120 + (tier - 1) * 55;
    dragonHP = dragonMaxHP;
    hearts = 3;
    battleTime = 0;
    spawnTimer = 0.9;
    orbTimer = 6.0;
    fireCooldown = 0;
    tripleTimer = 0;
    invulnTimer = 0;
    flashTimer = 0;
    shakeTime = 0;
    breathPhase = 'idle';
    breathTimer = 5.2;
    specialTimer = 4.0;
    lavaSpawnTimer = 2.4;
    zoneAnnounceTimer = 0;
    leftHeld = false;
    rightHeld = false;
    moveDir = 0;
    window.moveDir = 0;
    playerX = 0;
    camX = 0;
    player.position.set(0, PLAYER_Y, PLAYER_Z);
    if (playerBeacon) playerBeacon.position.set(0, FLOOR_Y + 0.08, PLAYER_Z);
    if (playerShield) playerShield.visible = false;
    if (typeof window.__rdCloseToolsDrawer === 'function') window.__rdCloseToolsDrawer();
    updateCamera(0, true);
    dragon.position.set(0, DRAGON_Y, DRAGON_Z);
    restyleDragon(bossKind());
    applyFormationVisual();
    // Higher tiers start deeper in the volcano
    const startZone = Math.min(3, Math.floor((tier - 1) / 2));
    applyZone(startZone, true);
    const kind = bossKind();
    feedEl.textContent = 'Tier ' + tier + ': ' + BOSS_NAMES[kind - 1] + ' · ' + ZONES[currentZone].name + ' — ' + BOSS_HINTS[kind - 1];
    updateHUD();
    startGame();
}
window.resetRun = resetRun;

function endBattle(won) {
    gameActive = false;
    syncFireHeld(false);
    hideBreathVisuals();
    const previousBest = bestScore;
    saveBest();
    const kind = bossKind();
    if (won) {
        endTitle.textContent = BOSS_NAMES[kind - 1] + ' Defeated!';
        endDesc.textContent = 'Tier ' + tier + ' cleared! Best Tier: ' + bestTier + '. Ready for the next boss.';
        nextTierBtn.classList.remove('hidden');
        playSfx('win');
    } else {
        endTitle.textContent = 'Defeated';
        endDesc.textContent = 'Reached Boss Tier ' + tier + ' · Best Score: ' + bestScore + ' · Best Tier: ' + bestTier;
        nextTierBtn.classList.add('hidden');
        playSfx('damage');
    }
    finalScoreSpan.textContent = String(score);
    finalTierSpan.textContent = String(tier);
    if (finalBestTierSpan) finalBestTierSpan.textContent = String(bestTier);
    dragonShareStatus.textContent = '';
    dragonCard = {
        title: 'The Revenue Dragon',
        result: score.toLocaleString() + ' points',
        detail: 'Boss tier ' + tier + (won ? ' cleared' : ' reached'),
        url: 'https://games.givegigs.com/ggg/info/the-revenue-dragon',
        filename: 'revenue-dragon-score.png',
        accent: '#ffc66e'
    };
    dragonImage = null;
    const preparing = dragonCard;
    window.GGGResultShare.createCard(preparing).then((image) => {
        if (dragonCard === preparing) dragonImage = image;
    }).catch(() => {});
    gameOverScreen.classList.remove('hidden');
    dragonShell?.finished({ score, won, keepNative: won, legacyBest: previousBest,
        detail: 'Boss tier ' + tier });
    dragonShell?.update();
}
window.endBattle = endBattle;

let dragonCard = null;
let dragonImage = null;
const dragonShareStatus = document.getElementById('dragon-share-status');
document.getElementById('dragon-share-score').addEventListener('click', async () => {
    if (!dragonCard) return;
    const card = dragonCard;
    try {
        const status = await window.GGGResultShare.share(card, dragonImage);
        if (dragonCard === card) dragonShareStatus.textContent = status;
    } catch {
        if (dragonCard === card) dragonShareStatus.textContent = card.detail + ' · ' + card.url;
    }
});

function syncKeyMoveDir() {
    if (leftHeld && !rightHeld) moveDir = -1;
    else if (rightHeld && !leftHeld) moveDir = 1;
    else moveDir = 0;
    window.moveDir = moveDir;
}

function onKeyDown(e) {
    if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
    if (e.repeat && ['Escape', 'KeyP', 'ShiftLeft', 'ShiftRight', 'Tab'].includes(e.code)) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { leftHeld = true; syncKeyMoveDir(); }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { rightHeld = true; syncKeyMoveDir(); }
    else if (e.code === 'Space') { syncFireHeld(gameActive); fireBeam(); }
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Tab') toggleFormation();
    else if (e.code === 'KeyP' || e.code === 'Escape') {
        const drawer = document.getElementById('dragon-tools-drawer');
        if (e.code === 'Escape' && drawer && !drawer.classList.contains('hidden')) {
            if (typeof window.__rdCloseToolsDrawer === 'function') window.__rdCloseToolsDrawer();
            return;
        }
        if (gameActive) pauseGame();
        else if (!pauseScreen.classList.contains('hidden')) resumeGame();
    }
}

function onKeyUp(e) {
    if (e.code === 'Space') syncFireHeld(false);
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { leftHeld = false; syncKeyMoveDir(); }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { rightHeld = false; syncKeyMoveDir(); }
}

function getCameraRig(aspect) {
    const safeAspect = Math.max(0.42, Math.min(2.4, aspect || 1.333));
    const portraitT = Math.max(0, Math.min(1, (1.15 - safeAspect) / (1.15 - 0.50)));
    const extraNarrow = Math.max(0, Math.min(1, (0.56 - safeAspect) / 0.14));
    return {
        aspect: safeAspect,
        portraitT: portraitT,
        fov: 58 + portraitT * 20,
        camZ: 14.2 + portraitT * 3.4,
        camY: 3.6 + portraitT * 1.0,
        lookY: 0.65 - portraitT * 0.50,
        followCam: 0.28 + portraitT * 0.32 + extraNarrow * 0.08,
        followLook: 0.22 + portraitT * 0.26 + extraNarrow * 0.06
    };
}

function getEffectiveLaneHalf() {
    const aspect = (camera && camera.aspect) ? camera.aspect : 1.333;
    const rig = getCameraRig(aspect);
    const lx = 0;
    const ly = rig.lookY - rig.camY;
    const lz = -5 - rig.camZ;
    const len = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1;
    const px = 0;
    const py = PLAYER_Y - rig.camY;
    const pz = PLAYER_Z - rig.camZ;
    const zCam = Math.max(3, (px * lx + py * ly + pz * lz) / len);
    const halfFovRad = THREE.MathUtils.degToRad(rig.fov * 0.5);
    const visibleHalfW = zCam * Math.tan(halfFovRad) * rig.aspect;
    const gap = formation === 'wide' ? 1.15 : 0.42;
    const scale = (player && player.scale) ? player.scale.x : 1.05;
    const shipHalfSpan = (gap + 1.05) * scale;
    const maxRelX = Math.max(0.45, visibleHalfW * 0.88 - shipHalfSpan);
    const maxFrustumX = maxRelX / Math.max(0.25, 1 - rig.followCam);
    const baseHalf = formation === 'wide' ? LANE_HALF_WIDE : LANE_HALF;
    return Math.min(baseHalf, maxFrustumX);
}

function updateCamera(dt, snap) {
    if (!camera) return;
    const rig = getCameraRig(camera.aspect);
    const targetCamX = playerX * rig.followCam;
    if (snap) {
        camX = targetCamX;
    } else {
        camX += (targetCamX - camX) * Math.min(1, (dt || 0.016) * 22);
    }
    let sx = 0, sy = 0;
    if (shakeTime > 0 && !window.__rdReducedMotion) {
        sx = (Math.random() - 0.5) * 0.25;
        sy = (Math.random() - 0.5) * 0.2;
    }
    camera.position.set(camX + sx, rig.camY + sy, rig.camZ);
    camera.lookAt(playerX * rig.followLook, rig.lookY, -5);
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
    const rig = getCameraRig(aspect);
    if (camera.aspect !== aspect || camera.fov !== rig.fov) {
        camera.aspect = aspect;
        camera.fov = rig.fov;
        camera.updateProjectionMatrix();
    }
    const effHalf = getEffectiveLaneHalf();
    playerX = Math.max(-effHalf, Math.min(effHalf, playerX));
    if (player) player.position.x = playerX;
    if (playerBeacon) playerBeacon.position.x = playerX;
    updateCamera(0, true);
}
window.onWindowResize = onWindowResize;

function damagePlayer(msg) {
    if (invulnTimer > 0 || (window.frameElement?.id === "game-frame" && window.parent.GGGTestCheats?.isGodMode(window))) return;
    hearts--;
    invulnTimer = 1.55;
    shakeTime = 0.28;
    spawnBurst(player.position, 0xef4444, 14);
    playSfx('damage');
    feedEl.textContent = msg;
    updateHUD();
    if (hearts <= 0) endBattle(false);
}
window.damagePlayer = damagePlayer;

// Approach speed toward the player (positive = toward +Z / camera)
function approachSpeed(phase) {
    return 3.6 + phase * 0.35 + Math.min(tier, 6) * 0.22;
}

function spawnBossAttacks(phase, kind, az, aimVx) {
    if (kind === 1) {
        if (phase === 1) {
            spawnFireball(aimVx * 0.35, az, dragon.position.x);
        } else {
            // Wider gaps (~2.4 units) so one strafe clears a lane
            spawnFireball(aimVx * 0.2 - 0.4, az, dragon.position.x - 2.4);
            spawnFireball(aimVx * 0.2, az * 0.95, dragon.position.x);
            spawnFireball(aimVx * 0.2 + 0.4, az, dragon.position.x + 2.4);
        }
    } else if (kind === 2) {
        const heads = [dragon.position.x - 1.7, dragon.position.x, dragon.position.x + 1.7];
        if (phase === 1) {
            spawnFireball(0, az, heads[1]);
            spawnFireball(-0.6, az * 0.92, heads[0]);
            spawnFireball(0.6, az * 0.92, heads[2]);
        } else {
            for (const hx of heads) spawnFireball((playerX - hx) * 0.12, az, hx);
        }
    } else {
        // Fewer spokes, wider spacing
        const spokes = phase === 1 ? 4 : phase === 2 ? 5 : 6;
        for (let i = 0; i < spokes; i++) {
            const t = spokes === 1 ? 0 : (i / (spokes - 1)) * 2 - 1;
            spawnFireball(t * 0.5 + aimVx * 0.08, az * (0.88 + Math.abs(t) * 0.05), t * 3.1);
        }
    }
}

function tickSpecialPatterns(dt, phase, kind, az) {
    specialTimer -= dt;
    if (specialTimer > 0) return;
    if (kind === 1 && phase >= 2) {
        feedEl.textContent = '⚠ LAG SPIKE — strafe between the gaps!';
        playSfx('roar');
        // 4 shots with large gaps instead of a dense 5-pack
        for (let i = 0; i < 4; i++) {
            const offset = (i - 1.5) * 1.9;
            spawnFireball(0, az * 0.9, Math.max(-3.3, Math.min(3.3, dragon.position.x + offset)));
        }
        specialTimer = Math.max(4.2, 6.2 - tier * 0.2);
    } else if (kind === 2 && phase >= 2) {
        // Sparse silo rain — leave clear lanes
        for (let i = 0; i < 4; i++) {
            const px = -3.3 + i * 2.2;
            spawnFireball(0, az * 0.7, px, true);
        }
        feedEl.textContent = 'Hydra silo rain — weave the open lanes!';
        specialTimer = Math.max(4.5, 6.5 - tier * 0.18);
    } else if (kind === 3) {
        for (let i = 0; i < 2 + Math.min(phase, 2); i++) {
            const px = (Math.random() - 0.5) * 6.6;
            spawnFireball((Math.random() - 0.5) * 0.6, az * 0.5, px, true);
        }
        feedEl.textContent = 'Emperor drops Legacy bombs!';
        specialTimer = Math.max(3.8, 5.5 - tier * 0.18);
    } else {
        specialTimer = 4.5;
    }
}

function tickBreath(dt, phase, kind) {
    const breathEnabled = kind === 3 ? phase >= 1 : phase >= 2;
    if (!breathEnabled) return;

    breathTimer -= dt;
    if (breathPhase === 'idle' && breathTimer <= 0) {
        breathPhase = 'telegraph';
        breathTimer = 1.15;
        breathX = Math.max(-3.3, Math.min(3.3, playerX));
        if (kind === 2) {
            breathX2 = Math.max(-3.3, Math.min(3.3, playerX + (playerX >= 0 ? -2.4 : 2.4)));
        } else if (kind === 3) {
            breathX2 = null;
            const lead = (moveDir || window.moveDir || 0) * 1.0;
            breathX = Math.max(-3.3, Math.min(3.3, playerX + lead));
        } else {
            breathX2 = null;
        }
        breathTelegraph.position.x = breathX;
        breathTelegraph.visible = true;
        if (breathX2 !== null) {
            breathTelegraph2.position.x = breathX2;
            breathTelegraph2.visible = true;
        }
        playSfx('roar');
        feedEl.textContent = breathX2 !== null
            ? 'DUAL FLAME BREATH! Leave BOTH glowing lanes!'
            : 'INCOMING FLAME BREATH! Leave the glowing yellow lane!';
    } else if (breathPhase === 'telegraph') {
        const pulse = 0.28 + 0.25 * (0.5 + 0.5 * Math.sin(battleTime * 12));
        breathTelegraph.material.opacity = pulse;
        if (breathTelegraph2.visible) breathTelegraph2.material.opacity = pulse;
        if (kind === 3) {
            breathX += (playerX - breathX) * Math.min(1, dt * 1.2);
            breathTelegraph.position.x = breathX;
        }
        if (breathTimer <= 0) {
            breathPhase = 'firing';
            breathTimer = kind === 2 ? 0.55 : 0.48;
            breathTelegraph.visible = false;
            breathTelegraph2.visible = false;
            breathBeam.position.x = breathX;
            breathBeam.visible = true;
            if (breathX2 !== null) {
                breathBeam2.position.x = breathX2;
                breathBeam2.visible = true;
            }
            shakeTime = 0.22;
        }
    } else if (breathPhase === 'firing') {
        if (kind === 3) {
            breathX += Math.sin(battleTime * 2.8) * 2.2 * dt;
            breathBeam.position.x = breathX;
        }
        // Narrower breath hit so dodging is fair
        const hitMain = Math.abs(playerX - breathX) < 0.95;
        const hitAlt = breathX2 !== null && Math.abs(playerX - breathX2) < 0.95;
        if (hitMain || hitAlt) {
            damagePlayer('Scorched by Flame Breath!');
            if (!gameActive) return;
        }
        if (breathTimer <= 0) {
            breathPhase = 'idle';
            breathTimer = Math.max(3.0, (kind === 3 ? 4.2 : 5.0) - tier * 0.28);
            hideBreathVisuals();
        }
    }
}

function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);

    if (window.RDReal) window.RDReal.tick(dt);

    // Ash drift
    for (const ap of ashParticles) {
        const pos = ap.geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            let y = pos.getY(i) + dt * (0.35 + (i % 5) * 0.08);
            let z = pos.getZ(i) + dt * (gameActive ? 4.5 : 1.2);
            if (y > 10) y = 0;
            if (z > 14) z = -18;
            pos.setY(i, y);
            pos.setZ(i, z);
            pos.setX(i, pos.getX(i) + Math.sin(battleTime + i) * dt * 0.15);
        }
        pos.needsUpdate = true;
    }
    if (heatShimmer) {
        heatShimmer.material.opacity = 0.03 + 0.025 * (0.5 + 0.5 * Math.sin(battleTime * 7));
        heatShimmer.position.y = 1.15 + Math.sin(battleTime * 3.2) * 0.08;
    }

    // Scroll neon grid + gems for endless-runner motion
    gridScroll += dt * (gameActive ? 7.5 : 2.2);
    if (volcanicGrid) volcanicGrid.position.z = -6 + (gridScroll % 2.66);
    for (const g of pathGems) {
        g.mesh.position.z = g.baseZ + (gridScroll * 0.85) % 28;
        if (g.mesh.position.z > 10) g.mesh.position.z -= 28;
        g.mesh.rotation.y += dt * 1.8;
        g.mesh.position.y = FLOOR_Y + 0.45 + Math.sin(battleTime * 3 + g.phase) * 0.08;
    }

    for (const e of arenaEmbers) {
        e.phase += dt * e.speed;
        if (e.kind === 'smoke') {
            e.mesh.position.y = e.baseY + Math.sin(e.phase) * 0.35;
            e.mesh.material.opacity = 0.18 + 0.12 * (0.5 + 0.5 * Math.sin(e.phase));
        } else {
            e.mesh.position.y = e.baseY + Math.sin(e.phase) * 0.55;
            e.mesh.material.opacity = 0.3 + 0.35 * (0.5 + 0.5 * Math.sin(e.phase * 1.7));
            e.mesh.rotation.z += dt * 2;
        }
    }
    for (const ex of exhaustFlames) {
        ex.phase += dt * 14;
        const s = 0.85 + 0.35 * (0.5 + 0.5 * Math.sin(ex.phase));
        ex.mesh.scale.set(s, s * 1.3, s);
    }
    if (lavaGlowLight) {
        lavaGlowLight.intensity = (ZONES[currentZone].open ? 2.0 : 3.0) + Math.sin(battleTime * 2.4) * 0.45;
    }

    // Always scroll lava hazards a bit for ambience on title too
    if (!gameActive && lavaHazards.length) updateLavaHazards(dt);

    if (gameActive) {
        battleTime += dt;
        const kind = bossKind();

        // Zone progression through exterior → open ridge → enclosed tubes → heart
        const wantZone = zoneIndexForRun();
        if (wantZone !== currentZone) applyZone(wantZone, false);
        if (zoneAnnounceTimer > 0) zoneAnnounceTimer -= dt;

        // Lava hazards
        lavaSpawnTimer -= dt;
        if (lavaSpawnTimer <= 0) {
            spawnLavaHazard();
            if (Math.random() < 0.35) spawnLavaHazard(); // occasional double
            lavaSpawnTimer = Math.max(1.35, ZONES[currentZone].lavaRate - Math.min(tier, 5) * 0.08);
        }
        updateLavaHazards(dt);
        if (!gameActive) {
            renderer.render(scene, camera);
            return;
        }

        const effDir = moveDir || window.moveDir || 0;
        if (window.fireHeld) fireHeld = true;
        const effHalf = getEffectiveLaneHalf();
        playerX = Math.max(-effHalf, Math.min(effHalf, playerX + effDir * speed * dt));
        player.position.x = playerX;
        player.position.y = PLAYER_Y + Math.sin(battleTime * 8) * 0.04;
        player.rotation.z = -effDir * 0.18;
        player.rotation.y = effDir * 0.08;
        if (playerBeacon) {
            playerBeacon.position.x = playerX;
            const ringPulse = invulnTimer > 0 ? (0.55 + 0.45 * Math.sin(battleTime * 16)) : 0.82;
            playerBeacon.userData.ringMat.opacity = ringPulse;
            playerBeacon.userData.discMat.opacity = invulnTimer > 0 ? 0.34 : 0.18;
        }

        if (fireCooldown > 0) fireCooldown -= dt;
        if (tripleTimer > 0) tripleTimer = Math.max(0, tripleTimer - dt);
        if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
        if (flashTimer > 0) flashTimer = Math.max(0, flashTimer - dt);
        // Never hide the player during invulnerability — show a pulsing shield instead
        player.visible = true;
        if (playerShield) {
            playerShield.visible = invulnTimer > 0;
            if (invulnTimer > 0) {
                playerShield.material.opacity = 0.18 + 0.18 * (0.5 + 0.5 * Math.sin(battleTime * 18));
            }
        }
        if (fireHeld || window.fireHeld) fireBeam();

        const hpRatio = dragonHP / dragonMaxHP;
        const phase = hpRatio <= 0.32 ? 3 : hpRatio <= 0.65 ? 2 : 1;
        if (flashTimer > 0) {
            dragonCoreMat.emissive.setHex(0xffffff);
        } else if (phase === 3) {
            dragonCoreMat.emissive.setHex(kind === 3 ? 0x86198f : kind === 2 ? 0x166534 : 0x9a3412);
        } else if (phase === 2) {
            dragonCoreMat.emissive.setHex(kind === 3 ? 0x6b21a8 : kind === 2 ? 0x14532d : 0x7c2d12);
        } else {
            dragonCoreMat.emissive.setHex(kind === 3 ? 0x3b0764 : kind === 2 ? 0x052e16 : 0x7f1d1d);
        }

        const sweepSpeed = phase === 3 ? 2.2 : phase === 2 ? 1.8 : 1.35;
        dragon.position.x = Math.sin(battleTime * sweepSpeed) * (kind === 2 ? 2.5 : 3.0);
        dragon.position.y = DRAGON_Y + Math.sin(battleTime * 1.6) * 0.25;
        const flap = Math.sin(battleTime * (10 + phase * 2)) * 0.28;
        if (dragon.userData.wingL) dragon.userData.wingL.rotation.z = 0.35 + flap;
        if (dragon.userData.wingR) dragon.userData.wingR.rotation.z = -0.35 - flap;
        if (dragon.userData.maw) {
            const pulse = 0.9 + 0.25 * Math.sin(battleTime * 6);
            dragon.userData.maw.scale.set(pulse, pulse, pulse);
        }

        const az = approachSpeed(phase);
        const aimVx = Math.max(-2.2, Math.min(2.2, (playerX - dragon.position.x) * 0.35));

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
            spawnBossAttacks(phase, kind, az, aimVx);
            const baseCd = kind === 1 ? 1.25 : kind === 2 ? 1.15 : 1.05;
            spawnTimer = Math.max(0.7, baseCd - phase * 0.08 - tier * 0.03);
        }

        tickSpecialPatterns(dt, phase, kind, az);
        tickBreath(dt, phase, kind);
        if (!gameActive) {
            renderer.render(scene, camera);
            return;
        }

        orbTimer -= dt;
        if (orbTimer <= 0) {
            spawnPowerOrb();
            orbTimer = 8.5;
        }
        for (let i = powerOrbs.length - 1; i >= 0; i--) {
            const o = powerOrbs[i];
            o.mesh.position.z += 4.2 * dt;
            o.mesh.rotation.y += dt * 3;
            o.mesh.position.y = 1.4 + Math.sin(battleTime * 4 + i) * 0.2;
            const near =
                Math.abs(o.mesh.position.x - playerX) < 1.0 &&
                Math.abs(o.mesh.position.z - PLAYER_Z) < 1.2;
            if (near) {
                if (o.kind === 'triple') {
                    tripleTimer = 6.5;
                    feedEl.textContent = 'TRIPLE BEAM ACTIVATED (6.5s)!';
                } else if (o.kind === 'shield') {
                    if (hearts < 3) hearts++;
                    else score += 300;
                    invulnTimer = Math.max(invulnTimer, 1.0);
                    feedEl.textContent = 'SHIELD RESTORED! Brief invulnerability!';
                } else {
                    dragonHP = Math.max(0, dragonHP - 20);
                    score += 250;
                    flashTimer = 0.14;
                    spawnBurst(dragon.position, 0xfacc15, 14);
                    feedEl.textContent = 'MEGA SURGE! -20 Boss HP!';
                }
                playSfx('orb');
                spawnBurst(o.mesh.position, o.color, 8);
                scene.remove(o.mesh);
                o.mesh.material.dispose();
                powerOrbs.splice(i, 1);
                updateHUD();
                if (dragonHP <= 0) { score += 500 * tier; endBattle(true); return; }
                continue;
            }
            if (o.mesh.position.z > PLAYER_Z + 3) {
                scene.remove(o.mesh);
                o.mesh.material.dispose();
                powerOrbs.splice(i, 1);
            }
        }

        const dragBox = new THREE.Box3().setFromObject(dragon);
        for (let i = beams.length - 1; i >= 0; i--) {
            const b = beams[i];
            b.mesh.position.x += b.vx * dt;
            b.mesh.position.z += b.vz * dt;
            const bBox = new THREE.Box3().setFromObject(b.mesh);
            if (bBox.intersectsBox(dragBox)) {
                spawnBurst(b.mesh.position, 0x38bdf8, 5);
                scene.remove(b.mesh);
                beams.splice(i, 1);
                dragonHP -= b.dmg;
                score += 45;
                flashTimer = 0.18;
                spawnBurst(b.mesh.position, 0xfde047, 10);
                if (feedEl) feedEl.textContent = 'HIT! Dragon taking damage.';
                playSfx('hitBoss');
                saveBest();
                updateHUD();
                if (dragonHP <= 0) {
                    dragonHP = 0;
                    score += 500 * tier;
                    spawnBurst(dragon.position, 0xff6a1a, 22);
                    endBattle(true);
                    return;
                }
                continue;
            }
            if (b.mesh.position.z < DRAGON_Z - 3) {
                scene.remove(b.mesh);
                beams.splice(i, 1);
            }
        }

        // Generous fireball hit radius — visual size > hit size
        for (let i = fireballs.length - 1; i >= 0; i--) {
            const f = fireballs[i];
            f.mesh.position.x += f.vx * dt;
            f.mesh.position.z += f.vz * dt;
            f.mesh.rotation.x += dt * 4;
            const hitR = f.mini ? 0.42 : 0.55;
            const dx = f.mesh.position.x - playerX;
            const dz = f.mesh.position.z - PLAYER_Z;
            if (Math.abs(dx) < hitR && Math.abs(dz) < hitR + 0.35) {
                scene.remove(f.mesh);
                fireballs.splice(i, 1);
                damagePlayer(f.mini ? 'Hit by a Legacy bomb!' : 'Hit by Data-Silo Fireball!');
                if (!gameActive) return;
                continue;
            }
            if (f.mesh.position.z > PLAYER_Z + 4) {
                scene.remove(f.mesh);
                fireballs.splice(i, 1);
            }
        }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        const sp = particles[i];
        sp.life -= dt;
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        sp.mesh.material.opacity = Math.max(0, sp.life / 0.42);
        if (sp.life <= 0) {
            scene.remove(sp.mesh);
            sp.mesh.material.dispose();
            particles.splice(i, 1);
        }
    }

    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    updateCamera(dt, false);

    renderer.render(scene, camera);
}

function wireFormationButtons() {
    const hudFormBtn = document.getElementById('hud-form-btn');
    if (hudFormBtn && !hudFormBtn.getAttribute('data-rd-form')) {
        hudFormBtn.setAttribute('data-rd-form', '1');
        hudFormBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            toggleFormation();
        });
    }

    function wireTouchAct() {
        const oldAct = document.getElementById('madi-btn-act');
        if (!oldAct || oldAct.getAttribute('data-rd-form') === '1') return !!oldAct;
        const btn = oldAct.cloneNode(true);
        btn.setAttribute('data-rd-form', '1');
        btn.setAttribute('aria-label', 'Toggle Tight or Wide ship formation');
        btn.title = 'Toggle Tight/Wide formation';
        btn.textContent = 'FORM\n' + (formation === 'wide' ? 'WIDE' : 'TIGHT');
        btn.setAttribute('aria-pressed', formation === 'wide' ? 'true' : 'false');
        if (oldAct.parentNode) oldAct.parentNode.replaceChild(btn, oldAct);

        let lastToggleAt = 0;
        const trigger = function (e) {
            if (e) { e.preventDefault(); e.stopPropagation(); }
            const now = Date.now();
            if (now - lastToggleAt < 180) return;
            lastToggleAt = now;
            toggleFormation();
        };
        btn.addEventListener('touchstart', trigger, { passive: false });
        btn.addEventListener('click', trigger);
        return true;
    }

    if (!wireTouchAct()) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', wireTouchAct, { once: true });
        }
        setTimeout(wireTouchAct, 60);
        setTimeout(wireTouchAct, 300);
    }
}

function installSessionControls() {
    const hudActions = document.getElementById('hud-actions');
    const toolsBtn = document.getElementById('btn-tools-menu');
    const drawer = document.getElementById('dragon-tools-drawer');
    const drawerClose = document.getElementById('btn-tools-close');

    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.id = 'dragon-sound-toggle';
    muteBtn.className = 'hud-action-btn';
    muteBtn.textContent = '🔊';
    muteBtn.title = 'Toggle sound';
    muteBtn.setAttribute('aria-label', 'Toggle sound');
    muteBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        isMuted = !isMuted;
        dragonShell?.setting("muted", isMuted);
        muteBtn.textContent = isMuted ? '🔇' : '🔊';
    });

    const pause = document.createElement('button');
    pause.type = 'button';
    pause.className = 'hud-action-btn';
    pause.textContent = '⏸';
    pause.title = 'Pause game';
    pause.setAttribute('aria-label', 'Pause game');
    pause.addEventListener('click', function (e) {
        e.stopPropagation();
        if (gameActive) { pauseGame(); resumeBtn.focus({ preventScroll: true }); }
    });

    if (hudActions) {
        if (toolsBtn && toolsBtn.parentElement === hudActions) {
            hudActions.insertBefore(muteBtn, toolsBtn);
            hudActions.insertBefore(pause, toolsBtn);
        } else {
            hudActions.appendChild(muteBtn);
            hudActions.appendChild(pause);
        }
    }

    function openDrawer() {
        if (!drawer) return;
        drawer.classList.remove('hidden');
        if (toolsBtn) toolsBtn.setAttribute('aria-expanded', 'true');
    }
    function closeDrawer() {
        if (!drawer) return;
        drawer.classList.add('hidden');
        if (toolsBtn) toolsBtn.setAttribute('aria-expanded', 'false');
    }
    window.__rdCloseToolsDrawer = closeDrawer;

    if (toolsBtn && drawer) {
        toolsBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            if (drawer.classList.contains('hidden')) openDrawer();
            else closeDrawer();
        });
    }
    if (drawerClose) {
        drawerClose.addEventListener('click', function (e) {
            e.stopPropagation();
            closeDrawer();
        });
    }
    document.addEventListener('pointerdown', function (e) {
        if (!drawer || drawer.classList.contains('hidden')) return;
        if (drawer.contains(e.target) || (toolsBtn && toolsBtn.contains(e.target))) return;
        closeDrawer();
    });

    function refresh() { pause.style.display = gameActive ? 'inline-flex' : 'none'; }
    const observer = new MutationObserver(refresh);
    for (const scr of [startScreen, pauseScreen, gameOverScreen]) {
        observer.observe(scr, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    }
    refresh();
}

(function () {
    function suspend() {
        leftHeld = false; rightHeld = false;
        moveDir = 0; window.moveDir = 0; syncFireHeld(false);
        if (gameActive) { pauseGame(); resumeBtn.focus({ preventScroll: true }); }
    }
    window.addEventListener('blur', () => { if (!dragonShell) suspend(); });
    window.addEventListener('pagehide', suspend);
    document.addEventListener('visibilitychange', function () { if (document.hidden) suspend(); });
})();

if (window.frameElement?.id === "game-frame" && new URLSearchParams(location.search).get("ggTester") === "1") {
  window.parent.GGGTestCheats?.register(window, {
    heal: ["Restore hearts", () => {
      if (!(gameActive)) throw new Error("Start a run first.");
      hearts = 3;
    }],
  }, () => {
    if (gameActive) hearts = 3;
  });
}

dragonShell = window.GGGShellAdapter?.connect('the-revenue-dragon', {
    hint: 'Move sideways and fire at the dragon.',
    state: () => gameActive ? 'playing' : !pauseScreen.classList.contains('hidden') ? 'paused' : 'start',
    pause: pauseGame, resume: resumeGame, restart: () => resetRun(1, 0),
    getScore: () => score, isMuted: () => isMuted,
    mute(value) {
        isMuted = value;
        const button = document.getElementById('dragon-sound-toggle');
        if (button) button.textContent = value ? '🔇' : '🔊';
    }
});
