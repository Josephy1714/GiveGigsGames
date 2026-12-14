// Treasure Hunters - Multi-Stage 3D Grapple Miner with Articulated Claw
'use strict';

let scene, camera, renderer, clock;
let clawGroup, jawLeft, jawRight, cable, laserGuide, craneMesh;
let vaultAtm = null;
let treasures = [];
let particles = [];
let floatPops = [];
let worldTime = 0;

const ANCHOR_Y = 3.55;
const CRANE_MIN_X = -4.6;
const CRANE_MAX_X = 4.6;
const CRANE_MOVE_SPEED = 5.2;
let stage = 1;
let value = 0;
let quota = 2500;
let timeLeft = 35;
let gameActive = false;
let isMuted = false;
let grabberState = 'swinging'; // 'swinging' (idle/aim) | 'extending' | 'retracting'
let craneX = 0;
let swingTime = 0;
let swingAngle = 0;
let cableLength = 0.65;
const maxCableLength = 9.2;
let baseGrabSpeed = 9.2;
let valueBonusMult = 1.0;
let roundTimeBonus = 0;
let turboTimer = 0;
let shakeTime = 0;
let activeGrabTarget = null;
const holdKeys = { left: false, right: false };

const SAVE_KEY = 'treasure-hunters:best';
let bestValue = readBest();

const startScreen = document.getElementById('TEMPLATE-4weird-start-screen');
const upgradeScreen = document.getElementById('upgrade-screen');
const pauseScreen = document.getElementById('TEMPLATE-4weird-pause-screen');
const gameOverScreen = document.getElementById('TEMPLATE-4weird-game-over-screen');
const startBtn = document.getElementById('TEMPLATE-4weird-start-btn');
const resumeBtn = document.getElementById('TEMPLATE-4weird-resume-btn');
const restartBtn = document.getElementById('TEMPLATE-4weird-restart-btn');
const playAgainBtn = document.getElementById('TEMPLATE-4weird-play-again-btn');

const stageSpan = document.getElementById('game-stage');
const valSpan = document.getElementById('game-value');
const quotaSpan = document.getElementById('game-quota');
const timeSpan = document.getElementById('game-time');
const bestSpan = document.getElementById('game-best');
const feedEl = document.getElementById('hunters-feed');
const upgradeSummary = document.getElementById('upgrade-summary');
const endTitle = document.getElementById('end-title');
const endDesc = document.getElementById('end-desc');
const finalScoreSpan = document.getElementById('final-score-val');
const finalStageSpan = document.getElementById('final-stage-val');

window.gameState = { title: 'treasure-hunters', get active() { return gameActive; } };
window.game = window.gameState;

