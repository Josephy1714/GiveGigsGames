// Neon Void Runner — First-Person 3D Mirror's Edge Parkour Runner (Babylon.js 9.37.0)
// 4weird Games Runtime

// Storage can be blocked in private or sandboxed embeds. A run must still start.
function neonReadRecord(key) {
    try {
        const value = Number(localStorage.getItem(key));
        return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
    } catch (_) {
        return 0;
    }
}
function neonWriteRecord(key, value) {
    try {
        localStorage.setItem(key, String(value));
    } catch (_) {
        /* In-memory record remains available. */
    }
}

// Simulate at 60Hz on both ordinary and high-refresh displays. Keep rendering
// at native refresh rate, discarding long stalls instead of teleporting players.
function createNeonClock() {
    const step = 1000 / 60;
    let previous = null;
    let accumulator = 0;
    return {
        reset() {
            previous = null;
            accumulator = 0;
        },
        advance(timestamp, updateStep, isActive) {
            if (!Number.isFinite(timestamp)) return;
            if (previous === null) {
                previous = timestamp;
                return;
            }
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

// DOM & Canvas References
const canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
const hudCanvas = document.getElementById('nvr-hud-canvas');
const hudCtx = hudCanvas ? hudCanvas.getContext('2d') : null;
const frameEl = document.querySelector('.TEMPLATE-4weird-game-frame') || document.body;

const startScreenEl = document.getElementById('TEMPLATE-4weird-start-screen');
const pauseScreenEl = document.getElementById('TEMPLATE-4weird-pause-screen');
const gameOverScreenEl = document.getElementById('TEMPLATE-4weird-game-over-screen');
const highScoreEl = document.getElementById('TEMPLATE-4weird-high-score');
const finalScoreEl = document.getElementById('TEMPLATE-4weird-final-score');
const highScoreFinalEl = document.getElementById('TEMPLATE-4weird-high-score-final');
const finalFlowEl = document.getElementById('nvr-final-flow');
const finalTricksEl = document.getElementById('nvr-final-tricks');
const deathReasonEl = document.getElementById('nvr-death-reason');

// Preserved Core Globals for Compatibility & Mobile Smoke Harness
const laneCount = 3;
const laneWidth = 3.2;
const totalTrackWidth = laneCount * laneWidth; // 9.6m
const ROOF_HALF_W = totalTrackWidth * 0.5;     // 4.8m
const DT = 1 / 60;

let gameState = 'start';
let distance = 0;
let bonusScore = 0;
let highScore = neonReadRecord('neonVoidRunnerHighScore');
let speed = 4; // legacy multiplier metric displayed/tracked alongside m/s
let animationId = null;
let reducedMotion = false;
try {
    reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
} catch (_) {}

if (highScoreEl) highScoreEl.textContent = highScore + 'm';

function toWorldX(logicalX) {
    return (logicalX + player.width * 0.5) - totalTrackWidth * 0.5;
}

const player = {
    width: 0.8,
    x: laneWidth * 1.5 - 0.4,
    y: 0,
    z: 0,
    vy: 0,
    vxBoost: 0,
    renderX: 0,
    worldY: 0,
    eyeHeight: 1.72,
    forwardSpeed: 17.5,
    baseSpeed: 17.5,
    moveState: 'run', // 'run' | 'air' | 'vault' | 'slide' | 'wallrun' | 'roll'
    grounded: true,
    wasGrounded: true,
    currentPlatform: null,
    coyoteTimer: 0,
    jumpBuffer: 0,
    slideBuffer: 0,
    slideTimer: 0,
    rollTimer: 0,
    vaultTimer: 0,
    vaultStartY: 0,
    vaultEndY: 0,
    wallSide: 0,      // -1 left wall, +1 right wall
    wallTimer: 0,
    wallCooldown: 0,
    wallPanel: null,
    stridePhase: 0,
    lastStepIdx: 0,
    bobOffset: 0,
    landDip: 0,
    camRoll: 0,
    camPitchBias: 0,
    fovBoost: 0,
    fallPeakY: 0,
    flow: 0,
    flowMult: 1,
    peakFlow: 1,
    tricks: 0,
    focus: 100,
    focusActive: false,
    slowMoTimer: 0,
    shield: false,
    shieldTimer: 0,
    speedBurst: 0,
    shakeTimer: 0,
    shakeAmp: 0,
    color: '#00f5ff'
};

// Audio System (Procedural Web Audio One-Shots — Zero External Files)
let audioCtx = null;
let noiseBuffer = null;
let muted = false;
function setMuted(m) {
    muted = !!m;
    return muted;
}
function toggleMute() {
    return setMuted(!muted);
}
function initAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
        if (!audioCtx) {
            audioCtx = new Audio();
            const len = Math.floor(audioCtx.sampleRate * 0.5);
            noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
            const data = noiseBuffer.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        }
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    } catch (_) {
        /* Gameplay continues if the browser cannot start audio. */
    }
}
window.addEventListener('pointerdown', function () {
    initAudio();
}, { passive: true });

function playSound(freq, duration, type = 'sine', volume = 0.08, endFreq = null) {
    if (!audioCtx || muted) return;
    try {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);
        }
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + duration);
    } catch (_) {}
}

function playNoiseBurst(duration, filterFreq, q, volume, filterType = 'bandpass') {
    if (!audioCtx || !noiseBuffer || muted) return;
    try {
        const now = audioCtx.currentTime;
        const src = audioCtx.createBufferSource();
        src.buffer = noiseBuffer;
        const filter = audioCtx.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.setValueAtTime(filterFreq, now);
        filter.Q.value = q;
        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);
        src.start(now);
        src.stop(now + duration);
    } catch (_) {}
}

function sfxStep(isWall) {
    if (isWall) {
        playNoiseBurst(0.045, 920 + Math.random() * 220, 2.2, 0.07);
        playSound(190, 0.045, 'triangle', 0.04, 110);
    } else {
        playNoiseBurst(0.04, 420 + Math.random() * 140, 1.4, 0.055, 'lowpass');
        playSound(110 + Math.random() * 20, 0.04, 'sine', 0.04, 55);
    }
}
function sfxJump() {
    playNoiseBurst(0.11, 780, 1.2, 0.055);
    playSound(240, 0.14, 'sine', 0.06, 460);
}
function sfxVault() {
    playNoiseBurst(0.06, 1100, 1.8, 0.08);
    playSound(320, 0.12, 'triangle', 0.075, 620);
}
function sfxSlide() {
    playNoiseBurst(0.32, 1450, 0.9, 0.065, 'bandpass');
    playSound(180, 0.16, 'sawtooth', 0.035, 95);
}
function sfxRoll() {
    playNoiseBurst(0.24, 520, 1.0, 0.085, 'lowpass');
    playSound(210, 0.22, 'sine', 0.07, 130);
}
function sfxWallKick() {
    playNoiseBurst(0.09, 1300, 1.5, 0.085);
    playSound(380, 0.16, 'triangle', 0.08, 760);
}
function sfxShard(mult) {
    const base = 660 + Math.min(4, mult - 1) * 95;
    playSound(base, 0.11, 'sine', 0.075, base * 1.45);
}
function sfxShield() {
    playSound(440, 0.18, 'triangle', 0.08, 880);
}
function sfxFocus(entering) {
    playSound(entering ? 520 : 280, 0.18, 'sine', 0.06, entering ? 240 : 520);
}
function sfxCrash() {
    playNoiseBurst(0.35, 320, 0.8, 0.15, 'lowpass');
    playSound(125, 0.42, 'sawtooth', 0.12, 42);
}

// =========================================================================
// BABYLON.JS 3D SCENE, PROCEDURAL TEXTURES, GLOW & FIRST-PERSON RUNNER RIG
// =========================================================================
const B = window.NVRBabylon;
let engine = null;
let scene = null;
let camera = null;
let glowLayer = null;
let runnerLight = null;
let limbRig = null;
let leftArm = null;
let rightArm = null;
let leftLeg = null;
let rightLeg = null;
let shieldAuraMesh = null;
let voidGridPlane = null;
let voidGridTex = null;
let skyDome = null;
let skylineTowers = [];
let skyArches = [];

// Shared materials (never disposed when chunks recycle)
let mats = {};

function createCanvasTex(name, w, h, drawFn, uScale = 1, vScale = 1, hasAlpha = false) {
    const tex = new B.DynamicTexture(name, { width: w, height: h }, scene, true);
    const c = tex.getContext();
    drawFn(c, w, h);
    tex.update();
    tex.wrapU = B.Texture.WRAP_ADDRESSMODE;
    tex.wrapV = B.Texture.WRAP_ADDRESSMODE;
    tex.uScale = uScale;
    tex.vScale = vScale;
    tex.hasAlpha = hasAlpha;
    return tex;
}

