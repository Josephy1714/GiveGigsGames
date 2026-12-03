// The Speed Portal - High-Contrast Neon Hyperspace Tunnel Racer (v2 juice pass)
'use strict';

let scene, camera, renderer, clock;
let player, shieldMesh, warpStars, thrusterMesh, hullMesh, pointLight, tunnelWall;
let tunnelRings = [];
let guideRails = [];
let obstacles = [];
let items = [];
let particles = [];
let speedStreaks = [];
let tunnelRingMats = { a: null, b: null };
let railMat = null;

let playerAngle = -Math.PI / 2;
const tunnelRadius = 4.0;
const gravity = 22;
const jumpHoldTime = 0.43;
const maxJumpHeight = tunnelRadius - 0.5;
let jumpHeight = 0;
let jumpVelocity = 0;
let jumpHoldRemaining = 0;
let wasAirborne = false;
let waveCount = 0;
let baseSpeed = 26.0;
let boostTimer = 0;
let invulnTimer = 0;
let hasShield = true;
let ringCombo = 0;
let distance = 0;
let boosts = 0;
let spawnTimer = 0;
let shakeTime = 0;
let hitStop = 0;
let flashTimer = 0;
let flashColor = '#22d3ee';
let zoneFlash = 0;
let lastZone = 'Warmup';
let nearMissStreak = 0;
let maxNearMissStreak = 0;
let shipPulse = 0;
let fovPunch = 0;
let gameActive = false;
let isMuted = false;
let runTime = 0;

let rotateDir = 0;
window.rotateDir = 0;
let tiltEnabled = false;
let tiltGammaCenter = null;
let tiltSteer = 0;
const rotationSpeed = 4.8;
let dashCooldown = 0;
let dashTimer = 0;
let dashDir = 0;

const SAVE_KEY = 'the-speed-portal:best';
let bestDistance = readBest();

const ZONE_LOOK = {
    Warmup: {
        fog: 0x020612, bg: 0x020612, fogDensity: 0.011,
        ringA: 0x06b6d4, ringB: 0x8b5cf6, rail: 0x38bdf8, light: 0x06b6d4,
        stars: 0x67e8f9, wall: 0x07101f, tag: 'Warmup · Learn the groove'
    },
    Overclock: {
        fog: 0x0a0618, bg: 0x080414, fogDensity: 0.0125,
        ringA: 0x22d3ee, ringB: 0xd946ef, rail: 0xa78bfa, light: 0xc026d3,
        stars: 0xe879f9, wall: 0x12061f, tag: 'Overclock · Lasers online'
    },
    Hyperdrive: {
        fog: 0x140508, bg: 0x100308, fogDensity: 0.014,
        ringA: 0xfb923c, ringB: 0xef4444, rail: 0xf97316, light: 0xf97316,
        stars: 0xfdba74, wall: 0x1a0808, tag: 'Hyperdrive · Heat rising'
    },
    Singularity: {
        fog: 0x050010, bg: 0x030008, fogDensity: 0.0165,
        ringA: 0xe879f9, ringB: 0x818cf8, rail: 0xc084fc, light: 0xa855f7,
        stars: 0xf5d0fe, wall: 0x0c0418, tag: 'Singularity · Event horizon'
    }
};

const startScreen = document.getElementById('TEMPLATE-4weird-start-screen');
const pauseScreen = document.getElementById('TEMPLATE-4weird-pause-screen');
const gameOverScreen = document.getElementById('TEMPLATE-4weird-game-over-screen');
const startBtn = document.getElementById('TEMPLATE-4weird-start-btn');
const resumeBtn = document.getElementById('TEMPLATE-4weird-resume-btn');
const restartBtn = document.getElementById('TEMPLATE-4weird-restart-btn');
const playAgainBtn = document.getElementById('TEMPLATE-4weird-play-again-btn');

const zoneSpan = document.getElementById('game-zone');
const distSpan = document.getElementById('game-dist');
const boostsSpan = document.getElementById('game-boosts');
const shieldSpan = document.getElementById('game-shield');
const speedSpan = document.getElementById('game-speed');
const bestSpan = document.getElementById('game-best');
const comboSpan = document.getElementById('game-combo');
const feedEl = document.getElementById('portal-feed');
const endDesc = document.getElementById('end-desc');
const finalDistSpan = document.getElementById('final-dist-val');
const finalZoneSpan = document.getElementById('final-zone-val');
const flashEl = document.getElementById('portal-flash');
const zoneBanner = document.getElementById('zone-banner');
const altFill = document.getElementById('alt-fill');
const comboFill = document.getElementById('combo-fill');

window.gameState = { title: 'the-speed-portal', get active() { return gameActive; } };
window.game = window.gameState;

let arcGeo, spokeGeo, speedRingGeo, sparkGeo, gateGeo;
let arcMat, spokeMat, ringMat, gateMat;
const trackFeatures = {};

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
        if (kind === 'ring') {
            const step = (ringCombo % 3) || 3;
            const base = 520 + step * 90;
            osc.type = 'sine';
            osc.frequency.setValueAtTime(base, now);
            osc.frequency.exponentialRampToValueAtTime(base * 1.55, now + 0.14);
            gain.gain.setValueAtTime(0.11, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
            osc.start(now); osc.stop(now + 0.16);
        } else if (kind === 'graze') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(840, now);
            osc.frequency.exponentialRampToValueAtTime(1180, now + 0.08);
            gain.gain.setValueAtTime(0.07, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
            osc.start(now); osc.stop(now + 0.09);
        } else if (kind === 'shield') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.exponentialRampToValueAtTime(85, now + 0.24);
            gain.gain.setValueAtTime(0.13, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
            osc.start(now); osc.stop(now + 0.25);
        } else if (kind === 'crash') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(160, now);
            osc.frequency.exponentialRampToValueAtTime(45, now + 0.36);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
            osc.start(now); osc.stop(now + 0.38);
        } else if (kind === 'zone') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.exponentialRampToValueAtTime(660, now + 0.28);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
            osc.start(now); osc.stop(now + 0.32);
        } else if (kind === 'land') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(180, now);
            osc.frequency.exponentialRampToValueAtTime(90, now + 0.07);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
            osc.start(now); osc.stop(now + 0.08);
        } else if (kind === 'gate') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(140, now);
            osc.frequency.exponentialRampToValueAtTime(420, now + 0.12);
            gain.gain.setValueAtTime(0.06, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
            osc.start(now); osc.stop(now + 0.14);
        }
    } catch (_) {}
}