let goldGeo, diamondGeo, leadGeo, crateGeo, rockGeo, mineGeo, sparkGeo;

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
        if (kind === 'launch') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(340, now);
            osc.frequency.exponentialRampToValueAtTime(180, now + 0.12);
            gain.gain.setValueAtTime(0.09, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
            osc.start(now); osc.stop(now + 0.13);
        } else if (kind === 'grab') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.setValueAtTime(290, now + 0.05);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
            osc.start(now); osc.stop(now + 0.11);
        } else if (kind === 'cash') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(587, now);
            osc.frequency.setValueAtTime(880, now + 0.06);
            gain.gain.setValueAtTime(0.11, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            osc.start(now); osc.stop(now + 0.22);
        } else if (kind === 'boom') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(140, now);
            osc.frequency.exponentialRampToValueAtTime(42, now + 0.34);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
            osc.start(now); osc.stop(now + 0.36);
        } else if (kind === 'stage') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.setValueAtTime(659, now + 0.09);
            osc.frequency.setValueAtTime(880, now + 0.18);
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
        return Number.isFinite(d?.value) ? d.value : (Number(raw) || 0);
    } catch (_) { return 0; }
}
function saveBest() {
    if (value > bestValue) bestValue = value;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ value: bestValue, stage: stage })); } catch (_) {}
    if (bestSpan) bestSpan.textContent = '$' + bestValue;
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
    scene.background = new THREE.Color(0x07040c);
    scene.fog = new THREE.FogExp2(0x12081a, 0.038);

    camera = new THREE.PerspectiveCamera(58, 800 / 600, 0.1, 100);
    camera.position.set(0, 0, 10.6);

    const canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if (renderer.outputEncoding !== undefined && THREE.sRGBEncoding) {
        renderer.outputEncoding = THREE.sRGBEncoding;
    }
    clock = new THREE.Clock();

    scene.add(new THREE.HemisphereLight(0xffe0b2, 0x1a0f0a, 0.55));
    scene.add(new THREE.AmbientLight(0x3b2a1a, 0.35));
    const keyLight = new THREE.PointLight(0xffc066, 1.55, 28, 1.4);
    keyLight.position.set(0, 3.8, 5.5);
    scene.add(keyLight);
    const coolFill = new THREE.PointLight(0x38bdf8, 0.55, 22);
    coolFill.position.set(3.5, 1.5, 4);
    scene.add(coolFill);
    const warmLight = new THREE.DirectionalLight(0xfbbf24, 0.55);
    warmLight.position.set(-5, 7, 4);
    scene.add(warmLight);

    goldGeo = new THREE.SphereGeometry(0.46, 20, 18);
    diamondGeo = new THREE.OctahedronGeometry(0.36, 0);
    leadGeo = new THREE.TorusGeometry(0.36, 0.12, 10, 20);
    crateGeo = new THREE.BoxGeometry(0.62, 0.62, 0.62);
    rockGeo = new THREE.DodecahedronGeometry(0.52, 0);
    mineGeo = new THREE.IcosahedronGeometry(0.4, 0);
    sparkGeo = new THREE.SphereGeometry(0.08, 6, 6);

    buildVaultBackdrop();
    setupClaw();
    installSessionControls();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    // Canvas tap still winches; left/right use keys or the on-screen pad.
    canvas.addEventListener('click', function () { initAudio(); triggerWinch(); });
    canvas.addEventListener('touchstart', function (e) {
        e.preventDefault();
        initAudio();
        triggerWinch();
    }, { passive: false });

    startBtn.addEventListener('click', function () { initAudio(); resetGame(); });
    resumeBtn.addEventListener('click', resumeGame);
    restartBtn.addEventListener('click', resetGame);
    playAgainBtn.addEventListener('click', resetGame);

    document.getElementById('upg-winch').addEventListener('click', function () {
        baseGrabSpeed *= 1.35;
        advanceRound();
    });
    document.getElementById('upg-scanner').addEventListener('click', function () {
        valueBonusMult += 0.25;
        advanceRound();
    });
    document.getElementById('upg-shift').addEventListener('click', function () {
        roundTimeBonus += 8;
        advanceRound();
    });
    // 1/2/3 buy upgrades without reaching for the mouse
    window.__thPickUpgrade = function (n) {
        if (!upgradeScreen || upgradeScreen.classList.contains('hidden')) return;
        if (n === 1) { baseGrabSpeed *= 1.35; advanceRound(); }
        else if (n === 2) { valueBonusMult += 0.25; advanceRound(); }
        else if (n === 3) { roundTimeBonus += 8; advanceRound(); }
    };

    window.addEventListener('resize', onWindowResize);
    onWindowResize();
    updateHUD();
    animate();
}

function buildVaultBackdrop() {
    if (window.THGraphics && typeof THGraphics.buildAtmosphere === 'function') {
        vaultAtm = THGraphics.buildAtmosphere(scene);
        return;
    }
    const gridHelper = new THREE.GridHelper(18, 18, 0x5c3d1e, 0x1a1008);
    gridHelper.rotation.x = Math.PI / 2;
    gridHelper.position.set(0, -0.5, -2.2);
    scene.add(gridHelper);
}

function setupClaw() {
    if (window.THGraphics && typeof THGraphics.buildClaw === 'function') {
        const parts = THGraphics.buildClaw(ANCHOR_Y);
        craneMesh = parts.crane;
        cable = parts.cable;
        laserGuide = parts.laserGuide;
        clawGroup = parts.clawGroup;
        jawLeft = parts.jawLeft;
        jawRight = parts.jawRight;
        scene.add(craneMesh);
        scene.add(cable);
        scene.add(laserGuide);
        scene.add(clawGroup);
        updateClawPose(false);
        return;
    }
    craneMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.42, 0.5),
        new THREE.MeshPhongMaterial({ color: 0x1e293b, emissive: 0x0f172a })
    );
    craneMesh.position.set(0, ANCHOR_Y + 0.2, 0);
    scene.add(craneMesh);

    const cableGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 8);
    cableGeo.translate(0, -0.5, 0);
    cable = new THREE.Mesh(cableGeo, new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
    cable.position.set(0, ANCHOR_Y, 0);
    scene.add(cable);

    const guideGeo = new THREE.CylinderGeometry(0.015, 0.015, 8.5, 6);
    guideGeo.translate(0, -4.25, 0);
    laserGuide = new THREE.Mesh(guideGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28 }));
    laserGuide.position.set(0, ANCHOR_Y, 0);
    scene.add(laserGuide);

    clawGroup = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.34), new THREE.MeshPhongMaterial({ color: 0xfacc15 }));
    clawGroup.add(hub);

    const jawGeo = new THREE.BoxGeometry(0.11, 0.42, 0.16);
    jawGeo.translate(0, -0.18, 0);
    const jawMat = new THREE.MeshPhongMaterial({ color: 0x38bdf8, emissive: 0x0e7490 });
    jawLeft = new THREE.Mesh(jawGeo, jawMat);
    jawLeft.position.set(-0.18, -0.05, 0);
    jawRight = new THREE.Mesh(jawGeo, jawMat);
    jawRight.position.set(0.18, -0.05, 0);
    clawGroup.add(jawLeft);
    clawGroup.add(jawRight);
    scene.add(clawGroup);
    updateClawPose(false);
}