function buildSharedMaterials() {
    // 1. Mirror's Edge crisp white/ice architectural rooftop concrete with visible tile seams
    const roofTex = createCanvasTex('roofTex', 512, 512, (c, w, h) => {
        c.fillStyle = '#d3dfec';
        c.fillRect(0, 0, w, h);
        // Subtle architectural concrete tiles
        c.strokeStyle = '#97acc4';
        c.lineWidth = 6;
        for (let i = 0; i <= 4; i++) {
            const p = (i * w) / 4;
            c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.stroke();
            c.beginPath(); c.moveTo(0, p); c.lineTo(w, p); c.stroke();
        }
        // Subtle safety lane trim lines
        c.fillStyle = 'rgba(0, 175, 220, 0.34)';
        c.fillRect(w * 0.325, 0, 6, h);
        c.fillRect(w * 0.675, 0, 6, h);
        // Micro grain
        c.fillStyle = 'rgba(95, 118, 148, 0.12)';
        for (let i = 0; i < 400; i++) {
            c.fillRect(Math.random() * w, Math.random() * h, 3, 3);
        }
    });
    mats.roof = new B.StandardMaterial('matRoof', scene);
    mats.roof.diffuseTexture = roofTex;
    mats.roof.specularColor = new B.Color3(0.18, 0.22, 0.28);
    mats.roof.specularPower = 36;
    mats.roof.emissiveColor = new B.Color3(0.04, 0.05, 0.08);

    // 2. Clean bright vertical building facade (Mirror's Edge precast concrete)
    const wallTex = createCanvasTex('wallTex', 256, 256, (c, w, h) => {
        c.fillStyle = '#b4c6dc';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#92a8c4';
        for (let y = 0; y < h; y += 32) {
            c.fillRect(0, y, w, 4);
        }
        c.fillStyle = '#d4e2f2';
        for (let x = 0; x < w; x += 64) {
            c.fillRect(x, 0, 3, h);
        }
    });
    mats.buildingWall = new B.StandardMaterial('matBuildingWall', scene);
    mats.buildingWall.diffuseTexture = wallTex;
    mats.buildingWall.emissiveColor = new B.Color3(0.08, 0.12, 0.19);
    mats.buildingWall.specularColor = new B.Color3(0.2, 0.24, 0.3);

    // 3. Runner's Vision Signal-Red (#ff1744) with crisp white chevrons
    const redTex = createCanvasTex('redVisionTex', 256, 256, (c, w, h) => {
        c.fillStyle = '#ff1744';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        c.lineWidth = 14;
        for (let x = -w; x < w * 2; x += 64) {
            c.beginPath();
            c.moveTo(x, h);
            c.lineTo(x + 48, h * 0.5);
            c.lineTo(x, 0);
            c.stroke();
        }
    });
    mats.redVision = new B.StandardMaterial('matRedVision', scene);
    mats.redVision.diffuseTexture = redTex;
    mats.redVision.emissiveColor = new B.Color3(0.85, 0.06, 0.2);
    mats.redVision.specularColor = new B.Color3(0.6, 0.3, 0.35);

    // Solid glowing crimson trim (for edge cues & gloves)
    mats.redGlow = new B.StandardMaterial('matRedGlow', scene);
    mats.redGlow.diffuseColor = new B.Color3(1.0, 0.09, 0.27);
    mats.redGlow.emissiveColor = new B.Color3(0.95, 0.08, 0.24);

    // 4. Neon Cyan Springboard / Boost Pad
    const cyanTex = createCanvasTex('cyanBoostTex', 256, 256, (c, w, h) => {
        c.fillStyle = '#00d8f5';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#ffffff';
        c.lineWidth = 18;
        for (let y = 32; y < h; y += 72) {
            c.beginPath();
            c.moveTo(28, y + 36);
            c.lineTo(w * 0.5, y);
            c.lineTo(w - 28, y + 36);
            c.stroke();
        }
    });
    mats.cyanBoost = new B.StandardMaterial('matCyanBoost', scene);
    mats.cyanBoost.diffuseTexture = cyanTex;
    mats.cyanBoost.emissiveColor = new B.Color3(0.0, 0.72, 0.92);

    mats.cyanGlow = new B.StandardMaterial('matCyanGlow', scene);
    mats.cyanGlow.diffuseColor = new B.Color3(0.0, 0.96, 1.0);
    mats.cyanGlow.emissiveColor = new B.Color3(0.0, 0.85, 1.0);

    // 5. Industrial HVAC / Solid Obstacle Monolith
    const obsTex = createCanvasTex('obsTex', 256, 256, (c, w, h) => {
        c.fillStyle = '#1b2640';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#33466d';
        c.lineWidth = 6;
        c.strokeRect(10, 10, w - 20, h - 20);
        // Vent louvers
        c.fillStyle = '#0e1526';
        for (let y = 40; y < h - 40; y += 22) {
            c.fillRect(28, y, w - 56, 10);
        }
        // Subtle cyan/magenta hazard band
        c.fillStyle = '#d946ef';
        c.fillRect(0, h - 18, w, 12);
    });
    mats.obstacle = new B.StandardMaterial('matObstacle', scene);
    mats.obstacle.diffuseTexture = obsTex;
    mats.obstacle.emissiveColor = new B.Color3(0.09, 0.04, 0.16);
    mats.obstacle.specularColor = new B.Color3(0.35, 0.4, 0.55);

    // 6. Dark Duct Body
    mats.ductBody = new B.StandardMaterial('matDuctBody', scene);
    mats.ductBody.diffuseColor = new B.Color3(0.24, 0.31, 0.44);
    mats.ductBody.emissiveColor = new B.Color3(0.05, 0.07, 0.12);

    // 7. Translucent Architectural Sky-Beam Glass
    mats.glass = new B.StandardMaterial('matGlass', scene);
    mats.glass.diffuseColor = new B.Color3(0.55, 0.92, 1.0);
    mats.glass.emissiveColor = new B.Color3(0.08, 0.34, 0.48);
    mats.glass.alpha = 0.55;
    mats.glass.specularPower = 80;

    // 8. Background Skyscraper Windows
    const towerTex = createCanvasTex('towerTex', 256, 512, (c, w, h) => {
        c.fillStyle = '#0a1228';
        c.fillRect(0, 0, w, h);
        for (let y = 16; y < h; y += 24) {
            const bandTint = Math.random();
            if (bandTint < 0.18) continue;
            c.fillStyle = bandTint < 0.65 ? '#6ae8ff' : bandTint < 0.88 ? '#e6f4ff' : '#ff4dd2';
            for (let x = 14; x < w - 14; x += 26) {
                if (Math.random() > 0.25) {
                    c.globalAlpha = 0.45 + Math.random() * 0.55;
                    c.fillRect(x, y, 16, 10);
                }
            }
        }
        c.globalAlpha = 1;
    });
    mats.tower = new B.StandardMaterial('matTower', scene);
    mats.tower.diffuseTexture = towerTex;
    mats.tower.emissiveTexture = towerTex;
    mats.tower.emissiveColor = new B.Color3(0.65, 0.72, 0.85);
    mats.tower.disableLighting = true;

    // 9. Infinite Neon Void Grid below the city
    voidGridTex = createCanvasTex('voidGridTex', 512, 512, (c, w, h) => {
        c.fillStyle = '#040614';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = 'rgba(0, 245, 255, 0.55)';
        c.lineWidth = 3;
        for (let i = 0; i <= 8; i++) {
            const p = (i * w) / 8;
            c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.stroke();
        }
        c.strokeStyle = 'rgba(255, 0, 170, 0.48)';
        c.lineWidth = 3;
        for (let i = 0; i <= 8; i++) {
            const p = (i * h) / 8;
            c.beginPath(); c.moveTo(0, p); c.lineTo(w, p); c.stroke();
        }
    }, 28, 36);
    mats.voidGrid = new B.StandardMaterial('matVoidGrid', scene);
    mats.voidGrid.diffuseTexture = voidGridTex;
    mats.voidGrid.emissiveTexture = voidGridTex;
    mats.voidGrid.emissiveColor = new B.Color3(0.85, 0.85, 0.95);
    mats.voidGrid.disableLighting = true;

    // 10. Collectibles
    mats.coin = new B.StandardMaterial('matCoin', scene);
    mats.coin.diffuseColor = new B.Color3(1.0, 0.86, 0.15);
    mats.coin.emissiveColor = new B.Color3(0.95, 0.68, 0.06);

    mats.shield = new B.StandardMaterial('matShield', scene);
    mats.shield.diffuseColor = new B.Color3(0.1, 1.0, 0.5);
    mats.shield.emissiveColor = new B.Color3(0.05, 0.85, 0.42);

    mats.focus = new B.StandardMaterial('matFocus', scene);
    mats.focus.diffuseColor = new B.Color3(0.15, 0.92, 1.0);
    mats.focus.emissiveColor = new B.Color3(0.06, 0.78, 0.98);

    // 11. Runner Limb Materials (Mirror's Edge asymmetric white/red/cyan kit)
    mats.sleeve = new B.StandardMaterial('matSleeve', scene);
    mats.sleeve.diffuseColor = new B.Color3(0.94, 0.96, 0.99);
    mats.sleeve.emissiveColor = new B.Color3(0.16, 0.18, 0.22);

    mats.gloveDark = new B.StandardMaterial('matGloveDark', scene);
    mats.gloveDark.diffuseColor = new B.Color3(0.12, 0.14, 0.2);
    mats.gloveDark.emissiveColor = new B.Color3(0.04, 0.05, 0.08);

    mats.skin = new B.StandardMaterial('matSkin', scene);
    mats.skin.diffuseColor = new B.Color3(0.86, 0.69, 0.58);
    mats.skin.emissiveColor = new B.Color3(0.12, 0.08, 0.06);

    mats.pants = new B.StandardMaterial('matPants', scene);
    mats.pants.diffuseColor = new B.Color3(0.14, 0.17, 0.24);
    mats.pants.emissiveColor = new B.Color3(0.03, 0.04, 0.06);

    mats.spark = new B.StandardMaterial('matSpark', scene);
    mats.spark.diffuseColor = new B.Color3(1, 0.85, 0.5);
    mats.spark.emissiveColor = new B.Color3(1, 0.45, 0.2);
    mats.spark.disableLighting = true;
}

function buildFirstPersonLimbs() {
    limbRig = new B.TransformNode('nvr-limb-rig', scene);
    limbRig.parent = camera;

    function tagGroup(node) {
        for (const m of node.getChildMeshes()) {
            m.renderingGroupId = 1;
            m.isPickable = false;
        }
    }

    function createArm(side) {
        const root = new B.TransformNode(side < 0 ? 'leftArm' : 'rightArm', scene);
        root.parent = limbRig;

        const sleeve = B.MeshBuilder.CreateBox('sleeve', { width: 0.088, height: 0.088, depth: 0.28 }, scene);
        sleeve.parent = root;
        sleeve.position.set(0, 0, -0.05);
        sleeve.material = mats.sleeve;

        const brace = B.MeshBuilder.CreateBox('brace', { width: 0.094, height: 0.094, depth: 0.14 }, scene);
        brace.parent = root;
        brace.position.set(0, 0, 0.11);
        brace.material = mats.gloveDark;

        // Left glove has Mirror's Edge Signal-Red shell; right wrist has Neon Cyan strip
        const accent = B.MeshBuilder.CreateBox('accent', { width: 0.098, height: 0.05, depth: 0.13 }, scene);
        accent.parent = root;
        accent.position.set(0, 0.025, 0.19);
        accent.material = side < 0 ? mats.redGlow : mats.cyanGlow;

        const palm = B.MeshBuilder.CreateBox('palm', { width: 0.084, height: 0.062, depth: 0.11 }, scene);
        palm.parent = root;
        palm.position.set(0, -0.005, 0.22);
        palm.material = side < 0 ? mats.redGlow : mats.gloveDark;

        const fingers = B.MeshBuilder.CreateBox('fingers', { width: 0.078, height: 0.045, depth: 0.065 }, scene);
        fingers.parent = root;
        fingers.position.set(0, -0.01, 0.295);
        fingers.material = mats.skin;

        tagGroup(root);
        return root;
    }

    function createLeg(side) {
        const root = new B.TransformNode(side < 0 ? 'leftLeg' : 'rightLeg', scene);
        root.parent = limbRig;

        const shin = B.MeshBuilder.CreateBox('shin', { width: 0.13, height: 0.13, depth: 0.48 }, scene);
        shin.parent = root;
        shin.position.set(0, 0, 0.24);
        shin.material = mats.pants;

        const stripe = B.MeshBuilder.CreateBox('stripe', { width: 0.138, height: 0.036, depth: 0.46 }, scene);
        stripe.parent = root;
        stripe.position.set(0, 0.04, 0.24);
        stripe.material = mats.sleeve;

        const shoe = B.MeshBuilder.CreateBox('shoe', { width: 0.145, height: 0.16, depth: 0.24 }, scene);
        shoe.parent = root;
        shoe.position.set(0, 0.055, 0.54);
        shoe.material = side < 0 ? mats.redGlow : mats.sleeve;

        const sole = B.MeshBuilder.CreateBox('sole', { width: 0.15, height: 0.04, depth: 0.25 }, scene);
        sole.parent = root;
        sole.position.set(0, -0.015, 0.545);
        sole.material = mats.cyanGlow;

        tagGroup(root);
        return root;
    }

    leftArm = createArm(-1);
    rightArm = createArm(1);
    leftLeg = createLeg(-1);
    rightLeg = createLeg(1);

    // Translucent emerald shield ring in front of peripheral vision when Shield is active
    shieldAuraMesh = B.MeshBuilder.CreateTorus('shieldAura', { diameter: 0.92, thickness: 0.015, tessellation: 28 }, scene);
    shieldAuraMesh.parent = limbRig;
    shieldAuraMesh.position.set(0, 0, 0.65);
    shieldAuraMesh.rotation.x = Math.PI * 0.5;
    shieldAuraMesh.material = mats.shield;
    shieldAuraMesh.renderingGroupId = 1;
    shieldAuraMesh.isVisible = false;
}

function buildSkyAndCity() {
    // Twilight Mirror's Edge sky dome
    const skyTex = createCanvasTex('skyTex', 32, 512, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0.0, '#070c1f');
        g.addColorStop(0.32, '#142754');
        g.addColorStop(0.54, '#2a4d8f');
        g.addColorStop(0.68, '#4684b8');
        g.addColorStop(0.78, '#72c2e8');
        g.addColorStop(0.87, '#22214b');
        g.addColorStop(1.0, '#050714');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
    });
    const skyMat = new B.StandardMaterial('matSky', scene);
    skyMat.diffuseTexture = skyTex;
    skyMat.emissiveTexture = skyTex;
    skyMat.emissiveColor = new B.Color3(1, 1, 1);
    skyMat.disableLighting = true;
    skyMat.backFaceCulling = false;

    skyDome = B.MeshBuilder.CreateSphere('skyDome', { diameter: 640, segments: 18, sideOrientation: B.Mesh.BACKSIDE }, scene);
    skyDome.material = skyMat;
    skyDome.infiniteDistance = true;
    skyDome.isPickable = false;

    // Infinite neon void grid below rooftops
    voidGridPlane = B.MeshBuilder.CreateGround('voidGrid', { width: 260, height: 340, subdivisions: 2 }, scene);
    voidGridPlane.position.set(0, -34, 110);
    voidGridPlane.material = mats.voidGrid;
    voidGridPlane.isPickable = false;

    // Flanking cyberpunk skyscrapers recycled continuously ahead of player
    skylineTowers = [];
    for (let i = 0; i < 28; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const distOut = 19 + (i % 4) * 11 + Math.random() * 6;
        const w = 8 + Math.random() * 8;
        const d = 10 + Math.random() * 12;
        const h = 55 + Math.random() * 65;
        const mesh = B.MeshBuilder.CreateBox('bgTower_' + i, { width: w, height: h, depth: d }, scene);
        mesh.material = mats.tower;
        mesh.isPickable = false;

        // Neon roof crown strip
        const crown = B.MeshBuilder.CreateBox('bgCrown_' + i, { width: w + 0.3, height: 0.45, depth: d + 0.3 }, scene);
        crown.parent = mesh;
        crown.position.y = h * 0.5 - 0.3;
        crown.material = i % 3 === 0 ? mats.redGlow : mats.cyanGlow;
        crown.isPickable = false;

        const zPos = Math.floor(i / 2) * 20 - 20;
        const yTop = -8 + Math.random() * 24;
        mesh.position.set(side * distOut, yTop - h * 0.5, zPos);
        skylineTowers.push({ mesh, h, span: 280, initialZ: zPos });
    }

    // Sleek distant overhead skybridges/arches framing the corridor
    skyArches = [];
    for (let i = 0; i < 6; i++) {
        const arch = B.MeshBuilder.CreateBox('skyArch_' + i, { width: 42, height: 0.9, depth: 2.4 }, scene);
        arch.material = mats.tower;
        arch.isPickable = false;

        const strip = B.MeshBuilder.CreateBox('skyArchStrip_' + i, { width: 42.2, height: 0.22, depth: 2.5 }, scene);
        strip.parent = arch;
        strip.position.y = -0.5;
        strip.material = i % 2 === 0 ? mats.cyanGlow : mats.redGlow;
        strip.isPickable = false;

        const az = i * 48 + 30;
        arch.position.set(0, 17 + (i % 3) * 4, az);
        skyArches.push({ mesh: arch, span: 288, initialZ: az });
    }
}