function readBest() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return 0;
        const d = JSON.parse(raw);
        return Number.isFinite(d?.dist) ? d.dist : (Number(raw) || 0);
    } catch (_) { return 0; }
}
function saveBest() {
    const d = Math.floor(distance);
    if (d > bestDistance) bestDistance = d;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ dist: bestDistance, boosts: boosts })); } catch (_) {}
    if (bestSpan) bestSpan.textContent = bestDistance + 'm';
}

function getZoneName(dist) {
    if (dist >= 1200) return 'Singularity';
    if (dist >= 650) return 'Hyperdrive';
    if (dist >= 250) return 'Overclock';
    return 'Warmup';
}

function triggerFlash(color, duration) {
    flashColor = color || '#22d3ee';
    flashTimer = duration || 0.18;
    if (flashEl) {
        flashEl.style.background = flashColor;
        flashEl.classList.add('is-on');
    }
}

function applyZoneLook(zoneName, hard) {
    const look = ZONE_LOOK[zoneName] || ZONE_LOOK.Warmup;
    if (scene) {
        scene.background.setHex(look.bg);
        if (scene.fog) {
            scene.fog.color.setHex(look.fog);
            scene.fog.density = look.fogDensity;
        }
    }
    if (tunnelRingMats.a) tunnelRingMats.a.color.setHex(look.ringA);
    if (tunnelRingMats.b) tunnelRingMats.b.color.setHex(look.ringB);
    if (railMat) railMat.color.setHex(look.rail);
    if (pointLight) pointLight.color.setHex(look.light);
    if (warpStars && warpStars.material) warpStars.material.color.setHex(look.stars);
    if (tunnelWall && tunnelWall.material) tunnelWall.material.color.setHex(look.wall);
    if (hard) {
        document.documentElement.style.setProperty('--portal-accent', '#' + look.ringA.toString(16).padStart(6, '0'));
    }
}

function announceZone(zoneName) {
    const look = ZONE_LOOK[zoneName] || ZONE_LOOK.Warmup;
    zoneFlash = 1.6;
    fovPunch = 12;
    triggerFlash('#' + look.ringA.toString(16).padStart(6, '0'), 0.28);
    playSfx('zone');
    if (feedEl) feedEl.textContent = 'ZONE SHIFT — ' + (look.tag || zoneName).toUpperCase();
    if (zoneBanner) {
        zoneBanner.textContent = zoneName.toUpperCase();
        zoneBanner.classList.add('is-on');
        clearTimeout(announceZone._t);
        announceZone._t = setTimeout(function () {
            zoneBanner.classList.remove('is-on');
        }, 1400);
    }
    applyZoneLook(zoneName, true);
    spawnBurst(player ? player.position.clone() : new THREE.Vector3(0, 0, 0), look.ringA, 16);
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
    scene.background = new THREE.Color(0x020612);
    scene.fog = new THREE.FogExp2(0x020612, 0.011);

    camera = new THREE.PerspectiveCamera(70, 800 / 600, 0.1, 180);
    camera.position.set(0, 0, 9.5);

    const canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    clock = new THREE.Clock();

    scene.add(new THREE.AmbientLight(0xe0f2fe, 0.55));
    pointLight = new THREE.PointLight(0x06b6d4, 2.6, 70);
    pointLight.position.set(0, 0, 6);
    scene.add(pointLight);
    const rim = new THREE.PointLight(0xa855f7, 1.1, 50);
    rim.position.set(0, 0, -8);
    scene.add(rim);

    arcGeo = new THREE.TorusGeometry(tunnelRadius, 0.36, 8, 12, Math.PI * 0.44);
    spokeGeo = new THREE.BoxGeometry(tunnelRadius * 1.9, 0.32, 0.32);
    speedRingGeo = new THREE.TorusGeometry(0.68, 0.12, 8, 18);
    sparkGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    gateGeo = new THREE.TorusGeometry(tunnelRadius * 0.55, 0.14, 8, 24);

    arcMat = new THREE.MeshPhongMaterial({ color: 0xef4444, emissive: 0x991b1b, shininess: 90 });
    spokeMat = new THREE.MeshPhongMaterial({ color: 0xf43f5e, emissive: 0x881337, shininess: 100 });
    ringMat = new THREE.MeshPhongMaterial({ color: 0x10b981, emissive: 0x065f46, shininess: 110 });
    gateMat = new THREE.MeshPhongMaterial({ color: 0xfbbf24, emissive: 0xb45309, shininess: 120 });
    const hazardStripeTex = (function () {
        const c = document.createElement('canvas');
        c.width = 64; c.height = 64;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(0, 0, 64, 64);
        ctx.fillStyle = '#fef08a';
        for (let i = -64; i < 128; i += 16) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i + 24, 0);
            ctx.lineTo(i + 8, 64);
            ctx.lineTo(i - 16, 64);
            ctx.closePath();
            ctx.fill();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 1);
        return tex;
    })();
    const stripedArcMat = new THREE.MeshPhongMaterial({
        map: hazardStripeTex, color: 0xffffff, emissive: 0x7f1d1d, shininess: 80
    });
    trackFeatures.ramp = {
        geometry: new THREE.BoxGeometry(0.18, 2.1, 6),
        material: new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
        radius: 3.65,
        halfDepth: 3
    };
    trackFeatures.bumper = {
        geometry: new THREE.BoxGeometry(0.9, 2.1, 1.8),
        material: stripedArcMat,
        radius: 3.85,
        halfDepth: 0.9
    };
    arcMat = stripedArcMat;
    trackFeatures.mine = {
        geometry: new THREE.OctahedronGeometry(0.72),
        material: new THREE.MeshBasicMaterial({ color: 0xfacc15, wireframe: true }),
        radius: 1.55,
        halfDepth: 0.72
    };

    buildTunnel();
    buildWarpStars();
    buildSpeedStreaks();
    createPlayerShip();
    applyZoneLook('Warmup', true);
    installSessionControls();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    startBtn.addEventListener('click', function () { initAudio(); resetGame(); });
    resumeBtn.addEventListener('click', resumeGame);
    restartBtn.addEventListener('click', resetGame);
    playAgainBtn.addEventListener('click', resetGame);

    const btnLeft = document.getElementById('btn-left');
    const btnRight = document.getElementById('btn-right');
    const btnJump = document.getElementById('btn-jump');
    const btnDash = document.getElementById('btn-dash');
    const btnTilt = document.getElementById('btn-tilt');
    btnJump.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btnJump.setPointerCapture(e.pointerId);
        startJump();
    });
    btnJump.addEventListener('lostpointercapture', releaseJump);
    btnJump.addEventListener('pointerup', releaseJump);
    btnJump.addEventListener('pointercancel', releaseJump);
    if (btnDash) {
        btnDash.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            tryDash(rotateDir || window.rotateDir || dashDir || 1);
        });
    }
    const wireSteerButton = function (button, direction) {
        const release = function (e) {
            if (e) e.preventDefault();
            rotateDir = 0;
            window.rotateDir = 0;
        };
        button.style.touchAction = 'none';
        button.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            rotateDir = direction;
            window.rotateDir = direction;
            try { button.setPointerCapture(e.pointerId); } catch (_) {}
        });
        button.addEventListener('pointerup', release);
        button.addEventListener('pointercancel', release);
        button.addEventListener('lostpointercapture', release);
    };
    wireSteerButton(btnLeft, -1);
    wireSteerButton(btnRight, 1);
    if (btnTilt) {
        btnTilt.addEventListener('click', async function () {
            let allowed = !!window.DeviceOrientationEvent;
            if (!tiltEnabled) {
                try {
                    const DOE = window.DeviceOrientationEvent;
                    if (DOE && typeof DOE.requestPermission === 'function') {
                        allowed = await DOE.requestPermission() === 'granted';
                    }
                } catch (_) { allowed = false; }
                if (allowed) {
                    tiltEnabled = true;
                }
            } else {
                tiltEnabled = false;
            }
            tiltGammaCenter = null;
            tiltSteer = 0;
            btnTilt.setAttribute('aria-pressed', tiltEnabled ? 'true' : 'false');
            btnTilt.textContent = tiltEnabled ? 'Tilt: On' : 'Tilt: Off';
            btnTilt.title = tiltEnabled ? 'Tilt steering enabled; keep phone level to center' : (allowed ? 'Enable tilt steering' : (!window.DeviceOrientationEvent ? 'Tilt steering is unavailable on this device' : 'Motion access was not granted'));
        });
    }
    window.addEventListener('deviceorientation', function (e) {
        if (!tiltEnabled || e.gamma == null || !Number.isFinite(e.gamma)) return;
        if (tiltGammaCenter == null) tiltGammaCenter = e.gamma;
        const delta = e.gamma - tiltGammaCenter;
        const deadZone = 4;
        const fullTurn = 26;
        const activeDelta = Math.sign(delta) * Math.max(0, Math.abs(delta) - deadZone);
        tiltSteer = Math.max(-1, Math.min(1, activeDelta / (fullTurn - deadZone)));
        if (Math.abs(tiltSteer) < 0.08) tiltSteer = 0;
    }, { passive: true });

    window.addEventListener('resize', onWindowResize);
    onWindowResize();
    updateHUD();
    animate();
}