function updateClawPose(clamped) {
    // Cable hangs from craneX and swings by swingAngle for angled aim.
    const tipX = craneX + Math.sin(swingAngle) * cableLength;
    const tipY = ANCHOR_Y - Math.cos(swingAngle) * cableLength;
    if (craneMesh) craneMesh.position.x = craneX;
    cable.position.x = craneX;
    cable.rotation.z = swingAngle;
    cable.scale.y = cableLength;
    laserGuide.position.x = craneX;
    laserGuide.rotation.z = swingAngle;
    laserGuide.visible = gameActive && grabberState === 'swinging';
    clawGroup.rotation.z = swingAngle;
    clawGroup.position.set(tipX, tipY, 0);
    jawLeft.rotation.z = clamped ? 0.12 : -0.45;
    jawRight.rotation.z = clamped ? -0.12 : 0.45;
    return { tipX: tipX, tipY: tipY };
}

function moveCrane(dir, dt) {
    if (!gameActive || grabberState !== 'swinging') return;
    craneX = Math.max(CRANE_MIN_X, Math.min(CRANE_MAX_X, craneX + dir * CRANE_MOVE_SPEED * dt));
    updateClawPose(false);
}
window.moveCraneLeft = function () { holdKeys.left = true; };
window.moveCraneRight = function () { holdKeys.right = true; };
window.stopCraneMove = function () { holdKeys.left = false; holdKeys.right = false; };

function disposeObject(obj) {
    if (!obj) return;
    const shared = new Set([goldGeo, diamondGeo, leadGeo, crateGeo, rockGeo, mineGeo, sparkGeo]);
    obj.traverse(function (child) {
        // Never dispose shared loot geometries — only unique attachments (spikes, bands).
        if (child.geometry && !shared.has(child.geometry)) child.geometry.dispose();
        if (child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            for (const m of mats) {
                // Canvas textures from THGraphics are shared — do not dispose maps.
                m.dispose();
            }
        }
    });
}

function clearVaultItems() {
    for (const t of treasures) { scene.remove(t.mesh); disposeObject(t.mesh); }
    if (activeGrabTarget) { scene.remove(activeGrabTarget.mesh); disposeObject(activeGrabTarget.mesh); activeGrabTarget = null; }
    for (const p of particles) { scene.remove(p.mesh); if (p.mesh.material) p.mesh.material.dispose(); }
    treasures = [];
    particles = [];
}

function randomPatrolVelocity(speed) {
    const angle = Math.random() * Math.PI * 2;
    return {
        moveVx: Math.cos(angle) * speed,
        moveVy: Math.sin(angle) * speed
    };
}