function initBabylon() {
    if (!B || !B.Engine) {
        return false;
    }
    try {
        engine = new B.Engine(canvas, true, {
            preserveDrawingBuffer: false,
            stencil: true,
            antialias: true,
            powerPreference: 'high-performance'
        });
        engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 2));

        scene = new B.Scene(engine);
        scene.clearColor = new B.Color4(0.05, 0.09, 0.22, 1);
        scene.fogMode = B.Scene.FOGMODE_EXP2;
        scene.fogColor = new B.Color3(0.09, 0.16, 0.31);
        scene.fogDensity = 0.0065;
        scene.setRenderingAutoClearDepthStencil(1, true, false, false);

        camera = new B.UniversalCamera('nvr-camera', new B.Vector3(0, 1.72, 0), scene);
        camera.inputs.clear();
        camera.minZ = 0.08;
        camera.maxZ = 450;
        camera.fov = 1.08;

        glowLayer = new B.GlowLayer('nvr-glow', scene, {
            mainTextureFixedSize: 512,
            blurKernelSize: 28
        });
        glowLayer.intensity = 0.85;

        const hemi = new B.HemisphericLight('hemi', new B.Vector3(0.15, 1, 0.2), scene);
        hemi.diffuse = new B.Color3(0.86, 0.91, 0.97);
        hemi.groundColor = new B.Color3(0.18, 0.1, 0.32);
        hemi.intensity = 0.78;

        const dir = new B.DirectionalLight('sun', new B.Vector3(-0.35, -0.82, -0.45), scene);
        dir.diffuse = new B.Color3(0.95, 0.95, 0.94);
        dir.specular = new B.Color3(0.65, 0.72, 0.85);
        dir.intensity = 0.72;

        runnerLight = new B.PointLight('runnerLight', new B.Vector3(0, 2, 0), scene);
        runnerLight.diffuse = new B.Color3(0.0, 0.95, 1.0);
        runnerLight.range = 18;
        runnerLight.intensity = 0.42;

        buildSharedMaterials();
        buildFirstPersonLimbs();
        buildSkyAndCity();
        syncCanvasSizes();
        return true;
    } catch (err) {
        console.error('Babylon initialization error:', err);
        return false;
    }
}

function syncCanvasSizes() {
    if (engine) {
        engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 2));
        engine.resize();
    }
    if (hudCanvas && frameEl) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.floor(frameEl.clientWidth || canvas.clientWidth || 800));
        const h = Math.max(1, Math.floor(frameEl.clientHeight || canvas.clientHeight || 600));
        if (hudCanvas.width !== Math.floor(w * dpr) || hudCanvas.height !== Math.floor(h * dpr)) {
            hudCanvas.width = Math.floor(w * dpr);
            hudCanvas.height = Math.floor(h * dpr);
        }
    }
}

// =========================================================================
// PROCEDURAL ROOFTOP CHUNK GENERATOR (GUARANTEED SOLVABLE PARKOUR)
// =========================================================================
let chunks = [];
let nextChunkZ = -6;
let currentRoofY = 0;
let chunkIndex = 0;
let activeSparks = [];
let callouts = [];
let currentCue = '';
let targetLock = false;
let deathReason = 'WIPEOUT';
let lookYaw = 0;
let lookPitch = 0;
let targetLookYaw = 0;
let targetLookPitch = 0;
let flyZ = 0;

function addTrickCallout(label, bonus, color = '#00f5ff') {
    callouts.push({
        label,
        bonus,
        color,
        life: 1.05,
        maxLife: 1.05
    });
    if (callouts.length > 4) callouts.shift();
}

function spawnSparkBurst(x, y, z, colorType, count = 10) {
    if (!scene) return;
    const mat = colorType === 'red' ? mats.redGlow : colorType === 'cyan' ? mats.cyanGlow : colorType === 'emerald' ? mats.shield : mats.spark;
    for (let i = 0; i < count; i++) {
        const m = B.MeshBuilder.CreateBox('sp', { size: 0.09 }, scene);
        m.material = mat;
        m.isPickable = false;
        m.position.set(x, y, z);
        activeSparks.push({
            mesh: m,
            vx: (Math.random() - 0.5) * 6,
            vy: Math.random() * 4.5 + 1.2,
            vz: (Math.random() - 0.5) * 5 + player.forwardSpeed * 0.35,
            life: 0.38 + Math.random() * 0.25
        });
    }
}

function makeRoofBuilding(chunk, xCenter, width, zStart, zEnd, yTop, opts = {}) {
    const length = zEnd - zStart;
    const zMid = (zStart + zEnd) * 0.5;
    const bodyHeight = 46;

    // White concrete rooftop slab
    const slab = B.MeshBuilder.CreateBox('roofSlab', { width, height: 0.8, depth: length }, scene);
    slab.position.set(xCenter, yTop - 0.4, zMid);
    slab.material = opts.isBeam ? mats.glass : mats.roof;
    slab.isPickable = false;
    chunk.meshes.push(slab);

    if (!opts.isBeam) {
        // Vertical architectural tower shaft beneath the slab
        const body = B.MeshBuilder.CreateBox('towerBody', { width: width - 0.12, height: bodyHeight, depth: length - 0.12 }, scene);
        body.position.set(xCenter, yTop - 0.8 - bodyHeight * 0.5, zMid);
        body.material = mats.buildingWall;
        body.isPickable = false;
        chunk.meshes.push(body);

        // Glowing cyan edge strips along both rooftop sides
        for (const side of [-1, 1]) {
            const trim = B.MeshBuilder.CreateBox('roofTrim', { width: 0.16, height: 0.18, depth: length }, scene);
            trim.position.set(xCenter + side * (width * 0.5 - 0.08), yTop + 0.05, zMid);
            trim.material = mats.cyanGlow;
            trim.isPickable = false;
            chunk.meshes.push(trim);
        }

        // Runner's Vision Signal-Red Launch Strip at end of roof before a gap
        if (opts.redEdge) {
            const edge = B.MeshBuilder.CreateBox('redLaunch', { width: width - 0.2, height: 0.08, depth: 1.5 }, scene);
            edge.position.set(xCenter, yTop + 0.04, zEnd - 0.75);
            edge.material = mats.redVision;
            edge.isPickable = false;
            chunk.meshes.push(edge);
        }
    }

    chunk.platforms.push({
        xMin: xCenter - width * 0.5,
        xMax: xCenter + width * 0.5,
        zMin: zStart,
        zMax: zEnd,
        yTop,
        kind: opts.isBeam ? 'beam' : 'roof'
    });
}

function makeSpringboard(chunk, xCenter, width, zCenter, yTop) {
    const depth = 2.6;
    const pad = B.MeshBuilder.CreateBox('springPad', { width, height: 0.24, depth }, scene);
    pad.position.set(xCenter, yTop + 0.12, zCenter);
    pad.material = mats.cyanBoost;
    pad.isPickable = false;
    chunk.meshes.push(pad);

    chunk.platforms.push({
        xMin: xCenter - width * 0.5,
        xMax: xCenter + width * 0.5,
        zMin: zCenter - depth * 0.5,
        zMax: zCenter + depth * 0.5,
        yTop: yTop + 0.24,
        kind: 'springboard'
    });
}

function makeVaultRail(chunk, xCenter, width, zCenter, yBase) {
    const height = 0.95;
    const depth = 0.36;
    const bar = B.MeshBuilder.CreateBox('vaultBar', { width, height: 0.24, depth }, scene);
    bar.position.set(xCenter, yBase + height - 0.12, zCenter);
    bar.material = mats.redVision;
    bar.isPickable = false;
    chunk.meshes.push(bar);

    // Architectural white legs
    for (const sx of [-1, 1]) {
        const post = B.MeshBuilder.CreateBox('vaultPost', { width: 0.16, height, depth: 0.22 }, scene);
        post.position.set(xCenter + sx * (width * 0.5 - 0.18), yBase + height * 0.5, zCenter);
        post.material = mats.sleeve;
        post.isPickable = false;
        chunk.meshes.push(post);
    }

    chunk.obstacles.push({
        xMin: xCenter - width * 0.5,
        xMax: xCenter + width * 0.5,
        zMin: zCenter - depth * 0.5,
        zMax: zCenter + depth * 0.5,
        yBottom: yBase,
        yTop: yBase + height,
        kind: 'vault',
        cleared: false,
        nearMissed: false
    });
}

function makeSlideDuct(chunk, xCenter, width, zCenter, yBase) {
    const clearance = 1.15;
    const ductH = 1.5;
    const depth = 1.35;

    const body = B.MeshBuilder.CreateBox('ductBody', { width, height: ductH, depth }, scene);
    body.position.set(xCenter, yBase + clearance + ductH * 0.5, zCenter);
    body.material = mats.ductBody;
    body.isPickable = false;
    chunk.meshes.push(body);

    // Runner's Vision red strip along bottom front/back edge so player reads SLIDE instantly
    const strip = B.MeshBuilder.CreateBox('ductRed', { width: width + 0.08, height: 0.22, depth: depth + 0.12 }, scene);
    strip.position.set(xCenter, yBase + clearance + 0.11, zCenter);
    strip.material = mats.redVision;
    strip.isPickable = false;
    chunk.meshes.push(strip);

    // Support pillars on outer edges
    for (const sx of [-1, 1]) {
        const leg = B.MeshBuilder.CreateBox('ductLeg', { width: 0.26, height: clearance + ductH, depth: 0.42 }, scene);
        leg.position.set(xCenter + sx * (width * 0.5 - 0.13), yBase + (clearance + ductH) * 0.5, zCenter);
        leg.material = mats.sleeve;
        leg.isPickable = false;
        chunk.meshes.push(leg);
    }

    chunk.obstacles.push({
        xMin: xCenter - width * 0.5 + 0.2,
        xMax: xCenter + width * 0.5 - 0.2,
        zMin: zCenter - depth * 0.5,
        zMax: zCenter + depth * 0.5,
        yBottom: yBase + clearance,
        yTop: yBase + clearance + ductH,
        kind: 'duct',
        cleared: false,
        nearMissed: false
    });
}

function makeMonolithBlock(chunk, laneIdx, zCenter, yBase, height = 2.4, depth = 2.1) {
    const xCenter = (laneIdx - 1) * laneWidth;
    const width = 2.1;
    const box = B.MeshBuilder.CreateBox('hvacBlock', { width, height, depth }, scene);
    box.position.set(xCenter, yBase + height * 0.5, zCenter);
    box.material = mats.obstacle;
    box.isPickable = false;
    chunk.meshes.push(box);

    chunk.obstacles.push({
        xMin: xCenter - width * 0.5,
        xMax: xCenter + width * 0.5,
        zMin: zCenter - depth * 0.5,
        zMax: zCenter + depth * 0.5,
        yBottom: yBase,
        yTop: yBase + height,
        kind: 'block',
        cleared: false,
        nearMissed: false
    });
}

function makeWallBillboard(chunk, side, zStart, zEnd, yBase) {
    // side = -1 (left wall), +1 (right wall)
    const length = zEnd - zStart;
    const zMid = (zStart + zEnd) * 0.5;
    const thickness = 0.55;
    const height = 4.6;
    const xCenter = side * (ROOF_HALF_W + 0.18);
    const xFace = xCenter - side * (thickness * 0.5);

    const frame = B.MeshBuilder.CreateBox('wallFrame', { width: thickness, height: height + 0.4, depth: length + 0.4 }, scene);
    frame.position.set(xCenter, yBase + height * 0.5 + 0.3, zMid);
    frame.material = mats.sleeve;
    frame.isPickable = false;
    chunk.meshes.push(frame);

    const panel = B.MeshBuilder.CreateBox('wallRed', { width: thickness + 0.08, height: height - 0.4, depth: length - 0.4 }, scene);
    panel.position.set(xCenter, yBase + height * 0.5 + 0.3, zMid);
    panel.material = mats.redVision;
    panel.isPickable = false;
    chunk.meshes.push(panel);

    chunk.wallPanels.push({
        side,
        xFace,
        zMin: zStart,
        zMax: zEnd,
        yBottom: yBase - 0.2,
        yTop: yBase + height + 0.6
    });
}