function buildTunnel() {
    const ringGeo = new THREE.TorusGeometry(tunnelRadius + 0.15, 0.07, 8, 40);
    tunnelRingMats.a = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.78 });
    tunnelRingMats.b = new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.72 });
    for (let i = 0; i < 26; i++) {
        const ring = new THREE.Mesh(ringGeo, i % 2 === 0 ? tunnelRingMats.a : tunnelRingMats.b);
        ring.position.set(0, 0, -i * 8);
        ring.userData.spin = (i % 2 === 0 ? 1 : -1) * (0.08 + (i % 5) * 0.01);
        scene.add(ring);
        tunnelRings.push(ring);
    }

    const wallGeo = new THREE.CylinderGeometry(tunnelRadius + 0.28, tunnelRadius + 0.28, 210, 64, 1, true);
    wallGeo.rotateX(Math.PI / 2);
    tunnelWall = new THREE.Mesh(wallGeo, new THREE.MeshBasicMaterial({
        color: 0x07101f, transparent: true, opacity: 0.22, side: THREE.BackSide, depthWrite: false
    }));
    tunnelWall.position.z = -90;
    scene.add(tunnelWall);

    // Depth chevrons — repeating arrow rings that sell forward rush
    const chevronGeo = new THREE.RingGeometry(tunnelRadius * 0.92, tunnelRadius * 0.98, 32, 1, 0, Math.PI * 0.35);
    const chevronMat = new THREE.MeshBasicMaterial({
        color: 0x67e8f9, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false
    });
    for (let i = 0; i < 12; i++) {
        const chev = new THREE.Mesh(chevronGeo, chevronMat);
        chev.position.z = -i * 16 - 8;
        chev.userData.chevron = true;
        scene.add(chev);
        tunnelRings.push(chev);
    }

    const railGeo = new THREE.CylinderGeometry(0.04, 0.04, 210, 6);
    railGeo.rotateX(Math.PI / 2);
    railMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.4 });
    for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        const rail = new THREE.Mesh(railGeo, railMat);
        rail.position.set(Math.cos(ang) * (tunnelRadius + 0.2), Math.sin(ang) * (tunnelRadius + 0.2), -90);
        scene.add(rail);
        guideRails.push(rail);
    }
}

function buildWarpStars() {
    const count = 340;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const r = tunnelRadius + 1.1 + Math.random() * 9;
        const a = Math.random() * Math.PI * 2;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = Math.sin(a) * r;
        pos[i * 3 + 2] = -Math.random() * 150;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    warpStars = new THREE.Points(geo, new THREE.PointsMaterial({
        color: 0x67e8f9, size: 0.18, transparent: true, opacity: 0.85, sizeAttenuation: true
    }));
    scene.add(warpStars);
}