function spawnVaultRound() {
    clearVaultItems();
    const total = 9 + Math.min(5, stage);
    const geos = { gold: goldGeo, diamond: diamondGeo, lead: leadGeo, crate: crateGeo, rock: rockGeo, mine: mineGeo };
    const placed = [];
    for (let i = 0; i < total; i++) {
        let rx = 0, ry = -1;
        for (let tries = 0; tries < 20; tries++) {
            rx = (Math.random() * 9.4) - 4.7;
            ry = (Math.random() * 5.2) - 3.6;
            if (!placed.some(function (pt) { return Math.hypot(pt.x - rx, pt.y - ry) < 1.15; })) break;
        }
        placed.push({ x: rx, y: ry });

        const roll = Math.random();
        let type = 'gold', baseVal = 850, weight = 1.0;
        let moveVx = 0, moveVy = 0;
        if (stage >= 4 && roll < 0.08) {
            // Rare Sparkite — deep-stage mineral with high payout
            type = 'sparkite'; baseVal = 3200 + stage * 120; weight = 0.65;
        } else if (roll < 0.14) {
            type = 'diamond'; baseVal = 2000; weight = 0.72;
        } else if (roll < 0.28) {
            type = 'lead'; baseVal = 1500; weight = 0.85;
            moveVx = (Math.random() < 0.5 ? -1 : 1) * (1.2 + stage * 0.25);
        } else if (roll < 0.38) {
            type = 'crate'; baseVal = 1000; weight = 0.95;
        } else if (roll < 0.54 && i > 1) {
            // Mines never sit still — they drift so they can't permanently block a haul lane.
            type = 'mine'; baseVal = 0; weight = 0.8;
            const vel = randomPatrolVelocity(1.05 + stage * 0.18);
            moveVx = vel.moveVx; moveVy = vel.moveVy;
        } else if (roll < 0.72) {
            // Rocks roam so they don't wall off valuables.
            type = 'rock'; baseVal = 140; weight = 2.35;
            const vel = randomPatrolVelocity(0.75 + stage * 0.12);
            moveVx = vel.moveVx; moveVy = vel.moveVy;
        } else {
            baseVal = 800 + Math.floor(Math.random() * 450);
        }

        let mesh;
        if (window.THGraphics && typeof THGraphics.makeLootMesh === 'function') {
            mesh = THGraphics.makeLootMesh(type, geos);
        } else {
            const colorMap = {
                gold: [0xfacc15, 0x5c3c00], diamond: [0x38bdf8, 0x0c4a6e], lead: [0x34d399, 0x064e3b],
                crate: [0xc084fc, 0x4c1d95], mine: [0xef4444, 0x7f1d1d], rock: [0x64748b, 0x1e293b],
                sparkite: [0xf0abfc, 0xa21caf]
            };
            const c = colorMap[type] || colorMap.gold;
            const geo = type === 'diamond' || type === 'sparkite' ? diamondGeo
                : type === 'lead' ? leadGeo : type === 'crate' ? crateGeo
                : type === 'mine' ? mineGeo : type === 'rock' ? rockGeo : goldGeo;
            mesh = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ color: c[0], emissive: c[1], shininess: 95 }));
        }
        mesh.position.set(rx, ry, 0);
        scene.add(mesh);
        treasures.push({ mesh: mesh, type: type, value: baseVal, weight: weight, moveVx: moveVx, moveVy: moveVy });
    }
}

function spawnBurst(pos, color, count) {
    const n = count || 10;
    for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 1 }));
        m.position.copy(pos);
        const scale = 0.6 + Math.random() * 1.4;
        m.scale.setScalar(scale);
        scene.add(m);
        particles.push({
            mesh: m,
            vx: (Math.random() - 0.5) * 6.5,
            vy: (Math.random() - 0.5) * 6.5 + 1.2,
            vz: (Math.random() - 0.5) * 3.0,
            life: 0.55 + Math.random() * 0.25,
            maxLife: 0.7
        });
    }
}

function spawnFloatPop(text, worldPos, color) {
    const host = renderer.domElement.parentElement;
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'hunters-float-pop';
    el.textContent = text;
    Object.assign(el.style, {
        position: 'absolute', left: '50%', top: '45%', transform: 'translate(-50%, -50%)',
        color: color || '#fde68a', font: '800 18px Orbitron, system-ui',
        textShadow: '0 0 12px rgba(0,0,0,0.85), 0 2px 0 rgba(0,0,0,0.5)',
        pointerEvents: 'none', zIndex: '25', opacity: '1', transition: 'none'
    });
    host.appendChild(el);
    // Project approx from world X
    const nx = (worldPos.x / 6.5) * 0.42 + 0.5;
    const ny = 0.42 - (worldPos.y / 8) * 0.35;
    el.style.left = (nx * 100) + '%';
    el.style.top = (ny * 100) + '%';
    floatPops.push({ el: el, life: 1.05, y: 0 });
}

function updateAimLaser() {
    if (!laserGuide || !laserGuide.material || grabberState !== 'swinging' || !gameActive) return;
    // Distance from treasure to the angled aim ray from the crane pivot.
    const dirX = Math.sin(swingAngle);
    const dirY = -Math.cos(swingAngle);
    let lock = null;
    let bestDist = 0.55;
    for (const t of treasures) {
        const rx = t.mesh.position.x - craneX;
        const ry = t.mesh.position.y - ANCHOR_Y;
        const along = rx * dirX + ry * dirY;
        if (along < 0.4 || along > 8.8) continue;
        const px = craneX + dirX * along;
        const py = ANCHOR_Y + dirY * along;
        const dist = Math.hypot(t.mesh.position.x - px, t.mesh.position.y - py);
        if (dist < bestDist) {
            bestDist = dist;
            lock = t;
        }
    }
    let hex = 0x38bdf8;
    let opacity = 0.28;
    if (lock) {
        if (lock.type === 'mine') { hex = 0xef4444; opacity = 0.55; }
        else if (lock.type === 'rock') { hex = 0x94a3b8; opacity = 0.35; }
        else if (lock.type === 'gold' || lock.type === 'diamond' || lock.type === 'sparkite') {
            hex = 0xfacc15; opacity = 0.5;
        } else {
            hex = 0x4ade80; opacity = 0.42;
        }
    }
    if (window.THGraphics && THGraphics.setLaserColor) THGraphics.setLaserColor(laserGuide, hex, opacity);
    else {
        laserGuide.material.color.setHex(hex);
        laserGuide.material.opacity = opacity;
    }
}