function makeCollectible(chunk, laneOrX, yCenter, zCenter, type, isWorldX = false) {
    const x = isWorldX ? laneOrX : (laneOrX - 1) * laneWidth;
    let mesh;
    if (type === 'coin') {
        mesh = B.MeshBuilder.CreatePolyhedron('shard', { type: 1, size: 0.38 }, scene);
        mesh.material = mats.coin;
    } else if (type === 'shield') {
        mesh = B.MeshBuilder.CreateTorus('shieldCore', { diameter: 0.72, thickness: 0.16, tessellation: 16 }, scene);
        mesh.material = mats.shield;
    } else {
        mesh = B.MeshBuilder.CreatePolyhedron('focusCore', { type: 0, size: 0.36 }, scene);
        mesh.material = mats.focus;
    }
    mesh.position.set(x, yCenter, zCenter);
    mesh.isPickable = false;
    chunk.meshes.push(mesh);

    chunk.collectibles.push({
        mesh,
        x,
        y: yCenter,
        z: zCenter,
        baseY: yCenter,
        type,
        collected: false,
        phase: Math.random() * Math.PI * 2
    });
}

function spawnNextChunk(forStartFlythrough = false) {
    const chunk = {
        zStart: nextChunkZ,
        zEnd: nextChunkZ,
        meshes: [],
        platforms: [],
        obstacles: [],
        wallPanels: [],
        collectibles: []
    };

    const refSpeed = forStartFlythrough ? 18 : player.forwardSpeed;
    const maxSafeJumpGap = Math.min(13.5, Math.max(7.2, refSpeed * 0.5));
    const springGap = Math.min(20.5, Math.max(12.5, refSpeed * 0.78));

    if (chunkIndex === 0) {
        // Intro Runway — first 22m completely clear of hazards for fair start & smoke tests
        const len = 46;
        makeRoofBuilding(chunk, 0, totalTrackWidth, nextChunkZ, nextChunkZ + len, currentRoofY, { redEdge: true });
        makeCollectible(chunk, 1, currentRoofY + 1.0, nextChunkZ + 18, 'coin');
        makeCollectible(chunk, 1, currentRoofY + 1.0, nextChunkZ + 22, 'coin');
        // First welcoming Runner's Vision vault rail at z = 26 (well beyond 22m safe zone)
        makeVaultRail(chunk, 0, totalTrackWidth - 0.6, nextChunkZ + 28, currentRoofY);
        makeCollectible(chunk, 1, currentRoofY + 1.45, nextChunkZ + 28, 'coin');
        makeCollectible(chunk, 1, currentRoofY + 1.0, nextChunkZ + 36, 'coin');
        nextChunkZ += len + 7.5;
    } else {
        // Choose chunk archetype based on progression
        const pool = distance < 140
            ? ['vaultTerrace', 'slideDeck', 'wallSingle', 'dropSpring']
            : ['vaultTerrace', 'slideDeck', 'wallSingle', 'wallChain', 'dropSpring', 'skyBeam', 'flowGauntlet'];
        const pick = pool[Math.floor(Math.random() * pool.length)];

        if (pick === 'vaultTerrace') {
            const len = 36 + Math.random() * 8;
            makeRoofBuilding(chunk, 0, totalTrackWidth, nextChunkZ, nextChunkZ + len, currentRoofY, { redEdge: true });
            makeVaultRail(chunk, 0, totalTrackWidth - 0.6, nextChunkZ + 10, currentRoofY);
            const blockLane = Math.floor(Math.random() * 3);
            makeMonolithBlock(chunk, blockLane, nextChunkZ + 21, currentRoofY, 2.5, 2.2);
            const openLane = (blockLane + 1 + Math.floor(Math.random() * 2)) % 3;
            makeCollectible(chunk, openLane, currentRoofY + 1.0, nextChunkZ + 21, 'coin');
            makeVaultRail(chunk, 0, totalTrackWidth - 0.6, nextChunkZ + 30, currentRoofY);
            if (Math.random() < 0.25) makeCollectible(chunk, 1, currentRoofY + 1.5, nextChunkZ + 30, 'shield');
            nextChunkZ += len + (maxSafeJumpGap * (0.72 + Math.random() * 0.22));
        } else if (pick === 'slideDeck') {
            const len = 34 + Math.random() * 8;
            makeRoofBuilding(chunk, 0, totalTrackWidth, nextChunkZ, nextChunkZ + len, currentRoofY, { redEdge: true });
            makeSlideDuct(chunk, 0, totalTrackWidth - 0.4, nextChunkZ + 11, currentRoofY);
            makeCollectible(chunk, 1, currentRoofY + 0.65, nextChunkZ + 11, 'coin');
            makeCollectible(chunk, 1, currentRoofY + 0.65, nextChunkZ + 15, 'coin');
            const laneA = Math.floor(Math.random() * 3);
            makeMonolithBlock(chunk, laneA, nextChunkZ + 23, currentRoofY, 2.6, 2.0);
            makeSlideDuct(chunk, 0, totalTrackWidth - 0.4, nextChunkZ + 30, currentRoofY);
            if (Math.random() < 0.28) makeCollectible(chunk, (laneA + 1) % 3, currentRoofY + 0.9, nextChunkZ + 23, 'focus');
            nextChunkZ += len + (maxSafeJumpGap * (0.75 + Math.random() * 0.2));
        } else if (pick === 'wallSingle') {
            const side = Math.random() < 0.5 ? -1 : 1;
            const entryLen = 14;
            const chasmLen = 15;
            const exitLen = 18;
            makeRoofBuilding(chunk, 0, totalTrackWidth, nextChunkZ, nextChunkZ + entryLen, currentRoofY, { redEdge: true });
            // Giant Runner's Vision Wall-Run Billboard spanning the chasm!
            makeWallBillboard(chunk, side, nextChunkZ + entryLen - 2, nextChunkZ + entryLen + chasmLen + 2, currentRoofY);
            const wallX = side * (ROOF_HALF_W - 0.8);
            makeCollectible(chunk, wallX, currentRoofY + 1.4, nextChunkZ + entryLen + 4, 'coin', true);
            makeCollectible(chunk, wallX, currentRoofY + 1.6, nextChunkZ + entryLen + 8.5, 'coin', true);
            makeCollectible(chunk, wallX, currentRoofY + 1.4, nextChunkZ + entryLen + 12.5, 'coin', true);
            const exitZ = nextChunkZ + entryLen + chasmLen;
            makeRoofBuilding(chunk, 0, totalTrackWidth, exitZ, exitZ + exitLen, currentRoofY, { redEdge: true });
            nextChunkZ = exitZ + exitLen + (maxSafeJumpGap * 0.72);
        } else if (pick === 'wallChain') {
            const firstSide = Math.random() < 0.5 ? -1 : 1;
            const entryLen = 12;
            const wallA = 14;
            const wallB = 14;
            const exitLen = 16;
            makeRoofBuilding(chunk, 0, totalTrackWidth, nextChunkZ, nextChunkZ + entryLen, currentRoofY, { redEdge: true });
            const w1Start = nextChunkZ + entryLen - 1.5;
            const w1End = w1Start + wallA;
            makeWallBillboard(chunk, firstSide, w1Start, w1End, currentRoofY);
            makeCollectible(chunk, firstSide * (ROOF_HALF_W - 0.8), currentRoofY + 1.5, (w1Start + w1End) * 0.5, 'coin', true);

            const w2Start = w1End + 2.2;
            const w2End = w2Start + wallB;
            makeWallBillboard(chunk, -firstSide, w2Start, w2End, currentRoofY);
            makeCollectible(chunk, -firstSide * (ROOF_HALF_W - 0.8), currentRoofY + 1.5, (w2Start + w2End) * 0.5, 'focus', true);

            const exitZ = w2End + 1.5;
            makeRoofBuilding(chunk, 0, totalTrackWidth, exitZ, exitZ + exitLen, currentRoofY, { redEdge: true });
            nextChunkZ = exitZ + exitLen + (maxSafeJumpGap * 0.72);
        } else if (pick === 'dropSpring') {
            const upperLen = 22;
            makeRoofBuilding(chunk, 0, totalTrackWidth, nextChunkZ, nextChunkZ + upperLen, currentRoofY, { redEdge: true });
            makeVaultRail(chunk, 0, totalTrackWidth - 0.6, nextChunkZ + 10, currentRoofY);
            // Cyan springboard near the edge for a massive skyline leap + drop
            makeSpringboard(chunk, 0, 3.6, nextChunkZ + upperLen - 2.2, currentRoofY);
            const dropAmount = 3.2 + Math.random() * 1.4;
            const nextY = Math.max(-6, Math.min(8, currentRoofY - dropAmount));
            const lowerStart = nextChunkZ + upperLen + springGap * 0.78;
            const lowerLen = 26;
            makeRoofBuilding(chunk, 0, totalTrackWidth, lowerStart, lowerStart + lowerLen, nextY, { redEdge: true });
            makeCollectible(chunk, 1, currentRoofY + 2.8, nextChunkZ + upperLen + springGap * 0.35, 'coin');
            makeCollectible(chunk, 1, nextY + 1.0, lowerStart + 10, Math.random() < 0.4 ? 'shield' : 'coin');
            currentRoofY = nextY;
            nextChunkZ = lowerStart + lowerLen + (maxSafeJumpGap * 0.75);
        } else if (pick === 'skyBeam') {
            const entryLen = 12;
            const beamLen = 22;
            const exitLen = 14;
            const beamLane = Math.floor(Math.random() * 3);
            const beamX = (beamLane - 1) * laneWidth;
            makeRoofBuilding(chunk, 0, totalTrackWidth, nextChunkZ, nextChunkZ + entryLen, currentRoofY, { redEdge: true });
            const beamStart = nextChunkZ + entryLen + 4.5;
            makeRoofBuilding(chunk, beamX, 2.5, beamStart, beamStart + beamLen, currentRoofY + 0.15, { isBeam: true });
            for (let z = beamStart + 4; z < beamStart + beamLen - 2; z += 5) {
                makeCollectible(chunk, beamLane, currentRoofY + 1.1, z, 'coin');
            }
            const exitZ = beamStart + beamLen + 4.5;
            makeRoofBuilding(chunk, 0, totalTrackWidth, exitZ, exitZ + exitLen, currentRoofY, { redEdge: true });
            nextChunkZ = exitZ + exitLen + (maxSafeJumpGap * 0.72);
        } else {
            // Flow Gauntlet: Vault -> Slide -> Dual Monolith -> Springboard Boost
            const len = 46;
            makeRoofBuilding(chunk, 0, totalTrackWidth, nextChunkZ, nextChunkZ + len, currentRoofY, { redEdge: true });
            makeVaultRail(chunk, 0, totalTrackWidth - 0.6, nextChunkZ + 9, currentRoofY);
            makeSlideDuct(chunk, 0, totalTrackWidth - 0.4, nextChunkZ + 20, currentRoofY);
            const openLane = Math.floor(Math.random() * 3);
            for (let l = 0; l < 3; l++) {
                if (l !== openLane) makeMonolithBlock(chunk, l, nextChunkZ + 31, currentRoofY, 2.6, 2.1);
                else makeCollectible(chunk, l, currentRoofY + 1.0, nextChunkZ + 31, 'coin');
            }
            makeSpringboard(chunk, 0, 4.0, nextChunkZ + len - 2.0, currentRoofY);
            // Slight upward climb back toward 0 when low
            if (currentRoofY < 0) currentRoofY = Math.min(4, currentRoofY + 1.8);
            nextChunkZ += len + springGap * 0.74;
        }
    }

    chunk.zEnd = nextChunkZ;
    chunks.push(chunk);
    chunkIndex++;
}

function clearAllChunks() {
    for (const chunk of chunks) {
        for (const m of chunk.meshes) {
            m.dispose(false, false);
        }
    }
    chunks = [];
    for (const sp of activeSparks) sp.mesh.dispose(false, false);
    activeSparks = [];
}

function maintainWorldChunks(refZ, forStartFlythrough = false) {
    while (nextChunkZ < refZ + 240) {
        spawnNextChunk(forStartFlythrough);
    }
    while (chunks.length && chunks[0].zEnd < refZ - 36) {
        const old = chunks.shift();
        for (const m of old.meshes) {
            m.dispose(false, false);
        }
    }
}

// =========================================================================
// INPUT HANDLING (KEYBOARD, MOUSE LOOK, TOUCH SWIPES & MOBILE BUTTONS)
// =========================================================================
const keys = {};
let touchSX = 0;
let touchSY = 0;
let steeringTouch = null;
let steeringDragged = false;

function moveLane(dir) {
    const minX = laneWidth * 0.5 - player.width * 0.5;
    const maxX = (laneCount - 0.5) * laneWidth - player.width * 0.5;
    if (dir < 0) {
        player.x = Math.max(minX, player.x - laneWidth);
    } else {
        player.x = Math.min(maxX, player.x + laneWidth);
    }
    playSound(440, 0.045, 'sine', 0.045);
}