function buildSpeedStreaks() {
    const geo = new THREE.BoxGeometry(0.04, 0.04, 2.4);
    for (let i = 0; i < 18; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0 });
        const mesh = new THREE.Mesh(geo, mat);
        const a = Math.random() * Math.PI * 2;
        const r = 1.2 + Math.random() * 2.4;
        mesh.position.set(Math.cos(a) * r, Math.sin(a) * r, -20 - Math.random() * 40);
        scene.add(mesh);
        speedStreaks.push({ mesh, a, r, speed: 1.2 + Math.random() });
    }
}

function createPlayerShip() {
    player = new THREE.Group();
    const hullMat = new THREE.MeshPhongMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e, shininess: 120 });
    hullMesh = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.45, 7), hullMat);
    hullMesh.rotation.x = Math.PI / 2;
    player.add(hullMesh);

    const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.42, 6),
        new THREE.MeshPhongMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, shininess: 140 })
    );
    nose.rotation.x = Math.PI / 2;
    nose.position.z = -0.72;
    player.add(nose);

    const wing = new THREE.Mesh(
        new THREE.BoxGeometry(1.28, 0.07, 0.48),
        new THREE.MeshPhongMaterial({ color: 0x22d3ee, emissive: 0x083344 })
    );
    wing.position.set(0, -0.05, 0.18);
    player.add(wing);

    const wingTipL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 0.18), new THREE.MeshBasicMaterial({ color: 0xa855f7 }));
    wingTipL.position.set(-0.58, 0.1, 0.2);
    player.add(wingTipL);
    const wingTipR = wingTipL.clone();
    wingTipR.position.x = 0.58;
    player.add(wingTipR);

    thrusterMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    thrusterMesh.position.set(0, 0, 0.78);
    player.add(thrusterMesh);

    const thrusterHalo = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.35 })
    );
    thrusterHalo.position.copy(thrusterMesh.position);
    player.add(thrusterHalo);
    thrusterMesh.userData.halo = thrusterHalo;

    shieldMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.82, 18, 18),
        new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true, transparent: true, opacity: 0.48 })
    );
    player.add(shieldMesh);

    scene.add(player);
    updatePlayerPosition(0);
}

function startJump() {
    if (!gameActive || jumpHeight > 0 || jumpVelocity > 0) return;
    jumpVelocity = 5.6;
    jumpHoldRemaining = jumpHoldTime;
}

function tryDash(dir) {
    if (!gameActive || dashCooldown > 0 || !dir) return;
    dashDir = dir < 0 ? -1 : 1;
    dashTimer = 0.14;
    dashCooldown = 1.15;
    shipPulse = 1;
    invulnTimer = Math.max(invulnTimer, 0.12);
    spawnBurst(player.position, 0xa5f3fc, 5);
    triggerFlash('#67e8f9', 0.08);
    playSfx('gate');
    if (feedEl) feedEl.textContent = 'PHASE SNAP!';
}

function releaseJump() {
    jumpHoldRemaining = 0;
}

function updateJump(dt) {
    const heldTime = Math.min(dt, jumpHoldRemaining);
    jumpHeight += jumpVelocity * heldTime + 0.5 * heldTime ** 2;
    jumpVelocity += heldTime;
    jumpHoldRemaining -= heldTime;
    const fallTime = dt - heldTime;
    jumpHeight += jumpVelocity * fallTime - 0.5 * gravity * fallTime ** 2;
    jumpVelocity -= gravity * fallTime;
    if (jumpHeight >= maxJumpHeight) {
        jumpHeight = maxJumpHeight;
        jumpVelocity = Math.min(0, jumpVelocity);
        releaseJump();
    } else if (jumpHeight <= 0) {
        if (wasAirborne) {
            spawnBurst(player.position, 0x67e8f9, 6);
            playSfx('land');
        }
        jumpHeight = 0;
        jumpVelocity = 0;
        wasAirborne = false;
        releaseJump();
    } else {
        wasAirborne = true;
    }
}

function updatePlayerPosition(effDir) {
    const radius = tunnelRadius - jumpHeight;
    const x = Math.cos(playerAngle) * radius;
    const y = Math.sin(playerAngle) * radius;
    player.position.set(x, y, 0);
    player.rotation.z = playerAngle - Math.PI / 2 - effDir * 0.28;
    const pulse = 1 + shipPulse * 0.18;
    player.scale.set(pulse, pulse, pulse);
    shieldMesh.visible = hasShield;
    if (shieldMesh.material) {
        shieldMesh.material.opacity = 0.35 + 0.2 * Math.sin(runTime * 6);
        shieldMesh.rotation.y += 0.02;
    }
    if (thrusterMesh) {
        const boost = boostTimer > 0 ? 1.45 : 1;
        thrusterMesh.scale.setScalar(boost * (0.85 + 0.25 * Math.sin(runTime * 28)));
        if (thrusterMesh.userData.halo) {
            thrusterMesh.userData.halo.scale.setScalar(boost * (1.1 + 0.2 * Math.sin(runTime * 22)));
            thrusterMesh.userData.halo.material.opacity = boostTimer > 0 ? 0.55 : 0.28;
        }
        thrusterMesh.material.color.setHex(boostTimer > 0 ? 0x67e8f9 : 0xfacc15);
    }
}

function clearDynamic() {
    for (const o of obstacles) scene.remove(o.mesh);
    for (const it of items) scene.remove(it.mesh);
    for (const sp of particles) { scene.remove(sp.mesh); sp.mesh.material.dispose(); }
    obstacles = [];
    items = [];
    particles = [];
}

function spawnTrackFeature(kind, angle, z) {
    const feature = trackFeatures[kind];
    const mesh = new THREE.Mesh(feature.geometry, feature.material);
    mesh.position.set(Math.cos(angle) * feature.radius, Math.sin(angle) * feature.radius, z);
    mesh.rotation.z = angle;
    if (kind === 'ramp') mesh.rotateY(0.12);
    scene.add(mesh);
    obstacles.push({ mesh, kind, angle, halfDepth: feature.halfDepth, grazed: false });
}