function updateHUD() {
    stageSpan.textContent = String(stage);
    valSpan.textContent = '$' + value;
    quotaSpan.textContent = '$' + quota;
    timeSpan.textContent = Math.max(0, Math.ceil(timeLeft)) + 's';
    bestSpan.textContent = '$' + bestValue;
    const fill = document.getElementById('quota-fill');
    if (fill) {
        const pct = quota > 0 ? Math.max(0, Math.min(100, (value / quota) * 100)) : 0;
        fill.style.width = pct.toFixed(1) + '%';
        fill.style.background = pct >= 100
            ? 'linear-gradient(90deg, #16a34a, #4ade80, #bbf7d0)'
            : 'linear-gradient(90deg, #ca8a04, #facc15, #fde68a)';
    }
    if (timeSpan) {
        timeSpan.style.color = timeLeft <= 8 ? '#f87171' : '';
    }
}

function startGame() {
    pauseScreen.classList.add('hidden');
    startScreen.classList.add('hidden');
    upgradeScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    clock.getDelta();
    gameActive = true;
}

function pauseGame() {
    if (!gameActive) return;
    gameActive = false;
    holdKeys.left = false;
    holdKeys.right = false;
    pauseScreen.classList.remove('hidden');
}

function resumeGame() {
    if (pauseScreen.classList.contains('hidden')) return;
    clock.getDelta();
    pauseScreen.classList.add('hidden');
    gameActive = true;
}

function resetGame() {
    treasureBoard?.start();
    stage = 1;
    value = 0;
    quota = 2500;
    timeLeft = 38;
    baseGrabSpeed = 9.2;
    valueBonusMult = 1.0;
    roundTimeBonus = 0;
    turboTimer = 0;
    shakeTime = 0;
    grabberState = 'swinging';
    cableLength = 0.65;
    craneX = 0;
    swingAngle = 0;
    swingTime = 0;
    holdKeys.left = false;
    holdKeys.right = false;
    updateClawPose(false);
    spawnVaultRound();
    feedEl.textContent = 'Round 1: Reach $' + quota + ' · ← → move · watch the swing · Space winch';
    updateHUD();
    startGame();
}

function advanceRound() {
    stage++;
    quota = value + 2200 + stage * 700;
    timeLeft = 36 + roundTimeBonus + Math.min(6, Math.floor(stage / 2));
    grabberState = 'swinging';
    cableLength = 0.65;
    craneX = 0;
    swingAngle = 0;
    swingTime = 0;
    holdKeys.left = false;
    holdKeys.right = false;
    updateClawPose(false);
    spawnVaultRound();
    upgradeScreen.classList.add('hidden');
    feedEl.textContent = 'Stage ' + stage + ': New Quota $' + quota + '!';
    updateHUD();
    startGame();
}

function endGame() {
    gameActive = false;
    saveBest();
    endTitle.textContent = 'Shift Ended';
    const shortfall = Math.max(0, quota - value);
    endDesc.textContent = `Stage ${stage} target: $${quota.toLocaleString()}. You needed $${shortfall.toLocaleString()} more. Personal best: $${bestValue.toLocaleString()}.`;
    finalScoreSpan.textContent = '$' + value;
    finalStageSpan.textContent = String(stage);
    gameOverScreen.classList.remove('hidden');
    treasureBoard?.finish(Math.floor(value), gameOverScreen.querySelector('.TEMPLATE-4weird-overlay-content'));
    playSfx('boom');
}

function triggerWinch() {
    if (grabberState === 'swinging' && gameActive) {
        grabberState = 'extending';
        playSfx('launch');
    }
}
// Keep legacy alias for DLC hooks / touch rigs.
function triggerExtend() { triggerWinch(); }
window.triggerWinch = triggerWinch;
window.triggerExtend = triggerExtend;