function triggerJumpInput() {
    player.jumpBuffer = 0.16;
}

function triggerSlideInput() {
    player.slideBuffer = 0.18;
    if (player.grounded && player.moveState === 'run') {
        startSlide();
    } else if (!player.grounded && player.moveState === 'wallrun') {
        // Release from wall-run cleanly
        player.moveState = 'air';
        player.wallCooldown = 0.35;
        player.wallSide = 0;
    }
}

document.addEventListener('keydown', (e) => {
    if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
    if (e.repeat && ['Space', 'KeyP', 'Escape', 'KeyM', 'KeyF'].includes(e.code)) return;

    const wasDown = !!keys[e.code];
    keys[e.code] = true;

    if (e.code === 'Space') {
        if (gameState === 'start') startGame();
        else if (gameState === 'gameOver') restartGame();
        else if (gameState === 'playing' && !wasDown) triggerJumpInput();
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameState === 'playing') pauseGame();
        else if (gameState === 'paused') resumeGame();
    }

    if (e.code === 'KeyM') toggleMute();

    if (gameState === 'playing' && !wasDown) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
            player.x = Math.max(0.2, player.x - 0.55);
            playSound(380, 0.035, 'sine', 0.03);
        }
        if (e.code === 'ArrowRight' || e.code === 'KeyD') {
            player.x = Math.min(totalTrackWidth - player.width - 0.2, player.x + 0.55);
            playSound(380, 0.035, 'sine', 0.03);
        }
        if (e.code === 'KeyW' || e.code === 'ArrowUp') {
            triggerJumpInput();
        }
        if (e.code === 'KeyS' || e.code === 'ArrowDown' || e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
            triggerSlideInput();
        }
    }

    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
        e.preventDefault();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

// Subtle mouse-look parallax (no pointer lock required)
canvas.addEventListener('mousemove', (e) => {
    if (gameState !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    targetLookYaw = nx * 0.16;
    targetLookPitch = ny * 0.08;
});
canvas.addEventListener('mouseleave', () => {
    targetLookYaw = 0;
    targetLookPitch = 0;
});

// Touch Controls — preserves exact single-lane swipe + tap halves + jump/slide vertical swipes
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (steeringTouch !== null) return;
    initAudio();
    const touch = e.changedTouches[0];
    steeringTouch = touch.identifier;
    steeringDragged = gameState !== 'playing';
    const rect = canvas.getBoundingClientRect();
    touchSX = touch.clientX - rect.left;
    touchSY = touch.clientY - rect.top;

    if (gameState === 'start') startGame();
    else if (gameState === 'gameOver') restartGame();
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (gameState !== 'playing') return;
    const touch = Array.from(e.changedTouches).find(c => c.identifier === steeringTouch);
    if (!touch) return;
    const rect = canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    const dx = x - touchSX;
    const dy = y - touchSY;

    if (Math.abs(dx) > 24 || Math.abs(dy) > 24) {
        steeringDragged = true;
        if (Math.abs(dx) > Math.abs(dy)) {
            moveLane(dx > 0 ? 1 : -1);
        } else if (dy < 0) {
            triggerJumpInput();
        } else {
            triggerSlideInput();
        }
        touchSX = x;
        touchSY = y;
    }
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    const touch = Array.from(e.changedTouches).find(c => c.identifier === steeringTouch);
    if (!touch) return;
    steeringTouch = null;
    if (gameState !== 'playing' || steeringDragged) return;
    const rect = canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    if (Math.abs(x - touchSX) < 24 && Math.abs(y - touchSY) < 24) {
        moveLane(x < rect.width * 0.5 ? -1 : 1);
    }
}, { passive: false });

canvas.addEventListener('touchcancel', (e) => {
    if (Array.from(e.changedTouches).some(c => c.identifier === steeringTouch)) {
        steeringTouch = null;
    }
});
window.addEventListener('blur', () => {
    steeringTouch = null;
});

// Coarse-pointer on-screen parkour buttons
(function installTouchButtons() {
    if (!frameEl || document.querySelector('.neon-runner-btns')) return;
    frameEl.addEventListener('touchmove', (ev) => {
        if (gameState === 'playing') ev.preventDefault();
    }, { passive: false });

    const wrap = document.createElement('div');
    wrap.className = 'neon-runner-btns';

    const leftCluster = document.createElement('div');
    leftCluster.className = 'nvr-touch-cluster';
    const leftBtn = document.createElement('button');
    leftBtn.textContent = '◀';
    leftBtn.setAttribute('aria-label', 'Strafe left');
    const rightBtn = document.createElement('button');
    rightBtn.textContent = '▶';
    rightBtn.setAttribute('aria-label', 'Strafe right');

    const rightActions = document.createElement('div');
    rightActions.className = 'nvr-touch-actions';
    const jumpBtn = document.createElement('button');
    jumpBtn.className = 'nvr-btn-jump';
    jumpBtn.textContent = 'JUMP';
    jumpBtn.setAttribute('aria-label', 'Jump or Vault');
    const slideBtn = document.createElement('button');
    slideBtn.className = 'nvr-btn-slide';
    slideBtn.textContent = 'SLIDE';
    slideBtn.setAttribute('aria-label', 'Slide or Roll');

    const bind = (btn, fn) => {
        btn.addEventListener('touchstart', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            initAudio();
            if (gameState === 'playing') fn();
            else if (gameState === 'start') startGame();
            else restartGame();
        }, { passive: false });
        btn.addEventListener('mousedown', (ev) => {
            ev.stopPropagation();
            if (gameState === 'playing') fn();
        });
    };

    bind(leftBtn, () => moveLane(-1));
    bind(rightBtn, () => moveLane(1));
    bind(jumpBtn, triggerJumpInput);
    bind(slideBtn, triggerSlideInput);

    leftCluster.appendChild(leftBtn);
    leftCluster.appendChild(rightBtn);
    rightActions.appendChild(jumpBtn);
    rightActions.appendChild(slideBtn);
    wrap.appendChild(leftCluster);
    wrap.appendChild(rightActions);
    frameEl.appendChild(wrap);
})();

// Template Overlay Buttons
document.getElementById('TEMPLATE-4weird-start-btn').addEventListener('click', startGame);
document.getElementById('TEMPLATE-4weird-resume-btn').addEventListener('click', resumeGame);
document.getElementById('TEMPLATE-4weird-restart-btn').addEventListener('click', restartGame);
document.getElementById('TEMPLATE-4weird-play-again-btn').addEventListener('click', restartGame);

// Fullscreen Bindings
document.getElementById('TEMPLATE-4weird-fullscreen-btn').addEventListener('click', () => {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (frameEl.requestFullscreen) frameEl.requestFullscreen().catch(() => {});
        else if (frameEl.webkitRequestFullscreen) frameEl.webkitRequestFullscreen();
    } else if (document.exitFullscreen) {
        document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
    }
});

// =========================================================================
// PARKOUR PHYSICS & GAMEPLAY LOOP
// =========================================================================
function addFlow(amount) {
    player.flow = Math.min(100, player.flow + amount);
    player.flowMult = 1 + Math.floor(player.flow / 25);
    if (player.flowMult > player.peakFlow) player.peakFlow = player.flowMult;
}

function startSlide() {
    player.moveState = 'slide';
    player.slideTimer = 0.56;
    player.speedBurst = Math.max(player.speedBurst, 2.5);
    sfxSlide();
    spawnSparkBurst(player.renderX, player.y + 0.15, player.z + 0.6, 'cyan', 6);
}

function startVault(obs) {
    player.moveState = 'vault';
    player.vaultTimer = 0.25;
    player.vaultStartY = player.y;
    player.vaultEndY = obs.yTop + 0.12;
    player.vy = 4.6;
    player.grounded = false;
    player.jumpBuffer = 0;
    player.speedBurst = Math.max(player.speedBurst, 3.8);
    obs.cleared = true;
    player.tricks++;
    addFlow(18);
    bonusScore += 25 * player.flowMult;
    addTrickCallout('SPEED VAULT', `+${25 * player.flowMult}m`, '#ff3d63');
    sfxVault();
    spawnSparkBurst(player.renderX, obs.yTop, obs.zMin, 'red', 10);
}

function executeJump() {
    player.jumpBuffer = 0;
    if (player.moveState === 'wallrun') {
        // Wall-Kick off billboard
        player.vy = 10.2;
        player.vxBoost = -player.wallSide * 7.2;
        player.wallSide = 0;
        player.wallCooldown = 0.26;
        player.moveState = 'air';
        player.speedBurst = Math.max(player.speedBurst, 4.5);
        player.tricks++;
        addFlow(24);
        bonusScore += 40 * player.flowMult;
        addTrickCallout('WALL-KICK', `+${40 * player.flowMult}m`, '#00f5ff');
        sfxWallKick();
        spawnSparkBurst(player.renderX, player.y + 1.0, player.z + 0.3, 'red', 12);
        return;
    }
    player.vy = 10.6;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.moveState = 'air';
    player.fallPeakY = player.y;
    sfxJump();
}

function findSupportingPlatform(worldX, zPos, currentY, prevY) {
    let best = null;
    const footPad = 0.32;
    for (const chunk of chunks) {
        if (zPos < chunk.zStart - 2 || zPos > chunk.zEnd + 2) continue;
        for (const p of chunk.platforms) {
            if (worldX >= p.xMin - footPad && worldX <= p.xMax + footPad && zPos >= p.zMin - 0.35 && zPos <= p.zMax + 0.35) {
                if (prevY >= p.yTop - 0.85 && currentY <= p.yTop + 0.42) {
                    if (!best || p.yTop > best.yTop) best = p;
                }
            }
        }
    }
    return best;
}