function spawnWaveHazard() {
    const angle = Math.random() * Math.PI * 2;
    const zStart = -135;
    const zone = getZoneName(distance);
    const wave = waveCount++ % 10;

    // Brief breather after shield loss
    if (invulnTimer > 0.4 && Math.random() < 0.55) {
        if (Math.random() < 0.7) {
            const ringAngle = angle + Math.PI * 0.7;
            const ring = new THREE.Mesh(speedRingGeo, ringMat);
            ring.position.set(Math.cos(ringAngle) * tunnelRadius, Math.sin(ringAngle) * tunnelRadius, zStart + 10);
            scene.add(ring);
            items.push({ mesh: ring, angle: ringAngle });
        }
        return;
    }

    if (wave === 0) {
        spawnTrackFeature('ramp', angle, zStart + 11);
        spawnTrackFeature('bumper', angle, zStart);
    } else if (wave === 3 && distance >= 180) {
        // Dive gate — must leave the wall
        const mesh = new THREE.Mesh(gateGeo, gateMat.clone());
        mesh.position.set(0, 0, zStart);
        mesh.rotation.z = angle;
        scene.add(mesh);
        obstacles.push({
            mesh: mesh, kind: 'gate', angle: angle, halfDepth: 0.55, grazed: false,
            needHeight: 1.15
        });
        if (feedEl && Math.random() < 0.4) feedEl.textContent = 'DIVE GATE ahead — hold Space!';
    } else if (wave === 5) {
        spawnTrackFeature('bumper', angle, zStart);
        spawnTrackFeature('mine', angle + Math.PI / 3, zStart);
        if (distance >= 400 && Math.random() < 0.45) {
            spawnTrackFeature('mine', angle - Math.PI / 3, zStart - 6);
        }
    } else if ((zone === 'Hyperdrive' || zone === 'Singularity' || distance >= 250) && Math.random() < 0.28) {
        const twin = zone === 'Singularity' && Math.random() < 0.45;
        const count = twin ? 2 : 1;
        for (let k = 0; k < count; k++) {
            const mesh = new THREE.Mesh(spokeGeo, spokeMat.clone());
            mesh.position.set(0, 0, zStart - k * 4);
            const a = angle + k * (Math.PI / 2);
            mesh.rotation.z = a;
            scene.add(mesh);
            obstacles.push({
                mesh: mesh,
                kind: 'spoke',
                angle: a,
                rotSpeed: (k === 0 ? 1 : -1) * (1.05 + Math.random() * 0.45),
                grazed: false
            });
        }
    } else if (distance >= 320 && Math.random() < 0.32) {
        // Sliding arc
        const mesh = new THREE.Mesh(arcGeo, arcMat.clone());
        mesh.position.set(0, 0, zStart);
        mesh.rotation.z = angle - Math.PI * 0.22;
        scene.add(mesh);
        obstacles.push({
            mesh: mesh,
            kind: 'arc',
            angle: angle,
            rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.7),
            grazed: false
        });
    } else {
        const twin = distance >= 250 && Math.random() < 0.38;
        const count = twin ? 2 : 1;
        for (let k = 0; k < count; k++) {
            const a = angle + k * Math.PI;
            const mesh = new THREE.Mesh(arcGeo, arcMat.clone());
            mesh.position.set(0, 0, zStart);
            mesh.rotation.z = a - Math.PI * 0.22;
            scene.add(mesh);
            obstacles.push({
                mesh: mesh,
                kind: 'arc',
                angle: a,
                rotSpeed: 0,
                grazed: false
            });
        }
    }

    if (Math.random() < 0.68) {
        const ringAngle = angle + Math.PI * (0.7 + Math.random() * 0.4);
        const ring = new THREE.Mesh(speedRingGeo, ringMat);
        ring.position.set(Math.cos(ringAngle) * tunnelRadius, Math.sin(ringAngle) * tunnelRadius, zStart + 18);
        scene.add(ring);
        items.push({ mesh: ring, angle: ringAngle });
        if (distance >= 500 && Math.random() < 0.35) {
            const ring2 = new THREE.Mesh(speedRingGeo, ringMat);
            const a2 = ringAngle + Math.PI * 0.55;
            ring2.position.set(Math.cos(a2) * tunnelRadius, Math.sin(a2) * tunnelRadius, zStart + 28);
            scene.add(ring2);
            items.push({ mesh: ring2, angle: a2 });
        }
    }
}

function spawnBurst(pos, color, count) {
    const n = Math.max(1, count | 0);
    for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 1 }));
        m.position.copy(pos);
        scene.add(m);
        particles.push({
            mesh: m,
            vx: (Math.random() - 0.5) * 9,
            vy: (Math.random() - 0.5) * 9,
            vz: (Math.random() - 0.5) * 9,
            life: 0.38 + Math.random() * 0.22,
            maxLife: 0.5
        });
    }
}

function spawnThrusterSpark() {
    if (!player || particles.length > 70) return;
    const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({
        color: boostTimer > 0 ? 0x67e8f9 : 0xfbbf24, transparent: true, opacity: 0.85
    }));
    const aft = new THREE.Vector3(
        (Math.random() - 0.5) * 0.12,
        (Math.random() - 0.5) * 0.12,
        0.9
    );
    player.localToWorld(aft);
    m.position.copy(aft);
    m.scale.setScalar(boostTimer > 0 ? 0.45 : 0.28);
    scene.add(m);
    const outward = player.position.clone().normalize().multiplyScalar(0.4);
    particles.push({
        mesh: m,
        vx: outward.x + (Math.random() - 0.5) * 0.6,
        vy: outward.y + (Math.random() - 0.5) * 0.6,
        vz: 6 + Math.random() * 4,
        life: boostTimer > 0 ? 0.22 : 0.12,
        maxLife: boostTimer > 0 ? 0.22 : 0.12
    });
}

function angularDist(a, b) {
    let d = Math.abs((a - b) % (Math.PI * 2));
    if (d > Math.PI) d = Math.PI * 2 - d;
    return d;
}