function onKeyDown(e) {
    if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
    if (e.repeat && ['Escape', 'KeyP', 'Space'].includes(e.code)) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') holdKeys.left = true;
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') holdKeys.right = true;
    else if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'KeyW' || e.code === 'ArrowUp') triggerWinch();
    else if (e.code === 'Digit1' || e.code === 'Numpad1') { if (window.__thPickUpgrade) window.__thPickUpgrade(1); }
    else if (e.code === 'Digit2' || e.code === 'Numpad2') { if (window.__thPickUpgrade) window.__thPickUpgrade(2); }
    else if (e.code === 'Digit3' || e.code === 'Numpad3') { if (window.__thPickUpgrade) window.__thPickUpgrade(3); }
    else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameActive) pauseGame();
        else if (!pauseScreen.classList.contains('hidden')) resumeGame();
    }
}

function onKeyUp(e) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') holdKeys.left = false;
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') holdKeys.right = false;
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

function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    worldTime += dt;
    if (window.THGraphics && THGraphics.tickAtmosphere) THGraphics.tickAtmosphere(vaultAtm, worldTime);

    if (gameActive) {
        timeLeft = Math.max(0, timeLeft - dt);
        if (turboTimer > 0) turboTimer = Math.max(0, turboTimer - dt);

        // Drift movers (leads, mines, rocks) and rotate assets.
        // Hazards always patrol so they never permanently block a grab lane.
        for (const t of treasures) {
            const spin = t.type === 'sparkite' ? 2.8 : t.type === 'diamond' ? 2.2 : 1.4;
            t.mesh.rotation.y += dt * spin;
            if (t.type === 'mine') t.mesh.rotation.x += dt * 1.8;
            if (t.type === 'sparkite' && t.mesh.material && t.mesh.material.emissive) {
                const pulse = 0.45 + Math.sin(worldTime * 6) * 0.35;
                t.mesh.material.emissive.setRGB(0.64 * pulse, 0.11 * pulse, 0.69 * pulse);
            }
            if (t.moveVx || t.moveVy) {
                t.mesh.position.x += (t.moveVx || 0) * dt;
                t.mesh.position.y += (t.moveVy || 0) * dt;
                if (t.mesh.position.x > 4.9 || t.mesh.position.x < -4.9) {
                    t.moveVx = -(t.moveVx || 0);
                    t.mesh.position.x = Math.max(-4.9, Math.min(4.9, t.mesh.position.x));
                }
                if (t.moveVy) {
                    if (t.mesh.position.y > 1.4 || t.mesh.position.y < -3.6) {
                        t.moveVy = -t.moveVy;
                        t.mesh.position.y = Math.max(-3.6, Math.min(1.4, t.mesh.position.y));
                    }
                }
            }
        }

        const speedMult = turboTimer > 0 ? 1.85 : 1.0;

        // Crane slides left/right; claw keeps swinging for angled aim.
        if (grabberState === 'swinging') {
            let moveDir = 0;
            if (holdKeys.left) moveDir -= 1;
            if (holdKeys.right) moveDir += 1;
            if (moveDir !== 0) moveCrane(moveDir, dt);
            swingTime += dt;
            swingAngle = Math.sin(swingTime * 1.85) * 1.06;
            updateClawPose(false);
            updateAimLaser();
        } else if (grabberState === 'extending') {
            cableLength += baseGrabSpeed * speedMult * dt;
            const tip = updateClawPose(false);
            // Winch trail sparks along the angled cable tip
            if (Math.random() < 0.45) {
                spawnBurst(new THREE.Vector3(tip.tipX, tip.tipY, 0), turboTimer > 0 ? 0xfacc15 : 0x7dd3fc, 2);
            }

            // Tip-sphere grab — tighter than full claw AABB so clusters/hooks don't false-hit mines.
            const tipR = 0.42;
            for (let i = 0; i < treasures.length; i++) {
                const t = treasures[i];
                const dx = t.mesh.position.x - tip.tipX;
                const dy = t.mesh.position.y - (tip.tipY - 0.15);
                const hitR = (t.type === 'rock' ? 0.55 : t.type === 'crate' ? 0.48 : 0.4) + tipR;
                if ((dx * dx + dy * dy) <= hitR * hitR) {
                    if (t.type === 'mine') {
                        // Mine detonation: destroy nearby rocks/mine, shake & -4s time penalty
                        const boomPos = t.mesh.position.clone();
                        spawnBurst(boomPos, 0xef4444, 16);
                        playSfx('boom');
                        shakeTime = 0.28;
                        timeLeft = Math.max(0, timeLeft - 4);
                        scene.remove(t.mesh);
                        disposeObject(t.mesh);
                        treasures.splice(i, 1);
                        for (let j = treasures.length - 1; j >= 0; j--) {
                            if (treasures[j].type === 'rock' && treasures[j].mesh.position.distanceTo(boomPos) < 2.3) {
                                spawnBurst(treasures[j].mesh.position, 0x94a3b8, 6);
                                scene.remove(treasures[j].mesh);
                                disposeObject(treasures[j].mesh);
                                treasures.splice(j, 1);
                            }
                        }
                        feedEl.textContent = 'MINE DETONATED! -4s time penalty!';
                        spawnFloatPop('-4s', boomPos, '#f87171');
                        grabberState = 'retracting';
                        break;
                    }
                    activeGrabTarget = t;
                    treasures.splice(i, 1);
                    grabberState = 'retracting';
                    playSfx('grab');
                    const previewPay = t.type === 'crate' ? '???' : ('+$' + Math.round(t.value * valueBonusMult));
                    spawnFloatPop(previewPay, t.mesh.position, t.type === 'mine' ? '#f87171' : '#fde68a');
                    spawnBurst(t.mesh.position, t.type === 'diamond' ? 0x38bdf8 : 0xfacc15, 12);
                    break;
                }
            }

            if (cableLength >= maxCableLength || Math.abs(tip.tipX) > 6.3 || tip.tipY < -4.6) {
                grabberState = 'retracting';
            }
        } else if (grabberState === 'retracting') {
            const weightDiv = activeGrabTarget ? activeGrabTarget.weight : 0.75;
            const retrieveSpeed = (baseGrabSpeed * speedMult) / weightDiv;
            cableLength = Math.max(0.65, cableLength - retrieveSpeed * dt);
            const tip = updateClawPose(!!activeGrabTarget);

            if (activeGrabTarget) {
                activeGrabTarget.mesh.position.set(tip.tipX, tip.tipY - 0.25, 0);
                activeGrabTarget.mesh.rotation.y += dt * 4;
            }

            if (cableLength <= 0.65) {
                if (activeGrabTarget) {
                    if (activeGrabTarget.type === 'crate') {
                        const r = Math.random();
                        if (r < 0.34) {
                            const bonus = Math.round(1200 * valueBonusMult);
                            value += bonus;
                            feedEl.textContent = 'Mystery Crate: +$' + bonus + ' Bonus!';
                            spawnFloatPop('+$' + bonus, clawGroup.position, '#e9d5ff');
                        } else if (r < 0.68) {
                            timeLeft += 6;
                            feedEl.textContent = 'Mystery Crate: +6s Extra Shift Time!';
                            spawnFloatPop('+6s', clawGroup.position, '#7dd3fc');
                        } else {
                            turboTimer = 8;
                            feedEl.textContent = 'Mystery Crate: 8s TURBO WINCH!';
                            spawnFloatPop('TURBO!', clawGroup.position, '#facc15');
                        }
                    } else {
                        const payout = Math.round(activeGrabTarget.value * valueBonusMult);
                        value += payout;
                        feedEl.textContent = 'Secured ' + activeGrabTarget.type.toUpperCase() + ': +$' + payout + '!';
                        spawnFloatPop('+$' + payout, clawGroup.position, activeGrabTarget.type === 'sparkite' ? '#f0abfc' : '#fde68a');
                    }
                    spawnBurst(clawGroup.position, 0xfacc15, 14);
                    shakeTime = Math.max(shakeTime, 0.12);
                    playSfx('cash');
                    saveBest();
                    scene.remove(activeGrabTarget.mesh);
                    disposeObject(activeGrabTarget.mesh);
                    activeGrabTarget = null;
                }

                if (treasures.filter(function (t) { return t.type !== 'mine'; }).length === 0) {
                    spawnVaultRound();
                }
                grabberState = 'swinging';
            }
        }

        updateHUD();

        if (timeLeft <= 0) {
            if (value >= quota) {
                gameActive = false;
                saveBest();
                playSfx('stage');
                upgradeSummary.textContent = 'Stage ' + stage + ' cleared with $' + value + '! Pick a rig upgrade:';
                upgradeScreen.classList.remove('hidden');
            } else {
                endGame();
            }
        }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        p.vy -= 4.5 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        const maxL = p.maxLife || 0.45;
        p.mesh.material.opacity = Math.max(0, p.life / maxL);
        p.mesh.scale.multiplyScalar(0.985);
        if (p.life <= 0) {
            scene.remove(p.mesh);
            p.mesh.material.dispose();
            particles.splice(i, 1);
        }
    }

    for (let i = floatPops.length - 1; i >= 0; i--) {
        const fp = floatPops[i];
        fp.life -= dt;
        fp.y += 42 * dt;
        fp.el.style.transform = 'translate(-50%, calc(-50% - ' + fp.y + 'px))';
        fp.el.style.opacity = String(Math.max(0, fp.life));
        if (fp.life <= 0) {
            try { fp.el.remove(); } catch (_) {}
            floatPops.splice(i, 1);
        }
    }

    if (shakeTime > 0) {
        shakeTime = Math.max(0, shakeTime - dt);
        camera.position.x = (Math.random() - 0.5) * 0.28;
        camera.position.y = (Math.random() - 0.5) * 0.28;
    } else {
        camera.position.x = Math.sin(worldTime * 0.15) * 0.02;
        camera.position.y = Math.cos(worldTime * 0.12) * 0.015;
    }

    // Soft quota urgency on fog density
    if (scene.fog && gameActive) {
        const urgency = timeLeft < 8 ? 0.048 : 0.038;
        scene.fog.density += (urgency - scene.fog.density) * Math.min(1, dt * 3);
    }

    renderer.render(scene, camera);
}