function updateParkourStep() {
    const shiftHeld = !!(keys['ShiftLeft'] || keys['ShiftRight']);
    const wantFocus = shiftHeld && player.focus > 4;
    if (wantFocus && !player.focusActive) sfxFocus(true);
    if (!wantFocus && player.focusActive) sfxFocus(false);
    player.focusActive = wantFocus;

    if (player.focusActive) {
        player.focus = Math.max(0, player.focus - 28 * DT);
    } else {
        player.focus = Math.min(100, player.focus + 7.5 * DT);
    }
    if (player.slowMoTimer > 0) player.slowMoTimer = Math.max(0, player.slowMoTimer - DT);

    const focusScale = player.focusActive ? 0.54 : (player.slowMoTimer > 0 ? 0.68 : 1.0);
    const speedMult = Number.isFinite(window.speedMultiplier) && window.speedMultiplier > 0 ? window.speedMultiplier : 1;
    const dt = DT * focusScale * speedMult;

    // Progress speed with distance + Flow + bursts
    player.baseSpeed = Math.min(32, 17.5 + distance * 0.0085);
    player.speedBurst = Math.max(0, player.speedBurst - 4.2 * dt);
    const targetForward = player.baseSpeed + player.flowMult * 0.85 + player.speedBurst;
    player.forwardSpeed += (targetForward - player.forwardSpeed) * Math.min(1, 6 * dt);
    speed = Number((player.forwardSpeed / 4.2).toFixed(2));

    // Smooth lateral keyboard strafe (works alongside discrete mobile/arrow nudges)
    const strafeSpeed = 9.2;
    if (keys['ArrowLeft'] || keys['KeyA']) {
        player.x -= strafeSpeed * dt;
    }
    if (keys['ArrowRight'] || keys['KeyD']) {
        player.x += strafeSpeed * dt;
    }
    if (Math.abs(player.vxBoost) > 0.05) {
        player.x += player.vxBoost * dt;
        player.vxBoost *= Math.pow(0.08, dt);
    } else {
        player.vxBoost = 0;
    }

    // Clamp lateral logical position within rooftop/wall corridor
    player.x = Math.max(0.18, Math.min(totalTrackWidth - player.width - 0.18, player.x));

    // Advance forward along +Z
    const dz = player.forwardSpeed * dt;
    player.z += dz;
    distance = Math.max(distance, player.z + bonusScore);

    // Passive Flow decay when idle
    player.flow = Math.max(0, player.flow - 2.6 * dt);
    player.flowMult = 1 + Math.floor(player.flow / 25);

    // Timers
    if (player.coyoteTimer > 0) player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    if (player.jumpBuffer > 0) player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
    if (player.slideBuffer > 0) player.slideBuffer = Math.max(0, player.slideBuffer - dt);
    if (player.wallCooldown > 0) player.wallCooldown = Math.max(0, player.wallCooldown - dt);
    if (player.shield) {
        player.shieldTimer--;
        if (player.shieldTimer <= 0) player.shield = false;
    }
    if (player.shakeTimer > 0) player.shakeTimer = Math.max(0, player.shakeTimer - dt);

    const worldX = toWorldX(player.x);
    const prevY = player.y;

    // State-specific vertical physics
    if (player.moveState === 'vault') {
        player.vaultTimer -= dt;
        const t = 1 - Math.max(0, player.vaultTimer) / 0.25;
        player.y = player.vaultStartY + (player.vaultEndY - player.vaultStartY) * Math.sin(t * Math.PI * 0.5) + Math.sin(t * Math.PI) * 0.35;
        if (player.vaultTimer <= 0) {
            player.moveState = 'air';
            player.vy = 2.4;
        }
    } else if (player.moveState === 'wallrun') {
        player.wallTimer -= dt;
        player.vy -= 3.6 * dt; // Low gravity while sprinting across wall
        player.y += player.vy * dt;
        const wp = player.wallPanel;
        const stillInZ = wp && player.z >= wp.zMin - 0.2 && player.z <= wp.zMax + 0.2;
        const stillNearX = wp && Math.abs(worldX - wp.xFace) < 1.8;
        if (!stillInZ || !stillNearX || player.wallTimer <= 0 || player.y < wp.yBottom) {
            player.moveState = 'air';
            player.wallSide = 0;
            player.wallCooldown = 0.25;
        } else if (Math.random() < 0.35) {
            spawnSparkBurst(wp.xFace - player.wallSide * 0.1, player.y + 1.1, player.z + 0.4, 'red', 1);
        }
    } else {
        // Normal run / slide / roll / air gravity
        if (!player.grounded) {
            player.vy -= 26.5 * dt;
            player.y += player.vy * dt;
            if (player.y > player.fallPeakY) player.fallPeakY = player.y;
        } else {
            player.vy = 0;
            // Verify still standing on a platform
            const under = findSupportingPlatform(worldX, player.z, player.y - 0.05, player.y + 0.2);
            if (!under) {
                player.grounded = false;
                player.coyoteTimer = 0.13;
                player.fallPeakY = player.y;
                if (player.moveState === 'run') player.moveState = 'air';
            } else {
                player.y = under.yTop;
                if (under.kind === 'springboard') {
                    player.vy = 14.8;
                    player.grounded = false;
                    player.moveState = 'air';
                    player.speedBurst = Math.max(player.speedBurst, 5.2);
                    player.fallPeakY = player.y + 4;
                    player.tricks++;
                    addFlow(20);
                    bonusScore += 25 * player.flowMult;
                    addTrickCallout('BOOST LEAP', `+${25 * player.flowMult}m`, '#00f5ff');
                    sfxWallKick();
                    spawnSparkBurst(worldX, player.y + 0.2, player.z + 0.4, 'cyan', 12);
                }
            }
        }
    }

    // Check landing from air
    if (!player.grounded && player.vy <= 0 && player.moveState !== 'wallrun' && player.moveState !== 'vault') {
        const land = findSupportingPlatform(worldX, player.z, player.y, prevY);
        if (land) {
            const drop = player.fallPeakY - land.yTop;
            player.y = land.yTop;
            player.vy = 0;
            player.grounded = true;
            if (drop > 2.1 && (player.slideBuffer > 0 || keys['KeyS'] || keys['ArrowDown'] || keys['KeyC'])) {
                player.moveState = 'roll';
                player.rollTimer = 0.42;
                player.slideBuffer = 0;
                player.speedBurst = Math.max(player.speedBurst, 3.0);
                player.tricks++;
                addFlow(22);
                bonusScore += 30 * player.flowMult;
                addTrickCallout('CLEAN ROLL', `+${30 * player.flowMult}m`, '#00f5ff');
                sfxRoll();
            } else {
                if (drop > 1.8) {
                    player.landDip = Math.min(0.42, drop * 0.11);
                    player.shakeTimer = 0.16;
                    player.shakeAmp = 0.05;
                    sfxStep(false);
                } else {
                    player.landDip = 0.14;
                }
                if (player.moveState !== 'slide') player.moveState = 'run';
            }
        }
    }

    // Slide & Roll durations
    if (player.moveState === 'slide') {
        player.slideTimer -= dt;
        if (player.slideTimer <= 0) {
            player.moveState = player.grounded ? 'run' : 'air';
        }
    } else if (player.moveState === 'roll') {
        player.rollTimer -= dt;
        if (player.rollTimer <= 0) {
            player.moveState = player.grounded ? 'run' : 'air';
        }
    }

    // Wall-Run auto-latch when near a red billboard
    if (!player.grounded && player.wallCooldown <= 0 && player.moveState === 'air') {
        for (const chunk of chunks) {
            if (player.z < chunk.zStart - 2 || player.z > chunk.zEnd + 2) continue;
            for (const wp of chunk.wallPanels) {
                if (player.z >= wp.zMin && player.z <= wp.zMax && player.y >= wp.yBottom && player.y <= wp.yTop) {
                    if (Math.abs(worldX - wp.xFace) < 1.35) {
                        player.moveState = 'wallrun';
                        player.wallSide = wp.side;
                        player.wallPanel = wp;
                        player.wallTimer = 1.45;
                        player.vy = Math.max(player.vy, 1.8);
                        player.fallPeakY = player.y;
                        player.tricks++;
                        addFlow(15);
                        addTrickCallout('WALL-RUN', 'JUMP TO KICK', '#ff3d63');
                        sfxStep(true);
                        break;
                    }
                }
            }
            if (player.moveState === 'wallrun') break;
        }
    }

    // Jump execution (ground, coyote, or wall-kick)
    if (player.jumpBuffer > 0) {
        if (player.grounded || player.coyoteTimer > 0 || player.moveState === 'wallrun') {
            executeJump();
        }
    }

    // Footstep cadence & stride phase
    if (player.grounded && player.moveState === 'run') {
        player.stridePhase += dz * 0.72;
        const stepIdx = Math.floor(player.stridePhase / Math.PI);
        if (stepIdx !== player.lastStepIdx) {
            player.lastStepIdx = stepIdx;
            sfxStep(false);
        }
    } else if (player.moveState === 'wallrun') {
        player.stridePhase += dz * 0.92;
        const stepIdx = Math.floor(player.stridePhase / Math.PI);
        if (stepIdx !== player.lastStepIdx) {
            player.lastStepIdx = stepIdx;
            sfxStep(true);
        }
    }

    // Obstacles, Runner's Vision target lock, Vault trigger & Near-Misses
    targetLock = false;
    currentCue = '';
    const headHeight = (player.moveState === 'slide' || player.moveState === 'roll') ? 0.66 : 1.66;
    const playerBottom = player.y + 0.08;
    const playerTop = player.y + headHeight;
    const halfBody = 0.34;

    for (const chunk of chunks) {
        if (player.z < chunk.zStart - 8 || player.z > chunk.zEnd + 8) continue;

        for (const obs of chunk.obstacles) {
            const distZ = obs.zMin - player.z;
            if (distZ > 0 && distZ < 14 && (obs.kind === 'vault' || obs.kind === 'duct')) {
                targetLock = true;
                if (distance < 160) {
                    currentCue = obs.kind === 'vault' ? 'SPACE / ↑  TO SPEED VAULT' : 'S / ↓  TO SLIDE UNDER';
                }
            }

            // Context-sensitive Speed Vault
            if (obs.kind === 'vault' && !obs.cleared) {
                const inX = worldX + halfBody > obs.xMin && worldX - halfBody < obs.xMax;
                const nearVaultZ = player.z >= obs.zMin - 1.9 && player.z <= obs.zMax + 0.4;
                if (inX && nearVaultZ && (player.jumpBuffer > 0 || player.y >= obs.yBottom + 0.28)) {
                    startVault(obs);
                    continue;
                }
            }

            // Check slide clearance bonus on ducts
            if (obs.kind === 'duct' && !obs.cleared && player.z > obs.zMax && player.z < obs.zMax + 1.5) {
                const inX = worldX + halfBody > obs.xMin && worldX - halfBody < obs.xMax;
                if (inX && playerTop <= obs.yBottom) {
                    obs.cleared = true;
                    player.tricks++;
                    addFlow(16);
                    bonusScore += 20 * player.flowMult;
                    addTrickCallout('POWER SLIDE', `+${20 * player.flowMult}m`, '#00f5ff');
                }
            }

            // Collision overlap check
            const overlapZ = player.z + 0.32 > obs.zMin && player.z - 0.32 < obs.zMax;
            const overlapX = worldX + halfBody > obs.xMin && worldX - halfBody < obs.xMax;
            const overlapY = playerTop > obs.yBottom && playerBottom < obs.yTop;

            if (overlapZ && overlapX && overlapY) {
                if (player.shield || window.gameDebug?.godMode) {
                    if (!window.gameDebug?.godMode) player.shield = false;
                    obs.yTop = -999; // shatter obstacle out of collision
                    obs.yBottom = -1000;
                    player.shakeTimer = 0.22;
                    player.shakeAmp = 0.08;
                    addTrickCallout('SHIELD BREAK', 'KEPT RUNNING', '#10ff88');
                    sfxShield();
                    spawnSparkBurst(worldX, player.y + 1.0, obs.zMin, 'emerald', 16);
                } else {
                    sfxCrash();
                    spawnSparkBurst(worldX, player.y + 1.0, obs.zMin, 'red', 18);
                    deathReason = obs.kind === 'duct' ? 'HIT OVERHEAD DUCT' : obs.kind === 'vault' ? 'CLIPPED VAULT RAIL' : 'IMPACTED ROOFTOP BLOCK';
                    gameOver();
                    return;
                }
            } else if (!obs.nearMissed && obs.kind === 'block' && overlapZ && overlapY) {
                const gapX = Math.min(Math.abs((worldX + halfBody) - obs.xMin), Math.abs(obs.xMax - (worldX - halfBody)));
                if (gapX < 1.15) {
                    obs.nearMissed = true;
                    addFlow(10);
                    bonusScore += 10 * player.flowMult;
                    addTrickCallout('NEAR MISS', `+${10 * player.flowMult}m`, '#fde047');
                    playSound(880, 0.07, 'sine', 0.06);
                }
            }
        }

        // Wall-run beginner prompt
        if (distance < 160 && !currentCue) {
            for (const wp of chunk.wallPanels) {
                const dzWall = wp.zMin - player.z;
                if (dzWall > -4 && dzWall < 14) {
                    targetLock = true;
                    currentCue = wp.side < 0 ? 'STRAFE LEFT + JUMP ON RED BILLBOARD' : 'STRAFE RIGHT + JUMP ON RED BILLBOARD';
                    break;
                }
            }
        }

        // Collectibles pickup
        for (const col of chunk.collectibles) {
            if (col.collected) continue;
            const dx = worldX - col.x;
            const dy = (player.y + headHeight * 0.55) - col.y;
            const dzCol = player.z - col.z;
            if (dx * dx + dy * dy + dzCol * dzCol < 1.95) {
                col.collected = true;
                col.mesh.isVisible = false;
                if (col.type === 'coin') {
                    bonusScore += 50 * player.flowMult;
                    addFlow(8);
                    addTrickCallout('DATA SHARD', `+${50 * player.flowMult}m`, '#fde047');
                    sfxShard(player.flowMult);
                    spawnSparkBurst(col.x, col.y, col.z, 'spark', 8);
                } else if (col.type === 'shield') {
                    player.shield = true;
                    player.shieldTimer = 360; // 6s
                    addTrickCallout('KINETIC SHIELD', '1 HIT / FALL SAVE', '#10ff88');
                    sfxShield();
                    spawnSparkBurst(col.x, col.y, col.z, 'emerald', 12);
                } else {
                    player.focus = 100;
                    player.slowMoTimer = 1.4;
                    addTrickCallout('FOCUS CORE', 'SLOW-MO RECHARGED', '#00f5ff');
                    sfxFocus(true);
                    spawnSparkBurst(col.x, col.y, col.z, 'cyan', 12);
                }
            }
        }
    }

    // Void fall check (with Shield rescue!)
    if (player.y < -14) {
        if (player.shield || window.gameDebug?.godMode) {
            if (!window.gameDebug?.godMode) player.shield = false;
            player.y = currentRoofY + 4.5;
            player.vy = 13.5;
            player.x = laneWidth * 1.5 - player.width * 0.5;
            player.moveState = 'air';
            player.fallPeakY = player.y;
            addTrickCallout('VOID RESCUE', 'SHIELD BOOST', '#10ff88');
            sfxShield();
        } else {
            sfxCrash();
            deathReason = 'FELL INTO THE NEON VOID';
            gameOver();
            return;
        }
    }

    // Update sparks, callouts, and smooth render coordinates
    for (let i = activeSparks.length - 1; i >= 0; i--) {
        const sp = activeSparks[i];
        sp.life -= dt;
        if (sp.life <= 0) {
            sp.mesh.dispose(false, false);
            activeSparks.splice(i, 1);
        } else {
            sp.vy -= 14 * dt;
            sp.mesh.position.x += sp.vx * dt;
            sp.mesh.position.y += sp.vy * dt;
            sp.mesh.position.z += sp.vz * dt;
            sp.mesh.scaling.setAll(Math.max(0.1, sp.life * 2.2));
        }
    }
    for (let i = callouts.length - 1; i >= 0; i--) {
        callouts[i].life -= DT;
        if (callouts[i].life <= 0) callouts.splice(i, 1);
    }

    // Smooth camera lateral tracking & Mirror's Edge head dynamics
    const targetRenderX = player.moveState === 'wallrun' && player.wallPanel
        ? player.wallPanel.xFace - player.wallSide * 0.62
        : worldX;
    player.renderX += (targetRenderX - player.renderX) * Math.min(1, 16 * DT);

    const targetEye = (player.moveState === 'slide') ? 0.62
        : (player.moveState === 'roll') ? 0.52
        : (player.moveState === 'vault') ? 1.54
        : 1.72;
    player.eyeHeight += (targetEye - player.eyeHeight) * Math.min(1, 14 * DT);
    player.landDip *= Math.pow(0.015, DT);

    const bobAmp = reducedMotion ? 0.015 : 0.068;
    const targetBob = (player.grounded && player.moveState === 'run') ? Math.sin(player.stridePhase * 2) * bobAmp : 0;
    player.bobOffset += (targetBob - player.bobOffset) * Math.min(1, 18 * DT);

    const strafeInput = (keys['ArrowRight'] || keys['KeyD'] ? 1 : 0) - (keys['ArrowLeft'] || keys['KeyA'] ? 1 : 0);
    const targetRoll = player.moveState === 'wallrun'
        ? (reducedMotion ? player.wallSide * 0.1 : player.wallSide * 0.28)
        : (reducedMotion ? 0 : -strafeInput * 0.055 + (player.moveState === 'slide' ? -0.06 : 0));
    player.camRoll += (targetRoll - player.camRoll) * Math.min(1, 11 * DT);

    const targetPitch = player.moveState === 'roll'
        ? (1 - player.rollTimer / 0.42) * Math.PI * 2
        : (player.moveState === 'vault' ? -0.14 : (player.moveState === 'slide' ? 0.07 : 0));
    if (player.moveState === 'roll') {
        player.camPitchBias = targetPitch;
    } else {
        player.camPitchBias += (targetPitch - player.camPitchBias) * Math.min(1, 12 * DT);
    }

    lookYaw += (targetLookYaw - lookYaw) * Math.min(1, 10 * DT);
    lookPitch += (targetLookPitch - lookPitch) * Math.min(1, 10 * DT);

    // Maintain procedural rooftops & background skyline
    maintainWorldChunks(player.z, false);
    updateEnvironmentAndCamera(dt);
}