function updateHUD() {
    const zone = getZoneName(distance);
    const curSpeed = Math.round(baseSpeed + (boostTimer > 0 ? 18 : 0));
    if (zoneSpan) zoneSpan.textContent = zone;
    if (distSpan) distSpan.textContent = Math.floor(distance) + 'm';
    if (boostsSpan) boostsSpan.textContent = String(boosts);
    if (shieldSpan) shieldSpan.textContent = hasShield ? '🛡️ ON' : 'OFF (' + (ringCombo % 3) + '/3)';
    if (speedSpan) speedSpan.textContent = String(curSpeed);
    if (bestSpan) bestSpan.textContent = bestDistance + 'm';
    if (comboSpan) comboSpan.textContent = String(nearMissStreak);
    if (altFill) altFill.style.width = Math.min(100, (jumpHeight / maxJumpHeight) * 100) + '%';
    if (comboFill) comboFill.style.width = Math.min(100, (nearMissStreak / 6) * 100) + '%';
    const frame = document.querySelector('.TEMPLATE-4weird-game-frame');
    if (frame) frame.dataset.zone = zone.toLowerCase();
}

function startGame() {
    pauseScreen.classList.add('hidden');
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    clock.getDelta();
    gameActive = true;
}

function pauseGame() {
    if (!gameActive) return;
    gameActive = false;
    releaseJump();
    pauseScreen.classList.remove('hidden');
}

function resumeGame() {
    if (pauseScreen.classList.contains('hidden')) return;
    clock.getDelta();
    pauseScreen.classList.add('hidden');
    gameActive = true;
}

function resetGame() {
    clearDynamic();
    playerAngle = -Math.PI / 2;
    jumpHeight = 0;
    jumpVelocity = 0;
    wasAirborne = false;
    releaseJump();
    waveCount = 0;
    rotateDir = 0;
    window.rotateDir = 0;
    distance = 0;
    boosts = 0;
    ringCombo = 0;
    nearMissStreak = 0;
    maxNearMissStreak = 0;
    baseSpeed = 26.0;
    boostTimer = 0;
    invulnTimer = 0;
    hasShield = true;
    spawnTimer = 0.25;
    shakeTime = 0;
    hitStop = 0;
    flashTimer = 0;
    zoneFlash = 0;
    fovPunch = 0;
    dashCooldown = 0;
    dashTimer = 0;
    dashDir = 0;
    shipPulse = 0;
    runTime = 0;
    lastZone = 'Warmup';
    camera.fov = 70;
    camera.updateProjectionMatrix();
    applyZoneLook('Warmup', true);
    updatePlayerPosition(0);
    if (feedEl) feedEl.textContent = 'Tap Space to hop · Hold to dive · Ride cyan ramps to launch';
    if (flashEl) flashEl.classList.remove('is-on');
    if (zoneBanner) zoneBanner.classList.remove('is-on');
    updateHUD();
    startGame();
}

function endGame() {
    gameActive = false;
    saveBest();
    hitStop = 0.2;
    shakeTime = 0.45;
    triggerFlash('#ef4444', 0.35);
    const zone = getZoneName(distance);
    if (endDesc) {
        endDesc.textContent = 'Reached ' + zone + ' · Rings ' + boosts +
            ' · Near-miss streak ×' + maxNearMissStreak +
            ' · Best ' + bestDistance + 'm';
    }
    if (finalDistSpan) finalDistSpan.textContent = Math.floor(distance) + 'm';
    if (finalZoneSpan) finalZoneSpan.textContent = zone;
    gameOverScreen.classList.remove('hidden');
    playSfx('crash');
}

function onKeyDown(e) {
    if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
    if (e.repeat && ['Escape', 'KeyP'].includes(e.code)) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.code === 'Space') {
        if (!e.repeat) startJump();
    } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') rotateDir = -1;
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') rotateDir = 1;
    else if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyQ' || e.code === 'KeyE') && !e.repeat) {
        const dir = e.code === 'KeyQ' ? -1 : e.code === 'KeyE' ? 1 : (rotateDir || window.rotateDir || dashDir || 1);
        tryDash(dir);
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameActive) pauseGame();
        else if (!pauseScreen.classList.contains('hidden')) resumeGame();
    }
}