function installSessionControls() {
    const host = renderer.domElement.parentElement;

    // Three primary controls: Move Left · Winch · Move Right
    const pad = document.createElement('div');
    pad.className = 'hunters-control-pad';
    pad.setAttribute('role', 'group');
    pad.setAttribute('aria-label', 'Crane controls');
    Object.assign(pad.style, {
        position: 'absolute', left: '50%', bottom: '58px', transform: 'translateX(-50%)',
        zIndex: '22', display: 'flex', gap: '10px', alignItems: 'center', pointerEvents: 'auto'
    });
    function mkHoldBtn(label, aria, onDown, onUp) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.setAttribute('aria-label', aria);
        Object.assign(b.style, {
            minHeight: '52px', minWidth: '64px', padding: '8px 14px',
            border: '1px solid rgba(56,189,248,0.55)', borderRadius: '12px',
            color: '#f8fafc', background: 'rgba(15,23,42,0.88)',
            font: '700 14px Orbitron, system-ui', cursor: 'pointer', touchAction: 'none', userSelect: 'none'
        });
        function down(e) {
            e.preventDefault(); e.stopPropagation();
            initAudio();
            onDown();
        }
        function up(e) {
            e.preventDefault(); e.stopPropagation();
            onUp();
        }
        b.addEventListener('mousedown', down);
        b.addEventListener('mouseup', up);
        b.addEventListener('mouseleave', up);
        b.addEventListener('touchstart', down, { passive: false });
        b.addEventListener('touchend', up, { passive: false });
        b.addEventListener('touchcancel', up, { passive: false });
        return b;
    }
    const leftBtn = mkHoldBtn('◀ Left', 'Move crane left', function () { holdKeys.left = true; }, function () { holdKeys.left = false; });
    const winchBtn = mkHoldBtn('⬇ Winch', 'Drop the winch claw', function () { triggerWinch(); }, function () {});
    const rightBtn = mkHoldBtn('Right ▶', 'Move crane right', function () { holdKeys.right = true; }, function () { holdKeys.right = false; });
    Object.assign(winchBtn.style, {
        background: 'linear-gradient(135deg, rgba(250,204,21,0.92), rgba(234,179,8,0.88))',
        color: '#0f172a', border: '1px solid rgba(250,204,21,0.8)', minWidth: '78px'
    });
    pad.appendChild(leftBtn);
    pad.appendChild(winchBtn);
    pad.appendChild(rightBtn);
    host.appendChild(pad);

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
    host.appendChild(wrap);

    function refresh() { pause.style.display = gameActive ? 'inline-block' : 'none'; }
    const observer = new MutationObserver(refresh);
    for (const scr of [startScreen, upgradeScreen, pauseScreen, gameOverScreen]) {
        observer.observe(scr, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    }
    refresh();
}

(function () {
    function suspend() {
        if (gameActive) { pauseGame(); resumeBtn.focus({ preventScroll: true }); }
    }
    window.addEventListener('blur', suspend);
    window.addEventListener('pagehide', suspend);
    document.addEventListener('visibilitychange', function () { if (document.hidden) suspend(); });
})();

if (window.frameElement?.id === "game-frame" && new URLSearchParams(location.search).get("ggTester") === "1") {
  window.parent.GGGTestCheats?.register(window, {
    time: ["Add 30 seconds", () => {
      if (!(gameActive)) throw new Error("Start a run first.");
      timeLeft += 30;
    }],
    turbo: ["Activate turbo for 10 seconds", () => {
      if (!(gameActive)) throw new Error("Start a run first.");
      turboTimer = 10;
    }],
  }, () => {
    if (gameActive) timeLeft = Math.max(timeLeft, 30);
  });
}

const treasureBoard = window.GGGLeaderboard?.forGame("treasure-hunters");