function updateEnvironmentAndCamera(dt) {
    if (!scene || !camera) return;

    const refZ = gameState === 'start' ? flyZ : player.z;
    const timeSec = performance.now() * 0.001;

    // Scroll infinite Neon Void Grid under the skyline
    if (voidGridPlane && voidGridTex) {
        voidGridPlane.position.z = refZ + 115;
        voidGridTex.vOffset = -(refZ * 0.105) % 1;
    }

    // Recycle skyscrapers & arches
    for (const t of skylineTowers) {
        if (t.mesh.position.z < refZ - 42) {
            t.mesh.position.z += t.span;
        }
    }
    for (const a of skyArches) {
        if (a.mesh.position.z < refZ - 30) {
            a.mesh.position.z += a.span;
        }
    }

    // Animate collectible crystals
    for (const chunk of chunks) {
        for (const col of chunk.collectibles) {
            if (col.collected) continue;
            col.mesh.rotation.y += 2.2 * dt;
            col.mesh.position.y = col.baseY + Math.sin(timeSec * 3.4 + col.phase) * 0.16;
        }
    }

    if (gameState === 'start') {
        // Live first-person Mirror's Edge flythrough on Start screen
        const swayX = Math.sin(timeSec * 0.45) * 2.4;
        camera.position.set(swayX, 3.6 + Math.sin(timeSec * 1.1) * 0.25, flyZ);
        camera.rotation.set(0.08, swayX * -0.04, Math.sin(timeSec * 0.45) * -0.04);
        camera.fov = 1.12;
        if (limbRig) limbRig.setEnabled(false);
        if (runnerLight) runnerLight.position.set(swayX, 3.2, flyZ + 4);
        return;
    }

    if (limbRig) limbRig.setEnabled(true);

    // Camera position & rotation
    let shakeX = 0;
    let shakeY = 0;
    if (player.shakeTimer > 0 && !reducedMotion) {
        shakeX = (Math.random() - 0.5) * player.shakeAmp;
        shakeY = (Math.random() - 0.5) * player.shakeAmp;
    }

    const camY = player.y + player.eyeHeight - player.landDip + player.bobOffset + shakeY;
    camera.position.set(player.renderX + shakeX, camY, player.z);
    camera.rotation.set(player.camPitchBias + lookPitch, lookYaw, player.camRoll);

    // Dynamic FOV widens with Flow & speed, narrows cleanly in Focus Slow-Mo
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    const baseFov = aspect < 0.9 ? 1.24 : 1.06;
    const speedFov = Math.max(0, (player.forwardSpeed - 17) * 0.014) + (player.focusActive ? -0.1 : 0);
    const targetFov = Math.max(0.88, Math.min(1.42, baseFov + speedFov));
    camera.fov += (targetFov - camera.fov) * Math.min(1, 9 * DT);

    // Runner dynamic light
    if (runnerLight) {
        runnerLight.position.set(player.renderX, camY + 0.5, player.z + 2.5);
        if (player.moveState === 'wallrun') runnerLight.diffuse.set(1.0, 0.12, 0.28);
        else if (player.shield) runnerLight.diffuse.set(0.1, 1.0, 0.52);
        else runnerLight.diffuse.set(0.0, 0.92, 1.0);
    }

    // Animate First-Person 3D Arms & Legs
    animateRunnerLimbs(timeSec);
}

function animateRunnerLimbs(timeSec) {
    if (!leftArm || !rightArm || !leftLeg || !rightLeg) return;

    const p = player.stridePhase;
    const swing = Math.sin(p);
    const liftL = Math.max(0, Math.cos(p));
    const liftR = Math.max(0, -Math.cos(p));

    if (player.moveState === 'vault') {
        // Both hands plant forward & push off the red vault rail
        leftArm.position.set(-0.28, -0.22, 0.62);
        leftArm.rotation.set(0.32, 0.12, 0.15);
        rightArm.position.set(0.28, -0.22, 0.62);
        rightArm.rotation.set(0.32, -0.12, -0.15);
        leftLeg.position.set(-0.22, -0.52, 0.45);
        leftLeg.rotation.set(-0.45, 0, 0);
        rightLeg.position.set(0.22, -0.48, 0.35);
        rightLeg.rotation.set(-0.35, 0, 0);
    } else if (player.moveState === 'wallrun') {
        // Wall-side hand reaches out and braces against the billboard
        const ws = player.wallSide;
        if (ws < 0) {
            leftArm.position.set(-0.42, -0.04, 0.54);
            leftArm.rotation.set(-0.15, -0.55, 0.25);
            rightArm.position.set(0.36, -0.26 + swing * 0.04, 0.5 + swing * 0.08);
            rightArm.rotation.set(0.15, -0.1, -0.2);
        } else {
            rightArm.position.set(0.42, -0.04, 0.54);
            rightArm.rotation.set(-0.15, 0.55, -0.25);
            leftArm.position.set(-0.36, -0.26 - swing * 0.04, 0.5 - swing * 0.08);
            leftArm.rotation.set(0.15, 0.1, 0.2);
        }
        leftLeg.position.set(-0.2, -1.1, 0.2);
        rightLeg.position.set(0.2, -1.1, 0.2);
    } else if (player.moveState === 'slide') {
        // Iconic Mirror's Edge Slide: boots & legs shoot into the lower frame!
        leftLeg.position.set(-0.18, -0.34, 0.55);
        leftLeg.rotation.set(-0.16, 0.06, 0.05);
        rightLeg.position.set(0.2, -0.39, 0.42);
        rightLeg.rotation.set(-0.08, -0.05, -0.08);

        leftArm.position.set(-0.38, -0.16, 0.46);
        leftArm.rotation.set(-0.1, 0.28, 0.35);
        rightArm.position.set(0.38, -0.22, 0.48);
        rightArm.rotation.set(0.15, -0.25, -0.25);
    } else if (!player.grounded) {
        // Airborne reach & balance
        leftArm.position.set(-0.36, -0.18 + Math.sin(timeSec * 8) * 0.02, 0.54);
        leftArm.rotation.set(-0.22, 0.18, 0.18);
        rightArm.position.set(0.36, -0.2 - Math.sin(timeSec * 8) * 0.02, 0.52);
        rightArm.rotation.set(-0.18, -0.18, -0.18);
        leftLeg.position.set(-0.2, -0.95, 0.25);
        rightLeg.position.set(0.2, -0.95, 0.25);
    } else {
        // Rhythmic sprint pump
        leftArm.position.set(-0.33, -0.26 + liftL * 0.075, 0.46 + swing * 0.15);
        leftArm.rotation.set(0.12 - swing * 0.28, 0.16, 0.08);
        rightArm.position.set(0.33, -0.26 + liftR * 0.075, 0.46 - swing * 0.15);
        rightArm.rotation.set(0.12 + swing * 0.28, -0.16, -0.08);

        leftLeg.position.set(-0.2, -1.15, 0.15);
        rightLeg.position.set(0.2, -1.15, 0.15);
    }

    if (shieldAuraMesh) {
        shieldAuraMesh.isVisible = !!player.shield;
        if (player.shield) {
            shieldAuraMesh.rotation.z = timeSec * 1.4;
        }
    }
}