function onKeyUp(e) {
    if (e.code === 'Space') releaseJump();
    if ((e.code === 'ArrowLeft' || e.code === 'KeyA') && rotateDir === -1) rotateDir = 0;
    if ((e.code === 'ArrowRight' || e.code === 'KeyD') && rotateDir === 1) rotateDir = 0;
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

function telegraphObstacle(obs, t) {
    const z = obs.mesh.position.z;
    if (z > -55 && z < -4) {
        const pulse = 1 + 0.12 * Math.sin(t * 22);
        obs.mesh.scale.set(pulse, pulse, 1);
        if (obs.mesh.material && obs.mesh.material.emissive) {
            const base = obs.kind === 'gate' ? 0.55 : 0.35;
            const e = base + 0.45 * (0.5 + 0.5 * Math.sin(t * 18));
            obs.mesh.material.emissiveIntensity = e;
        }
    } else {
        obs.mesh.scale.set(1, 1, 1);
    }
}

function animate() {
    requestAnimationFrame(animate);
    let dt = Math.min(clock.getDelta(), 0.05);
    runTime += dt;

    if (hitStop > 0) {
        hitStop = Math.max(0, hitStop - dt);
        dt *= 0.08;
    }

    if (flashTimer > 0) {
        flashTimer = Math.max(0, flashTimer - dt);
        if (flashEl) {
            flashEl.style.opacity = String(Math.min(0.55, flashTimer * 2.2));
            if (flashTimer <= 0) flashEl.classList.remove('is-on');
        }
    }

    if (shipPulse > 0) shipPulse = Math.max(0, shipPulse - dt * 3.2);
    if (fovPunch > 0) fovPunch = Math.max(0, fovPunch - dt * 18);
    if (zoneFlash > 0) zoneFlash = Math.max(0, zoneFlash - dt);

    // Ambient tunnel motion even on menus
    tunnelRings.forEach(function (ring) {
        if (ring.userData.spin) ring.rotation.z += ring.userData.spin * dt;
    });

    if (gameActive) {
        const zone = getZoneName(distance);
        if (zone !== lastZone) {
            lastZone = zone;
            announceZone(zone);
        }

        if (dashCooldown > 0) dashCooldown = Math.max(0, dashCooldown - dt);
        let effDir = rotateDir || window.rotateDir || tiltSteer;
        if (dashTimer > 0) {
            dashTimer = Math.max(0, dashTimer - dt);
            playerAngle += dashDir * 14 * dt;
            effDir = dashDir;
        } else {
            playerAngle += effDir * rotationSpeed * dt;
        }
        updateJump(dt);
        updatePlayerPosition(effDir);

        if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);
        if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
        player.visible = invulnTimer <= 0 || Math.floor(invulnTimer * 16) % 2 === 0;

        baseSpeed = Math.min(72, 26 + distance * 0.026);
        const effSpeed = baseSpeed + (boostTimer > 0 ? 18 : 0);

        const targetFov = (boostTimer > 0 ? 84 : 70) + fovPunch + (zone === 'Singularity' ? 3 : 0);
        if (Math.abs(camera.fov - targetFov) > 0.15) {
            camera.fov += (targetFov - camera.fov) * 0.16;
            camera.updateProjectionMatrix();
        }

        tunnelRings.forEach(function (ring) {
            ring.position.z += effSpeed * dt;
            if (ring.userData.chevron) {
                if (ring.position.z > 10) ring.position.z -= 192;
                ring.rotation.z += dt * 0.35;
                if (ring.material && ring.material !== tunnelRingMats.a && ring.material !== tunnelRingMats.b) {
                    ring.material.opacity = (boostTimer > 0 ? 0.45 : 0.22) + 0.1 * Math.sin(runTime * 5 + ring.position.z * 0.08);
                }
                return;
            }
            if (ring.position.z > 10) ring.position.z -= 208;
            const op = 0.55 + 0.25 * Math.sin(runTime * 2 + ring.position.z * 0.05);
            if (ring.material) ring.material.opacity = Math.min(0.9, op + (boostTimer > 0 ? 0.12 : 0));
        });
        if (warpStars) {
            const arr = warpStars.geometry.attributes.position.array;
            const starMul = 1.35 + (boostTimer > 0 ? 0.55 : 0);
            for (let i = 2; i < arr.length; i += 3) {
                arr[i] += effSpeed * starMul * dt;
                if (arr[i] > 10) arr[i] -= 150;
            }
            warpStars.geometry.attributes.position.needsUpdate = true;
            warpStars.material.opacity = boostTimer > 0 ? 1 : 0.8;
        }

        // Speed streaks during boost / late zones
        const streakVis = boostTimer > 0 || distance > 400;
        for (const s of speedStreaks) {
            s.mesh.position.z += effSpeed * s.speed * dt * 1.6;
            if (s.mesh.position.z > 12) {
                s.a = Math.random() * Math.PI * 2;
                s.r = 1.1 + Math.random() * 2.6;
                s.mesh.position.set(Math.cos(s.a) * s.r, Math.sin(s.a) * s.r, -35 - Math.random() * 50);
            }
            s.mesh.material.opacity = streakVis ? 0.35 + 0.35 * Math.random() : 0;
        }

        if (Math.random() < (boostTimer > 0 ? 0.48 : 0.12)) spawnThrusterSpark();

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
            spawnWaveHazard();
            const zoneTighten = zone === 'Singularity' ? 0.08 : zone === 'Hyperdrive' ? 0.04 : 0;
            spawnTimer = Math.max(0.38, 1.08 - distance * 0.00048 - zoneTighten);
            if (invulnTimer > 0.5) spawnTimer = Math.max(spawnTimer, 1.15);
        }

        for (let i = obstacles.length - 1; i >= 0; i--) {
            const obs = obstacles[i];
            const previousZ = obs.mesh.position.z;
            obs.mesh.position.z += effSpeed * dt;
            if (obs.rotSpeed) {
                obs.angle += obs.rotSpeed * dt;
                if (obs.kind === 'spoke' || obs.kind === 'gate') obs.mesh.rotation.z = obs.angle;
                else obs.mesh.rotation.z = obs.angle - Math.PI * 0.22;
            }
            telegraphObstacle(obs, runTime);

            const depth = obs.halfDepth ?? 0.9;
            if (previousZ < depth && obs.mesh.position.z >= -depth) {
                const diff = angularDist(obs.angle, playerAngle);
                if (obs.kind === 'ramp') {
                    if (obs.mesh.position.z >= 0 && !obs.launched && jumpHeight < 0.15 && diff < 0.29) {
                        obs.launched = true;
                        jumpVelocity = 11.8;
                        releaseJump();
                        shipPulse = 1;
                        spawnBurst(player.position, 0x22d3ee, 12);
                        triggerFlash('#22d3ee', 0.12);
                        feedEl.textContent = 'RAMP LAUNCH!';
                    }
                    continue;
                }
                let hit;
                let nearMiss = false;
                switch (obs.kind) {
                    case 'spoke': {
                        const radius = tunnelRadius - jumpHeight;
                        const spokeDistance = radius * Math.abs(Math.sin(diff));
                        hit = spokeDistance < 0.35 + radius * 0.125;
                        nearMiss = Math.min(diff, Math.PI - diff) < 0.82;
                        break;
                    }
                    case 'mine':
                        hit = Math.hypot(player.position.x - obs.mesh.position.x,
                            player.position.y - obs.mesh.position.y) < 0.9;
                        nearMiss = !hit && Math.hypot(player.position.x - obs.mesh.position.x,
                            player.position.y - obs.mesh.position.y) < 1.45;
                        break;
                    case 'bumper':
                        hit = diff < 0.31 && jumpHeight < 0.57;
                        nearMiss = !hit && diff < 0.72 && jumpHeight < 0.95;
                        break;
                    case 'gate': {
                        const need = obs.needHeight || 1.15;
                        hit = jumpHeight < need;
                        nearMiss = !hit && jumpHeight < need + 0.45;
                        if (!hit && jumpHeight >= need && !obs.cleared) {
                            obs.cleared = true;
                            distance += 40;
                            nearMissStreak++;
                            maxNearMissStreak = Math.max(maxNearMissStreak, nearMissStreak);
                            playSfx('gate');
                            spawnBurst(player.position, 0xfbbf24, 10);
                            feedEl.textContent = 'GATE THREAD! +40m';
                        }
                        break;
                    }
                    default:
                        hit = diff < 0.44 && jumpHeight < 0.57;
                        nearMiss = diff < 0.82 && jumpHeight < 0.95;
                }
                if (hit && invulnTimer <= 0 && !(window.frameElement?.id === "game-frame" && window.parent.GGGTestCheats?.isGodMode(window))) {
                    nearMissStreak = 0;
                    if (hasShield) {
                        hasShield = false;
                        ringCombo = 0;
                        invulnTimer = 1.35;
                        shakeTime = 0.32;
                        hitStop = 0.1;
                        spawnBurst(player.position, 0x34d399, 18);
                        triggerFlash('#34d399', 0.2);
                        playSfx('shield');
                        feedEl.textContent = 'SHIELD SHATTERED! Thread 3 emerald rings to recharge!';
                        spawnTimer = Math.max(spawnTimer, 1.35);
                    } else {
                        spawnBurst(player.position, 0xef4444, 22);
                        scene.remove(obs.mesh);
                        obstacles.splice(i, 1);
                        endGame();
                        return;
                    }
                } else if (!hit && nearMiss && !obs.grazed && obs.kind !== 'gate') {
                    obs.grazed = true;
                    nearMissStreak++;
                    maxNearMissStreak = Math.max(maxNearMissStreak, nearMissStreak);
                    const bonus = Math.min(70, 25 + (nearMissStreak - 1) * 12);
                    distance += bonus;
                    playSfx('graze');
                    spawnBurst(player.position, 0x38bdf8, 6 + Math.min(6, nearMissStreak));
                    triggerFlash('#38bdf8', 0.08);
                    shipPulse = Math.min(1, 0.35 + nearMissStreak * 0.08);
                    feedEl.textContent = 'NEAR MISS! +' + bonus + 'm' +
                        (nearMissStreak > 1 ? ' · Streak ×' + nearMissStreak : ' Warp Bonus!');
                }
            }

            if (obs.mesh.position.z > 14) {
                scene.remove(obs.mesh);
                obstacles.splice(i, 1);
            }
        }

        for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i];
            const previousZ = it.mesh.position.z;
            it.mesh.position.z += effSpeed * dt;
            it.mesh.rotation.z += dt * 3.5;
            it.mesh.scale.setScalar(1 + 0.08 * Math.sin(runTime * 10 + i));

            // Soft pull hint toward player angle when close
            if (it.mesh.position.z > -40 && it.mesh.position.z < 2) {
                const pull = angularDist(it.angle, playerAngle);
                if (pull < 0.9) it.mesh.material.emissiveIntensity = 0.6 + 0.5 * Math.sin(runTime * 16);
            }

            if (previousZ < 1.1 && it.mesh.position.z >= -1.1 &&
                jumpHeight < 0.78 && angularDist(it.angle, playerAngle) < 0.56) {
                boosts++;
                ringCombo++;
                boostTimer = 1.65;
                distance += 35;
                shipPulse = 1;
                hitStop = 0.045;
                fovPunch = 6;
                triggerFlash('#10b981', 0.14);
                if (!hasShield && ringCombo % 3 === 0) {
                    hasShield = true;
                    feedEl.textContent = 'SHIELD RECHARGED! +35m Boost!';
                    spawnBurst(it.mesh.position, 0x34d399, 14);
                } else {
                    feedEl.textContent = 'HYPER RING! +35m & Speed Surge!';
                    spawnBurst(it.mesh.position, 0x10b981, 12);
                }
                playSfx('ring');
                scene.remove(it.mesh);
                items.splice(i, 1);
                continue;
            }

            if (it.mesh.position.z > 14) {
                scene.remove(it.mesh);
                items.splice(i, 1);
            }
        }

        distance += effSpeed * dt * 0.55;
        saveBest();
        updateHUD();
    } else {
        updatePlayerPosition(0);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        const sp = particles[i];
        sp.life -= dt;
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        const maxL = sp.maxLife || 0.42;
        sp.mesh.material.opacity = Math.max(0, sp.life / maxL);
        if (sp.life <= 0) {
            scene.remove(sp.mesh);
            sp.mesh.material.dispose();
            particles.splice(i, 1);
        }
    }

    if (shakeTime > 0) {
        shakeTime = Math.max(0, shakeTime - dt);
        const mag = 0.22 + shakeTime * 0.9;
        camera.position.x = (Math.random() - 0.5) * mag;
        camera.position.y = (Math.random() - 0.5) * mag;
    } else {
        camera.position.x *= 0.8;
        camera.position.y *= 0.8;
        if (Math.abs(camera.position.x) < 0.01) camera.position.x = 0;
        if (Math.abs(camera.position.y) < 0.01) camera.position.y = 0;
    }

    if (pointLight) {
        pointLight.intensity = 2.2 + (boostTimer > 0 ? 1.2 : 0) + zoneFlash * 1.5;
        pointLight.position.z = 5.5 + Math.sin(runTime * 2) * 0.4;
    }

    renderer.render(scene, camera);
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
    pause.textContent = 'Ⅱ Pause';
    pause.setAttribute('aria-label', 'Pause game');
    Object.assign(pause.style, {
        minHeight: '40px', padding: '7px 12px', border: '1px solid #64748b',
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
        rotateDir = 0; window.rotateDir = 0;
        if (gameActive) { pauseGame(); resumeBtn.focus({ preventScroll: true }); }
    }
    window.addEventListener('blur', suspend);
    window.addEventListener('pagehide', suspend);
    document.addEventListener('visibilitychange', function () { if (document.hidden) suspend(); });
})();

if (window.frameElement?.id === "game-frame" && new URLSearchParams(location.search).get("ggTester") === "1") {
  window.parent.GGGTestCheats?.register(window, {
    shield: ["Restore shield", () => {
      if (!(gameActive)) throw new Error("Start a run first.");
      hasShield = true;
    }],
    boost: ["Boost for 5 seconds", () => {
      if (!(gameActive)) throw new Error("Start a run first.");
      boostTimer = 5;
    }],
  }, () => {
    if (gameActive) hasShield = true;
  });
}