// =========================================================================
// 2D MIRROR'S EDGE HUD OVERLAY CANVAS (#nvr-hud-canvas)
// =========================================================================
function drawHud() {
    if (!hudCtx || !hudCanvas) return;
    const w = hudCanvas.width;
    const h = hudCanvas.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    hudCtx.clearRect(0, 0, w, h);

    if (gameState !== 'playing' && gameState !== 'paused') return;

    hudCtx.save();
    hudCtx.scale(dpr, dpr);
    const vw = w / dpr;
    const vh = h / dpr;
    const cx = vw * 0.5;
    const cy = vh * 0.5;
    const compact = vw < 560;

    // Subtle Mirror's Edge peripheral edge tint (Wall-Run red / Focus cyan / Shield emerald)
    if (player.moveState === 'wallrun') {
        const g = hudCtx.createLinearGradient(player.wallSide < 0 ? 0 : vw, 0, cx, 0);
        g.addColorStop(0, 'rgba(255, 23, 68, 0.28)');
        g.addColorStop(1, 'rgba(255, 23, 68, 0)');
        hudCtx.fillStyle = g;
        hudCtx.fillRect(0, 0, vw, vh);
    } else if (player.focusActive || player.slowMoTimer > 0) {
        const rg = hudCtx.createRadialGradient(cx, cy, Math.min(vw, vh) * 0.28, cx, cy, Math.max(vw, vh) * 0.72);
        rg.addColorStop(0, 'rgba(0, 245, 255, 0)');
        rg.addColorStop(1, 'rgba(0, 245, 255, 0.22)');
        hudCtx.fillStyle = rg;
        hudCtx.fillRect(0, 0, vw, vh);
    }

    // Dynamic radial speed-lines when Flow >= 2 or sprinting fast
    const flowIntensity = Math.max(0, (player.flow - 15) / 85);
    if (flowIntensity > 0.05 && !reducedMotion) {
        const t = performance.now() * 0.008;
        const count = 18;
        hudCtx.lineWidth = 1.4;
        for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2 + Math.sin(t + i) * 0.03;
            const rInner = Math.min(vw, vh) * (0.36 + ((i * 7 + t * 2) % 10) * 0.015);
            const rOuter = Math.max(vw, vh) * 0.72;
            hudCtx.strokeStyle = i % 3 === 0
                ? `rgba(255, 23, 68, ${flowIntensity * 0.35})`
                : `rgba(220, 248, 255, ${flowIntensity * 0.28})`;
            hudCtx.beginPath();
            hudCtx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
            hudCtx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
            hudCtx.stroke();
        }
    }

    // Iconic Mirror's Edge Center Reticle
    const retColor = player.focusActive ? '#00f5ff' : (targetLock ? '#ff1744' : 'rgba(255, 255, 255, 0.85)');
    hudCtx.fillStyle = retColor;
    hudCtx.beginPath();
    hudCtx.arc(cx, cy, targetLock ? 4 : 2.6, 0, Math.PI * 2);
    hudCtx.fill();
    if (targetLock || player.focusActive) {
        hudCtx.strokeStyle = retColor;
        hudCtx.lineWidth = 1.6;
        hudCtx.save();
        hudCtx.translate(cx, cy);
        hudCtx.rotate(Math.PI * 0.25);
        hudCtx.strokeRect(-9, -9, 18, 18);
        hudCtx.restore();
    }

    // Top-Left Telemetry: Distance + Flow Bar
    const pad = compact ? 14 : 24;
    hudCtx.textAlign = 'left';
    hudCtx.fillStyle = '#ffffff';
    hudCtx.shadowColor = 'rgba(6, 12, 28, 0.85)';
    hudCtx.shadowBlur = 8;
    hudCtx.font = `800 ${compact ? 24 : 32}px Orbitron, system-ui, sans-serif`;
    hudCtx.fillText(`${Math.floor(distance)}m`, pad, pad + 24);

    // Flow bar
    const barW = compact ? 120 : 168;
    hudCtx.shadowBlur = 0;
    hudCtx.fillStyle = 'rgba(8, 14, 32, 0.76)';
    hudCtx.fillRect(pad, pad + 34, barW, 8);
    const flowGrad = hudCtx.createLinearGradient(pad, 0, pad + barW, 0);
    flowGrad.addColorStop(0, '#ff1744');
    flowGrad.addColorStop(1, '#00f5ff');
    hudCtx.fillStyle = flowGrad;
    hudCtx.fillRect(pad, pad + 34, barW * (player.flow / 100), 8);

    hudCtx.font = `700 ${compact ? 11 : 12}px Orbitron, system-ui, sans-serif`;
    hudCtx.shadowColor = 'rgba(6, 12, 28, 0.9)';
    hudCtx.shadowBlur = 6;
    hudCtx.fillStyle = player.flowMult > 1 ? '#00f5ff' : '#f8fafc';
    hudCtx.fillText(`FLOW x${player.flowMult}`, pad, pad + 58);

    // Top-Right Telemetry: Speed & Focus Slow-Mo Bar
    hudCtx.textAlign = 'right';
    hudCtx.fillStyle = '#ffffff';
    hudCtx.font = `700 ${compact ? 15 : 18}px Orbitron, system-ui, sans-serif`;
    hudCtx.fillText(`${player.forwardSpeed.toFixed(1)} m/s`, vw - pad, pad + 20);

    const focusW = compact ? 96 : 132;
    hudCtx.shadowBlur = 0;
    hudCtx.fillStyle = 'rgba(8, 14, 32, 0.76)';
    hudCtx.fillRect(vw - pad - focusW, pad + 30, focusW, 7);
    hudCtx.fillStyle = player.focusActive ? '#ffffff' : '#00f5ff';
    hudCtx.fillRect(vw - pad - focusW, pad + 30, focusW * (player.focus / 100), 7);

    hudCtx.shadowColor = 'rgba(6, 12, 28, 0.9)';
    hudCtx.shadowBlur = 6;
    hudCtx.font = '700 11px Orbitron, system-ui, sans-serif';
    hudCtx.fillStyle = player.focusActive ? '#00f5ff' : '#f8fafc';
    hudCtx.fillText(player.focusActive ? 'FOCUS ACTIVE' : 'FOCUS [SHIFT]', vw - pad, pad + 53);

    if (player.shield) {
        hudCtx.fillStyle = '#10ff88';
        hudCtx.fillText(`SHIELD ${(player.shieldTimer / 60).toFixed(1)}s`, vw - pad, pad + 70);
    }
    hudCtx.shadowBlur = 0;

    // Floating Parkour Trick Callouts
    hudCtx.textAlign = 'center';
    for (let i = 0; i < callouts.length; i++) {
        const c = callouts[i];
        const alpha = Math.min(1, c.life / 0.35);
        const yOff = cy - 68 - i * 28 - (1 - c.life / c.maxLife) * 20;
        hudCtx.globalAlpha = alpha;
        hudCtx.font = `800 ${compact ? 14 : 17}px Orbitron, system-ui, sans-serif`;
        hudCtx.fillStyle = c.color;
        hudCtx.shadowColor = 'rgba(0,0,0,0.85)';
        hudCtx.shadowBlur = 8;
        hudCtx.fillText(`${c.label}  ${c.bonus}`, cx, yOff);
        hudCtx.shadowBlur = 0;
    }
    hudCtx.globalAlpha = 1;

    // Contextual Beginner Runner's Vision Prompt
    if (currentCue) {
        hudCtx.font = `700 ${compact ? 12 : 14}px Orbitron, system-ui, sans-serif`;
        const textW = hudCtx.measureText(currentCue).width + 26;
        hudCtx.fillStyle = 'rgba(8, 14, 32, 0.78)';
        hudCtx.strokeStyle = '#ff1744';
        hudCtx.lineWidth = 1.5;
        hudCtx.fillRect(cx - textW * 0.5, vh - (compact ? 112 : 68), textW, 30);
        hudCtx.strokeRect(cx - textW * 0.5, vh - (compact ? 112 : 68), textW, 30);
        hudCtx.fillStyle = '#ffffff';
        hudCtx.fillText(currentCue, cx, vh - (compact ? 92 : 48));
    }

    hudCtx.restore();
}

// =========================================================================
// GAME LIFECYCLE (START, PAUSE, RESUME, GAME OVER, LOOP)
// =========================================================================
function resetPlayerState() {
    distance = 0;
    bonusScore = 0;
    speed = 4;
    deathReason = 'WIPEOUT';
    callouts = [];
    currentCue = '';
    targetLock = false;

    player.x = laneWidth * 1.5 - player.width * 0.5; // exact center lane
    player.y = 0;
    player.z = 0;
    player.vy = 0;
    player.vxBoost = 0;
    player.renderX = toWorldX(player.x);
    player.eyeHeight = 1.72;
    player.forwardSpeed = 17.5;
    player.baseSpeed = 17.5;
    player.moveState = 'run';
    player.grounded = true;
    player.wasGrounded = true;
    player.coyoteTimer = 0;
    player.jumpBuffer = 0;
    player.slideBuffer = 0;
    player.slideTimer = 0;
    player.rollTimer = 0;
    player.vaultTimer = 0;
    player.wallSide = 0;
    player.wallTimer = 0;
    player.wallCooldown = 0;
    player.wallPanel = null;
    player.stridePhase = 0;
    player.lastStepIdx = 0;
    player.bobOffset = 0;
    player.landDip = 0;
    player.camRoll = 0;
    player.camPitchBias = 0;
    player.fallPeakY = 0;
    player.flow = 0;
    player.flowMult = 1;
    player.peakFlow = 1;
    player.tricks = 0;
    player.focus = 100;
    player.focusActive = false;
    player.slowMoTimer = 0;
    player.shield = false;
    player.shieldTimer = 0;
    player.speedBurst = 0;
    player.shakeTimer = 0;

    clearAllChunks();
    for (const t of skylineTowers) t.mesh.position.z = t.initialZ;
    for (const a of skyArches) a.mesh.position.z = a.initialZ;
    nextChunkZ = -6;
    currentRoofY = 0;
    chunkIndex = 0;
    maintainWorldChunks(0, false);
}

function startGame() {
    neonClock.reset();
    if (animationId) cancelAnimationFrame(animationId);
    initAudio();

    resetPlayerState();
    gameState = 'playing';

    if (startScreenEl) startScreenEl.classList.add('hidden');
    if (pauseScreenEl) pauseScreenEl.classList.add('hidden');
    if (gameOverScreenEl) gameOverScreenEl.classList.add('hidden');

    syncCanvasSizes();
    updateEnvironmentAndCamera(DT);
    if (scene) scene.render();
    drawHud();
    animationId = requestAnimationFrame(gameLoop);
}

function pauseGame() {
    if (gameState !== 'playing') return;
    gameState = 'paused';
    if (pauseScreenEl) pauseScreenEl.classList.remove('hidden');
    if (animationId) cancelAnimationFrame(animationId);
}

function resumeGame() {
    if (gameState !== 'paused') return;
    neonClock.reset();
    gameState = 'playing';
    if (pauseScreenEl) pauseScreenEl.classList.add('hidden');
    animationId = requestAnimationFrame(gameLoop);
}

function gameOver() {
    gameState = 'gameOver';
    const finalMeters = Math.floor(distance);
    if (finalMeters > highScore) {
        highScore = finalMeters;
        neonWriteRecord('neonVoidRunnerHighScore', highScore);
        if (highScoreEl) highScoreEl.textContent = highScore + 'm';
    }

    if (finalScoreEl) finalScoreEl.textContent = finalMeters;
    if (highScoreFinalEl) highScoreFinalEl.textContent = highScore;
    if (finalFlowEl) finalFlowEl.textContent = `x${player.peakFlow}`;
    if (finalTricksEl) finalTricksEl.textContent = String(player.tricks);
    if (deathReasonEl) deathReasonEl.textContent = deathReason;
    if (gameOverScreenEl) gameOverScreenEl.classList.remove('hidden');

    if (animationId) cancelAnimationFrame(animationId);
    drawHud();
}

function restartGame() {
    startGame();
}

function gameLoop(timestamp = performance.now()) {
    if (gameState !== 'playing') return;

    neonClock.advance(timestamp, updateParkourStep, () => gameState === 'playing');
    if (scene) scene.render();
    drawHud();

    if (gameState === 'playing') {
        animationId = requestAnimationFrame(gameLoop);
    }
}

function startFlythroughLoop() {
    if (gameState !== 'start') return;
    flyZ += 0.22;
    maintainWorldChunks(flyZ, true);
    updateEnvironmentAndCamera(DT);
    if (scene) scene.render();
    requestAnimationFrame(startFlythroughLoop);
}

// =========================================================================
// BOOTSTRAP, RESIZE, POSTMESSAGE BRIDGE & DEBUG API
// =========================================================================
const babylonReady = initBabylon();
if (babylonReady) {
    maintainWorldChunks(0, true);
    startFlythroughLoop();
} else if (hudCtx) {
    syncCanvasSizes();
    hudCtx.fillStyle = '#071124';
    hudCtx.fillRect(0, 0, hudCanvas.width, hudCanvas.height);
    hudCtx.fillStyle = '#ff3d63';
    hudCtx.font = 'bold 18px Orbitron, sans-serif';
    hudCtx.textAlign = 'center';
    hudCtx.fillText('WebGL is required for 3D Runner mode.', hudCanvas.width * 0.5, hudCanvas.height * 0.5);
}

window.addEventListener('resize', syncCanvasSizes);
window.addEventListener('fourweird-resize', syncCanvasSizes);
document.addEventListener('fullscreenchange', syncCanvasSizes);
document.addEventListener('webkitfullscreenchange', syncCanvasSizes);

window.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SET_GAME_SPEED') {
        const s = parseFloat(event.data.speed);
        if (!isNaN(s) && s > 0) window.speedMultiplier = s;
    }
    if (event.data && event.data.type === 'SET_MUTED') {
        setMuted(!!event.data.muted);
    }
});

window.addEventListener('fourweird-mute', (e) => {
    if (e && e.detail && typeof e.detail.muted === 'boolean') setMuted(e.detail.muted);
});
window.addEventListener('fourweird-pause', pauseGame);
window.addEventListener('fourweird-resume', resumeGame);

// In-game fullscreen overlay (shell also provides global FS)
(function () {
    function toggleFS() {
        try {
            if (!document.fullscreenElement && !document.webkitFullscreenElement) {
                const el = document.documentElement;
                if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
                else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
            } else if (document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            }
        } catch (_) {}
    }
    const b = document.createElement('button');
    b.id = 'neon-fs-void';
    b.textContent = '⛶';
    b.title = 'Toggle fullscreen (F)';
    b.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFS();
    });
    frameEl.appendChild(b);
    canvas.addEventListener('fw-dblclick-disabled', toggleFS);
    document.addEventListener('keydown', (e) => {
        if (e.code === 'KeyF') toggleFS();
    });
})();

// Developer Debugging API
window.gameDebug = {
    name: 'Neon Void Runner',
    getScore: () => Math.floor(distance),
    setScore: (s) => {
        distance = Number(s) || 0;
    },
    getHealth: () => 100,
    setHealth: () => {},
    win: () => {
        bonusScore += 500;
        distance += 500;
    },
    lose: () => {
        gameOver();
    },
    godMode: false,
    toggleGodMode: function () {
        this.godMode = !this.godMode;
        return this.godMode;
    }
};

// A hidden game must never keep consuming lives or retain held controls.
(function installSessionLifecycle() {
    function releaseControls() {
        Object.keys(keys).forEach((key) => {
            keys[key] = false;
        });
    }
    function suspend() {
        releaseControls();
        if (gameState === 'playing') {
            pauseGame();
            const resume = document.getElementById('TEMPLATE-4weird-resume-btn');
            if (resume) resume.focus({ preventScroll: true });
        }
    }
    window.addEventListener('blur', suspend);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) suspend();
    });
    window.addEventListener('pagehide', suspend);
})();
