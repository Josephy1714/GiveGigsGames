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
                // NVR+13 hitstop micro-freeze — skip sim ticks while frozen
                if (typeof player !== 'undefined' && player.hitstop > 0) {
                    player.hitstop = Math.max(0, player.hitstop - step / 1000);
                    break;
                }
                updateStep();
                steps++;
            }
            if (steps === 5) accumulator = Math.min(accumulator, step);
        }
    };
}
const neonClock = createNeonClock();

// Adaptive mobile perf governor: drop render scale / glow before dropping frames
let perfEMA = 16.7;
let perfLastT = 0;
let moteTimer = 0;
let perfTier = 0; // 0 full, 1 reduced, 2 minimal
let perfGoodFrames = 0;
function perfBaseScale() {
    const coarse = (() => { try { return window.matchMedia && window.matchMedia('(pointer: coarse)').matches; } catch (_) { return false; } })();
    return 1 / Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2);
}
function applyPerfTier() {
    if (!engine) return;
    try {
        engine.setHardwareScalingLevel(perfBaseScale() * (perfTier === 0 ? 1 : perfTier === 1 ? 1.45 : 2.0));
        if (typeof glowLayer !== 'undefined' && glowLayer) {
            glowLayer.intensity = perfTier === 0 ? 0.85 : perfTier === 1 ? 0.55 : 0.0;
            glowLayer.enabled = perfTier < 2;
        }
    } catch (_) {}
}
function perfObserve(timestamp) {
    if (perfLastT) {
        const d = Math.min(120, Math.max(0, timestamp - perfLastT));
        perfEMA += (d - perfEMA) * 0.05;
        if (perfEMA > 25 && perfTier < 2) {
            perfTier++;
            perfGoodFrames = 0;
            applyPerfTier();
        } else if (perfEMA < 14.5 && perfTier > 0) {
            if (++perfGoodFrames > 900) {
                perfTier--;
                perfGoodFrames = 0;
                applyPerfTier();
            }
        } else {
            perfGoodFrames = 0;
        }
    }
    perfLastT = timestamp;
}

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
const LADDER_TIME = 0.55;
const BARREL_BLAST = 4.4;

let gameState = 'start';
let distance = 0;
let bonusScore = 0;
let highScore = neonReadRecord('neonVoidRunnerHighScore');
let maxLives = Math.max(3, Math.min(5, neonReadRecord('neonVoidRunnerMaxLives') || 3));
let gunLevel = Math.max(1, Math.min(5, neonReadRecord('neonVoidRunnerGunLevel') || 1));

// Permanent run-stat upgrades: max unlocked persists, active level can be dialed
// down from max on the menu screens.
const STAT_DEFS = [
    { key: 'accel', name: 'ACCELERATION', color: '#00f5ff' },
    { key: 'speed', name: 'TOP SPEED', color: '#fbbf24' },
    { key: 'jump', name: 'JUMP HEIGHT', color: '#34d399' }
];
const statUp = {};
for (const def of STAT_DEFS) {
    const max = Math.max(0, Math.min(5, neonReadRecord('neonVoidRunner' + def.key + 'Max') || 0));
    const lvl = Math.max(0, Math.min(max, neonReadRecord('neonVoidRunner' + def.key + 'Lvl') || 0));
    statUp[def.key] = { max, lvl };
}
function statMax(key) { return (statUp[key] && statUp[key].max) || 0; }
function statLvl(key) { return (statUp[key] && statUp[key].lvl) || 0; }
function jumpMult() { return 1 + statLvl('jump') * 0.05; }
let speed = 4; // legacy multiplier metric displayed/tracked alongside m/s
let animationId = null;
let reducedMotion = false;
// NVR2+08 reduced-motion: OS default + persisted pause toggle
(function nvrInitReducedMotion() {
    try {
        const stored = localStorage.getItem('neonVoidRunnerReducedMotion');
        if (stored === '1') reducedMotion = true;
        else if (stored === '0') reducedMotion = false;
        else reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
        try {
            reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        } catch (_2) {}
    }
    try {
        window.NeonVoidAAA && window.NeonVoidAAA.emit('a11y', { reducedMotion });
    } catch (_) {}
})();

function nvrSyncPauseMotionBtn() {
    const motionBtn = document.getElementById('nvr-pause-motion-btn');
    if (!motionBtn) return;
    motionBtn.textContent = reducedMotion ? 'Reduced Motion: ON' : 'Reduced Motion: OFF';
    motionBtn.classList.toggle('is-on', reducedMotion);
}

function setNvrReducedMotion(on, persist) {
    reducedMotion = !!on;
    if (persist !== false) {
        try { localStorage.setItem('neonVoidRunnerReducedMotion', reducedMotion ? '1' : '0'); } catch (_) {}
    }
    try { document.documentElement.toggleAttribute('data-nvr-reduced-motion', reducedMotion); } catch (_) {}
    try { window.NeonVoidAAA && window.NeonVoidAAA.emit('a11y', { reducedMotion }); } catch (_) {}
    nvrSyncPauseMotionBtn();
}

function nvrHasStoredMotionPref() {
    try {
        const s = localStorage.getItem('neonVoidRunnerReducedMotion');
        return s === '0' || s === '1';
    } catch (_) { return false; }
}

if (highScoreEl) highScoreEl.textContent = highScore + 'm';

// Winding 3D Path Spine: maps path-relative lateral player.x onto a curving world corridor
let spinePoints = [{ z: -20, x: 0 }, { z: 30, x: 0 }];
let currentPathX = 0;
let smoothPathYaw = 0;
let curveRoll = 0;

function resetSpine() {
    spinePoints = [{ z: -20, x: 0 }, { z: 30, x: 0 }];
    currentPathX = 0;
    smoothPathYaw = 0;
    curveRoll = 0;
}

function pushSpinePoint(z, x) {
    const last = spinePoints[spinePoints.length - 1];
    if (!last || z > last.z + 0.05) {
        spinePoints.push({ z, x });
    } else if (Math.abs(z - last.z) <= 0.05) {
        last.x = x;
    }
}

function pruneSpine(minZ) {
    while (spinePoints.length > 3 && spinePoints[1].z < minZ) {
        spinePoints.shift();
    }
}

function getPathCenterAt(zPos) {
    if (!spinePoints.length) return 0;
    if (zPos <= spinePoints[0].z) return spinePoints[0].x;
    for (let i = 0; i < spinePoints.length - 1; i++) {
        const a = spinePoints[i];
        const b = spinePoints[i + 1];
        if (zPos <= b.z) {
            const span = Math.max(0.001, b.z - a.z);
            const t = (zPos - a.z) / span;
            return a.x + (b.x - a.x) * t;
        }
    }
    return spinePoints[spinePoints.length - 1].x;
}

function getPathYawAt(zPos) {
    const x0 = getPathCenterAt(zPos);
    const x1 = getPathCenterAt(zPos + 14);
    return Math.atan2(x1 - x0, 14);
}

function toWorldX(logicalX, zPos = player.z) {
    return getPathCenterAt(zPos) + (logicalX + player.width * 0.5) - totalTrackWidth * 0.5;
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
    moveState: 'run', // 'run' | 'air' | 'vault' | 'slide' | 'wallrun' | 'roll' | 'ladder'
    grounded: true,
    wasGrounded: true,
    currentPlatform: null,
    coyoteTimer: 0,
    jumpBuffer: 0,
    slideBuffer: 0,
    slideTimer: 0,
    rollTimer: 0,
    vaultTimer: 0,
    vaultDuration: 0.28,
    ladder: null,
    coil: false,
    wallKickPose: 0,
    combatBrace: 0,
    hitConfirm: 0,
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
    lives: 1,
    maxLives: 1,
    iFrames: 0,
    damageSlow: 0,
    airJumpsLeft: 0,
    lowGravTimer: 0,
    doubleJumpTimer: 0,
    gunCooldown: 0,
    gunRecoil: 0,
    muzzleFlash: 0,
    weaponId: 'pistol',
    weaponAmmo: Infinity,
    weaponSpin: 0,
    animLandKick: 0,
    animJumpStretch: 0,
    animVaultPunch: 0,
    animSlideKick: 0,
    animWallPump: 0,
    animAimYaw: 0,
    animAimPitch: 0,
    animStrafeLean: 0,
    animFovPunch: 0,
    animHitFlash: 0,
    droneKick: 0,
    color: '#00f5ff',
    // NVR+01 assist + meta feel flags
    assist: false,
    hitstop: 0,
    grazeStreak: 0,
    chainCount: 0,
    chainTimer: 0,
    chainLast: '',
    focusHeldTouch: false,
    runKills: 0,
    runShards: 0,
    runBiomes: null,
    perfectLands: 0,
    // NVRBIG+016–022 big-polish runtime fields
    wallClimbStamina: 100,
    heatSprint: 0,
    stylePoints: 0,
    pistolKillStreak: 0,
    slideCancelReady: 0,
    lockOnSticky: 0,
    hipfireBloom: 0,
    parryWindow: 0,
    magmaHeat: 0,
    zipBeamTimer: 0,
    magnetPull: 0,
    springChain: 0,
    overchargeShots: 0,
    vaultRedirect: 0,
    nvrBigPrevMove: 'run'
};

// NVRBIG+000 bridge — fail-open hooks for aaa/polish/100-big.js
function nvrBigHook(name, payload) {
    try {
        const H = window.__nvrBigHooks;
        if (H && typeof H[name] === 'function') return H[name](payload);
    } catch (_) { /* garnish */ }
}

// NVR+02 meta progression / ghost / achievements
let assistMode = !!(function () {
    try { return localStorage.getItem('neonVoidRunnerAssist') === '1'; } catch (_) { return false; }
})();
player.assist = assistMode;
let lifetimeMeters = neonReadRecord('neonVoidRunnerLifetimeMeters');
let ghostBestSamples = [];
try {
    ghostBestSamples = JSON.parse(localStorage.getItem('neonVoidRunnerGhost') || '[]');
    if (!Array.isArray(ghostBestSamples)) ghostBestSamples = [];
} catch (_) { ghostBestSamples = []; }
let ghostRunSamples = [];
let ghostLastSampleZ = -999;
let ghostMesh = null; // NVR2+03 3D ghost silhouette
let ghostTrailMeshes = [];
let nvrMusicOn = false;
let nvrMusicBiome = '';
let nvrMusicDucked = false;
let droneThreat = 0; // NVR2+04 combat telegraph intensity 0..1
let lastShareDataUrl = '';
let runTimeSec = 0;
let nvrDailyBiome = 'roof';
let lastAtmosphereBiome = null;
let barrelHintTimer = 0;
let achievements = {};
try {
    achievements = JSON.parse(localStorage.getItem('neonVoidRunnerAchievements') || '{}') || {};
} catch (_) { achievements = {}; }

// Combat pools (player shots, enemy shots, live drones)
let playerBullets = [];
let enemyBullets = [];
let priorityEnemy = null;
let manualTarget = null;
let blastWarning = 0;
let enemyShotWarn = 0; // NVR2+10 enemy shot telegraph ring decay
let blastLight = null;
let blastLightTime = 0;
const blastRings = [];
let touchStrafeHeld = 0; // -1 / 0 / +1 from mobile hold buttons
let gunVisualParts = [];

// Mid-run arsenal — pickups swap your held gun until ammo runs dry
const WEAPON_DEFS = {
    pistol: {
        id: 'pistol', name: 'PULSE PISTOL', color: '#00f5ff',
        fireRate: 0.30, damage: 1, pellets: 1, spread: 0.05, speed: 46, life: 0.85,
        recoil: 0.16, flash: 0.08, ammo: Infinity, style: 'pistol', projectile: 'bolt',
        pitch: 920, explosive: 0, homing: 0
    },
    prismPistol: {
        id: 'prismPistol', name: 'PRISM PISTOL', color: '#a78bfa',
        fireRate: 0.21, damage: 1.55, pellets: 1, spread: 0.027, speed: 60, life: 0.85,
        recoil: 0.14, flash: 0.07, ammo: 32, style: 'pistol', projectile: 'bolt',
        pitch: 1040, explosive: 0, homing: 0
    },
    revolver: {
        id: 'revolver', name: 'VOID REVOLVER', color: '#fbbf24',
        fireRate: 0.42, damage: 2.6, pellets: 1, spread: 0.02, speed: 52, life: 1.0,
        recoil: 0.34, flash: 0.12, ammo: 18, style: 'revolver', projectile: 'slug',
        pitch: 420, explosive: 0, homing: 0
    },
    ironRevolver: {
        id: 'ironRevolver', name: 'IRON SUN REVOLVER', color: '#ff9365',
        fireRate: 0.64, damage: 4.3, pellets: 1, spread: 0.016, speed: 59, life: 1.15,
        recoil: 0.47, flash: 0.13, ammo: 13, style: 'revolver', projectile: 'slug',
        pitch: 315, explosive: 0, homing: 0
    },
    smg: {
        id: 'smg', name: 'NEON SMG', color: '#34d399',
        fireRate: 0.09, damage: 0.7, pellets: 1, spread: 0.12, speed: 48, life: 0.7,
        recoil: 0.1, flash: 0.05, ammo: 70, style: 'smg', projectile: 'bolt',
        pitch: 1100, explosive: 0, homing: 0
    },
    waspSmg: {
        id: 'waspSmg', name: 'WASP SMG', color: '#e9ff53',
        fireRate: 0.065, damage: 0.53, pellets: 1, spread: 0.17, speed: 53, life: 0.66,
        recoil: 0.075, flash: 0.04, ammo: 92, style: 'smg', projectile: 'bolt',
        pitch: 1260, explosive: 0, homing: 0
    },
    assault: {
        id: 'assault', name: 'ASSAULT RIFLE', color: '#60a5fa',
        fireRate: 0.14, damage: 1.15, pellets: 1, spread: 0.045, speed: 56, life: 0.9,
        recoil: 0.14, flash: 0.07, ammo: 55, style: 'rifle', projectile: 'bolt',
        pitch: 780, explosive: 0, homing: 0
    },
    specterRifle: {
        id: 'specterRifle', name: 'SPECTER ASSAULT RIFLE', color: '#c084fc',
        fireRate: 0.25, damage: 2.25, pellets: 1, spread: 0.022, speed: 66, life: 0.98,
        recoil: 0.22, flash: 0.08, ammo: 39, style: 'rifle', projectile: 'bolt',
        pitch: 650, explosive: 0, homing: 0
    },
    shotgun: {
        id: 'shotgun', name: 'PLASMA SHOTGUN', color: '#fb7185',
        fireRate: 0.55, damage: 0.85, pellets: 7, spread: 0.22, speed: 38, life: 0.55,
        recoil: 0.42, flash: 0.14, ammo: 14, style: 'shotgun', projectile: 'pellet',
        pitch: 280, explosive: 0, homing: 0
    },
    sawnoff: {
        id: 'sawnoff', name: 'SAWN-OFF', color: '#f97316',
        fireRate: 0.72, damage: 1.05, pellets: 10, spread: 0.34, speed: 34, life: 0.42,
        recoil: 0.55, flash: 0.16, ammo: 10, style: 'sawnoff', projectile: 'pellet',
        pitch: 220, explosive: 0, homing: 0
    },
    lmg: {
        id: 'lmg', name: 'HEAVY LMG', color: '#a3e635',
        fireRate: 0.11, damage: 1.35, pellets: 1, spread: 0.08, speed: 50, life: 0.95,
        recoil: 0.2, flash: 0.09, ammo: 90, style: 'lmg', projectile: 'bolt',
        pitch: 560, explosive: 0, homing: 0
    },
    forgeLmg: {
        id: 'forgeLmg', name: 'FORGE LMG', color: '#fb9e44',
        fireRate: 0.16, damage: 2, pellets: 1, spread: 0.051, speed: 57, life: 1.03,
        recoil: 0.26, flash: 0.09, ammo: 72, style: 'lmg', projectile: 'bolt',
        pitch: 420, explosive: 0, homing: 0
    },
    minigun: {
        id: 'minigun', name: 'MINIGUN', color: '#f472b6',
        fireRate: 0.045, damage: 0.55, pellets: 1, spread: 0.16, speed: 54, life: 0.65,
        recoil: 0.08, flash: 0.04, ammo: 160, style: 'minigun', projectile: 'bolt',
        pitch: 1400, explosive: 0, homing: 0, spinUp: true
    },
    cycloneMinigun: {
        id: 'cycloneMinigun', name: 'CYCLONE MINIGUN', color: '#2af5ff',
        fireRate: 0.075, damage: 1.05, pellets: 1, spread: 0.084, speed: 61, life: 0.77,
        recoil: 0.13, flash: 0.045, ammo: 116, style: 'minigun', projectile: 'bolt',
        pitch: 855, explosive: 0, homing: 0, spinUp: true
    },
    rocket: {
        id: 'rocket', name: 'LANCE ROCKET LAUNCHER', color: '#ef4444',
        fireRate: 0.85, damage: 6.5, pellets: 1, spread: 0.03, speed: 28, life: 1.6,
        recoil: 0.5, flash: 0.18, ammo: 8, style: 'rocket', launcher: 'lance', projectile: 'rocket',
        pitch: 160, explosive: 2.6, homing: 0.35
    },
    lightRocket: {
        id: 'lightRocket', name: 'DART ROCKET LAUNCHER', color: '#34d399',
        fireRate: 0.52, damage: 4, pellets: 1, spread: 0.014, speed: 53, life: 1,
        recoil: 0.3, flash: 0.11, ammo: 12, style: 'rocket', launcher: 'dart', projectile: 'rocket',
        pitch: 300, explosive: 1.8, homing: 0
    },
    heavyRocket: {
        id: 'heavyRocket', name: 'ATLAS ROCKET LAUNCHER', color: '#fb923c',
        fireRate: 1.12, damage: 9, pellets: 1, spread: 0.012, speed: 33, life: 1.55,
        recoil: 0.65, flash: 0.18, ammo: 6, style: 'rocket', launcher: 'atlas', projectile: 'rocket',
        pitch: 120, explosive: 5, homing: 0
    },
    grenade: {
        id: 'grenade', name: 'ARC GRENADE LAUNCHER', color: '#fbbf24',
        fireRate: 0.7, damage: 5.2, pellets: 1, spread: 0.01, speed: 36, life: 1.3,
        recoil: 0.41, flash: 0.13, ammo: 10, style: 'rocket', launcher: 'arc', projectile: 'grenade',
        pitch: 340, explosive: 4.6, homing: 0, gravity: 17
    },
    drumGrenade: {
        id: 'drumGrenade', name: 'CAROUSEL GRENADE LAUNCHER', color: '#f472b6',
        fireRate: 0.36, damage: 3.5, pellets: 1, spread: 0.018, speed: 41, life: 1.15,
        recoil: 0.26, flash: 0.1, ammo: 16, style: 'rocket', launcher: 'carousel', projectile: 'grenade',
        pitch: 460, explosive: 2.7, homing: 0, gravity: 14
    },
    heavyGrenade: {
        id: 'heavyGrenade', name: 'MORTAR GRENADE LAUNCHER', color: '#60a5fa',
        fireRate: 1.02, damage: 7.4, pellets: 1, spread: 0.012, speed: 31, life: 1.65,
        recoil: 0.56, flash: 0.17, ammo: 7, style: 'rocket', launcher: 'mortar', projectile: 'grenade',
        pitch: 205, explosive: 5.8, homing: 0, gravity: 23
    },
    missile: {
        id: 'missile', name: 'MISSILE LAUNCHER', color: '#a78bfa',
        fireRate: 0.72, damage: 6, pellets: 1, spread: 0.01, speed: 38, life: 1.35,
        recoil: 0.44, flash: 0.15, ammo: 9, style: 'rocket', projectile: 'missile',
        pitch: 460, explosive: 4, homing: 4.5
    },
    multirocket: {
        id: 'multirocket', name: 'MULTI-MISSILE', color: '#e879f9',
        fireRate: 0.95, damage: 2.4, pellets: 5, spread: 0.18, speed: 26, life: 1.5,
        recoil: 0.38, flash: 0.16, ammo: 7, style: 'multi', projectile: 'missile',
        pitch: 190, explosive: 1.7, homing: 1.8
    },
    megaMissile: {
        id: 'megaMissile', name: 'MEGA-MISSILE LAUNCHER', color: '#ff6464',
        fireRate: 1.55, damage: 14, pellets: 1, spread: 0.012, speed: 41, life: 1.35,
        recoil: 0.72, flash: 0.2, ammo: 4, style: 'rocket', launcher: 'mega', projectile: 'missile',
        pitch: 102, explosive: 7, homing: 3.4
    },
    manyMissile: {
        id: 'manyMissile', name: 'MANY-MISSILE LAUNCHER', color: '#c084fc',
        fireRate: 1.08, damage: 0.85, pellets: 16, spread: 0.27, speed: 43, life: 1.1,
        recoil: 0.32, flash: 0.14, ammo: 6, style: 'multi', launcher: 'swarm', projectile: 'microMissile',
        pitch: 670, explosive: 1.25, homing: 6.8
    }
};
const WEAPON_PICKUP_IDS = Object.keys(WEAPON_DEFS).filter(id => id !== 'pistol');

function getWeaponDef(id) {
    return WEAPON_DEFS[id] || WEAPON_DEFS.pistol;
}

function activeWeapon() {
    return getWeaponDef(player.weaponId || 'pistol');
}

// Audio System (Procedural Web Audio One-Shots — Zero External Files)
let audioCtx = null;
let noiseBuffer = null;
let muted = false;
let gameShell;
function setMuted(m, fromShell = false) {
    muted = !!m;
    if (!fromShell) gameShell?.setting("muted", muted);
    document.querySelectorAll('.nvr-chrome-btn.nvr-mute').forEach((btn) => {
        btn.textContent = muted ? '🔇' : '🔊';
        btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    });
    // NVR2+01 sync FourWeirdMusic mute
    try {
        const M = window.FourWeirdMusic || window.FourweirdMusic;
        if (M && typeof M.setMuted === 'function') M.setMuted(muted);
        // NVR2+02 resume adaptive music when unmuted mid-run
        if (!muted && gameState === 'playing' && !nvrMusicDucked) startNvrMusic(routeBiome);
    } catch (_) {}
    return muted;
}
function toggleMute() {
    return setMuted(!muted);
}
function setAssist(on) {
    assistMode = !!on;
    player.assist = assistMode;
    try { localStorage.setItem('neonVoidRunnerAssist', assistMode ? '1' : '0'); } catch (_) {}
    return assistMode;
}
function nvrAnnounce(label, sub, color) {
    addTrickCallout(label || 'ANNOUNCE', sub || '', color || '#00f5ff');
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

// NVR+03 biome-pitched footsteps
function sfxStep(isWall) {
    const biomePitch = ({ ice: 1.25, magma: 0.82, subway: 0.78, orbital: 1.18, garden: 1.08, garage: 0.9, subway: 0.88 }[routeBiome] || 1);
    if (isWall) {
        playNoiseBurst(0.045, (920 + Math.random() * 220) * biomePitch, 2.2, 0.07);
        playSound(190 * biomePitch, 0.045, 'triangle', 0.04, 110 * biomePitch);
    } else {
        playNoiseBurst(0.04, (420 + Math.random() * 140) * biomePitch, 1.4, 0.055, 'lowpass');
        playSound((110 + Math.random() * 20) * biomePitch, 0.04, 'sine', 0.04, 55 * biomePitch);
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
function sfxHit() {
    playNoiseBurst(0.16, 480, 1.1, 0.1, 'lowpass');
    playSound(180, 0.18, 'sawtooth', 0.08, 70);
}
function sfxGun(weapon) {
    const w = weapon || activeWeapon();
    const heavy = w.explosive > 0 || w.style === 'shotgun' || w.style === 'sawnoff';
    playNoiseBurst(heavy ? 0.09 : 0.035, heavy ? 900 : 2200, heavy ? 1.2 : 2.4, heavy ? 0.09 : 0.045);
    playSound(w.pitch + gunLevel * 28, heavy ? 0.12 : 0.05, heavy ? 'sawtooth' : 'square', heavy ? 0.07 : 0.038, Math.max(80, w.pitch * 0.4));
}

function clearGunVisualParts() {
    for (const m of gunVisualParts) {
        try { m.dispose(false, false); } catch (_) {}
    }
    gunVisualParts = [];
    gunRotor?.dispose(false, false);
    gunRotor = null;
    gunAction = null;
    gunRotorAngle = 0;
    muzzleFlashMesh = null;
}

function addGunPart(mesh) {
    mesh.parent = gunMesh;
    mesh.renderingGroupId = 1;
    mesh.isPickable = false;
    if (glowLayer && mesh.material && (mesh.material === mats.gunBody || mesh.material === mats.gunEnamel || mesh.material === mats.gloveDark)) {
        glowLayer.addExcludedMesh(mesh);
    }
    gunVisualParts.push(mesh);
    return mesh;
}

function buildLauncherVisual(profile, body) {
    const tube = (name, diameter, length, x, y, z, material) => {
        const mesh = addGunPart(B.MeshBuilder.CreateCylinder(name, {
            diameter, height: length, tessellation: 12
        }, scene));
        mesh.rotation.x = Math.PI * 0.5;
        mesh.position.set(x, y, z);
        mesh.material = material;
        return mesh;
    };
    const frame = (name, width, height, depth, x, y, z, material) => {
        const mesh = addGunPart(B.MeshBuilder.CreateBox(name, { width, height, depth }, scene));
        mesh.position.set(x, y, z);
        mesh.material = material;
        return mesh;
    };

    if (profile === 'mega') {
        frame('megaCradle', 0.32, 0.27, 0.43, 0, 0.04, 0.25, body);
        tube('megaLaunchTube', 0.25, 0.61, 0, 0.075, 0.37, mats.gunAccent);
        for (const z of [0.21, 0.44, 0.66]) tube('megaReinforcement', 0.29, 0.04, 0, 0.075, z, mats.redGlow);
        frame('megaScreen', 0.13, 0.052, 0.14, 0, 0.204, 0.19, mats.cyanGlow);
        return 0.74;
    }

    if (profile === 'multi') {
        frame('triplePodReceiver', 0.25, 0.19, 0.36, 0, 0.046, 0.21, body);
        for (let column = -1; column <= 1; column++) {
            tube('triplePodTube', 0.075, 0.24, column * 0.081, 0.06, 0.358, mats.lowgrav);
        }
        return 0.51;
    }

    if (profile === 'swarm') {
        frame('swarmHousing', 0.32, 0.24, 0.34, 0, 0.035, 0.23, body);
        for (let row = 0; row < 4; row++) {
            for (let column = 0; column < 4; column++) {
                tube('swarmCell', 0.041, 0.067, (column - 1.5) * 0.065,
                    0.035 + (row - 1.5) * 0.051, 0.42, mats.lowgrav);
            }
        }
        return 0.5;
    }

    const shapes = {
        lance: { diameter: 0.15, length: 0.49, trim: mats.redGlow },
        dart: { diameter: 0.12, length: 0.41, trim: mats.shield },
        atlas: { diameter: 0.23, length: 0.61, trim: mats.barrelBand },
        arc: { diameter: 0.13, length: 0.26, trim: mats.barrelBand },
        carousel: { diameter: 0.14, length: 0.26, trim: mats.lowgrav },
        mortar: { diameter: 0.23, length: 0.34, trim: mats.cyanGlow }
    };
    const { diameter, length, trim } = shapes[profile];
    const front = 0.12 + length;
    tube('launcherTube', diameter, length, 0, 0.05, 0.12 + length * 0.5, body);
    tube('launcherMuzzleCollar', diameter * 1.19, 0.043, 0, 0.05, front, trim);
    frame('launcherGrip', 0.08, 0.16, 0.09, 0, -0.055, 0.17, body);
    switch (profile) {
        case 'lance':
            tube('lanceRearBell', 0.22, 0.12, 0, 0.05, 0.07, body);
            frame('lanceSight', 0.055, 0.065, 0.11, -0.045, 0.145, 0.26, trim);
            break;
        case 'dart':
            for (const z of [0.16, 0.31, 0.45]) tube('dartBand', 0.14, 0.022, 0, 0.05, z, trim);
            break;
        case 'atlas':
            frame('atlasShield', 0.28, 0.24, 0.39, 0, 0.045, 0.34, body);
            frame('atlasSight', 0.082, 0.07, 0.18, 0, 0.19, 0.34, trim);
            break;
        case 'arc':
            frame('arcStock', 0.09, 0.12, 0.23, 0, 0.007, 0.025, body);
            frame('arcHinge', 0.16, 0.08, 0.08, 0, 0.013, 0.24, trim);
            break;
        case 'carousel':
            tube('carouselDrum', 0.26, 0.135, 0, 0.006, 0.195, trim);
            for (let i = 0; i < 6; i++) {
                const angle = i * Math.PI / 3;
                tube('carouselChamber', 0.058, 0.145, Math.cos(angle) * 0.088,
                    0.006 + Math.sin(angle) * 0.088, 0.195, body);
            }
            break;
        case 'mortar':
            tube('mortarBreech', 0.28, 0.11, 0, 0.05, 0.17, body);
            frame('mortarCarryHandle', 0.075, 0.05, 0.18, 0, 0.203, 0.29, trim);
            break;
    }
    return front + 0.05;
}

function buildFirearmVisual(weapon) {
    const body = mats.gunBody;
    const steel = mats.gunAccent;
    const dark = mats.gloveDark;
    const enamel = mats.gunEnamel;
    let glow = mats[weapon.id + 'Trim'];
    if (!glow) {
        glow = new B.StandardMaterial(weapon.id + 'Trim', scene);
        const color = B.Color3.FromHexString(weapon.color);
        glow.diffuseColor.copyFrom(color.scale(0.28));
        glow.emissiveColor.copyFrom(color.scale(0.68));
        mats[weapon.id + 'Trim'] = glow;
    }
    const box = (name, width, height, depth, x, y, z, material) => {
        const part = addGunPart(B.MeshBuilder.CreateBox(name, { width, height, depth }, scene));
        part.position.set(x, y, z);
        part.material = material;
        return part;
    };
    const tube = (name, diameter, length, x, y, z, material) => {
        const part = addGunPart(B.MeshBuilder.CreateCylinder(name, {
            diameter, height: length, tessellation: 12
        }, scene));
        part.position.set(x, y, z);
        part.rotation.x = Math.PI * 0.5;
        part.material = material;
        return part;
    };
    const sideInlays = (width, y, z, length) => {
        for (const sign of [-1, 1]) {
            box('receiverInlay', 0.006, 0.012, length, sign * width * 0.5, y, z, glow);
            for (let i = 0; i < 3; i++) {
                box('receiverVent', 0.008, 0.023, 0.012, sign * (width * 0.5 + 0.001),
                    y - 0.017, z + (i - 1) * 0.026, dark);
            }
        }
    };
    const grip = box('texturedGrip', 0.078, 0.135, 0.089, 0, -0.074, 0.015, dark);
    grip.rotation.x = 0.28;

    switch (weapon.id) {
        case 'pistol':
            box('pulseFrame', 0.09, 0.076, 0.23, 0, 0.021, 0.083, body);
            gunAction = box('pulseSlide', 0.101, 0.056, 0.258, 0, 0.071, 0.09, steel);
            sideInlays(0.101, 0.072, 0.107, 0.19);
            box('pulseSight', 0.036, 0.025, 0.045, 0, 0.108, 0.187, glow);
            tube('pulseMuzzle', 0.055, 0.066, 0, 0.068, 0.219, dark);
            return 0.26;
        case 'prismPistol':
            box('prismFrame', 0.09, 0.075, 0.26, 0, 0.02, 0.09, enamel);
            gunAction = box('prismFloatingSlide', 0.088, 0.048, 0.24, 0, 0.095, 0.111, steel);
            tube('prismEnergyCore', 0.054, 0.19, 0, 0.063, 0.14, glow);
            for (const x of [-0.048, 0.048]) box('prismShroud', 0.026, 0.077, 0.16, x, 0.063, 0.199, enamel);
            tube('prismMuzzle', 0.079, 0.03, 0, 0.064, 0.281, dark);
            return 0.31;
        case 'revolver':
        case 'ironRevolver': {
            const iron = weapon.id === 'ironRevolver';
            box('revolverReceiver', 0.099, 0.14, 0.15, 0, 0.031, 0.068, iron ? steel : body);
            const cylinder = tube('rotatingCylinder', iron ? 0.145 : 0.116, 0.107, 0, 0.055, 0.101, glow);
            gunRotor = new B.TransformNode('weaponRotor', scene);
            gunRotor.parent = gunMesh;
            gunRotor.position.set(0, 0.055, 0.101);
            cylinder.parent = gunRotor;
            cylinder.position.set(0, 0, 0);
            for (let chamber = 0; chamber < 6; chamber++) {
                const angle = chamber * Math.PI / 3;
                const notch = tube('cylinderFlute', 0.022, 0.114, 0, 0, 0, dark);
                notch.parent = gunRotor;
                notch.position.set(Math.cos(angle) * (iron ? 0.064 : 0.049),
                    Math.sin(angle) * (iron ? 0.064 : 0.049), 0);
            }
            const front = iron ? 0.46 : 0.33;
            tube('revolverBarrel', iron ? 0.081 : 0.061, front - 0.11, 0, 0.072, (front + 0.11) / 2, steel);
            box('revolverTopstrap', 0.045, 0.026, front - 0.06, 0, 0.122, (front + 0.06) / 2, iron ? glow : steel);
            tube('crownedMuzzle', iron ? 0.086 : 0.068, 0.033, 0, 0.072, front, dark);
            return front + 0.027;
        }
        case 'smg':
            box('neonReceiver', 0.107, 0.101, 0.31, 0, 0.046, 0.14, body);
            box('neonMagazine', 0.063, 0.196, 0.068, 0, -0.079, 0.147, steel).rotation.x = -0.14;
            box('neonForegrip', 0.102, 0.047, 0.13, 0, -0.003, 0.255, dark);
            sideInlays(0.107, 0.068, 0.174, 0.217);
            tube('neonCompensator', 0.061, 0.123, 0, 0.056, 0.332, steel);
            return 0.405;
        case 'waspSmg':
            box('waspCompactShell', 0.113, 0.111, 0.25, 0, 0.046, 0.09, enamel);
            box('waspTopMagazine', 0.09, 0.038, 0.23, 0, 0.119, 0.119, dark);
            sideInlays(0.113, 0.07, 0.093, 0.17);
            for (const x of [-0.046, 0.046]) box('waspNoseFin', 0.026, 0.086, 0.14, x, 0.047, 0.212, glow);
            tube('waspMuzzle', 0.058, 0.09, 0, 0.063, 0.28, steel);
            return 0.34;
        case 'assault':
            box('assaultReceiver', 0.11, 0.11, 0.35, 0, 0.047, 0.1, body);
            box('assaultStock', 0.078, 0.079, 0.14, 0, 0.029, -0.12, steel);
            box('assaultMagazine', 0.074, 0.162, 0.091, 0, -0.074, 0.155, dark).rotation.x = -0.2;
            sideInlays(0.11, 0.072, 0.16, 0.218);
            box('assaultRail', 0.068, 0.024, 0.28, 0, 0.112, 0.166, steel);
            tube('assaultBarrel', 0.059, 0.32, 0, 0.059, 0.361, steel);
            tube('assaultBrake', 0.087, 0.065, 0, 0.059, 0.521, dark);
            return 0.56;
        case 'specterRifle':
            box('specterBullpupShell', 0.135, 0.1, 0.398, 0, 0.057, 0.112, enamel);
            box('specterRearMagazine', 0.08, 0.142, 0.08, 0, -0.053, -0.045, dark);
            box('specterOptic', 0.068, 0.065, 0.118, 0, 0.13, 0.166, dark);
            box('specterOpticGlass', 0.048, 0.039, 0.007, 0, 0.133, 0.103, glow);
            sideInlays(0.135, 0.071, 0.17, 0.235);
            tube('specterSuppressor', 0.092, 0.215, 0, 0.061, 0.376, body);
            tube('specterMuzzleBand', 0.098, 0.022, 0, 0.061, 0.483, glow);
            return 0.51;
        case 'shotgun':
            box('plasmaReceiver', 0.129, 0.107, 0.28, 0, 0.043, 0.105, body);
            tube('plasmaBarrel', 0.083, 0.377, 0, 0.069, 0.315, steel);
            tube('plasmaEnergyTube', 0.051, 0.325, 0, -0.014, 0.307, glow);
            gunAction = box('plasmaPump', 0.117, 0.075, 0.148, 0, -0.007, 0.299, dark);
            sideInlays(0.129, 0.06, 0.118, 0.19);
            tube('plasmaChoke', 0.1, 0.047, 0, 0.069, 0.511, glow);
            return 0.55;
        case 'sawnoff':
            box('sawnoffBreech', 0.161, 0.112, 0.175, 0, 0.037, 0.089, enamel);
            for (const x of [-0.046, 0.046]) {
                tube('sawnoffTwinBarrel', 0.079, 0.241, x, 0.052, 0.215, steel);
                tube('sawnoffMuzzle', 0.085, 0.036, x, 0.052, 0.335, dark);
            }
            box('sawnoffHeatShield', 0.159, 0.028, 0.155, 0, 0.103, 0.191, glow);
            return 0.37;
        case 'lmg':
        case 'forgeLmg': {
            const forge = weapon.id === 'forgeLmg';
            box('lmgReceiver', 0.143, 0.128, 0.38, 0, 0.047, 0.112, forge ? enamel : body);
            box('lmgBoxMagazine', forge ? 0.178 : 0.106, 0.132, 0.172, forge ? 0.047 : 0, -0.083, 0.164, dark);
            box('lmgTopCarryRail', 0.062, 0.03, 0.23, 0, 0.13, 0.171, steel);
            sideInlays(0.143, 0.077, 0.181, 0.22);
            if (forge) {
                for (let i = 0; i < 6; i++) {
                    tube('forgeVisibleBelt', 0.023, 0.084, 0.084 + i * 0.012, -0.028 + i * 0.011, 0.066, glow);
                }
            } else {
                const pack = tube('lmgSideDrum', 0.143, 0.072, 0.079, -0.069, 0.167, steel);
                pack.rotation.set(0, 0, Math.PI * 0.5);
            }
            const front = forge ? 0.65 : 0.57;
            tube('lmgBarrel', forge ? 0.089 : 0.071, front - 0.23, 0, 0.057, (front + 0.23) / 2, steel);
            tube('lmgBrake', 0.109, 0.075, 0, 0.057, front, glow);
            return front + 0.05;
        }
        case 'minigun':
        case 'cycloneMinigun': {
            const cyclone = weapon.id === 'cycloneMinigun';
            const barrelCount = cyclone ? 4 : 6;
            const length = cyclone ? 0.48 : 0.39;
            box('rotaryReceiver', 0.192, 0.153, 0.282, 0, 0.049, 0.102, cyclone ? enamel : body);
            box('rotaryPowerPack', 0.197, 0.112, 0.16, 0, -0.071, 0.145, dark);
            sideInlays(0.192, 0.086, 0.12, 0.16);
            tube('rotaryBearing', 0.202, 0.082, 0, 0.056, 0.239, glow);
            gunRotor = new B.TransformNode('weaponRotor', scene);
            gunRotor.parent = gunMesh;
            gunRotor.position.set(0, 0.056, 0.26);
            for (let i = 0; i < barrelCount; i++) {
                const angle = i * 2 * Math.PI / barrelCount;
                const x = Math.cos(angle) * 0.063;
                const y = Math.sin(angle) * 0.063;
                const barrel = tube('rotaryBarrel', cyclone ? 0.051 : 0.039, length, x, y, length / 2, steel);
                barrel.parent = gunRotor;
                const tip = tube('rotaryTip', cyclone ? 0.055 : 0.044, 0.037, x, y, length, glow);
                tip.parent = gunRotor;
            }
            return 0.3 + length;
        }
    }
    return 0.34;
}

function rebuildGunVisual(weaponId) {
    if (!gunMesh || !scene) return;
    clearGunVisualParts();
    const weapon = getWeaponDef(weaponId);
    let muzzleZ;
    if (weapon.launcher) {
        muzzleZ = buildLauncherVisual(weapon.launcher, mats.gunBody);
    } else if (weapon.explosive) {
        muzzleZ = buildLauncherVisual(weapon.style === 'multi' ? 'multi' : 'lance', mats.gunBody);
    } else {
        muzzleZ = buildFirearmVisual(weapon);
    }
    gunActionRestZ = gunAction?.position.z || 0;
    muzzleFlashMesh = addGunPart(B.MeshBuilder.CreateSphere('muzzleFlash', {
        diameter: weapon.explosive ? 0.2 : 0.12, segments: 8
    }, scene));
    muzzleFlashMesh.position.set(0, 0.059, muzzleZ);
    muzzleFlashMesh.material = mats.muzzle;
    muzzleFlashMesh.isVisible = false;
}
function sfxEnemyShot() {
    playSound(260, 0.09, 'sawtooth', 0.045, 140);
}
function sfxEnemyKill() {
    playNoiseBurst(0.12, 900, 1.6, 0.08);
    playSound(520, 0.14, 'triangle', 0.07, 980);
}
function sfxPowerup() {
    playSound(640, 0.16, 'sine', 0.08, 1100);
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
let gunMesh = null;
let gunRotor = null;
let gunRotorAngle = 0;
let gunAction = null;
let gunActionRestZ = 0;
let muzzleFlashMesh = null;
let voidGridPlane = null;
let voidGridTex = null;
let skyDome = null;
let skyMat = null;
let skyTex = null;
let sunCoreMesh = null;
let sunHaloMesh = null;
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
    // 1. Mirror's Edge crisp architectural concrete (zero bloom glare)
    const roofTex = createCanvasTex('roofTex', 512, 512, (c, w, h) => {
        c.fillStyle = '#c8d6e5';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#8aa1bd';
        c.lineWidth = 6;
        for (let i = 0; i <= 4; i++) {
            const p = (i * w) / 4;
            c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.stroke();
            c.beginPath(); c.moveTo(0, p); c.lineTo(w, p); c.stroke();
        }
        c.fillStyle = 'rgba(0, 165, 215, 0.34)';
        c.fillRect(w * 0.325, 0, 6, h);
        c.fillRect(w * 0.675, 0, 6, h);
        c.fillStyle = 'rgba(75, 98, 128, 0.14)';
        for (let i = 0; i < 420; i++) {
            c.fillRect(Math.random() * w, Math.random() * h, 3, 3);
        }
    });
    mats.roof = new B.StandardMaterial('matRoof', scene);
    mats.roof.diffuseTexture = roofTex;
    mats.roof.specularColor = new B.Color3(0.14, 0.17, 0.22);
    mats.roof.specularPower = 36;
    mats.roof.emissiveColor = new B.Color3(0.02, 0.03, 0.05);

    const roofDarkTex = createCanvasTex('roofDarkTex', 512, 512, (c, w, h) => {
        c.fillStyle = '#202a3d';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#3b4e6f';
        c.lineWidth = 6;
        for (let i = 0; i <= 4; i++) {
            const p = (i * w) / 4;
            c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.stroke();
            c.beginPath(); c.moveTo(0, p); c.lineTo(w, p); c.stroke();
        }
        c.fillStyle = 'rgba(0, 225, 255, 0.28)';
        c.fillRect(w * 0.325, 0, 5, h);
        c.fillRect(w * 0.675, 0, 5, h);
    });
    mats.roofDark = new B.StandardMaterial('matRoofDark', scene);
    mats.roofDark.diffuseTexture = roofDarkTex;
    mats.roofDark.specularColor = new B.Color3(0.2, 0.26, 0.36);
    mats.roofDark.specularPower = 48;
    mats.roofDark.emissiveColor = new B.Color3(0.015, 0.02, 0.035);

    const roofWarmTex = createCanvasTex('roofWarmTex', 512, 512, (c, w, h) => {
        c.fillStyle = '#d7cab9';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#a39179';
        c.lineWidth = 6;
        for (let i = 0; i <= 4; i++) {
            const p = (i * w) / 4;
            c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.stroke();
            c.beginPath(); c.moveTo(0, p); c.lineTo(w, p); c.stroke();
        }
        c.fillStyle = 'rgba(255, 92, 58, 0.30)';
        c.fillRect(w * 0.325, 0, 5, h);
        c.fillRect(w * 0.675, 0, 5, h);
    });
    mats.roofWarm = new B.StandardMaterial('matRoofWarm', scene);
    mats.roofWarm.diffuseTexture = roofWarmTex;
    mats.roofWarm.specularColor = new B.Color3(0.14, 0.13, 0.11);
    mats.roofWarm.specularPower = 30;
    mats.roofWarm.emissiveColor = new B.Color3(0.02, 0.018, 0.015);

    const roofCrystalTex = createCanvasTex('roofCrystalTex', 512, 512, (c, w, h) => {
        c.fillStyle = '#9ec7e0';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#5c9bc2';
        c.lineWidth = 6;
        for (let i = 0; i <= 4; i++) {
            const p = (i * w) / 4;
            c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.stroke();
            c.beginPath(); c.moveTo(0, p); c.lineTo(w, p); c.stroke();
        }
        c.fillStyle = 'rgba(255, 255, 255, 0.38)';
        c.fillRect(w * 0.325, 0, 5, h);
        c.fillRect(w * 0.675, 0, 5, h);
    });
    mats.roofCrystal = new B.StandardMaterial('matRoofCrystal', scene);
    mats.roofCrystal.diffuseTexture = roofCrystalTex;
    mats.roofCrystal.specularColor = new B.Color3(0.32, 0.42, 0.52);
    mats.roofCrystal.specularPower = 64;
    mats.roofCrystal.emissiveColor = new B.Color3(0.025, 0.05, 0.08);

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
    mats.blastRing = new B.StandardMaterial('matBlastRing', scene);
    mats.blastRing.emissiveColor = new B.Color3(1, 0.48, 0.13);
    mats.blastRing.disableLighting = true;
    mats.blastRing.alpha = 0.78;

    mats.barrel = new B.StandardMaterial('matBlastBarrel', scene);
    mats.barrel.diffuseColor = new B.Color3(0.24, 0.07, 0.028);
    mats.barrel.specularColor = new B.Color3(0.85, 0.46, 0.24);
    mats.barrelBand = new B.StandardMaterial('matBlastBand', scene);
    mats.barrelBand.diffuseColor = new B.Color3(1, 0.52, 0.06);
    mats.barrelBand.emissiveColor = new B.Color3(1, 0.27, 0.018);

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

    // 11. Runner Limb Materials (shaded Mirror's Edge white/red/cyan kit)
    mats.sleeve = new B.StandardMaterial('matSleeve', scene);
    mats.sleeve.diffuseColor = new B.Color3(0.76, 0.80, 0.86);
    mats.sleeve.emissiveColor = new B.Color3(0.03, 0.035, 0.045);
    mats.sleeve.specularColor = new B.Color3(0.12, 0.14, 0.18);

    mats.gloveDark = new B.StandardMaterial('matGloveDark', scene);
    mats.gloveDark.diffuseColor = new B.Color3(0.12, 0.14, 0.2);
    mats.gloveDark.emissiveColor = new B.Color3(0.02, 0.025, 0.04);

    mats.skin = new B.StandardMaterial('matSkin', scene);
    mats.skin.diffuseColor = new B.Color3(0.24, 0.26, 0.34);
    mats.skin.emissiveColor = new B.Color3(0.02, 0.02, 0.03);

    mats.pants = new B.StandardMaterial('matPants', scene);
    mats.pants.diffuseColor = new B.Color3(0.14, 0.17, 0.24);
    mats.pants.emissiveColor = new B.Color3(0.02, 0.025, 0.035);

    mats.sunCore = new B.StandardMaterial('matSunCore', scene);
    mats.sunCore.diffuseColor = new B.Color3(1, 0.85, 0.6);
    mats.sunCore.emissiveColor = new B.Color3(1, 0.72, 0.42);
    mats.sunCore.disableLighting = true;

    mats.spark = new B.StandardMaterial('matSpark', scene);
    mats.spark.diffuseColor = new B.Color3(1, 0.85, 0.5);
    mats.spark.emissiveColor = new B.Color3(1, 0.45, 0.2);
    mats.spark.disableLighting = true;

    // Combat / powerup materials
    mats.gunEnamel = new B.StandardMaterial('matGunEnamel', scene);
    mats.gunEnamel.diffuseColor = new B.Color3(0.56, 0.61, 0.68);
    mats.gunEnamel.specularColor = new B.Color3(0.44, 0.5, 0.66);

    mats.gunBody = new B.StandardMaterial('matGunBody', scene);
    mats.gunBody.diffuseColor = new B.Color3(0.12, 0.14, 0.2);
    mats.gunBody.emissiveColor = new B.Color3(0.05, 0.07, 0.12);
    mats.gunBody.specularColor = new B.Color3(0.55, 0.6, 0.7);

    mats.gunAccent = new B.StandardMaterial('matGunAccent', scene);
    mats.gunAccent.diffuseColor = new B.Color3(0.0, 0.95, 1.0);
    mats.gunAccent.emissiveColor = new B.Color3(0.0, 0.85, 1.0);

    mats.muzzle = new B.StandardMaterial('matMuzzle', scene);
    mats.muzzle.diffuseColor = new B.Color3(1, 0.92, 0.55);
    mats.muzzle.emissiveColor = new B.Color3(1, 0.85, 0.35);
    mats.muzzle.disableLighting = true;
    mats.muzzle.alpha = 0.95;

    mats.bullet = new B.StandardMaterial('matBullet', scene);
    mats.bullet.diffuseColor = new B.Color3(0.35, 1.0, 1.0);
    mats.bullet.emissiveColor = new B.Color3(0.2, 0.95, 1.0);
    mats.bullet.disableLighting = true;

    // Biome trims: deep-trench violet + storm electric white (shared, zero load cost)
    mats.abyss = new B.StandardMaterial('matAbyss', scene);
    mats.abyss.diffuseColor = new B.Color3(0.45, 0.2, 1.0);
    mats.abyss.emissiveColor = new B.Color3(0.35, 0.12, 0.95);
    mats.abyss.disableLighting = true;

    mats.stormArc = new B.StandardMaterial('matStormArc', scene);
    mats.stormArc.diffuseColor = new B.Color3(0.85, 0.95, 1.0);
    mats.stormArc.emissiveColor = new B.Color3(0.7, 0.85, 1.0);
    mats.stormArc.disableLighting = true;

    mats.enemyBullet = new B.StandardMaterial('matEnemyBullet', scene);
    mats.enemyBullet.diffuseColor = new B.Color3(1.0, 0.25, 0.55);
    mats.enemyBullet.emissiveColor = new B.Color3(1.0, 0.12, 0.42);
    mats.enemyBullet.disableLighting = true;

    mats.enemy = new B.StandardMaterial('matEnemy', scene);
    mats.enemy.diffuseColor = new B.Color3(0.72, 0.08, 0.42);
    mats.enemy.emissiveColor = new B.Color3(0.85, 0.05, 0.38);

    mats.enemyCore = new B.StandardMaterial('matEnemyCore', scene);
    mats.enemyCore.diffuseColor = new B.Color3(1.0, 0.55, 0.15);
    mats.enemyCore.emissiveColor = new B.Color3(1.0, 0.42, 0.08);

    mats.lowgrav = new B.StandardMaterial('matLowGrav', scene);
    mats.lowgrav.diffuseColor = new B.Color3(0.55, 0.35, 1.0);
    mats.lowgrav.emissiveColor = new B.Color3(0.42, 0.22, 0.95);

    mats.doublejump = new B.StandardMaterial('matDoubleJump', scene);
    mats.doublejump.diffuseColor = new B.Color3(0.2, 0.95, 0.55);
    mats.doublejump.emissiveColor = new B.Color3(0.1, 0.85, 0.45);

    mats.lifeup = new B.StandardMaterial('matLifeUp', scene);
    mats.lifeup.diffuseColor = new B.Color3(1.0, 0.35, 0.45);
    mats.lifeup.emissiveColor = new B.Color3(0.95, 0.18, 0.32);

    mats.gunup = new B.StandardMaterial('matGunUp', scene);
    mats.gunup.diffuseColor = new B.Color3(1.0, 0.78, 0.2);
    mats.gunup.emissiveColor = new B.Color3(0.95, 0.62, 0.08);

    // NVR2+02 ghost runner material
    mats.ghost = new B.StandardMaterial('matGhost', scene);
    mats.ghost.diffuseColor = new B.Color3(1.0, 0.9, 0.35);
    mats.ghost.emissiveColor = new B.Color3(0.75, 0.55, 0.08);
    mats.ghost.alpha = 0.38;
    mats.ghost.transparencyMode = B.Material.MATERIAL_ALPHABLEND;
    mats.ghost.backFaceCulling = false;
    gfxBuildPackLayers();
}

// ---- Streamed graphics packs (gfx/biome-<key>.js, ~150KB each) ----
// Tiny static core ships with the page; biome packs stream in at route gates,
// preloaded chunks before the player arrives. Everything degrades gracefully
// to flat materials when a pack hasn't arrived yet — never a stall, never a pop.
function nvrGfxStore() {
    try { return globalThis.NVR_GFXDATA || null; } catch (_) { return null; }
}
function gfxCore() {
    const s = nvrGfxStore();
    return (s && s.core) || null;
}
function gfxBiome(key) {
    const s = nvrGfxStore();
    return (s && s.biomes && s.biomes[key]) || null;
}
function gfxFonts() {
    const c = gfxCore();
    return (c && c.FONTS) || ['700 30px sans-serif'];
}
function gfxPalettes() {
    const c = gfxCore();
    return (c && c.PALETTES) || [['#00f5ff', '#060a18']];
}
const gfxLoadedBiomes = {};  // key -> true once its pack executed
const gfxFailedBiomes = {};  // key -> true after a failed fetch (don't hammer 404s)
const gfxLoadingBiomes = {}; // key -> queued onload callbacks (+started flag)
function gfxEnsureBiome(key, cb) {
    if (!key || !/^[a-z]+$/.test(key)) { if (cb) { try { cb(false); } catch (_) {} } return; }
    if (gfxLoadedBiomes[key]) { if (cb) { try { cb(true); } catch (_) {} } return; }
    if (gfxFailedBiomes[key]) { if (cb) { try { cb(false); } catch (_) {} } return; }
    const queue = gfxLoadingBiomes[key] || [];
    if (cb) queue.push(cb);
    gfxLoadingBiomes[key] = queue;
    if (queue.started) return;
    queue.started = true;
    try {
        const el = document.createElement('script');
        el.src = 'gfx/biome-' + key + '.js';
        el.async = true;
        el.onload = () => gfxOnBiomeLoaded(key, true);
        el.onerror = () => gfxOnBiomeLoaded(key, false);
        document.head.appendChild(el);
    } catch (_) { gfxOnBiomeLoaded(key, false); }
}
function gfxOnBiomeLoaded(key, ok) {
    if (ok && gfxBiome(key)) gfxLoadedBiomes[key] = true;
    else { ok = false; gfxFailedBiomes[key] = true; }
    const q = gfxLoadingBiomes[key] || [];
    gfxLoadingBiomes[key] = [];
    if (ok) {
        try { gfxBuildTowerMatFor(key); } catch (_) {}
        try { gfxUpgradePendingGates(key); } catch (_) {}
    }
    for (const cb of q) { try { cb(ok); } catch (_) {} }
}
const gateMatCache = {};
const pendingGateMeshes = []; // beams awaiting their biome pack ({mesh, biome, sub})
let towerMatsByBiome = null;
const signPool = []; // rotating billboard materials fed from the pack library
let signPoolTimer = 8;
let signPoolIdx = 0;

function gfxDrawSign(c, w, h, title, sub, fontIdx, palIdx) {
    const pals = gfxPalettes();
    const fonts = gfxFonts();
    const pal = pals[((palIdx || 0) % pals.length + pals.length) % pals.length];
    c.fillStyle = pal[1];
    c.fillRect(0, 0, w, h);
    c.strokeStyle = pal[0];
    c.lineWidth = 5;
    c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = pal[0];
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let fs = 30;
    c.font = fonts[((fontIdx || 0) % fonts.length + fonts.length) % fonts.length].replace(/\d+px/, fs + 'px');
    const label = String(title || '').slice(0, 40);
    try {
        while (fs > 12 && c.measureText(label).width > w - 26) {
            fs -= 2;
            c.font = c.font.replace(/\d+px/, fs + 'px');
        }
    } catch (_) {}
    c.fillText(label, w / 2, sub ? h / 2 - 9 : h / 2 + 1);
    if (sub) {
        c.font = '600 17px Inter, sans-serif';
        c.globalAlpha = 0.9;
        c.fillText(String(sub).slice(0, 40), w / 2, h - 14);
        c.globalAlpha = 1;
    }
}

// Gate beam texture per biome + sub-set. Textured only once its biome pack is
// loaded; until then the flat trim shows and the beam queues for upgrade.
function gfxGateMat(biome, subName) {
    const key = biome + '|' + (subName || '');
    if (gateMatCache[key]) return gateMatCache[key];
    const trimFallback = (mats[((BIOME_INFO[biome] || {}).trim)] || mats.cyanGlow);
    try {
        const data = gfxBiome(biome);
        if (!data || !scene) {
            gfxEnsureBiome(biome); // fire-and-forget; upgrade lands via pending queue
            return trimFallback;
        }
        {
            const list = data.PLAYLIST || [];
            const entry = list.length ? data.SIGNS[list[(String(subName || '').length + biome.length) % list.length]] : null;
            const title = '\u25C0 ' + (((BIOME_INFO[biome] || {}).name) || biome) + ' \u25B6';
            const tex = createCanvasTex('gateTex' + key.replace(/[^a-z0-9]/gi, ''), 256, 64,
                (c, w, h) => gfxDrawSign(c, w, h, title, (entry && entry.t) || subName || '', entry ? entry.f : 0, entry ? entry.p : 0));
            const mat = new B.StandardMaterial('gateMat' + key.replace(/[^a-z0-9]/gi, ''), scene);
            mat.diffuseTexture = tex;
            mat.emissiveTexture = tex;
            mat.emissiveColor = new B.Color3(1, 1, 1);
            mat.disableLighting = true;
            gateMatCache[key] = mat;
            return mat;
        }
    } catch (_) { return trimFallback; }
}
function gfxUpgradePendingGates(key) {
    for (let i = pendingGateMeshes.length - 1; i >= 0; i--) {
        const p = pendingGateMeshes[i];
        if (p.biome !== key) continue;
        pendingGateMeshes.splice(i, 1);
        try {
            if (p.mesh && p.mesh.isDisposed && !p.mesh.isDisposed()) {
                p.mesh.material = gfxGateMat(p.biome, p.sub);
            }
        } catch (_) {}
    }
}

// Per-biome skyline window-light maps, built lazily as packs stream in.
function gfxBuildTowerMatFor(key) {
    if (!scene) return;
    towerMatsByBiome = towerMatsByBiome || {};
    if (towerMatsByBiome[key]) return;
    try {
        const data = gfxBiome(key);
        if (!data || !data.TOWER) return;
        {
            const map = data.TOWER;
            const tex = createCanvasTex('towerMap' + key, 128, 256, (c, w, h) => {
                c.fillStyle = '#0a1228';
                c.fillRect(0, 0, w, h);
                const cols = 16, rows = 24;
                for (let y = 0; y < rows; y++) {
                    const word = parseInt(map.substr(y * 4, 4), 16) || 0;
                    for (let x = 0; x < cols; x++) {
                        if (word & (1 << (15 - x))) {
                            const r = (x * 7 + y * 13) % 10;
                            c.fillStyle = r < 6 ? '#6ae8ff' : r < 8 ? '#e6f4ff' : '#ff4dd2';
                            c.fillRect(x * (w / cols) + 1, y * (h / rows) + 1, w / cols - 2, h / rows - 2);
                        }
                    }
                }
            });
            const m = new B.StandardMaterial('towerMat' + key, scene);
            m.diffuseTexture = tex;
            m.emissiveTexture = tex;
            m.emissiveColor = new B.Color3(0.65, 0.72, 0.85);
            m.disableLighting = true;
            towerMatsByBiome[key] = m;
        }
    } catch (_) {}
}
function gfxApplyTowerBiome(biome) {
    if (!skylineTowers) return;
    try {
        gfxEnsureBiome(biome, (ok) => {
            if (ok && routeBiome === biome) gfxApplyTowerBiome(biome);
        });
        const m = (towerMatsByBiome && towerMatsByBiome[biome]) || mats.tower;
        for (const t of skylineTowers) { if (t && t.mesh) t.mesh.material = m; }
    } catch (_) {}
}

// Rotating billboard pool: 6 shared text materials cycling the sign library.
function gfxBuildSignPool() {
    signPool.length = 0;
    try {
        for (let i = 0; i < 6; i++) {
            const tex = createCanvasTex('signPool' + i, 256, 64,
                (c, w, h) => gfxDrawSign(c, w, h, 'NEON VOID', 'RUN', 0, i));
            const m = new B.StandardMaterial('signPoolMat' + i, scene);
            m.diffuseTexture = tex;
            m.emissiveTexture = tex;
            m.emissiveColor = new B.Color3(1, 1, 1);
            m.disableLighting = true;
            signPool.push({ mat: m, tex });
        }
    } catch (_) {}
}
function gfxSignMat(i) {
    if (!signPool.length) return mats.cyanGlow;
    return signPool[((i % signPool.length) + signPool.length) % signPool.length].mat;
}
function gfxRotateSigns(dt) {
    if (!signPool.length) return;
    signPoolTimer -= dt;
    if (signPoolTimer > 0) return;
    signPoolTimer = 12;
    try {
        const data = gfxBiome(routeBiome);
        const list = (data && data.PLAYLIST) || [];
        if (!list.length || !data) { gfxEnsureBiome(routeBiome); return; }
        signPoolIdx = (signPoolIdx + 1) % 100000;
        signPool.forEach((s, k) => {
            const entry = data.SIGNS[list[(signPoolIdx * 6 + k) % list.length]];
            if (!entry) return;
            const c = s.tex.getContext();
            gfxDrawSign(c, 256, 64, entry.t, entry.s || '', entry.f, entry.p);
            s.tex.update();
        });
    } catch (_) {}
}
function gfxBuildPackLayers() {
    towerMatsByBiome = towerMatsByBiome || {};
    gfxBuildSignPool();
    try { gfxApplyTowerBiome('roof'); } catch (_) {}
    try { gfxEnsureBiome('roof'); } catch (_) {}
}

function buildFirstPersonLimbs() {
    limbRig = new B.TransformNode('nvr-limb-rig', scene);
    limbRig.parent = camera;

    function tagGroup(node) {
        for (const m of node.getChildMeshes()) {
            m.renderingGroupId = 1;
            m.isPickable = false;
            if (glowLayer && m.material !== mats.redGlow && m.material !== mats.cyanGlow) {
                glowLayer.addExcludedMesh(m);
            }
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

    // Held firearm rig — mesh kit swaps when you grab mid-run weapons
    gunMesh = new B.TransformNode('nvr-gun', scene);
    gunMesh.parent = rightArm;
    gunMesh.position.set(0.02, -0.02, 0.34);
    gunMesh.rotation.set(-0.08, 0.05, 0.12);
    rebuildGunVisual('pistol');

    // Translucent emerald shield ring in front of peripheral vision when Shield is active
    shieldAuraMesh = B.MeshBuilder.CreateTorus('shieldAura', { diameter: 0.92, thickness: 0.015, tessellation: 28 }, scene);
    shieldAuraMesh.parent = limbRig;
    shieldAuraMesh.position.set(0, 0, 0.65);
    shieldAuraMesh.rotation.x = Math.PI * 0.5;
    shieldAuraMesh.material = mats.shield;
    shieldAuraMesh.renderingGroupId = 1;
    shieldAuraMesh.isVisible = false;
}

const BIOME_SKY_STOPS = {
    roof: ['#06112b', '#14336b', '#2f6db0', '#70b7e6', '#f2a68d', '#1d1f47'],
    alley: ['#070414', '#1d0b38', '#4d145c', '#9c226e', '#ff3b7f', '#120822'],
    vr: ['#02081c', '#061c4f', '#0a3a82', '#0088cc', '#00e5ff', '#040c29'],
    garage: ['#0c0d12', '#1b1d24', '#2d313c', '#4b4437', '#8c6b3f', '#121318'],
    mall: ['#0b0d24', '#1d224f', '#3c4185', '#7f62b5', '#e38bc4', '#161736'],
    market: ['#14080e', '#33121e', '#66202e', '#b33b3b', '#ff8c42', '#1c0c12'],
    residential: ['#0e0d1d', '#241e3d', '#493968', '#8c5e7d', '#e89d7d', '#1a1628'],
    harbor: ['#03111c', '#08263b', '#0e4764', '#1e7b96', '#56d1db', '#061924'],
    garden: ['#13081c', '#2e133b', '#612563', '#a84785', '#ff9ec7', '#1a0c24'],
    canyon: ['#180807', '#42140c', '#822914', '#cc5822', '#ffb15c', '#240c08'],
    ice: ['#06182c', '#103b60', '#236f9c', '#58b3d6', '#b8ebff', '#0d2640'],
    magma: ['#140404', '#380907', '#73140b', '#ba3112', '#ff7b1c', '#1a0505'],
    temple: ['#140f08', '#332512', '#66481d', '#a8782c', '#f5c762', '#1a140a'],
    subway: ['#04070f', '#0b1324', '#15243d', '#223f5e', '#3885a8', '#070b14'],
    stadium: ['#050c20', '#0e224a', '#1d4685', '#3876c4', '#72c0ff', '#091530'],
    abyss: ['#01040e', '#030d24', '#061f47', '#0a3d73', '#1d75a8', '#020714'],
    storm: ['#080717', '#171538', '#2f2961', '#544a94', '#94a6e6', '#0e0c21'],
    ruins: ['#04120e', '#0a2920', '#144a3a', '#287a5e', '#61ba8d', '#061a14'],
    orbital: ['#010208', '#04081a', '#0a1638', '#173066', '#3d72c4', '#02040d'],
    mirage: ['#160914', '#381529', '#6e2845', '#b84b60', '#ffa685', '#210c1b']
};

function paintBiomeSky(biome) {
    if (!skyTex) return;
    const stops = BIOME_SKY_STOPS[biome] || BIOME_SKY_STOPS.roof;
    const info = BIOME_INFO[biome] || BIOME_INFO.roof;
    const c = skyTex.getContext();
    const w = 128;
    const h = 512;
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, stops[0]);
    g.addColorStop(0.28, stops[1]);
    g.addColorStop(0.48, stops[2]);
    g.addColorStop(0.62, stops[3]);
    g.addColorStop(0.73, stops[4]);
    g.addColorStop(0.86, stops[5]);
    g.addColorStop(1.0, '#040610');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);

    // Deterministic upper-sky starfield
    for (let i = 0; i < 120; i++) {
        const sx = ((i * 73 + 19) % 125) + 1.5;
        const sy = ((i * 137 + 11) % Math.floor(h * 0.44));
        const r = (i % 3 === 0) ? 1.2 : 0.65;
        c.globalAlpha = 0.3 + ((i * 29) % 70) * 0.008;
        c.fillStyle = i % 5 === 0 ? stops[4] : '#e4f5ff';
        c.beginPath();
        c.arc(sx, sy, r, 0, Math.PI * 2);
        c.fill();
    }
    c.globalAlpha = 1;
    skyTex.update();

    if (mats.sunCore) {
        const sc = B.Color3.FromHexString(stops[4]);
        mats.sunCore.diffuseColor.copyFrom(sc);
        mats.sunCore.emissiveColor.copyFrom(sc);
    }
    if (mats.sunHalo) {
        const hc = B.Color3.FromHexString(stops[3]);
        mats.sunHalo.diffuseColor.copyFrom(hc);
        mats.sunHalo.emissiveColor.copyFrom(hc);
    }
    if (mats.voidGrid) {
        const vc = B.Color3.FromHexString(stops[3]);
        mats.voidGrid.emissiveColor.set(
            Math.max(0.35, vc.r * 0.85),
            Math.max(0.35, vc.g * 0.85),
            Math.max(0.45, vc.b * 0.95)
        );
    }
    if (skyArches && skyArches.length) {
        const trimMat = mats[info.trim] || mats.cyanGlow;
        for (const a of skyArches) {
            if (a.strip) a.strip.material = trimMat;
        }
    }
}

function buildSkyAndCity() {
    skyTex = createCanvasTex('skyTex', 128, 512, () => {});
    skyMat = new B.StandardMaterial('matSky', scene);
    skyMat.diffuseColor = new B.Color3(0, 0, 0);
    skyMat.specularColor = new B.Color3(0, 0, 0);
    skyMat.emissiveColor = new B.Color3(0, 0, 0);
    skyMat.emissiveTexture = skyTex;
    skyMat.disableLighting = true;
    skyMat.backFaceCulling = false;

    skyDome = B.MeshBuilder.CreateSphere('skyDome', { diameter: 640, segments: 18, sideOrientation: B.Mesh.BACKSIDE }, scene);
    skyDome.material = skyMat;
    skyDome.infiniteDistance = true;
    skyDome.applyFog = false;
    skyDome.isPickable = false;
    glowLayer.addExcludedMesh(skyDome);

    // Low neon sun on the horizon (tinted per biome)
    sunCoreMesh = B.MeshBuilder.CreateSphere('neonSun', { diameter: 42, segments: 12 }, scene);
    sunCoreMesh.position.set(-38, 22, 290);
    sunCoreMesh.material = mats.sunCore;
    sunCoreMesh.infiniteDistance = true;
    sunCoreMesh.applyFog = false;
    sunCoreMesh.isPickable = false;
    if (!mats.sunHalo) {
        mats.sunHalo = new B.StandardMaterial('matSunHalo', scene);
        mats.sunHalo.diffuseColor = new B.Color3(1.0, 0.35, 0.6);
        mats.sunHalo.emissiveColor = new B.Color3(0.9, 0.2, 0.45);
        mats.sunHalo.alpha = 0.24;
        mats.sunHalo.disableLighting = true;
    }
    sunHaloMesh = B.MeshBuilder.CreateSphere('neonSunHalo', { diameter: 74, segments: 12 }, scene);
    sunHaloMesh.position.set(-38, 22, 290);
    sunHaloMesh.material = mats.sunHalo;
    sunHaloMesh.infiniteDistance = true;
    sunHaloMesh.applyFog = false;
    sunHaloMesh.isPickable = false;

    // Infinite neon void grid below rooftops
    voidGridPlane = B.MeshBuilder.CreateGround('voidGrid', { width: 260, height: 340, subdivisions: 2 }, scene);
    voidGridPlane.position.set(0, -34, 110);
    voidGridPlane.material = mats.voidGrid;
    voidGridPlane.isPickable = false;

    // Flanking cyberpunk skyscrapers recycled continuously ahead of player
    skylineTowers = [];
    for (let i = 0; i < 28; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const distOut = 24 + (i % 4) * 11 + Math.random() * 6;
        const w = 8 + Math.random() * 8;
        const d = 10 + Math.random() * 12;
        const h = 55 + Math.random() * 65;
        const mesh = B.MeshBuilder.CreateBox('bgTower_' + i, { width: w, height: h, depth: d }, scene);
        mesh.material = mats.tower;
        mesh.isPickable = false;

        const crown = B.MeshBuilder.CreateBox('bgCrown_' + i, { width: w + 0.3, height: 0.45, depth: d + 0.3 }, scene);
        crown.parent = mesh;
        crown.position.y = h * 0.5 - 0.3;
        crown.material = i % 3 === 0 ? mats.redGlow : mats.cyanGlow;
        crown.isPickable = false;

        const zPos = Math.floor(i / 2) * 20 - 20;
        const yTop = -8 + Math.random() * 24;
        mesh.position.set(side * distOut, yTop - h * 0.5, zPos);
        skylineTowers.push({ mesh, h, span: 280, initialZ: zPos, side, distOut });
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
        skyArches.push({ mesh: arch, strip, span: 288, initialZ: az });
    }
    paintBiomeSky(routeBiome);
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
        hemi.intensity = 0.68;

        const dir = new B.DirectionalLight('sun', new B.Vector3(-0.35, -0.82, -0.45), scene);
        dir.diffuse = new B.Color3(0.95, 0.95, 0.94);
        dir.specular = new B.Color3(0.65, 0.72, 0.85);
        dir.intensity = 0.55;

        runnerLight = new B.PointLight('runnerLight', new B.Vector3(0, 2, 0), scene);
        runnerLight.diffuse = new B.Color3(0.0, 0.95, 1.0);
        runnerLight.range = 18;
        runnerLight.intensity = 0.42;

        blastLight = new B.PointLight('blastLight', new B.Vector3(0, 0, 0), scene);
        blastLight.diffuse = new B.Color3(1, 0.42, 0.12);
        blastLight.range = 16;
        blastLight.intensity = 0;
        blastLight.setEnabled(false);

        buildSharedMaterials();
        buildFirstPersonLimbs();
        buildSkyAndCity();
        buildGhostRunner(); // NVR2+03
        syncCanvasSizes();
        return true;
    } catch (err) {
        console.error('Babylon initialization error:', err);
        return false;
    }
}

// NVR2+03 translucent ghost runner + trail pucks along personal-best samples
function buildGhostRunner() {
    if (!scene || !B || ghostMesh) return;
    try {
        const root = new B.TransformNode('nvrGhostRoot', scene);
        const torso = B.MeshBuilder.CreateBox('nvrGhostTorso', { width: 0.42, height: 0.72, depth: 0.28 }, scene);
        torso.parent = root;
        torso.position.y = 0.95;
        torso.material = mats.ghost;
        torso.isPickable = false;
        const head = B.MeshBuilder.CreateSphere('nvrGhostHead', { diameter: 0.34, segments: 8 }, scene);
        head.parent = root;
        head.position.y = 1.48;
        head.material = mats.ghost;
        head.isPickable = false;
        ghostMesh = root;
        ghostMesh.isVisible = false;
        if (glowLayer) {
            glowLayer.addIncludedOnlyMesh(torso);
            glowLayer.addIncludedOnlyMesh(head);
        }
        for (let i = 0; i < 5; i++) {
            const puck = B.MeshBuilder.CreateSphere('nvrGhostTrail' + i, { diameter: 0.22, segments: 6 }, scene);
            puck.material = mats.ghost;
            puck.isPickable = false;
            puck.isVisible = false;
            ghostTrailMeshes.push(puck);
        }
    } catch (_) {
        ghostMesh = null;
        ghostTrailMeshes = [];
    }
}

function updateGhostRunner() {
    if (!ghostMesh || gameState !== 'playing' || ghostBestSamples.length < 4) {
        if (ghostMesh) ghostMesh.setEnabled(false);
        for (const p of ghostTrailMeshes) p.isVisible = false;
        return;
    }
    let best = null;
    let bestDz = 48;
    const ahead = [];
    for (const s of ghostBestSamples) {
        const dz = s.z - player.z;
        if (dz > 0.8 && dz < 48) {
            ahead.push(s);
            if (dz < bestDz) { bestDz = dz; best = s; }
        }
    }
    if (!best) {
        ghostMesh.setEnabled(false);
        for (const p of ghostTrailMeshes) p.isVisible = false;
        return;
    }
    const wx = getPathCenterAt(best.z) + (best.x - totalTrackWidth * 0.5 + player.width * 0.5);
    const plat = findSupportingPlatform(wx, best.z, currentRoofY + 20, currentRoofY - 20);
    const roofY = plat ? plat.yTop : currentRoofY;
    ghostMesh.setEnabled(!reducedMotion);
    ghostMesh.position.set(wx, roofY, best.z);
    ghostMesh.rotation.y = getPathYawAt(best.z);
    // NVR2+16 skip ghost trail pucks on reduced/minimal perf tiers
    ahead.sort((a, b) => a.z - b.z);
    const trailCap = perfTier >= 2 ? 0 : (perfTier === 1 ? 2 : ghostTrailMeshes.length);
    for (let i = 0; i < ghostTrailMeshes.length; i++) {
        const s = ahead[i + 1];
        const puck = ghostTrailMeshes[i];
        if (!s || reducedMotion || i >= trailCap) { puck.isVisible = false; continue; }
        const px = getPathCenterAt(s.z) + (s.x - totalTrackWidth * 0.5 + player.width * 0.5);
        puck.isVisible = true;
        puck.position.set(px, roofY + 0.35 + i * 0.05, s.z);
    }
}

function nvrMusicApi() {
    return window.FourWeirdMusic || window.FourweirdMusic || null;
}

// NVR2+05 procedural skyline pulse song for FourWeirdMusic
function buildNvrSong(biome) {
    const bpm = ({ magma: 136, ice: 118, subway: 142, subway: 124, orbital: 140, alley: 132 }[biome] || 128);
    const root = ({ magma: 45, ice: 57, abyss: 40, garden: 52, orbital: 60 }[biome] || 48);
    const notesA = [];
    const notesB = [];
    for (let i = 0; i < 16; i++) {
        notesA.push({ t: i * 0.5, n: root + (i % 4 === 0 ? 0 : i % 4 === 2 ? 7 : 3), d: 0.45, v: 0.35 });
        if (i % 2 === 0) notesB.push({ t: i * 0.5 + 0.25, n: root + 12 + (i % 3) * 2, d: 0.2, v: 0.22 });
    }
    return {
        v: 1,
        title: 'Neon Void Pulse',
        bpm,
        tracks: [
            { wave: 'saw', vol: 0.22, notes: notesA },
            { wave: 'square', vol: 0.14, notes: notesB },
            { wave: 'sine', vol: 0.18, notes: [{ t: 0, n: root - 12, d: 8, v: 0.3 }] }
        ]
    };
}

function startNvrMusic(forceBiome) {
    const M = nvrMusicApi();
    if (!M || typeof M.playSong !== 'function' || muted) return;
    const biome = forceBiome || routeBiome || 'roof';
    try {
        M.setVolumes && M.setVolumes({ master: 0.75, music: 0.42, sfx: 0.85 });
        M.setMuted && M.setMuted(!!muted);
        M.playSong(buildNvrSong(biome), { loop: true });
        nvrMusicOn = true;
        nvrMusicBiome = biome;
        nvrMusicDucked = false;
    } catch (_) { nvrMusicOn = false; }
}

function stopNvrMusic() {
    const M = nvrMusicApi();
    try { if (M && M.stopSong) M.stopSong(); else if (M && M.stop) M.stop(); } catch (_) {}
    nvrMusicOn = false;
    nvrMusicDucked = false;
}

// NVR2+12 duck procedural music on pause / restore on resume
function duckNvrMusic(duck) {
    nvrMusicDucked = !!duck;
    const M = nvrMusicApi();
    if (!M || typeof M.setVolumes !== 'function') return;
    try {
        if (duck) M.setVolumes({ music: 0.06 });
        else if (!muted) {
            M.setVolumes({ music: 0.42 });
            const st = M.getState && M.getState();
            if (st && !st.playing) startNvrMusic(routeBiome);
        }
    } catch (_) {}
}

function dayOfYearKey() {
    const now = new Date();
    return now.getFullYear() + '-' + Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / 86400000);
}

// NVR2+06 daily local top-5 board
function readDailyBoard() {
    try {
        const raw = JSON.parse(localStorage.getItem('neonVoidRunnerDailyBoard') || '{}');
        if (raw && raw.key === dayOfYearKey() && Array.isArray(raw.runs)) return raw.runs;
    } catch (_) {}
    return [];
}
function writeDailyBoard(runs) {
    try {
        localStorage.setItem('neonVoidRunnerDailyBoard', JSON.stringify({ key: dayOfYearKey(), runs: runs.slice(0, 5) }));
    } catch (_) {}
}
function recordDailyRun(meters, rank, peakFlow, tricks) {
    const runs = readDailyBoard();
    runs.push({ m: meters, rank, flow: peakFlow, tricks, ts: Date.now() });
    runs.sort((a, b) => b.m - a.m);
    writeDailyBoard(runs.slice(0, 5));
    return runs.slice(0, 5);
}
function qualifiesDailyRun(meters) {
    const runs = readDailyBoard();
    if (runs.length < 5) return true;
    const worst = runs[runs.length - 1];
    return meters > (worst && worst.m ? worst.m : 0);
}
function refreshDailyBoardUI() {
    let el = document.getElementById('nvr-daily-board');
    if (!el) {
        const row = document.querySelector('.nvr-biome-row');
        if (!row || !row.parentElement) return;
        el = document.createElement('div');
        el.id = 'nvr-daily-board';
        el.className = 'nvr-daily-board';
        row.parentElement.insertBefore(el, row.nextSibling);
    }
    const runs = readDailyBoard();
    if (!runs.length) {
        el.textContent = 'Daily Sector Board: be the first run today';
        return;
    }
    el.innerHTML = 'Daily Board · ' + runs.map((r, i) => `#${i + 1} ${r.m}m (${r.rank})`).join(' · ');
}

// NVR2+07 shareable run summary PNG
function buildRunShareCard(finalMeters, rank, isNewBest) {
    try {
        const c = document.createElement('canvas');
        c.width = 720;
        c.height = 405;
        const ctx = c.getContext('2d');
        if (!ctx) return null;
        const g = ctx.createLinearGradient(0, 0, 720, 405);
        g.addColorStop(0, '#07111d');
        g.addColorStop(1, '#12081a');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 720, 405);
        ctx.strokeStyle = 'rgba(0,245,255,0.55)';
        ctx.lineWidth = 4;
        ctx.strokeRect(14, 14, 692, 377);
        ctx.fillStyle = '#ff1744';
        ctx.fillRect(14, 14, 692, 6);
        ctx.font = '800 22px Orbitron, system-ui, sans-serif';
        ctx.fillStyle = '#00f5ff';
        ctx.fillText('NEON VOID RUNNER', 36, 58);
        ctx.font = '900 54px Orbitron, system-ui, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(finalMeters + 'm', 36, 130);
        ctx.font = '800 28px Orbitron, system-ui, sans-serif';
        ctx.fillStyle = isNewBest ? '#fde047' : '#ff3d63';
        ctx.fillText('RANK ' + rank + (isNewBest ? '  ·  NEW BEST' : ''), 36, 175);
        const info = BIOME_INFO[routeBiome] || BIOME_INFO.roof;
        ctx.font = '700 16px Orbitron, system-ui, sans-serif';
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(
            `Flow x${player.peakFlow}  ·  Tricks ${player.tricks}  ·  Kills ${player.runKills || 0}  ·  ${info.name}`,
            36, 220
        );
        ctx.fillText(`Best ${highScore}m  ·  Lifetime ${lifetimeMeters}m`, 36, 250);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 13px Orbitron, system-ui, sans-serif';
        ctx.fillText('4weird · Neon Void Runner', 36, 360);
        const mark = (window.__nvrBigFlags && window.__nvrBigFlags.shareMark) || 'VOID';
        ctx.globalAlpha = 0.35;
        ctx.font = '700 72px Orbitron, system-ui, sans-serif';
        ctx.fillStyle = '#00f5ff';
        ctx.fillText(mark, 420, 320);
        ctx.globalAlpha = 1;
        lastShareDataUrl = c.toDataURL('image/png');
        try { window.NVRBigState && window.NVRBigState.saveShare && window.NVRBigState.saveShare(lastShareDataUrl); } catch (_) {}
        return lastShareDataUrl;
    } catch (_) {
        return null;
    }
}

async function shareRunCard() {
    if (!lastShareDataUrl) return;
    try {
        const res = await fetch(lastShareDataUrl);
        const blob = await res.blob();
        const file = new File([blob], 'neon-void-runner.png', { type: 'image/png' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: 'Neon Void Runner', text: 'My Neon Void run' });
            return;
        }
        if (navigator.clipboard && window.ClipboardItem) {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            addTrickCallout('SHARE CARD', 'COPIED IMAGE', '#fde047');
            return;
        }
        const a = document.createElement('a');
        a.href = lastShareDataUrl;
        a.download = 'neon-void-runner.png';
        a.click();
    } catch (_) {
        try {
            const a = document.createElement('a');
            a.href = lastShareDataUrl;
            a.download = 'neon-void-runner.png';
            a.click();
        } catch (__) {}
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

// NVR+04 trick-chain window + AAA emit
function noteTrickChain(label) {
    const key = String(label || '').split(' ')[0];
    if (!key) return;
    if (player.chainTimer > 0 && player.chainLast && player.chainLast !== key) {
        player.chainCount = (player.chainCount || 0) + 1;
        if (player.chainCount >= 2) {
            const bonus = 8 + player.chainCount * 4;
            addFlow(4 + player.chainCount);
            bonusScore += bonus * player.flowMult;
            if (player.chainCount === 2 || player.chainCount === 4 || player.chainCount >= 6) {
                callouts.push({
                    label: `CHAIN x${player.chainCount}`,
                    bonus: `+${bonus * player.flowMult}m`,
                    color: '#fde047',
                    count: 1,
                    life: 1.1,
                    maxLife: 1.1
                });
                if (callouts.length > 3) callouts.shift();
            }
        }
    } else if (player.chainLast !== key) {
        player.chainCount = 1;
    }
    player.chainLast = key;
    player.chainTimer = 2.5;
}

function unlockAchievement(id, title, sub) {
    // NVR+05 persistent achievements
    if (!id || achievements[id]) return false;
    achievements[id] = 1;
    try { localStorage.setItem('neonVoidRunnerAchievements', JSON.stringify(achievements)); } catch (_) {}
    if (title) addTrickCallout(title, sub || id.toUpperCase(), '#fbbf24');
    try { window.NeonVoidAAA && window.NeonVoidAAA.emit('achievement', { id, title }); } catch (_) {}
    return true;
}

function addTrickCallout(label, bonus, color = '#00f5ff') {
    noteTrickChain(label);
    const top = callouts[callouts.length - 1];
    if (top && top.label === label && top.life > 0.35) {
        top.count = (top.count || 1) + 1;
        top.bonus = top.count > 1 ? `x${top.count}  ${bonus}` : bonus;
        top.life = top.maxLife;
        try { window.NeonVoidAAA && window.NeonVoidAAA.emit('trick', { label, bonus, stacked: true }); } catch (_) {}
        return;
    }
    callouts.push({
        label,
        bonus,
        color,
        count: 1,
        life: 1.0,
        maxLife: 1.0
    });
    if (callouts.length > 3) callouts.shift();
    try { window.NeonVoidAAA && window.NeonVoidAAA.emit('trick', { label, bonus }); } catch (_) {}
}

function spawnSparkBurst(x, y, z, colorType, count = 10, opts = null) {
    if (!scene) return;
    const mat = opts?.material || (colorType === 'red' ? mats.redGlow : colorType === 'cyan' ? mats.cyanGlow : colorType === 'emerald' ? mats.shield : colorType === 'white' ? mats.bullet : mats.spark);
    const lifeScale = (opts && opts.life) || 1;
    const spd = (opts && opts.speed) || 1;
    const up = (opts && opts.up !== undefined) ? opts.up : 1.2;
    const size = (opts && opts.size) || 0.09;
    for (let i = 0; i < count; i++) {
        const m = B.MeshBuilder.CreateBox('sp', { size: size * (0.7 + Math.random() * 0.7) }, scene);
        m.material = mat;
        m.isPickable = false;
        m.position.set(x + (Math.random() - 0.5) * ((opts && opts.spread) || 0), y + (Math.random() - 0.5) * ((opts && opts.spread) || 0), z);
        m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        activeSparks.push({
            mesh: m,
            vx: (Math.random() - 0.5) * 6 * spd,
            vy: (Math.random() * 4.5 + up) * spd,
            vz: (Math.random() - 0.5) * 5 * spd + player.forwardSpeed * 0.35,
            life: (0.38 + Math.random() * 0.25) * lifeScale,
            maxLife: (0.38 + Math.random() * 0.25) * lifeScale,
            sx: (Math.random() - 0.5) * 9,
            sz: (Math.random() - 0.5) * 9,
            grav: (opts && opts.grav !== undefined) ? opts.grav : 14,
            bounceY: opts?.bounceY,
        });
    }
}

function roofMaterialForDistrict(district) {
    if (district === 'alley' || district === 'garage' || district === 'subway' || district === 'magma' || district === 'abyss' || district === 'storm' || district === 'orbital') {
        return mats.roofDark || mats.roof;
    }
    if (district === 'ice' || district === 'vr') {
        return mats.roofCrystal || mats.roof;
    }
    if (district === 'garden' || district === 'canyon' || district === 'temple' || district === 'ruins' || district === 'mirage' || district === 'harbor') {
        return mats.roofWarm || mats.roof;
    }
    return mats.roof;
}

function makeRoofBuilding(chunk, xCenter, width, zStart, zEnd, yTop, opts = {}) {
    const length = zEnd - zStart;
    const zMid = (zStart + zEnd) * 0.5;
    const bodyHeight = 46;
    const district = opts.district || routeBiome || 'roof';
    const info = BIOME_INFO[district] || BIOME_INFO.roof;
    const trimMat = mats[info.trim] || mats.cyanGlow;

    // Architectural rooftop slab (excluded from GlowLayer to prevent center-lane glare)
    const slab = B.MeshBuilder.CreateBox('roofSlab', { width, height: 0.8, depth: length }, scene);
    slab.position.set(xCenter, yTop - 0.4, zMid);
    slab.material = opts.isBeam ? mats.glass : roofMaterialForDistrict(district);
    slab.isPickable = false;
    if (glowLayer) glowLayer.addExcludedMesh(slab);
    chunk.meshes.push(slab);

    if (!opts.isBeam) {
        // Vertical architectural tower shaft beneath the slab
        const body = B.MeshBuilder.CreateBox('towerBody', { width: width - 0.12, height: bodyHeight, depth: length - 0.12 }, scene);
        body.position.set(xCenter, yTop - 0.8 - bodyHeight * 0.5, zMid);
        body.material = mats.buildingWall;
        body.isPickable = false;
        if (glowLayer) glowLayer.addExcludedMesh(body);
        chunk.meshes.push(body);

        // Glowing biome-colored edge strips along both rooftop sides
        for (const side of [-1, 1]) {
            const trim = B.MeshBuilder.CreateBox('roofTrim', { width: 0.16, height: 0.18, depth: length }, scene);
            trim.position.set(xCenter + side * (width * 0.5 - 0.08), yTop + 0.05, zMid);
            trim.material = trimMat;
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
        xCenter,
        xMin: xCenter - width * 0.5,
        xMax: xCenter + width * 0.5,
        zMin: zStart,
        zMax: zEnd,
        yTop,
        kind: opts.isBeam ? 'beam' : 'roof'
    });
}

function makeWindingRoof(chunk, zStart, zEnd, yTop, startX, endX, width = totalTrackWidth, opts = {}) {
    const totalLen = zEnd - zStart;
    if (totalLen <= 0) return;
    const steps = Math.max(2, Math.round(totalLen / 13));
    const district = opts.district || routeBiome || 'roof';
    const info = BIOME_INFO[district] || BIOME_INFO.roof;
    const trimMat = mats[info.trim] || mats.cyanGlow;
    const bodyHeight = 46;
    const recordSpine = opts.recordSpine !== false;

    const sampleX = (t) => {
        const ease = 0.5 - 0.5 * Math.cos(t * Math.PI);
        return startX + (endX - startX) * ease;
    };

    if (recordSpine) pushSpinePoint(zStart, startX);

    for (let i = 0; i < steps; i++) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;
        const z0 = zStart + totalLen * t0;
        const z1 = zStart + totalLen * t1;
        const x0 = sampleX(t0);
        const x1 = sampleX(t1);
        const cx = (x0 + x1) * 0.5;
        const cz = (z0 + z1) * 0.5;
        const dx = x1 - x0;
        const dz = z1 - z0;
        const segLen = Math.hypot(dx, dz) + 0.85; // slight overlap hides angled joints cleanly
        const yaw = Math.atan2(dx, dz);

        if (recordSpine) pushSpinePoint(z1, x1);

        const slab = B.MeshBuilder.CreateBox('roofSlab', { width, height: 0.8, depth: segLen }, scene);
        slab.position.set(cx, yTop - 0.4, cz);
        slab.rotation.y = yaw;
        slab.material = opts.isBeam ? mats.glass : roofMaterialForDistrict(district);
        slab.isPickable = false;
        if (glowLayer) glowLayer.addExcludedMesh(slab);
        chunk.meshes.push(slab);

        if (!opts.isBeam) {
            const body = B.MeshBuilder.CreateBox('towerBody', { width: width - 0.12, height: bodyHeight, depth: segLen - 0.1 }, scene);
            body.position.set(cx, yTop - 0.8 - bodyHeight * 0.5, cz);
            body.rotation.y = yaw;
            body.material = mats.buildingWall;
            body.isPickable = false;
            if (glowLayer) glowLayer.addExcludedMesh(body);
            chunk.meshes.push(body);

            const cosY = Math.cos(yaw);
            const sinY = Math.sin(yaw);
            for (const side of [-1, 1]) {
                const lx = side * (width * 0.5 - 0.08);
                const trim = B.MeshBuilder.CreateBox('roofTrim', { width: 0.16, height: 0.18, depth: segLen }, scene);
                trim.position.set(cx + lx * cosY, yTop + 0.05, cz - lx * sinY);
                trim.rotation.y = yaw;
                trim.material = trimMat;
                trim.isPickable = false;
                chunk.meshes.push(trim);
            }
        }

        if (opts.redEdge && i === steps - 1 && !opts.isBeam) {
            const edge = B.MeshBuilder.CreateBox('redLaunch', { width: width - 0.2, height: 0.08, depth: 1.5 }, scene);
            const bz = cz + (segLen * 0.5 - 1.15) * Math.cos(yaw);
            const bx = cx + (segLen * 0.5 - 1.15) * Math.sin(yaw);
            edge.position.set(bx, yTop + 0.04, bz);
            edge.rotation.y = yaw;
            edge.material = mats.redVision;
            edge.isPickable = false;
            chunk.meshes.push(edge);
        }

        const latMargin = Math.abs(dx) * 0.5 + 0.55;
        chunk.platforms.push({
            xCenter: cx,
            xMin: cx - width * 0.5 - latMargin,
            xMax: cx + width * 0.5 + latMargin,
            zMin: z0 - 0.45,
            zMax: z1 + 0.45,
            yTop,
            kind: opts.isBeam ? 'beam' : 'roof'
        });
    }
}

function makeSpringboard(chunk, xOffset, width, zCenter, yTop) {
    const xCenter = getPathCenterAt(zCenter) + xOffset;
    const yaw = getPathYawAt(zCenter);
    const depth = 2.6;
    const pad = B.MeshBuilder.CreateBox('springPad', { width, height: 0.24, depth }, scene);
    pad.position.set(xCenter, yTop + 0.12, zCenter);
    pad.rotation.y = yaw;
    pad.material = mats.cyanBoost;
    pad.isPickable = false;
    chunk.meshes.push(pad);

    chunk.platforms.push({
        xCenter,
        xMin: xCenter - width * 0.5,
        xMax: xCenter + width * 0.5,
        zMin: zCenter - depth * 0.5,
        zMax: zCenter + depth * 0.5,
        yTop: yTop + 0.24,
        kind: 'springboard'
    });
}

function makeVaultRail(chunk, xOffset, width, zCenter, yBase) {
    const xCenter = getPathCenterAt(zCenter) + xOffset;
    const yaw = getPathYawAt(zCenter);
    const height = 0.95;
    const depth = 0.36;
    const bar = B.MeshBuilder.CreateBox('vaultBar', { width, height: 0.24, depth }, scene);
    bar.position.set(xCenter, yBase + height - 0.12, zCenter);
    bar.rotation.y = yaw;
    bar.material = mats.redVision;
    bar.isPickable = false;
    chunk.meshes.push(bar);

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    for (const sx of [-1, 1]) {
        const lx = sx * (width * 0.5 - 0.18);
        const post = B.MeshBuilder.CreateBox('vaultPost', { width: 0.16, height, depth: 0.22 }, scene);
        post.position.set(xCenter + lx * cosY, yBase + height * 0.5, zCenter - lx * sinY);
        post.rotation.y = yaw;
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

function makeSlideDuct(chunk, xOffset, width, zCenter, yBase) {
    const xCenter = getPathCenterAt(zCenter) + xOffset;
    const yaw = getPathYawAt(zCenter);
    const clearance = 1.15;
    const ductH = 1.5;
    const depth = 1.35;

    const body = B.MeshBuilder.CreateBox('ductBody', { width, height: ductH, depth }, scene);
    body.position.set(xCenter, yBase + clearance + ductH * 0.5, zCenter);
    body.rotation.y = yaw;
    body.material = mats.ductBody;
    body.isPickable = false;
    chunk.meshes.push(body);

    const strip = B.MeshBuilder.CreateBox('ductRed', { width: width + 0.08, height: 0.22, depth: depth + 0.12 }, scene);
    strip.position.set(xCenter, yBase + clearance + 0.11, zCenter);
    strip.rotation.y = yaw;
    strip.material = mats.redVision;
    strip.isPickable = false;
    chunk.meshes.push(strip);

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    for (const sx of [-1, 1]) {
        const lx = sx * (width * 0.5 - 0.13);
        const leg = B.MeshBuilder.CreateBox('ductLeg', { width: 0.26, height: clearance + ductH, depth: 0.42 }, scene);
        leg.position.set(xCenter + lx * cosY, yBase + (clearance + ductH) * 0.5, zCenter - lx * sinY);
        leg.rotation.y = yaw;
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

// NVR+12 ensureOpenLane — never wall all three lanes at the same Z
function laneIndexFromWorldX(x, z) {
    const pathX = getPathCenterAt(z);
    const logical = x - pathX - (laneWidth * 0.5 - player.width * 0.5) + totalTrackWidth * 0.5;
    return Math.max(0, Math.min(2, Math.round(logical / laneWidth)));
}
function blockedLanesAtZ(chunk, zCenter, zHalf = 1.15) {
    const blocked = new Set();
    for (const obs of chunk.obstacles) {
        if (obs.cleared || (obs.kind !== 'block' && obs.kind !== 'duct')) continue;
        const oz = (obs.zMin + obs.zMax) * 0.5;
        if (Math.abs(oz - zCenter) > zHalf) continue;
        blocked.add(laneIndexFromWorldX((obs.xMin + obs.xMax) * 0.5, zCenter));
    }
    return blocked;
}
function ensureOpenLane(chunk, zCenter, wantLane) {
    const blocked = blockedLanesAtZ(chunk, zCenter);
    if (blocked.size < 2 || !blocked.has(wantLane)) return wantLane;
    for (let l = 0; l < 3; l++) if (!blocked.has(l)) return l;
    return wantLane;
}

function makeMonolithBlock(chunk, laneIdx, zCenter, yBase, height = 2.4, depth = 2.1) {
    laneIdx = ensureOpenLane(chunk, zCenter, laneIdx);
    const xCenter = getPathCenterAt(zCenter) + (laneIdx - 1) * laneWidth;
    const yaw = getPathYawAt(zCenter);
    const width = 2.1;
    const box = B.MeshBuilder.CreateBox('hvacBlock', { width, height, depth }, scene);
    box.position.set(xCenter, yBase + height * 0.5, zCenter);
    box.rotation.y = yaw;
    box.material = mats.obstacle;
    box.isPickable = false;
    chunk.meshes.push(box);

    const climbable = height <= 3.2;
    if (climbable) {
        const grip = B.MeshBuilder.CreateBox('stepUpGrip', { width: width * 0.82, height: 0.14, depth: 0.1 }, scene);
        grip.position.set(xCenter - Math.sin(yaw) * depth * 0.5, yBase + height - 0.12, zCenter - Math.cos(yaw) * depth * 0.5);
        grip.rotation.y = yaw;
        grip.material = mats.redGlow;
        grip.isPickable = false;
        chunk.meshes.push(grip);
    }
    chunk.obstacles.push({
        xMin: xCenter - width * 0.5,
        xMax: xCenter + width * 0.5,
        zMin: zCenter - depth * 0.5,
        zMax: zCenter + depth * 0.5,
        yBottom: yBase,
        yTop: yBase + height,
        kind: 'block',
        climbable,
        breakable: { x: xCenter, y: yBase + height * 0.5, z: zCenter, floor: yBase,
            radius: Math.min(1.65, Math.max(width, depth) * 0.65), kind: 'scenery', alive: true,
            parts: climbable ? [box, chunk.meshes[chunk.meshes.length - 1]] : [box] },
        cleared: false,
        nearMissed: false
    });
}

// Breakable glass panes: the held gun auto-fires on panes in your path and you
// burst through with cracking glass. Barging an intact pane slows you (no life lost).
function makeBlastBarrel(chunk, lane, z, floor) {
    const x = getPathCenterAt(z) + (lane - 1) * laneWidth;
    const y = floor + 0.57;
    const parts = [];
    const cylinder = (name, diameter, height, offset, material) => {
        const mesh = B.MeshBuilder.CreateCylinder(name, { diameter, height, tessellation: 12 }, scene);
        mesh.position.set(x, y + offset, z);
        mesh.material = material;
        parts.push(mesh);
        chunk.meshes.push(mesh);
    };
    cylinder('blastBarrel', 0.87, 1.14, 0, mats.barrel);
    cylinder('blastBandTop', 0.92, 0.1, 0.4, mats.barrelBand);
    cylinder('blastBandBottom', 0.92, 0.1, -0.4, mats.barrelBand);
    const badge = B.MeshBuilder.CreateBox('blastBarrelMark', { width: 0.31, height: 0.31, depth: 0.05 }, scene);
    badge.position.set(x, y, z - 0.44);
    badge.rotation.z = Math.PI * 0.25;
    badge.material = mats.barrelBand;
    parts.push(badge);
    chunk.meshes.push(badge);
    chunk.blastProps.push({ x, y, z, floor, parts, kind: 'barrel', radius: 0.7, alive: true });
}

function makeLadder(chunk, lane, zCenter, yBase) {
    makeMonolithBlock(chunk, lane, zCenter, yBase, 2.8, 2.4);
    const obs = chunk.obstacles[chunk.obstacles.length - 1];
    obs.kind = 'ladder';
    obs.breakable = null;
    const x = (obs.xMin + obs.xMax) * 0.5;
    const z = obs.zMin - 0.13;
    const addRungPart = (name, width, height, px, py, material) => {
        const part = B.MeshBuilder.CreateBox(name, { width, height, depth: 0.13 }, scene);
        part.position.set(px, py, z);
        part.material = material;
        part.isPickable = false;
        chunk.meshes.push(part);
    };
    for (const side of [-1, 1]) {
        addRungPart('ladderRail', 0.1, 2.95, x + side * 0.48, yBase + 1.47, mats.cyanGlow);
    }
    for (let rung = 0; rung < 7; rung++) {
        addRungPart('ladderRung', 0.96, 0.08, x, yBase + 0.36 + rung * 0.39, mats.cyanBoost);
    }
}

function makeWindowPane(chunk, laneIdx, zCenter, yBase) {
    const xCenter = getPathCenterAt(zCenter) + (laneIdx - 1) * laneWidth;
    const yaw = getPathYawAt(zCenter);
    const width = 2.4;
    const height = 1.75;
    const pane = B.MeshBuilder.CreateBox('winPane', { width, height, depth: 0.12 }, scene);
    pane.position.set(xCenter, yBase + 1.02, zCenter);
    pane.rotation.y = yaw;
    pane.material = mats.glass;
    pane.isPickable = false;
    chunk.meshes.push(pane);

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    for (const fx of [-1, 1]) {
        const lx = fx * (width * 0.5 + 0.08);
        const post = B.MeshBuilder.CreateBox('winPost', { width: 0.22, height: height + 0.3, depth: 0.22 }, scene);
        post.position.set(xCenter + lx * cosY, yBase + 1.02, zCenter - lx * sinY);
        post.rotation.y = yaw;
        post.material = mats.redVision;
        post.isPickable = false;
        chunk.meshes.push(post);
    }
    const header = B.MeshBuilder.CreateBox('winHeader', { width: width + 0.4, height: 0.26, depth: 0.24 }, scene);
    header.position.set(xCenter, yBase + height + 0.22, zCenter);
    header.rotation.y = yaw;
    header.material = mats.redVision;
    header.isPickable = false;
    chunk.meshes.push(header);

    const win = {
        mesh: pane,
        x: xCenter,
        y: yBase + 1.02,
        z: zCenter,
        hp: 2 + gunLevel * 0.5 + distance / 400,
        maxHp: 2 + gunLevel * 0.5 + distance / 400,
        shattered: false,
        alive: true,
        isWindow: true
    };
    chunk.windows.push(win);
    const obs = {
        xMin: xCenter - width * 0.5,
        xMax: xCenter + width * 0.5,
        zMin: zCenter - 0.1,
        zMax: zCenter + 0.1,
        yBottom: yBase + 0.14,
        yTop: yBase + height + 0.14,
        kind: 'window',
        cleared: false,
        nearMissed: false,
        win
    };
    win.obs = obs;
    chunk.obstacles.push(obs);
    return win;
}

function listLiveWindows() {
    const list = [];
    for (const chunk of chunks) {
        if (!chunk.windows) continue;
        for (const w of chunk.windows) {
            if (!w.shattered) list.push(w);
        }
    }
    return list;
}

function sfxGlass() {
    playNoiseBurst(0.22, 3400, 1.6, 0.12, 'highpass');
    playSound(1900, 0.28, 'triangle', 0.07, 320);
    playNoiseBurst(0.3, 900, 0.9, 0.08, 'lowpass');
}

function shatterWindow(win, shotOut) {
    if (!win || win.shattered) return;
    win.shattered = true;
    win.alive = false;
    if (win.obs) {
        win.obs.cleared = true;
        win.obs.yTop = -999;
        win.obs.yBottom = -1000;
    }
    if (win.mesh) win.mesh.setEnabled(false);
    sfxGlass();
    spawnSparkBurst(win.x, win.y, win.z, 'cyan', shotOut ? 22 : 16);
    spawnSparkBurst(win.x, win.y - 0.3, win.z, 'red', 6);
    if (shotOut) {
        player.tricks++;
        addFlow(10);
        bonusScore += 30 * player.flowMult;
        addTrickCallout('GLASS SHATTERED', `+${30 * player.flowMult}m`, '#7df9ff');
    }
}

function makeWallBillboard(chunk, side, zStart, zEnd, yBase) {
    // side = -1 (left wall), +1 (right wall)
    const length = zEnd - zStart;
    const zMid = (zStart + zEnd) * 0.5;
    const thickness = 0.55;
    const height = 4.6;
    const xCenter = getPathCenterAt(zMid) + side * (ROOF_HALF_W + 0.18);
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

function makeCollectible(chunk, laneOrX, yCenter, zCenter, type, isWorldX = false, weaponId = null) {
    const x = isWorldX ? laneOrX : getPathCenterAt(zCenter) + (laneOrX - 1) * laneWidth;
    let mesh;
    let resolvedWeapon = weaponId;
    if (typeof type === 'string' && type.startsWith('wpn_')) {
        resolvedWeapon = type.slice(4);
        type = 'weapon';
    }

    if (type === 'weapon') {
        const w = getWeaponDef(resolvedWeapon || WEAPON_PICKUP_IDS[Math.floor(Math.random() * WEAPON_PICKUP_IDS.length)]);
        resolvedWeapon = w.id;
        mesh = B.MeshBuilder.CreateBox('weaponCrate', { width: 0.7, height: 0.38, depth: 1.05 }, scene);
        mesh.material = mats.gunup;
        const tip = B.MeshBuilder.CreateBox('weaponTip', { width: 0.22, height: 0.18, depth: 0.55 }, scene);
        tip.position.set(x, yCenter + 0.12, zCenter + 0.15);
        tip.material = mats.gunAccent;
        tip.isPickable = false;
        chunk.meshes.push(tip);
        // Keep tip synced via collectible secondary mesh
        mesh.metadata = { tip };
    } else if (type === 'coin') {
        mesh = B.MeshBuilder.CreatePolyhedron('shard', { type: 1, size: 0.24 }, scene);
        mesh.material = mats.coin;
    } else if (type === 'shield') {
        mesh = B.MeshBuilder.CreateTorus('shieldCore', { diameter: 0.56, thickness: 0.13, tessellation: 16 }, scene);
        mesh.material = mats.shield;
    } else if (type === 'lowgrav') {
        mesh = B.MeshBuilder.CreatePolyhedron('lowgrav', { type: 2, size: 0.3 }, scene);
        mesh.material = mats.lowgrav;
    } else if (type === 'doublejump') {
        mesh = B.MeshBuilder.CreatePolyhedron('doublejump', { type: 1, size: 0.3 }, scene);
        mesh.material = mats.doublejump;
    } else if (type === 'lifeup') {
        mesh = B.MeshBuilder.CreateSphere('lifeup', { diameter: 0.44, segments: 10 }, scene);
        mesh.material = mats.lifeup;
    } else if (type === 'gunup') {
        mesh = B.MeshBuilder.CreateBox('gunup', { width: 0.42, height: 0.28, depth: 0.58 }, scene);
        mesh.material = mats.gunup;
    } else if (type === 'accup') {
        mesh = B.MeshBuilder.CreateBox('accup', { width: 0.36, height: 0.36, depth: 0.36 }, scene);
        mesh.material = mats.cyanBoost;
    } else if (type === 'spdup') {
        mesh = B.MeshBuilder.CreatePolyhedron('spdup', { type: 0, size: 0.3 }, scene);
        mesh.material = mats.muzzle;
    } else if (type === 'jmpup') {
        mesh = B.MeshBuilder.CreatePolyhedron('jmpup', { type: 2, size: 0.32 }, scene);
        mesh.material = mats.spark;
    } else {
        mesh = B.MeshBuilder.CreatePolyhedron('focusCore', { type: 0, size: 0.28 }, scene);
        mesh.material = mats.focus;
    }
    mesh.position.set(x, yCenter, zCenter);
    mesh.isPickable = false;
    chunk.meshes.push(mesh);

    chunk.collectibles.push({
        mesh,
        tip: mesh.metadata?.tip || null,
        x,
        y: yCenter,
        z: zCenter,
        baseY: yCenter,
        type,
        weaponId: resolvedWeapon,
        collected: false,
        phase: Math.random() * Math.PI * 2,
        spinSpeed: type === 'weapon' ? 1.2 + Math.random() : 2.0 + Math.random() * 1.6
    });
}

function spawnWeaponPickup(chunk, lane, y, z) {
    // Weight toward fun mid-tier guns early; unlock heavies as distance climbs
    let pool = ['prismPistol', 'revolver', 'ironRevolver', 'smg', 'waspSmg', 'assault', 'specterRifle', 'shotgun', 'sawnoff'];
    if (distance > 180) pool = pool.concat(['lmg', 'forgeLmg', 'shotgun', 'smg', 'lightRocket', 'grenade']);
    if (distance > 320) pool = pool.concat(['minigun', 'cycloneMinigun', 'rocket', 'drumGrenade', 'missile', 'lmg']);
    if (distance > 500) pool = pool.concat(['multirocket', 'manyMissile', 'megaMissile', 'heavyRocket', 'heavyGrenade']);
    const id = pool[Math.floor(Math.random() * pool.length)];
    makeCollectible(chunk, lane, y, z, 'weapon', false, id);
}

function makeEnemyDrone(chunk, laneIdx, yBase, zCenter) {
    const x = getPathCenterAt(zCenter) + (laneIdx - 1) * laneWidth;
    const y = yBase + 1.65 + Math.random() * 0.55;
    const root = new B.TransformNode('enemyRoot', scene);
    root.position.set(x, y, zCenter);

    const hull = B.MeshBuilder.CreateBox('enemyHull', { width: 0.85, height: 0.55, depth: 0.85 }, scene);
    hull.parent = root;
    hull.material = mats.enemy;
    hull.isPickable = true;

    const core = B.MeshBuilder.CreateSphere('enemyCore', { diameter: 0.38, segments: 10 }, scene);
    core.parent = root;
    core.position.y = 0.05;
    core.material = mats.enemyCore;
    core.isPickable = true;

    const ring = B.MeshBuilder.CreateTorus('enemyRing', { diameter: 1.05, thickness: 0.06, tessellation: 18 }, scene);
    ring.parent = root;
    ring.rotation.x = Math.PI * 0.5;
    ring.material = mats.redGlow;
    ring.isPickable = false;

    for (const m of [hull, core, ring]) chunk.meshes.push(m);
    chunk.meshes.push(root);

    const hp = 2 + Math.floor(gunLevel * 0.6) + Math.floor(distance / 350);
    chunk.enemies.push({
        root,
        hull,
        core,
        ring,
        x,
        y,
        z: zCenter,
        baseY: y,
        hp,
        maxHp: hp,
        fireCooldown: (1.3 + Math.random() * 0.85) * (1 - difficultyTier() * 0.22),
        phase: Math.random() * Math.PI * 2,
        alive: true,
        hitFlash: 0,
        priority: false
    });
}

function spawnTempPowerup(chunk, lane, y, z) {
    const roll = Math.random();
    if (roll < 0.38) {
        spawnWeaponPickup(chunk, lane, y, z);
        return;
    }
    let type = 'shield';
    if (roll < 0.5) type = 'lowgrav';
    else if (roll < 0.62) type = 'doublejump';
    else if (roll < 0.74) type = 'shield';
    else if (roll < 0.81) type = 'focus';
    else if (roll < 0.855) type = maxLives < 5 ? 'lifeup' : 'coin';
    else if (roll < 0.89) type = gunLevel < 5 ? 'gunup' : 'coin';
    else if (roll < 0.925) type = statMax('accel') < 5 ? 'accup' : 'coin';
    else if (roll < 0.96) type = statMax('speed') < 5 ? 'spdup' : 'coin';
    else type = statMax('jump') < 5 ? 'jmpup' : 'coin';
    makeCollectible(chunk, lane, y, z, type);
}

// BRANCHING ROUTES: the run flows through biomes chosen at seamless left/right
// splits. routeBiome is the live biome; splits offer two exits and the player's
// lateral position at the decide line picks the next biome without a scene cut.
let routeBiome = 'roof';
let lastStartBiome = null;
let currentSubZone = '';
let biomeBannerTimer = 0;
let splitActive = null; // { decideZ, leftBiome, rightBiome }
let chunksSinceSplit = 0;
let lastBossGateAt = 0; // NVR2+11 boss gate every ~2km

const BIOME_INFO = {
    roof: { name: 'SKYLINE ROOFTOPS', fog: [0.09, 0.16, 0.31], clear: [0.05, 0.09, 0.22], trim: 'cyanGlow', subs: ['DAWN GLASS', 'NEON RUSH', 'HIGH VOID'] },
    alley: { name: 'NEON ALLEY', fog: [0.17, 0.08, 0.23], clear: [0.08, 0.04, 0.14], trim: 'redGlow', subs: ['SIGN JUNGLE', 'BACKSTREET', 'RED LIGHT'] },
    vr: { name: 'VR VOID', fog: [0.03, 0.10, 0.30], clear: [0.01, 0.05, 0.19], trim: 'lowgrav', subs: ['GRID DIVE', 'PRISM FIELD', 'NULL SECTOR'] },
    garage: { name: 'PARKING GARAGE', fog: [0.13, 0.12, 0.10], clear: [0.05, 0.05, 0.04], trim: 'gunup', subs: ['LOW CEILING', 'P2 LEVEL', 'EXIT RAMP'] },
    mall: { name: 'SHOPPING MALL', fog: [0.12, 0.14, 0.26], clear: [0.06, 0.07, 0.15], trim: 'focus', subs: ['FOOD COURT', 'ATRIUM', 'NIGHT SALE'] },
    market: { name: 'NIGHT MARKET', fog: [0.18, 0.10, 0.12], clear: [0.09, 0.05, 0.06], trim: 'doublejump', subs: ['STALL ROW', 'LANTERN LANE', 'SPICE ALLEY'] },
    residential: { name: 'RESIDENTIAL BLOCK', fog: [0.14, 0.12, 0.16], clear: [0.07, 0.06, 0.08], trim: 'coin', subs: ['BALCONY ROW', 'COURTYARD', 'ROOF GARDEN'] },
    harbor: { name: 'NEON HARBOR', fog: [0.05, 0.16, 0.24], clear: [0.02, 0.08, 0.14], trim: 'bullet', subs: ['CONTAINER YARD', 'PIER LIGHTS', 'BUOY FIELD'] },
    garden: { name: 'SAKURA GARDEN', fog: [0.22, 0.10, 0.22], clear: [0.10, 0.04, 0.10], trim: 'lifeup', subs: ['PETAL FALL', 'STONE PATH', 'TORII WALK'] },
    canyon: { name: 'SUNSET CANYON', fog: [0.28, 0.13, 0.08], clear: [0.12, 0.05, 0.03], trim: 'spark', subs: ['MESA PASS', 'CACTUS FLATS', 'EMBER HOUR'] },
    ice: { name: 'AURORA ICEFIELD', fog: [0.14, 0.30, 0.45], clear: [0.07, 0.14, 0.23], trim: 'cyanBoost', subs: ['CRYSTAL SPIRES', 'RIBBON SKY', 'WHITEOUT'] },
    magma: { name: 'MAGMA FORGE', fog: [0.25, 0.06, 0.04], clear: [0.10, 0.02, 0.02], trim: 'muzzle', subs: ['LAVA CHANNEL', 'EMBER NEST', 'BASALT TEETH'] },
    temple: { name: 'SKY TEMPLE', fog: [0.20, 0.16, 0.10], clear: [0.08, 0.06, 0.04], trim: 'shield', subs: ['PAGODA STEPS', 'LANTERN COURT', 'GOLD HOUR'] },
    subway: { name: 'NEON SUBWAY', fog: [0.05, 0.08, 0.12], clear: [0.01, 0.02, 0.04], trim: 'focus', subs: ['PLATFORM 9', 'TUNNEL RUN', 'LAST TRAIN'] },
    stadium: { name: 'FLOODLIGHT ARENA', fog: [0.06, 0.10, 0.22], clear: [0.02, 0.04, 0.10], trim: 'cyanGlow', subs: ['HOME STRAIGHT', 'FLOODLIGHTS', 'ROAR ZONE'] },
    abyss: { name: 'TRENCH ABYSS', fog: [0.01, 0.05, 0.12], clear: [0.00, 0.02, 0.07], trim: 'abyss', subs: ['GLOW KELP', 'ANGEL FALLS', 'CRUSH DEPTH'] },
    storm: { name: 'TEMPEST SKYWAY', fog: [0.10, 0.08, 0.20], clear: [0.04, 0.03, 0.09], trim: 'stormArc', subs: ['ROD FIELD', 'STATIC RAIN', 'EYE WALL'] },
    ruins: { name: 'SUNKEN RUINS', fog: [0.04, 0.12, 0.10], clear: [0.02, 0.05, 0.04], trim: 'shield', subs: ['FALLEN ARCH', 'VINE VAULT', 'OLD PLAZA'] },
    orbital: { name: 'ORBITAL RING', fog: [0.01, 0.02, 0.08], clear: [0.00, 0.01, 0.04], trim: 'bullet', subs: ['DOCKING ARM', 'SOLAR WING', 'ZERO-G BAY'] },
    mirage: { name: 'MIRAGE FLATS', fog: [0.24, 0.12, 0.16], clear: [0.10, 0.05, 0.07], trim: 'lowgrav', subs: ['GLASS DUNES', 'HOLO SPIRES', 'SHIMMER LINE'] }
};
const ALL_BIOMES = Object.keys(BIOME_INFO);

function updateStartBiomeUI() {
    const el = document.getElementById('nvr-start-biome');
    if (!el) return;
    const info = BIOME_INFO[routeBiome] || BIOME_INFO.roof;
    const stops = BIOME_SKY_STOPS[routeBiome] || BIOME_SKY_STOPS.roof;
    el.textContent = `SECTOR: ${info.name}${currentSubZone ? ' · ' + currentSubZone : ''}`;
    el.style.borderColor = stops[4] || '#00f5ff';
    el.style.color = '#f8fafc';
}

function noteBiomeEntered(biome) {
    if (!biome) return;
    if (!player.runBiomes) player.runBiomes = {};
    player.runBiomes[biome] = (player.runBiomes[biome] || 0) + 1;
    if (gameState === 'playing') {
        player.animHitFlash = Math.max(player.animHitFlash, 0.28); // NVR+19 biome enter flash
    }
    const visited = Object.keys(player.runBiomes || {}).length;
    if (visited >= 8) unlockAchievement('biomes8', 'SECTOR TOURIST', '8 BIOMES THIS RUN');
    if (visited >= ALL_BIOMES.length) unlockAchievement('biomesAll', 'VOID CARTOGRAPHER', 'ALL BIOMES');
    try { window.NeonVoidAAA && window.NeonVoidAAA.emit('biome', { id: biome }); } catch (_) {}
    // NVR2+05 biome music motif swap
    if (gameState === 'playing' && nvrMusicOn && biome && biome !== nvrMusicBiome) startNvrMusic(biome);
}

function applyBiomeAtmosphereImmediate(biome) {
    if (!scene) return;
    if (biome && biome !== lastAtmosphereBiome) noteBiomeEntered(biome);
    lastAtmosphereBiome = biome;
    const info = BIOME_INFO[biome] || BIOME_INFO.roof;
    scene.fogColor.set(info.fog[0], info.fog[1], info.fog[2]);
    scene.clearColor.set(info.clear[0], info.clear[1], info.clear[2], 1);
    paintBiomeSky(biome);
    try { gfxApplyTowerBiome(biome); } catch (_) {}
}

function pickRandomStartBiome() {
    const pool = ALL_BIOMES.filter((b) => b !== lastStartBiome);
    // NVR+25 daily seed sector challenge bias
    const now = new Date();
    const dayOfYear = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / 86400000);
    nvrDailyBiome = ALL_BIOMES[dayOfYear % ALL_BIOMES.length] || 'roof';
    let chosen = pool[Math.floor(Math.random() * pool.length)] || 'roof';
    if (pool.includes(nvrDailyBiome) && Math.random() < 0.58) chosen = nvrDailyBiome;
    lastStartBiome = chosen;
    routeBiome = chosen;
    const info = BIOME_INFO[chosen] || BIOME_INFO.roof;
    const subs = info.subs || [];
    currentSubZone = subs[Math.floor(Math.random() * subs.length)] || '';
    biomeBannerTimer = 3.2;
    updateStartBiomeUI();
    return chosen;
}

function districtForChunk(idx) {
    return routeBiome || 'roof';
}

function pickBiomePair() {
    const avail = ALL_BIOMES.filter((b) => b !== routeBiome);
    const a = avail[Math.floor(Math.random() * avail.length)] || 'alley';
    let b = avail[Math.floor(Math.random() * avail.length)] || 'market';
    if (b === a) b = avail[(avail.indexOf(a) + 1) % avail.length] || 'roof';
    return [a, b];
}

function difficultyTier() {
    return Math.max(0, Math.min(1, distance / 650));
}

function makeSideDressing(chunk, district, zStart, zEnd, yBase, sideFilter = 0, xOverride = null) {
    const length = zEnd - zStart;
    if (!(length > 0)) return;
    const zMid = (zStart + zEnd) * 0.5;
    const out = ROOF_HALF_W + 3.4;
    const darkSet = district === 'alley' || district === 'garage' || district === 'subway' || district === 'magma' || district === 'abyss' || district === 'storm' || district === 'orbital';
    const crystalSet = district === 'vr' || district === 'ice' || district === 'mirage';
    const matA = darkSet ? mats.obstacle : crystalSet ? mats.lowgrav : mats.tower;
    const info = BIOME_INFO[district] || BIOME_INFO.roof;
    const matB = mats[info.trim] || mats.cyanGlow;
    const meshStart = chunk.meshes.length;
    const sides = sideFilter === -1 ? [-1] : sideFilter === 1 ? [1] : [-1, 1];
    for (const side of sides) {
        // Flanking mass: canyon walls in alleys, towers on rooftops, prisms in VR
        const mass = B.MeshBuilder.CreateBox('sideMass', { width: 6, height: district === 'vr' ? 9 : 16, depth: Math.min(length, 26) }, scene);
        mass.position.set(side * (out + 4.5), yBase + (district === 'vr' ? 1.5 : 3.5), zMid);
        mass.material = matA;
        mass.isPickable = false;
        chunk.meshes.push(mass);
        // Neon trim strip facing the run line
        const trim = B.MeshBuilder.CreateBox('sideTrim', { width: 0.3, height: 0.3, depth: Math.min(length, 26) }, scene);
        trim.position.set(side * (out + 1.4), yBase + 2.6, zMid);
        trim.material = matB;
        trim.isPickable = false;
        chunk.meshes.push(trim);
        if (district === 'garage') {
            // Underground parking: ceiling slab, pillars, parked cars, amber strips
            if (side < 0) {
                const ceil = B.MeshBuilder.CreateBox('garageCeil', { width: totalTrackWidth + 16, height: 0.6, depth: Math.min(length, 26) }, scene);
                ceil.position.set(0, yBase + 7.2, zMid);
                ceil.material = mats.obstacle;
                ceil.isPickable = false;
                chunk.meshes.push(ceil);
            }
            for (let z = zStart + 4; z < zEnd - 2; z += 8) {
                for (const px of [-1, 1]) {
                    const pillar = B.MeshBuilder.CreateBox('garagePillar', { width: 0.7, height: 7.2, depth: 0.7 }, scene);
                    pillar.position.set(px * (ROOF_HALF_W + 1.2), yBase + 3.6, z);
                    pillar.material = mats.ductBody;
                    pillar.isPickable = false;
                    chunk.meshes.push(pillar);
                    const car = B.MeshBuilder.CreateBox('garageCar', { width: 1.9, height: 1.15, depth: 4.2 }, scene);
                    car.position.set(px * (ROOF_HALF_W + 4.2), yBase + 0.58, z + 3);
                    car.material = (Math.floor(z + (px > 0 ? 5 : 0)) % 16 < 8) ? mats.tower : mats.sleeve;
                    car.isPickable = false;
                    chunk.meshes.push(car);
                }
            }
        } else if (district === 'mall') {
            // Shopping mall: bright storefronts, hanging promo boards, skylight strips
            for (let z = zStart + 4; z < zEnd - 2; z += 10) {
                for (const px of [-1, 1]) {
                    const shop = B.MeshBuilder.CreateBox('mallShop', { width: 5, height: 5.5, depth: 8 }, scene);
                    shop.position.set(px * (ROOF_HALF_W + 5), yBase + 2.75, z);
                    shop.material = mats.tower;
                    shop.isPickable = false;
                    chunk.meshes.push(shop);
                    const sign = B.MeshBuilder.CreateBox('mallSign', { width: 0.4, height: 1.0, depth: 3.2 }, scene);
                    sign.position.set(px * (ROOF_HALF_W + 1.6), yBase + 4.4, z);
                    try { sign.material = gfxSignMat(Math.floor(z) + (px > 0 ? 3 : 0)); } catch (_) { sign.material = mats.gunup; }
                    sign.isPickable = false;
                    chunk.meshes.push(sign);
                }
            }
        } else if (district === 'market') {
            // Night market: low stalls with striped awnings + hanging lanterns
            for (let z = zStart + 3; z < zEnd - 2; z += 7) {
                for (const px of [-1, 1]) {
                    const stall = B.MeshBuilder.CreateBox('marketStall', { width: 2.2, height: 1.5, depth: 2.2 }, scene);
                    stall.position.set(px * (ROOF_HALF_W + 2.0), yBase + 0.75, z);
                    stall.material = mats.ductBody;
                    stall.isPickable = false;
                    chunk.meshes.push(stall);
                    const awn = B.MeshBuilder.CreateBox('marketAwn', { width: 2.6, height: 0.16, depth: 2.6 }, scene);
                    awn.position.set(px * (ROOF_HALF_W + 2.0), yBase + 1.85, z);
                    awn.rotation.z = px * 0.18;
                    awn.material = (Math.floor(z) % 14 < 7) ? mats.redGlow : mats.doublejump;
                    awn.isPickable = false;
                    chunk.meshes.push(awn);
                    const lamp = B.MeshBuilder.CreateSphere('marketLamp', { diameter: 0.4, segments: 6 }, scene);
                    lamp.position.set(px * (ROOF_HALF_W + 2.0), yBase + 2.5, z);
                    lamp.material = mats.coin;
                    lamp.isPickable = false;
                    chunk.meshes.push(lamp);
                }
            }
        } else if (district === 'residential') {
            // Residential block: balcony slabs, railings, warm windows, AC units
            for (let z = zStart + 5; z < zEnd - 2; z += 9) {
                for (const px of [-1, 1]) {
                    const block = B.MeshBuilder.CreateBox('resBlock', { width: 6, height: 14, depth: 8 }, scene);
                    block.position.set(px * (ROOF_HALF_W + 5.5), yBase + 4, z);
                    block.material = mats.obstacle;
                    block.isPickable = false;
                    chunk.meshes.push(block);
                    const balcony = B.MeshBuilder.CreateBox('resBalcony', { width: 1.6, height: 0.25, depth: 3 }, scene);
                    balcony.position.set(px * (ROOF_HALF_W + 1.9), yBase + 3.2 + (z % 3), z);
                    balcony.material = mats.ductBody;
                    balcony.isPickable = false;
                    chunk.meshes.push(balcony);
                    const win = B.MeshBuilder.CreateBox('resWin', { width: 0.3, height: 0.9, depth: 1.4 }, scene);
                    win.position.set(px * (ROOF_HALF_W + 2.4), yBase + 4.6, z + 1);
                    win.material = mats.coin;
                    win.isPickable = false;
                    chunk.meshes.push(win);
                }
            }
        } else if (district === 'harbor') {
            // Neon harbor: container stacks, dock lamps, glowing buoys on black water
            for (let z = zStart + 4; z < zEnd - 2; z += 10) {
                for (const px of [-1, 1]) {
                    const stackH = 2 + (Math.floor(z + (px > 0 ? 4 : 0)) % 2);
                    for (let s = 0; s < stackH; s++) {
                        const cont = B.MeshBuilder.CreateBox('harborCont', { width: 5, height: 1.6, depth: 2.6 }, scene);
                        cont.position.set(px * (ROOF_HALF_W + 5), yBase + 0.8 + s * 1.7, z + (s % 2) * 1.2);
                        cont.material = (Math.floor(z + s * 3) % 3 === 0) ? mats.ductBody : mats.tower;
                        cont.isPickable = false;
                        chunk.meshes.push(cont);
                    }
                    const lamp = B.MeshBuilder.CreateBox('harborLamp', { width: 0.3, height: 4.5, depth: 0.3 }, scene);
                    lamp.position.set(px * (ROOF_HALF_W + 1.5), yBase + 2.25, z + 5);
                    lamp.material = mats.ductBody;
                    lamp.isPickable = false;
                    chunk.meshes.push(lamp);
                    const lampHead = B.MeshBuilder.CreateSphere('harborHead', { diameter: 0.55, segments: 6 }, scene);
                    lampHead.position.set(px * (ROOF_HALF_W + 1.5), yBase + 4.6, z + 5);
                    lampHead.material = mats.bullet;
                    lampHead.isPickable = false;
                    chunk.meshes.push(lampHead);
                    const buoy = B.MeshBuilder.CreateSphere('harborBuoy', { diameter: 0.6, segments: 6 }, scene);
                    buoy.position.set(px * (ROOF_HALF_W + 3.2), yBase - 2.2, z + 2);
                    buoy.material = mats.lifeup;
                    buoy.isPickable = false;
                    chunk.meshes.push(buoy);
                }
            }
        } else if (district === 'garden') {
            // Sakura garden: dark trunks, pink blossom crowns, torii frames, stone lanterns
            for (let z = zStart + 5; z < zEnd - 2; z += 11) {
                for (const px of [-1, 1]) {
                    const trunk = B.MeshBuilder.CreateCylinder('sakuraTrunk', { diameter: 0.55, height: 3.4, tessellation: 6 }, scene);
                    trunk.position.set(px * (ROOF_HALF_W + 2.6), yBase + 1.7, z);
                    trunk.material = mats.ductBody;
                    trunk.isPickable = false;
                    chunk.meshes.push(trunk);
                    const crown = B.MeshBuilder.CreatePolyhedron('sakuraCrown', { type: 2, size: 1.5 }, scene);
                    crown.position.set(px * (ROOF_HALF_W + 2.6), yBase + 4.1, z);
                    crown.material = mats.lifeup;
                    crown.isPickable = false;
                    chunk.meshes.push(crown);
                    const crown2 = B.MeshBuilder.CreatePolyhedron('sakuraCrown2', { type: 0, size: 1.0 }, scene);
                    crown2.position.set(px * (ROOF_HALF_W + 1.7), yBase + 3.3, z + 2);
                    crown2.material = mats.lifeup;
                    crown2.isPickable = false;
                    chunk.meshes.push(crown2);
                    if (Math.floor(z) % 22 < 11) {
                        const stone = B.MeshBuilder.CreateBox('stoneLantern', { width: 0.6, height: 1.1, depth: 0.6 }, scene);
                        stone.position.set(px * (ROOF_HALF_W + 1.2), yBase + 0.55, z + 5);
                        stone.material = mats.sleeve;
                        stone.isPickable = false;
                        chunk.meshes.push(stone);
                        const glow = B.MeshBuilder.CreateSphere('stoneGlow', { diameter: 0.4, segments: 6 }, scene);
                        glow.position.set(px * (ROOF_HALF_W + 1.2), yBase + 1.35, z + 5);
                        glow.material = mats.muzzle;
                        glow.isPickable = false;
                        chunk.meshes.push(glow);
                    }
                }
            }
        } else if (district === 'canyon') {
            // Sunset canyon: layered mesas, cactus columns, amber rock trim
            for (let z = zStart + 6; z < zEnd - 2; z += 12) {
                for (const px of [-1, 1]) {
                    const mesa = B.MeshBuilder.CreateBox('mesa', { width: 9, height: 10 + (z % 5), depth: 10 }, scene);
                    mesa.position.set(px * (ROOF_HALF_W + 8), yBase + 1, z);
                    mesa.material = mats.spark;
                    mesa.isPickable = false;
                    chunk.meshes.push(mesa);
                    const cap = B.MeshBuilder.CreateBox('mesaCap', { width: 9.4, height: 0.8, depth: 10.4 }, scene);
                    cap.position.set(px * (ROOF_HALF_W + 8), yBase + 6.4 + (z % 5), z);
                    cap.material = mats.obstacle;
                    cap.isPickable = false;
                    chunk.meshes.push(cap);
                    const cactus = B.MeshBuilder.CreateCylinder('cactus', { diameter: 0.7, height: 2.6 + (z % 2), tessellation: 6 }, scene);
                    cactus.position.set(px * (ROOF_HALF_W + 1.8), yBase + 1.3, z + 4);
                    cactus.material = mats.doublejump;
                    cactus.isPickable = false;
                    chunk.meshes.push(cactus);
                }
            }
        } else if (district === 'ice') {
            // Aurora icefield: crystal spires, ice shards, shimmering aurora ribbons
            for (let z = zStart + 5; z < zEnd - 2; z += 9) {
                for (const px of [-1, 1]) {
                    const spire = B.MeshBuilder.CreatePolyhedron('iceSpire', { type: 0, size: 1.1 + (z % 2) * 0.5 }, scene);
                    spire.position.set(px * (ROOF_HALF_W + 2.4), yBase + 1.4, z);
                    spire.material = mats.bullet;
                    spire.isPickable = false;
                    chunk.meshes.push(spire);
                    const shard = B.MeshBuilder.CreatePolyhedron('iceShard', { type: 1, size: 0.55 }, scene);
                    shard.position.set(px * (ROOF_HALF_W + 1.4), yBase + 0.5, z + 4);
                    shard.material = mats.glass;
                    shard.isPickable = false;
                    chunk.meshes.push(shard);
                    if (Math.floor(z) % 18 < 9) {
                        const ribbon = B.MeshBuilder.CreateBox('aurora', { width: 0.5, height: 5.5, depth: 7 }, scene);
                        ribbon.position.set(px * (ROOF_HALF_W + 4.5), yBase + 7.5, z);
                        ribbon.rotation.z = px * 0.35;
                        ribbon.material = mats.lowgrav;
                        ribbon.isPickable = false;
                        chunk.meshes.push(ribbon);
                    }
                }
            }
        } else if (district === 'magma') {
            // Magma forge: basalt teeth, lava channels, rising ember clusters
            for (let z = zStart + 4; z < zEnd - 2; z += 8) {
                for (const px of [-1, 1]) {
                    const tooth = B.MeshBuilder.CreatePolyhedron('basalt', { type: 1, size: 1.3 }, scene);
                    tooth.position.set(px * (ROOF_HALF_W + 2.6), yBase + 1.0, z);
                    tooth.material = mats.obstacle;
                    tooth.isPickable = false;
                    chunk.meshes.push(tooth);
                    const lava = B.MeshBuilder.CreateBox('lavaFlow', { width: 1.4, height: 0.14, depth: 8 }, scene);
                    lava.position.set(px * (ROOF_HALF_W + 1.2), yBase - 1.6, z + 4);
                    lava.material = mats.redGlow;
                    lava.isPickable = false;
                    chunk.meshes.push(lava);
                    const ember = B.MeshBuilder.CreateSphere('ember', { diameter: 0.45, segments: 6 }, scene);
                    ember.position.set(px * (ROOF_HALF_W + 2.0), yBase + 2.6 + (z % 3), z + 2);
                    ember.material = mats.spark;
                    ember.isPickable = false;
                    chunk.meshes.push(ember);
                }
            }
        } else if (district === 'temple') {
            // Sky temple: gold pagoda roofs, stone pillars, floating lanterns
            for (let z = zStart + 6; z < zEnd - 2; z += 12) {
                for (const px of [-1, 1]) {
                    const pillar = B.MeshBuilder.CreateCylinder('templePillar', { diameter: 0.9, height: 6.5, tessellation: 8 }, scene);
                    pillar.position.set(px * (ROOF_HALF_W + 2.8), yBase + 3.25, z);
                    pillar.material = mats.sleeve;
                    pillar.isPickable = false;
                    chunk.meshes.push(pillar);
                    for (let t = 0; t < 2; t++) {
                        const roofT = B.MeshBuilder.CreateBox('pagodaRoof', { width: 4.2 - t * 1.2, height: 0.5, depth: 4.2 - t * 1.2 }, scene);
                        roofT.position.set(px * (ROOF_HALF_W + 2.8), yBase + 6.6 + t * 1.1, z);
                        roofT.material = mats.muzzle;
                        roofT.isPickable = false;
                        chunk.meshes.push(roofT);
                    }
                    const lantern = B.MeshBuilder.CreateSphere('templeLantern', { diameter: 0.5, segments: 6 }, scene);
                    lantern.position.set(px * (ROOF_HALF_W + 1.6), yBase + 3.4 + (z % 2), z + 5);
                    lantern.material = mats.shield;
                    lantern.isPickable = false;
                    chunk.meshes.push(lantern);
                }
            }
        } else if (district === 'subway') {
            // Neon subway: tunnel ribs, parked trains, hanging line signs
            for (let z = zStart + 6; z < zEnd - 2; z += 12) {
                if (side < 0) {
                    const rib = B.MeshBuilder.CreateBox('tunnelRib', { width: totalTrackWidth + 10, height: 0.7, depth: 0.9 }, scene);
                    rib.position.set(0, yBase + 6.4, z);
                    rib.material = mats.ductBody;
                    rib.isPickable = false;
                    chunk.meshes.push(rib);
                }
                for (const px of [-1, 1]) {
                    const train = B.MeshBuilder.CreateBox('subwayTrain', { width: 2.6, height: 2.6, depth: 9 }, scene);
                    train.position.set(px * (ROOF_HALF_W + 3.4), yBase + 1.3, z);
                    train.material = mats.tower;
                    train.isPickable = false;
                    chunk.meshes.push(train);
                    const winStrip = B.MeshBuilder.CreateBox('trainWins', { width: 0.2, height: 0.7, depth: 8.2 }, scene);
                    winStrip.position.set(px * (ROOF_HALF_W + 2.05), yBase + 1.8, z);
                    winStrip.material = mats.focus;
                    winStrip.isPickable = false;
                    chunk.meshes.push(winStrip);
                }
                if (side < 0) {
                    const sign = B.MeshBuilder.CreateBox('lineSign', { width: 2.4, height: 0.8, depth: 0.3 }, scene);
                    sign.position.set(0, yBase + 5.2, z + 6);
                    sign.material = (Math.floor(z) % 24 < 12) ? mats.redGlow : mats.cyanGlow;
                    sign.isPickable = false;
                    chunk.meshes.push(sign);
                }
            }
        } else if (district === 'stadium') {
            // Floodlight arena: light towers, crowd glow bands, banner beams
            for (let z = zStart + 8; z < zEnd - 2; z += 14) {
                for (const px of [-1, 1]) {
                    const pole = B.MeshBuilder.CreateBox('floodPole', { width: 0.5, height: 11, depth: 0.5 }, scene);
                    pole.position.set(px * (ROOF_HALF_W + 4), yBase + 5.5, z);
                    pole.material = mats.ductBody;
                    pole.isPickable = false;
                    chunk.meshes.push(pole);
                    const head = B.MeshBuilder.CreateBox('floodHead', { width: 2.2, height: 1.0, depth: 0.6 }, scene);
                    head.position.set(px * (ROOF_HALF_W + 3.2), yBase + 10.6, z);
                    head.rotation.z = px * -0.3;
                    head.material = mats.muzzle;
                    head.isPickable = false;
                    chunk.meshes.push(head);
                    const crowd = B.MeshBuilder.CreateBox('crowdBand', { width: 6, height: 2.2, depth: 12 }, scene);
                    crowd.position.set(px * (ROOF_HALF_W + 7), yBase + 1.1, z);
                    crowd.material = (Math.floor(z) % 28 < 14) ? mats.tower : mats.obstacle;
                    crowd.isPickable = false;
                    chunk.meshes.push(crowd);
                }
                if (side < 0) {
                    const banner = B.MeshBuilder.CreateBox('arenaBanner', { width: totalTrackWidth + 6, height: 0.9, depth: 0.4 }, scene);
                    banner.position.set(0, yBase + 8.6, z + 7);
                    try { banner.material = gfxSignMat(Math.floor(z) + 1); } catch (_) { banner.material = mats.cyanGlow; }
                    banner.isPickable = false;
                    chunk.meshes.push(banner);
                }
            }
        } else if (district === 'alley') {
            // Hanging sign + awning rhythm down the canyon
            for (let z = zStart + 4; z < zEnd - 2; z += 9) {
                const sign = B.MeshBuilder.CreateBox('alleySign', { width: 0.5, height: 1.1, depth: 1.6 }, scene);
                sign.position.set(side * (ROOF_HALF_W + 1.1), yBase + 3.4, z);
                sign.material = (Math.floor(z) % 18 < 9) ? mats.redGlow : mats.cyanGlow;
                sign.isPickable = false;
                chunk.meshes.push(sign);
            }
        } else if (district === 'vr') {
            // Floating prisms over the void grid
            for (let z = zStart + 5; z < zEnd - 2; z += 11) {
                const prism = B.MeshBuilder.CreatePolyhedron('vrPrism', { type: 0, size: 0.9 }, scene);
                prism.position.set(side * (ROOF_HALF_W + 2.2), yBase + 4.2 + (z % 3), z);
                prism.material = matA;
                prism.isPickable = false;
                chunk.meshes.push(prism);
            }
        } else if (district === 'abyss') {
            // Trench abyss: glow-kelp ribbons, angler orbs, rising bubble clusters
            for (let z = zStart + 4; z < zEnd - 2; z += 8) {
                const kelp = B.MeshBuilder.CreateBox('kelp', { width: 0.35, height: 4.5 + (z % 3), depth: 0.35 }, scene);
                kelp.position.set(side * (ROOF_HALF_W + 1.6), yBase + 2.0, z);
                kelp.rotation.z = side * 0.12;
                kelp.material = mats.doublejump;
                kelp.isPickable = false;
                chunk.meshes.push(kelp);
                const orb = B.MeshBuilder.CreateSphere('anglerOrb', { diameter: 0.55, segments: 6 }, scene);
                orb.position.set(side * (ROOF_HALF_W + 2.8), yBase + 3.4 + (z % 2), z + 3);
                orb.material = (Math.floor(z) % 16 < 8) ? mats.abyss : mats.bullet;
                orb.isPickable = false;
                chunk.meshes.push(orb);
                if (Math.floor(z) % 16 < 8) {
                    const bubble = B.MeshBuilder.CreateSphere('abyssBubble', { diameter: 0.4, segments: 6 }, scene);
                    bubble.position.set(side * (ROOF_HALF_W - 0.6), yBase + 4.6, z + 5);
                    bubble.material = mats.glass;
                    bubble.isPickable = false;
                    chunk.meshes.push(bubble);
                }
            }
        } else if (district === 'storm') {
            // Tempest skyway: lightning rods, storm cloud slabs, flickering billboards
            for (let z = zStart + 6; z < zEnd - 2; z += 12) {
                const rod = B.MeshBuilder.CreateCylinder('lightningRod', { diameter: 0.3, height: 9, tessellation: 6 }, scene);
                rod.position.set(side * (ROOF_HALF_W + 2.2), yBase + 4.5, z);
                rod.material = mats.ductBody;
                rod.isPickable = false;
                chunk.meshes.push(rod);
                const tip = B.MeshBuilder.CreateSphere('rodTip', { diameter: 0.6, segments: 6 }, scene);
                tip.position.set(side * (ROOF_HALF_W + 2.2), yBase + 9.1, z);
                tip.material = mats.stormArc;
                tip.isPickable = false;
                chunk.meshes.push(tip);
                const cloud = B.MeshBuilder.CreateBox('stormCloud', { width: 14, height: 2.2, depth: 9 }, scene);
                cloud.position.set(side * 4, yBase + 11.5, z + 5);
                cloud.material = mats.obstacle;
                cloud.isPickable = false;
                chunk.meshes.push(cloud);
                if (Math.floor(z) % 24 < 12) {
                    const board = B.MeshBuilder.CreateBox('stormBoard', { width: 0.4, height: 1.6, depth: 3.4 }, scene);
                    board.position.set(side * (ROOF_HALF_W + 1.4), yBase + 4.2, z + 6);
                    board.material = (Math.floor(z) % 2) ? mats.stormArc : mats.redGlow;
                    board.isPickable = false;
                    chunk.meshes.push(board);
                }
            }
        } else if (district === 'ruins') {
            // Sunken ruins: tilted pillars, fallen beams, glowing vine strips
            for (let z = zStart + 5; z < zEnd - 2; z += 10) {
                const pillar = B.MeshBuilder.CreateCylinder('ruinPillar', { diameter: 0.9, height: 5.5, tessellation: 7 }, scene);
                pillar.position.set(side * (ROOF_HALF_W + 2.4), yBase + 2.4, z);
                pillar.rotation.z = side * 0.22;
                pillar.material = mats.sleeve;
                pillar.isPickable = false;
                chunk.meshes.push(pillar);
                const beam = B.MeshBuilder.CreateBox('fallenBeam', { width: 0.7, height: 0.7, depth: 6.5 }, scene);
                beam.position.set(side * (ROOF_HALF_W + 1.8), yBase + 1.1, z + 4);
                beam.rotation.y = side * 0.3;
                beam.material = mats.ductBody;
                beam.isPickable = false;
                chunk.meshes.push(beam);
                const vine = B.MeshBuilder.CreateBox('vineGlow', { width: 0.22, height: 0.22, depth: 7 }, scene);
                vine.position.set(side * (ROOF_HALF_W + 2.35), yBase + 3.1 + (z % 2), z + 1);
                vine.material = mats.shield;
                vine.isPickable = false;
                chunk.meshes.push(vine);
                if (side < 0 && Math.floor(z) % 20 < 10) {
                    const arch = B.MeshBuilder.CreateBox('ruinArch', { width: totalTrackWidth + 7, height: 0.8, depth: 1.0 }, scene);
                    arch.position.set(0, yBase + 6.8, z + 5);
                    arch.material = mats.sleeve;
                    arch.isPickable = false;
                    chunk.meshes.push(arch);
                }
            }
        } else if (district === 'orbital') {
            // Orbital ring: station ribs overhead, porthole rows, solar wings, drifting crates
            for (let z = zStart + 6; z < zEnd - 2; z += 12) {
                if (side < 0) {
                    const rib = B.MeshBuilder.CreateBox('stationRib', { width: totalTrackWidth + 12, height: 0.7, depth: 1.1 }, scene);
                    rib.position.set(0, yBase + 7.4, z);
                    rib.material = mats.ductBody;
                    rib.isPickable = false;
                    chunk.meshes.push(rib);
                }
                for (let p = 0; p < 3; p++) {
                    const port = B.MeshBuilder.CreateSphere('porthole', { diameter: 0.42, segments: 6 }, scene);
                    port.position.set(side * (ROOF_HALF_W + 2.6), yBase + 2.2, z + p * 3.4);
                    port.material = mats.bullet;
                    port.isPickable = false;
                    chunk.meshes.push(port);
                }
                const wing = B.MeshBuilder.CreateBox('solarWing', { width: 0.3, height: 5.5, depth: 7 }, scene);
                wing.position.set(side * (ROOF_HALF_W + 6.5), yBase + 5.5, z + 2);
                wing.rotation.x = 0.25;
                wing.material = mats.tower;
                wing.isPickable = false;
                chunk.meshes.push(wing);
                const crate = B.MeshBuilder.CreateBox('driftCrate', { width: 0.9, height: 0.9, depth: 0.9 }, scene);
                crate.position.set(side * (ROOF_HALF_W - 0.2), yBase + 3.2 + (z % 2), z + 6);
                crate.rotation.y = z;
                crate.material = mats.sleeve;
                crate.isPickable = false;
                chunk.meshes.push(crate);
            }
        } else if (district === 'mirage') {
            // Mirage flats: glass dune ridges, holo obelisks, floating shimmer rings
            for (let z = zStart + 5; z < zEnd - 2; z += 10) {
                const dune = B.MeshBuilder.CreateBox('glassDune', { width: 5, height: 1.1, depth: 8 }, scene);
                dune.position.set(side * (ROOF_HALF_W + 4), yBase + 0.4, z);
                dune.rotation.z = side * -0.16;
                dune.material = mats.glass;
                dune.isPickable = false;
                chunk.meshes.push(dune);
                const obelisk = B.MeshBuilder.CreatePolyhedron('holoObelisk', { type: 0, size: 1.1 }, scene);
                obelisk.position.set(side * (ROOF_HALF_W + 2.0), yBase + 2.6, z + 4);
                obelisk.material = mats.lowgrav;
                obelisk.isPickable = false;
                chunk.meshes.push(obelisk);
                const shimmer = B.MeshBuilder.CreateBox('shimmerPost', { width: 0.35, height: 3.2, depth: 0.35 }, scene);
                shimmer.position.set(side * (ROOF_HALF_W + 1.2), yBase + 1.6, z + 1);
                shimmer.material = (Math.floor(z) % 20 < 10) ? mats.lowgrav : mats.bullet;
                shimmer.isPickable = false;
                chunk.meshes.push(shimmer);
                if (Math.floor(z) % 20 < 10) {
                    const ring = B.MeshBuilder.CreateTorus('mirageRing', { diameter: 1.7, thickness: 0.12, tessellation: 14 }, scene);
                    ring.position.set(side * (ROOF_HALF_W + 1.6), yBase + 4.4, z + 7);
                    ring.material = mats.lowgrav;
                    ring.isPickable = false;
                    chunk.meshes.push(ring);
                }
            }
        } else {
            // Rooftop props: AC boxes + antenna masts on the parapet line
            for (let z = zStart + 6; z < zEnd - 2; z += 12) {
                const ac = B.MeshBuilder.CreateBox('roofAC', { width: 1.2, height: 0.9, depth: 1.2 }, scene);
                ac.position.set(side * (ROOF_HALF_W + 1.6), yBase + 0.45, z);
                ac.material = mats.ductBody;
                ac.isPickable = false;
                chunk.meshes.push(ac);
            }
        }
    }

    // Sub-biome variant dressing: same biome, three rotating looks.
    // v0 classic trim, v1 warm accent + overhead banner beams, v2 cool accent + track pylons.
    const variant = ((chunkIndex % 3) + 3) % 3;
    const accentMat = variant === 1
        ? (info.trim === 'muzzle' ? mats.bullet : mats.muzzle)
        : variant === 2
            ? (info.trim === 'bullet' ? mats.cyanGlow : mats.bullet)
            : matB;
    // Neon rim under the platform edge — sells speed on every biome
    for (const side of [-1, 1]) {
        const rim = B.MeshBuilder.CreateBox('edgeRim', { width: 0.22, height: 0.22, depth: Math.min(length, 26) }, scene);
        rim.position.set(side * (ROOF_HALF_W + 0.3), yBase - 0.55, zMid);
        rim.material = accentMat;
        rim.isPickable = false;
        chunk.meshes.push(rim);
    }
    if (variant === 1) {
        for (let z = zStart + 6; z < zEnd - 2; z += 13) {
            const beam = B.MeshBuilder.CreateBox('variantBeam', { width: totalTrackWidth + 5, height: 0.4, depth: 0.5 }, scene);
            beam.position.set(0, yBase + 6.6, z);
            beam.material = accentMat;
            beam.isPickable = false;
            chunk.meshes.push(beam);
        }
    } else if (variant === 2) {
        for (let z = zStart + 4; z < zEnd - 2; z += 8) {
            for (const side of sides) {
                const pylon = B.MeshBuilder.CreateBox('variantPylon', { width: 0.35, height: 1.3, depth: 0.35 }, scene);
                pylon.position.set(side * (ROOF_HALF_W + 1.0), yBase + 0.65, z);
                pylon.material = accentMat;
                pylon.isPickable = false;
                chunk.meshes.push(pylon);
            }
        }
    }
    // Offset all newly added root dressing meshes along the winding path centerline
    for (let i = meshStart; i < chunk.meshes.length; i++) {
        const m = chunk.meshes[i];
        if (!m || m.parent) continue;
        const mz = m.position.z;
        const cx = xOverride !== null ? xOverride : getPathCenterAt(mz);
        m.position.x += cx;
    }
}

function spawnNextChunk(forStartFlythrough = false) {
    const chunk = {
        zStart: nextChunkZ,
        zEnd: nextChunkZ,
        meshes: [],
        platforms: [],
        obstacles: [],
        wallPanels: [],
        collectibles: [],
        enemies: [],
        windows: [],
        blastProps: []
    };

    const refSpeed = forStartFlythrough ? 18 : player.forwardSpeed;
    const maxSafeJumpGap = Math.min(9.0, Math.max(5.4, refSpeed * 0.36));
    const springGap = Math.min(16.5, Math.max(10.5, refSpeed * 0.65));

    const district = districtForChunk(chunkIndex);
    let customDressingDone = false;

    const pickCurveTarget = (minSwing = 3.5, maxSwing = 8.5) => {
        const swing = minSwing + Math.random() * (maxSwing - minSwing);
        let dir = Math.random() < 0.5 ? -1 : 1;
        if (currentPathX > 36) dir = -1;
        else if (currentPathX < -36) dir = 1;
        return Math.max(-60, Math.min(60, currentPathX + dir * swing));
    };

    if (chunkIndex === 0) {
        // Intro Runway — straight 34m takeoff, then gentle winding finish
        const len = 56;
        const endX = Math.random() < 0.5 ? -4.2 : 4.2;
        makeWindingRoof(chunk, nextChunkZ, nextChunkZ + 34, currentRoofY, currentPathX, currentPathX, totalTrackWidth, { district });
        makeWindingRoof(chunk, nextChunkZ + 33.6, nextChunkZ + len, currentRoofY, currentPathX, endX, totalTrackWidth, { redEdge: true, district });
        currentPathX = endX;
        makeCollectible(chunk, 1, currentRoofY + 0.9, nextChunkZ + 16, 'coin');
        makeCollectible(chunk, 1, currentRoofY + 0.9, nextChunkZ + 20, 'coin');
        makeCollectible(chunk, 1, currentRoofY + 0.9, nextChunkZ + 24, 'coin');
        // One clean welcoming Runner's Vision vault rail at z = 34
        makeVaultRail(chunk, 0, totalTrackWidth - 0.6, nextChunkZ + 34, currentRoofY);
        makeCollectible(chunk, 1, currentRoofY + 1.45, nextChunkZ + 34, 'coin');
        if (!forStartFlythrough && Math.random() < 0.6) {
            spawnWeaponPickup(chunk, Math.random() < 0.5 ? 0 : 2, currentRoofY + 1.05, nextChunkZ + 45);
        }
        nextChunkZ += len + 6.4;
        pushSpinePoint(nextChunkZ, currentPathX);
    } else {
        // Balanced Mirror's Edge pacing with winding paths + true diverging Y-fork splits
        const diff = difficultyTier();
        const pool = distance < 160
            ? ['openSprint', 'vaultTerrace', 'slideDeck', 'wallSingle', 'dropSpring']
            : ['openSprint', 'openSprint', 'vaultTerrace', 'slideDeck', 'wallSingle', 'wallChain', 'dropSpring', 'skyBeam', 'weaveBlocks', 'glassRow', 'flowGauntlet'];
        if (district === 'vr' || district === 'ice') pool.push('vrSlalom');
        const wantSplit = chunksSinceSplit >= 2 && distance > 95 && !forStartFlythrough && !splitActive && Math.random() < 0.78;
        // NVR2+11 boss gate sectors every ~2000m
        const wantBoss = !forStartFlythrough && !splitActive && distance - lastBossGateAt >= 2000 && distance > 1800;
        const pick = wantBoss ? 'bossGate' : (wantSplit ? 'routeSplit' : pool[Math.floor(Math.random() * pool.length)]);
        if (wantBoss) lastBossGateAt = distance;

        if (pick === 'routeSplit') {
            // TRUE PHYSICAL Y-FORK: wide plaza splits into two separate diverging biome corridors
            const [leftBiome, rightBiome] = pickBiomePair();
            try { gfxEnsureBiome(leftBiome); gfxEnsureBiome(rightBiome); } catch (_) {}
            const baseX = currentPathX;
            const zStart = nextChunkZ;
            const plazaEnd = zStart + 22;
            const forkStartZ = zStart + 15;
            const forkEndZ = zStart + 56;
            const branchEndZ = zStart + 96;
            const leftExitX = baseX - 12.5;
            const rightExitX = baseX + 12.5;

            pushSpinePoint(zStart, baseX);
            pushSpinePoint(zStart + 30, baseX);

            // Approach Plaza
            makeRoofBuilding(chunk, baseX, 13.6, zStart, plazaEnd, currentRoofY, { district });

            // Glowing center apex divider beacon so the Y-fork visually pops
            const apex = B.MeshBuilder.CreateBox('forkApex', { width: 1.3, height: 2.2, depth: 2.4 }, scene);
            apex.position.set(baseX, currentRoofY + 1.1, zStart + 23.2);
            apex.material = mats.redVision;
            apex.isPickable = false;
            chunk.meshes.push(apex);

            // Left & Right Diverging Corridors + Preview Landing Decks (spine updated on commit)
            makeWindingRoof(chunk, forkStartZ, forkEndZ, currentRoofY, baseX - 3.6, leftExitX, 6.6, { district: leftBiome, recordSpine: false });
            makeWindingRoof(chunk, forkEndZ - 0.5, branchEndZ, currentRoofY, leftExitX, leftExitX, totalTrackWidth, { redEdge: true, district: leftBiome, recordSpine: false });

            makeWindingRoof(chunk, forkStartZ, forkEndZ, currentRoofY, baseX + 3.6, rightExitX, 6.6, { district: rightBiome, recordSpine: false });
            makeWindingRoof(chunk, forkEndZ - 0.5, branchEndZ, currentRoofY, rightExitX, rightExitX, totalTrackWidth, { redEdge: true, district: rightBiome, recordSpine: false });

            // Biome Gate Arches mounted directly over each diverging branch!
            const gateZ = zStart + 25;
            for (const [side, biome] of [[-1, leftBiome], [1, rightBiome]]) {
                const gx = baseX + side * 5.2;
                const yaw = side * 0.22;
                const trimMat = mats[(BIOME_INFO[biome] || BIOME_INFO.roof).trim] || mats.cyanGlow;
                const cosY = Math.cos(yaw);
                const sinY = Math.sin(yaw);
                for (const px of [-1, 1]) {
                    const lx = px * 2.2;
                    const post = B.MeshBuilder.CreateBox('gatePost', { width: 0.34, height: 3.8, depth: 0.34 }, scene);
                    post.position.set(gx + lx * cosY, currentRoofY + 1.9, gateZ - lx * sinY);
                    post.rotation.y = yaw;
                    post.material = trimMat;
                    post.isPickable = false;
                    chunk.meshes.push(post);
                }
                const beam = B.MeshBuilder.CreateBox('gateBeam', { width: 4.8, height: 0.55, depth: 0.42 }, scene);
                beam.position.set(gx, currentRoofY + 3.9, gateZ);
                beam.rotation.y = yaw;
                try {
                    const gsub = (((BIOME_INFO[biome] || {}).subs) || [])[((chunkIndex % 3) + 3) % 3] || '';
                    beam.material = gfxGateMat(biome, gsub);
                    if (!gfxLoadedBiomes[biome]) {
                        if (pendingGateMeshes.length > 80) pendingGateMeshes.shift();
                        pendingGateMeshes.push({ mesh: beam, biome, sub: gsub });
                    }
                } catch (_) { beam.material = trimMat; }
                beam.isPickable = false;
                chunk.meshes.push(beam);

                // Leading Data Shard trail along each branch
                makeCollectible(chunk, baseX + side * 4.8, currentRoofY + 0.95, zStart + 22, 'coin', true);
                makeCollectible(chunk, baseX + side * 7.6, currentRoofY + 0.95, zStart + 33, 'coin', true);
                makeCollectible(chunk, baseX + side * 10.8, currentRoofY + 0.95, zStart + 45, 'coin', true);
                makeCollectible(chunk, baseX + side * 12.5, currentRoofY + 0.95, zStart + 64, 'coin', true);
            }

            // Outer-only dressing per branch so the center chasm between forks stays cleanly open
            try {
                makeSideDressing(chunk, leftBiome, forkEndZ, branchEndZ, currentRoofY, -1, leftExitX);
                makeSideDressing(chunk, rightBiome, forkEndZ, branchEndZ, currentRoofY, 1, rightExitX);
            } catch (_) {}
            customDressingDone = true;

            splitActive = {
                forkStartZ,
                decideZ: zStart + 30,
                forkEndZ,
                branchEndZ,
                baseX,
                leftExitX,
                rightExitX,
                leftBiome,
                rightBiome
            };
            chunksSinceSplit = 0;
            nextChunkZ = branchEndZ + (maxSafeJumpGap * 0.72);
        } else if (pick === 'openSprint') {
            // Winding Mirror's Edge rooftop boulevard — pure speed, curve, and shard ribbon
            const len = 56 + Math.random() * 12;
            const endX = pickCurveTarget(4.0, 9.0);
            makeWindingRoof(chunk, nextChunkZ, nextChunkZ + len, currentRoofY, currentPathX, endX, totalTrackWidth, { redEdge: true, district });
            currentPathX = endX;
            const startLane = Math.floor(Math.random() * 3);
            for (let i = 0; i < 4; i++) {
                const l = Math.min(2, Math.max(0, startLane + (i >= 2 ? (startLane === 0 ? 1 : -1) : 0)));
                makeCollectible(chunk, l, currentRoofY + 0.95, nextChunkZ + 12 + i * 9, 'coin');
            }
            if (Math.random() < 0.45) {
                makeVaultRail(chunk, 0, totalTrackWidth - 0.6, nextChunkZ + len * 0.55, currentRoofY);
            }
            if (!forStartFlythrough && Math.random() < 0.35) {
                spawnTempPowerup(chunk, 1, currentRoofY + 1.15, nextChunkZ + len - 12);
            }
            if (!forStartFlythrough && Math.random() < 0.22 + diff * 0.15) {
                makeEnemyDrone(chunk, (startLane + 1) % 3, currentRoofY, nextChunkZ + len * 0.72);
            }
            nextChunkZ += len + (maxSafeJumpGap * 0.7);
            pushSpinePoint(nextChunkZ, currentPathX);
        } else if (pick === 'vaultTerrace') {
            const len = 52 + Math.random() * 8;
            const endX = pickCurveTarget(3.2, 8.0);
            makeWindingRoof(chunk, nextChunkZ, nextChunkZ + len, currentRoofY, currentPathX, endX, totalTrackWidth, { redEdge: true, district });
            currentPathX = endX;
            makeVaultRail(chunk, 0, totalTrackWidth - 0.6, nextChunkZ + 15, currentRoofY);
            const blockLane = Math.floor(Math.random() * 3);
            makeMonolithBlock(chunk, blockLane, nextChunkZ + 36, currentRoofY, 2.4, 2.1);
            const openLane = (blockLane + 1 + Math.floor(Math.random() * 2)) % 3;
            makeCollectible(chunk, openLane, currentRoofY + 0.95, nextChunkZ + 25, 'coin');
            makeCollectible(chunk, openLane, currentRoofY + 0.95, nextChunkZ + 36, 'coin');
            if (!forStartFlythrough && Math.random() < 0.22) {
                makeBlastBarrel(chunk, (blockLane + 2) % 3, nextChunkZ + 26, currentRoofY);
            }
            if (Math.random() < 0.28) spawnTempPowerup(chunk, 1, currentRoofY + 1.35, nextChunkZ + len - 7);
            if (!forStartFlythrough && Math.random() < 0.24 + diff * 0.18) {
                makeEnemyDrone(chunk, (blockLane + 2) % 3, currentRoofY, nextChunkZ + 24);
            }
            if (!forStartFlythrough && Math.random() < 0.3) {
                spawnWeaponPickup(chunk, openLane, currentRoofY + 1.15, nextChunkZ + 43);
            }
            nextChunkZ += len + (maxSafeJumpGap * (0.7 + Math.random() * 0.2));
            pushSpinePoint(nextChunkZ, currentPathX);
        } else if (pick === 'slideDeck') {
            const len = 50 + Math.random() * 8;
            const endX = pickCurveTarget(3.2, 7.8);
            makeWindingRoof(chunk, nextChunkZ, nextChunkZ + len, currentRoofY, currentPathX, endX, totalTrackWidth, { redEdge: true, district });
            currentPathX = endX;
            makeSlideDuct(chunk, 0, totalTrackWidth - 0.4, nextChunkZ + 16, currentRoofY);
            makeCollectible(chunk, 1, currentRoofY + 0.65, nextChunkZ + 16, 'coin');
            makeCollectible(chunk, 1, currentRoofY + 0.65, nextChunkZ + 22, 'coin');
            const laneA = Math.floor(Math.random() * 3);
            if (Math.random() < 0.45) {
                makeLadder(chunk, laneA, nextChunkZ + 37, currentRoofY);
            } else {
                makeSlideDuct(chunk, 0, totalTrackWidth - 0.4, nextChunkZ + 38, currentRoofY);
            }
            if (Math.random() < 0.3) spawnTempPowerup(chunk, (laneA + 1) % 3, currentRoofY + 0.95, nextChunkZ + 30);
            if (!forStartFlythrough && Math.random() < 0.22 + diff * 0.18) {
                makeEnemyDrone(chunk, (laneA + 2) % 3, currentRoofY, nextChunkZ + 28);
            }
            nextChunkZ += len + (maxSafeJumpGap * (0.72 + Math.random() * 0.2));
            pushSpinePoint(nextChunkZ, currentPathX);
        } else if (pick === 'wallSingle') {
            const side = Math.random() < 0.5 ? -1 : 1;
            const entryLen = 18;
            const chasmLen = 13;
            const exitLen = 22;
            pushSpinePoint(nextChunkZ, currentPathX);
            makeRoofBuilding(chunk, currentPathX, totalTrackWidth, nextChunkZ, nextChunkZ + entryLen, currentRoofY, { redEdge: true, district });
            makeWallBillboard(chunk, side, nextChunkZ + entryLen - 2, nextChunkZ + entryLen + chasmLen + 2, currentRoofY);
            const wallX = currentPathX + side * (ROOF_HALF_W - 0.8);
            makeCollectible(chunk, wallX, currentRoofY + 1.4, nextChunkZ + entryLen + 4, 'coin', true);
            makeCollectible(chunk, wallX, currentRoofY + 1.6, nextChunkZ + entryLen + 8, 'coin', true);
            makeCollectible(chunk, wallX, currentRoofY + 1.4, nextChunkZ + entryLen + 11.5, 'coin', true);
            const exitZ = nextChunkZ + entryLen + chasmLen;
            makeRoofBuilding(chunk, currentPathX, totalTrackWidth, exitZ, exitZ + exitLen, currentRoofY, { redEdge: true, district });
            nextChunkZ = exitZ + exitLen + (maxSafeJumpGap * 0.72);
            pushSpinePoint(nextChunkZ, currentPathX);
        } else if (pick === 'wallChain') {
            const firstSide = Math.random() < 0.5 ? -1 : 1;
            const entryLen = 16;
            const wallA = 13;
            const wallB = 13;
            const exitLen = 22;
            pushSpinePoint(nextChunkZ, currentPathX);
            makeRoofBuilding(chunk, currentPathX, totalTrackWidth, nextChunkZ, nextChunkZ + entryLen, currentRoofY, { redEdge: true, district });
            const w1Start = nextChunkZ + entryLen - 1.5;
            const w1End = w1Start + wallA;
            makeWallBillboard(chunk, firstSide, w1Start, w1End, currentRoofY);
            makeCollectible(chunk, currentPathX + firstSide * (ROOF_HALF_W - 0.8), currentRoofY + 1.5, (w1Start + w1End) * 0.5, 'coin', true);

            const w2Start = w1End + 2.0;
            const w2End = w2Start + wallB;
            makeWallBillboard(chunk, -firstSide, w2Start, w2End, currentRoofY);
            makeCollectible(chunk, currentPathX - firstSide * (ROOF_HALF_W - 0.8), currentRoofY + 1.5, (w2Start + w2End) * 0.5, 'focus', true);

            const exitZ = w2End + 1.5;
            makeRoofBuilding(chunk, currentPathX, totalTrackWidth, exitZ, exitZ + exitLen, currentRoofY, { redEdge: true, district });
            nextChunkZ = exitZ + exitLen + (maxSafeJumpGap * 0.72);
            pushSpinePoint(nextChunkZ, currentPathX);
        } else if (pick === 'dropSpring') {
            const upperLen = 24;
            pushSpinePoint(nextChunkZ, currentPathX);
            makeRoofBuilding(chunk, currentPathX, totalTrackWidth, nextChunkZ, nextChunkZ + upperLen, currentRoofY, { redEdge: true, district });
            makeSpringboard(chunk, 0, 4.2, nextChunkZ + upperLen - 2.2, currentRoofY);
            const dropAmount = 3.2 + Math.random() * 1.4;
            const nextY = Math.max(-6, Math.min(8, currentRoofY - dropAmount));
            const lowerStart = nextChunkZ + upperLen + springGap * 0.72;
            const lowerLen = 32;
            const endX = pickCurveTarget(3.0, 7.5);
            makeWindingRoof(chunk, lowerStart, lowerStart + lowerLen, nextY, currentPathX, endX, totalTrackWidth, { redEdge: true, district });
            currentPathX = endX;
            makeCollectible(chunk, 1, currentRoofY + 2.8, nextChunkZ + upperLen + springGap * 0.35, 'coin');
            if (Math.random() < 0.5) spawnTempPowerup(chunk, 1, nextY + 1.0, lowerStart + 14);
            else makeCollectible(chunk, 1, nextY + 1.0, lowerStart + 14, 'coin');
            if (!forStartFlythrough && Math.random() < 0.25) {
                makeEnemyDrone(chunk, Math.floor(Math.random() * 3), nextY, lowerStart + 22);
            }
            currentRoofY = nextY;
            nextChunkZ = lowerStart + lowerLen + (maxSafeJumpGap * 0.75);
            pushSpinePoint(nextChunkZ, currentPathX);
        } else if (pick === 'skyBeam') {
            const entryLen = 16;
            const beamLen = 24;
            const exitLen = 18;
            const beamLane = Math.floor(Math.random() * 3);
            const beamOffset = (beamLane - 1) * laneWidth;
            pushSpinePoint(nextChunkZ, currentPathX);
            makeRoofBuilding(chunk, currentPathX, totalTrackWidth, nextChunkZ, nextChunkZ + entryLen, currentRoofY, { redEdge: true, district });
            const beamStart = nextChunkZ + entryLen + 4.0;
            makeRoofBuilding(chunk, currentPathX + beamOffset, 3.0, beamStart, beamStart + beamLen, currentRoofY + 0.15, { isBeam: true, district });
            for (let z = beamStart + 5; z < beamStart + beamLen - 3; z += 6) {
                makeCollectible(chunk, beamLane, currentRoofY + 1.05, z, 'coin');
            }
            const exitZ = beamStart + beamLen + 4.0;
            makeRoofBuilding(chunk, currentPathX, totalTrackWidth, exitZ, exitZ + exitLen, currentRoofY, { redEdge: true, district });
            nextChunkZ = exitZ + exitLen + (maxSafeJumpGap * 0.72);
            pushSpinePoint(nextChunkZ, currentPathX);
        } else if (pick === 'weaveBlocks') {
            const len = 54 + Math.random() * 8;
            const endX = pickCurveTarget(3.5, 8.2);
            makeWindingRoof(chunk, nextChunkZ, nextChunkZ + len, currentRoofY, currentPathX, endX, totalTrackWidth, { redEdge: true, district });
            currentPathX = endX;
            const lanes = Math.random() < 0.5 ? [0, 2] : [2, 0];
            lanes.forEach((lane, i) => {
                const zPos = nextChunkZ + 15 + i * 20;
                makeMonolithBlock(chunk, lane, zPos, currentRoofY, 2.3 + diff * 0.6, 2.0);
                makeCollectible(chunk, 1, currentRoofY + 0.95, zPos, 'coin');
            });
            if (!forStartFlythrough && Math.random() < 0.28 + diff * 0.2) {
                makeEnemyDrone(chunk, 1, currentRoofY, nextChunkZ + 25);
            }
            if (Math.random() < 0.35) spawnTempPowerup(chunk, 1, currentRoofY + 1.25, nextChunkZ + len - 7);
            nextChunkZ += len + (maxSafeJumpGap * (0.7 + Math.random() * 0.2));
            pushSpinePoint(nextChunkZ, currentPathX);
        } else if (pick === 'vrSlalom') {
            const entryLen = 15;
            const exitLen = 18;
            pushSpinePoint(nextChunkZ, currentPathX);
            makeRoofBuilding(chunk, currentPathX, totalTrackWidth, nextChunkZ, nextChunkZ + entryLen, currentRoofY, { redEdge: true, district });
            const lanes = Math.random() < 0.5 ? [0, 2] : [2, 0];
            let z = nextChunkZ + entryLen + 4.0;
            for (const lane of lanes) {
                const beamX = currentPathX + (lane - 1) * laneWidth;
                makeRoofBuilding(chunk, beamX, 3.0, z, z + 15, currentRoofY + 0.15, { isBeam: true, district });
                makeCollectible(chunk, lane, currentRoofY + 1.05, z + 7.5, 'coin');
                z += 15 + 4.0;
            }
            makeRoofBuilding(chunk, currentPathX, totalTrackWidth, z, z + exitLen, currentRoofY, { redEdge: true, district });
            nextChunkZ = z + exitLen + (maxSafeJumpGap * 0.7);
            pushSpinePoint(nextChunkZ, currentPathX);
        } else if (pick === 'glassRow') {
            const len = 48 + Math.random() * 6;
            const endX = pickCurveTarget(3.0, 7.5);
            makeWindingRoof(chunk, nextChunkZ, nextChunkZ + len, currentRoofY, currentPathX, endX, totalTrackWidth, { redEdge: true, district });
            currentPathX = endX;
            const wz = nextChunkZ + 22;
            for (let l = 0; l < 3; l++) makeWindowPane(chunk, l, wz, currentRoofY);
            makeCollectible(chunk, 1, currentRoofY + 1.35, wz + 5, 'coin');
            if (!forStartFlythrough && Math.random() < 0.28 + diff * 0.18) {
                makeEnemyDrone(chunk, Math.floor(Math.random() * 3), currentRoofY, nextChunkZ + 36);
            }
            if (Math.random() < 0.4) spawnWeaponPickup(chunk, 1, currentRoofY + 1.15, nextChunkZ + 11);
            nextChunkZ += len + (maxSafeJumpGap * 0.72);
            pushSpinePoint(nextChunkZ, currentPathX);
        } else if (pick === 'bossGate') {
            // NVR2+11 multi-drone ace gate with titlecard punch
            const len = 68;
            const endX = pickCurveTarget(2.5, 6.5);
            makeWindingRoof(chunk, nextChunkZ, nextChunkZ + len, currentRoofY, currentPathX, endX, totalTrackWidth, { redEdge: true, district });
            currentPathX = endX;
            const gate = B.MeshBuilder.CreateBox('bossGateBeam', { width: totalTrackWidth + 2.4, height: 0.7, depth: 1.2 }, scene);
            gate.position.set(currentPathX, currentRoofY + 4.2, nextChunkZ + 10);
            gate.material = mats.redVision || mats.redGlow;
            gate.isPickable = false;
            chunk.meshes.push(gate);
            for (let i = 0; i < 5; i++) {
                makeEnemyDrone(chunk, i % 3, currentRoofY, nextChunkZ + 18 + i * 7);
            }
            makeCollectible(chunk, 1, currentRoofY + 1.4, nextChunkZ + 14, 'focus');
            spawnWeaponPickup(chunk, 1, currentRoofY + 1.2, nextChunkZ + 52);
            addTrickCallout('BOSS GATE', 'DRONE ACES AHEAD', '#ff1744');
            try { window.NeonVoidAAA && window.NeonVoidAAA.emit('bossGate', { at: distance }); } catch (_) {}
            biomeBannerTimer = 3.4;
            currentSubZone = 'ACE AMBUSH';
            nextChunkZ += len + (maxSafeJumpGap * 0.8);
            pushSpinePoint(nextChunkZ, currentPathX);
        } else {
            const len = 62;
            const endX = pickCurveTarget(4.0, 8.5);
            makeWindingRoof(chunk, nextChunkZ, nextChunkZ + len, currentRoofY, currentPathX, endX, totalTrackWidth, { redEdge: true, district });
            currentPathX = endX;
            makeVaultRail(chunk, 0, totalTrackWidth - 0.6, nextChunkZ + 12, currentRoofY);
            makeSlideDuct(chunk, 0, totalTrackWidth - 0.4, nextChunkZ + 34, currentRoofY);
            makeCollectible(chunk, 1, currentRoofY + 0.95, nextChunkZ + 23, 'coin');
            makeSpringboard(chunk, 0, 4.2, nextChunkZ + len - 2.2, currentRoofY);
            if (!forStartFlythrough && Math.random() < 0.3) {
                makeEnemyDrone(chunk, Math.floor(Math.random() * 3), currentRoofY, nextChunkZ + 47);
            }
            if (!forStartFlythrough && Math.random() < 0.45) {
                spawnWeaponPickup(chunk, 1, currentRoofY + 1.2, nextChunkZ + 44);
            } else if (Math.random() < 0.3) {
                spawnTempPowerup(chunk, 1, currentRoofY + 1.2, nextChunkZ + 44);
            }
            if (currentRoofY < 0) currentRoofY = Math.min(4, currentRoofY + 1.8);
            nextChunkZ += len + springGap * 0.72;
            pushSpinePoint(nextChunkZ, currentPathX);
        }
    }

    if (!customDressingDone) {
        try {
            makeSideDressing(chunk, district, chunk.zStart, nextChunkZ, currentRoofY);
        } catch (_) { /* dressing is cosmetic; never break the run line */ }
    }

    chunk.zEnd = nextChunkZ;
    chunks.push(chunk);
    chunkIndex++;
    if (chunkIndex > 1) chunksSinceSplit++;
}

function clearProjectilePool(pool) {
    for (const b of pool) {
        if (b.mesh) b.mesh.dispose(false, false);
    }
    pool.length = 0;
}

function clearAllChunks() {
    for (const chunk of chunks) {
        for (const m of chunk.meshes) {
            if (m && !m.isDisposed?.()) m.dispose(false, false);
        }
    }
    chunks = [];
    for (const sp of activeSparks) sp.mesh.dispose(false, false);
    activeSparks = [];
    clearProjectilePool(playerBullets);
    clearProjectilePool(enemyBullets);
    priorityEnemy = null;
    manualTarget = null;
    blastWarning = 0;
    blastLightTime = 0;
    blastLight?.setEnabled(false);
    for (const ring of blastRings) ring.mesh.dispose(false, false);
    blastRings.length = 0;
}

function maintainWorldChunks(refZ, forStartFlythrough = false) {
    while (!splitActive && nextChunkZ < refZ + 240) {
        spawnNextChunk(forStartFlythrough);
    }
    while (chunks.length && chunks[0].zEnd < refZ - 36) {
        const old = chunks.shift();
        for (const m of old.meshes) {
            m.dispose(false, false);
        }
    }
    pruneSpine(refZ - 50);
}

// =========================================================================
// INPUT HANDLING (KEYBOARD, MOUSE LOOK, TOUCH SWIPES & MOBILE BUTTONS)
// =========================================================================
const keys = {};
let touchSX = 0;
let touchSY = 0;
let touchClientX = 0;
let touchClientY = 0;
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
    player.animStrafeLean = dir * 0.22;
    player.vxBoost += dir * 1.8;
    playSound(440, 0.045, 'sine', 0.045);
}

function triggerJumpInput() {
    player.jumpBuffer = 0.24; // NVR+15 longer jump buffer
}

function triggerSlideInput() {
    if (player.ladder || player.moveState === 'vault' || player.moveState === 'roll') return;
    player.slideBuffer = 0.22;
    if (player.moveState === 'air' && player.vy > 0 && !player.coil) {
        player.coil = true;
        player.slideBuffer = 0;
        sfxJump();
        return;
    }
    if (player.grounded && (player.moveState === 'run' || player.moveState === 'slide')) {
        startSlide();
    } else if (!player.grounded && player.moveState === 'wallrun') {
        player.moveState = 'air';
        player.wallCooldown = 0.28;
        player.wallSide = 0;
        player.animSlideKick = 0.35;
    } else if (!player.grounded) {
        // Swipe down mid-air: fast-fall slam to stick landings and dive under ducts
        player.vy = Math.min(player.vy, -19);
        player.slideBuffer = 0.3;
        player.animSlideKick = Math.max(player.animSlideKick, 0.5);
        player.animFovPunch = Math.max(player.animFovPunch, 0.06);
    }
}

function applyDamage(reason) {
    if (window.gameDebug?.godMode) return false;
    if (player.iFrames > 0) return false;
    if (player.shield) {
        player.shield = false;
        player.shieldTimer = 0;
        player.iFrames = 0.55;
        player.shakeTimer = 0.2;
        player.shakeAmp = 0.07;
        player.animHitFlash = 0.35;
        addTrickCallout('SHIELD BREAK', 'KEPT RUNNING', '#10ff88');
        sfxShield();
        spawnSparkBurst(player.renderX, player.y + 1.0, player.z + 0.4, 'emerald', 14);
        return false;
    }

    // NVR+08 graze streak break + combo-break sting
    const hadFlow = player.flowMult;
    player.grazeStreak = 0;
    player.chainCount = 0;
    player.chainTimer = 0;
    player.lives = Math.max(0, player.lives - 1);
    const slowAmt = assistMode ? 0.72 : 1.0; // NVR+09 assist softer wound
    player.damageSlow = Math.max(player.damageSlow, slowAmt);
    player.iFrames = assistMode ? 2.0 : 1.65;
    player.forwardSpeed *= assistMode ? 0.86 : 0.76;
    player.speedBurst = 0;
    player.flow = Math.max(0, player.flow - (assistMode ? 10 : 18));
    player.shakeTimer = 0.32;
    player.shakeAmp = 0.11;
    player.animHitFlash = 0.55;
    player.animFovPunch = -0.12;
    sfxHit();
    if (hadFlow > 1) playSound(180, 0.16, 'sawtooth', 0.05, 70); // NVR+10 combo break SFX
    spawnSparkBurst(player.renderX, player.y + 1.0, player.z + 0.5, 'red', 12);
    addTrickCallout('HIT', `${player.lives} LIFE${player.lives === 1 ? '' : 'S'} LEFT`, '#ff3d63');
    try { window.NeonVoidAAA && window.NeonVoidAAA.emit('hurt', { reason, lives: player.lives }); } catch (_) {}

    if (player.lives <= 0) {
        deathReason = reason || 'WIPEOUT';
        sfxCrash();
        gameOver();
        return true;
    }
    return false;
}

// Slowdown without life loss: clips, grazes, late ducks and glass barges cost
// speed and Flow instead of lives. Only full slams, enemy fire and void falls wound.
function applySlowdown(x, strength, label, sub) {
    player.grazeStreak = 0; // NVR+28 graze streak breaks on clip slowdown
    const str = assistMode ? strength * 0.88 : strength; // NVR+29 assist softer clips
    player.damageSlow = Math.max(player.damageSlow, str);
    player.forwardSpeed *= strength >= 1 ? 0.82 : 0.9;
    player.speedBurst = 0;
    player.flow = Math.max(0, player.flow - 8);
    player.shakeTimer = Math.max(player.shakeTimer, 0.16);
    player.shakeAmp = Math.max(player.shakeAmp, 0.05);
    player.animFovPunch = Math.max(player.animFovPunch, -0.06);
    player.animHitFlash = Math.max(player.animHitFlash, 0.2);
    sfxHit();
    spawnSparkBurst(x, player.y + 1.0, player.z + 0.5, 'cyan', 8);
    if (label) addTrickCallout(label, sub || 'SLOWED DOWN', '#ffd166');
}

function upgradeMaxLives() {
    if (maxLives >= 5) {
        player.lives = Math.min(player.maxLives, player.lives + 1);
        addTrickCallout('LIFE BOOST', '+1 LIFE', '#ff5a7a');
        return;
    }
    maxLives = Math.min(5, maxLives + 1);
    neonWriteRecord('neonVoidRunnerMaxLives', maxLives);
    player.maxLives = maxLives;
    player.lives = Math.min(maxLives, player.lives + 1);
    addTrickCallout('LIFE UPGRADE', `MAX ${maxLives}/5`, '#ff5a7a');
}

function upgradeGun() {
    if (gunLevel >= 5) {
        bonusScore += 80 * player.flowMult;
        addTrickCallout('OVERCHARGE', `+${80 * player.flowMult}m`, '#fbbf24');
        return;
    }
    gunLevel = Math.min(5, gunLevel + 1);
    neonWriteRecord('neonVoidRunnerGunLevel', gunLevel);
    player.gunRecoil = 0.2;
    player.animFovPunch = 0.06;
    addTrickCallout('GUN UPGRADE', `LV ${gunLevel}/5`, '#fbbf24');
}

function equipWeapon(weaponId, fromPickup = true) {
    const w = getWeaponDef(weaponId);
    player.weaponId = w.id;
    player.weaponAmmo = w.ammo;
    player.weaponSpin = 0;
    player.gunCooldown = 0.08;
    player.gunRecoil = 0.28;
    player.animFovPunch = 0.07;
    player.weaponSwap = 1;
    rebuildGunVisual(w.id);
    if (fromPickup) {
        const ammoLabel = Number.isFinite(w.ammo) ? `${w.ammo} RDS` : 'INF';
        addTrickCallout(w.name, ammoLabel, w.color);
        sfxPowerup();
        playSound(w.pitch, 0.12, 'triangle', 0.07, w.pitch * 1.4);
    }
}

function revertToPistol() {
    equipWeapon('pistol', false);
    addTrickCallout('PULSE PISTOL', 'REARMED', '#00f5ff');
}

function collectPowerup(type, weaponId = null) {
    if (type === 'weapon' || (typeof type === 'string' && type.startsWith('wpn_'))) {
        const id = weaponId || (type.startsWith('wpn_') ? type.slice(4) : 'smg');
        equipWeapon(id, true);
        return;
    }
    sfxPowerup();
    if (type === 'coin') {
        bonusScore += 50 * player.flowMult;
        addFlow(8);
        player.runShards = (player.runShards || 0) + 1; // NVR+22 shard counter
        addTrickCallout('DATA SHARD', `+${50 * player.flowMult}m`, '#fde047');
        sfxShard(player.flowMult);
        try { window.NeonVoidAAA && window.NeonVoidAAA.emit('collect', { type: 'coin' }); } catch (_) {}
    } else if (type === 'shield') {
        player.shield = true;
        player.shieldTimer = 420;
        addTrickCallout('SHIELD BUBBLE', 'ABSORBS 1 HIT', '#10ff88');
        sfxShield();
        try { window.NeonVoidAAA && window.NeonVoidAAA.emit('collect', { type: 'shield' }); } catch (_) {}
    } else if (type === 'focus') {
        player.focus = 100;
        player.slowMoTimer = 1.55;
        addTrickCallout('FOCUS CORE', 'SLOW-MO RECHARGED', '#00f5ff');
        sfxFocus(true);
    } else if (type === 'lowgrav') {
        player.lowGravTimer = 8.5;
        addTrickCallout('LOW GRAVITY', '8.5s FLOAT', '#a78bfa');
    } else if (type === 'doublejump') {
        player.doubleJumpTimer = 10;
        player.airJumpsLeft = player.grounded ? 1 : Math.max(player.airJumpsLeft, 1);
        addTrickCallout('DOUBLE JUMP', '10s AIR KICK', '#34d399');
    } else if (type === 'lifeup') {
        upgradeMaxLives();
    } else if (type === 'gunup') {
        upgradeGun();
    } else if (type === 'accup') {
        upgradeStatMax('accel');
    } else if (type === 'spdup') {
        upgradeStatMax('speed');
    } else if (type === 'jmpup') {
        upgradeStatMax('jump');
    }
}

// Permanent stat upgrade: raises the persisted max; if the active level was
// already maxed it follows up, otherwise the player's chosen level is kept.
function upgradeStatMax(key) {
    const st = statUp[key];
    if (!st) return;
    const def = STAT_DEFS.find((d) => d.key === key);
    const label = def ? def.name : key.toUpperCase();
    const color = def ? def.color : '#ffffff';
    if (st.max >= 5) {
        bonusScore += 80 * player.flowMult;
        addTrickCallout(label + ' MAXED', `+${80 * player.flowMult}m`, color);
        return;
    }
    const wasMaxed = st.lvl >= st.max;
    st.max = Math.min(5, st.max + 1);
    neonWriteRecord('neonVoidRunner' + key + 'Max', st.max);
    if (wasMaxed) {
        st.lvl = st.max;
        neonWriteRecord('neonVoidRunner' + key + 'Lvl', st.lvl);
    }
    addTrickCallout(label + ' UP', `MAX ${st.max}/5 · ON ${st.lvl}/5`, color);
    sfxPowerup();
    refreshStatPanels();
}

function gunStats() {
    const w = activeWeapon();
    const lvl = Math.max(0, gunLevel - 1);
    let fireRate = Math.max(0.035, w.fireRate * (1 - lvl * 0.06));
    if (w.spinUp) {
        // Minigun ramps from sluggish to shredding while held on target
        fireRate = Math.max(0.035, fireRate * (1.55 - Math.min(1, player.weaponSpin) * 0.85));
    }
    let damage = w.damage * (1 + lvl * 0.18);
    let spread = Math.max(0.01, w.spread * (1 - lvl * 0.05));
    // NVRBIG+042 overcharge pistol after kill streak
    if (w.id === 'pistol' && (player.overchargeShots || 0) > 0) {
        damage *= 1.35;
        player.overchargeShots = Math.max(0, player.overchargeShots - 1);
    }
  // NVRBIG+048 hipfire bloom widens spread briefly
    spread += Math.min(0.12, (player.hipfireBloom || 0) * 0.08);
    const stats = {
        fireRate,
        damage,
        pellets: w.pellets,
        spread,
        speed: w.speed + lvl * 3,
        life: w.life,
        recoil: w.recoil,
        flash: w.flash,
        projectile: w.projectile,
        gravity: w.gravity || 0,
        explosive: w.explosive,
        homing: w.homing,
        weapon: w,
        ricochet: (w.id === 'prism' && Math.random() < 0.22) // NVRBIG+044
    };
    nvrBigHook('gunStats', stats);
    return stats;
}

function listLiveEnemies() {
    const list = [];
    for (const chunk of chunks) {
        if (!chunk.enemies) continue;
        for (const en of chunk.enemies) {
            if (en.alive) list.push(en);
        }
    }
    return list;
}

function listBlastProps() {
    const props = [];
    for (const chunk of chunks) {
        for (const barrel of chunk.blastProps) {
            if (barrel.alive) props.push(barrel);
        }
        for (const obstacle of chunk.obstacles) {
            if (obstacle.breakable?.alive) {
                obstacle.breakable.obstacle = obstacle;
                props.push(obstacle.breakable);
            }
        }
    }
    return props;
}

function blastWouldReachRunner(center, radius, travel = 0) {
    const margin = radius + 1.15;
    const futureZ = player.z + player.forwardSpeed * travel;
    const x = center.x - player.renderX;
    const y = center.y - (player.y + 0.9);
    const z = center.z - Math.max(player.z, Math.min(futureZ, center.z));
    return x * x + y * y + z * z <= margin * margin;
}

function pickAutoTarget() {
    if (priorityEnemy && priorityEnemy.alive) {
        const dz = priorityEnemy.z - player.z;
        if (dz > 1.5 && dz < 42) return priorityEnemy;
    }
    const aimSlack = player.focusActive ? 1.6 : (assistMode ? 1.28 : 1); // NVR+30 soft aim in Focus
    let best = null;
    let bestScore = Infinity;
    for (const en of listLiveEnemies()) {
        const dz = en.z - player.z;
        if (dz < 1.5 || dz > 38) continue;
        const dx = Math.abs(en.x - player.renderX);
        const score = dz + dx * (0.55 / aimSlack);
        if (score < bestScore) {
            bestScore = score;
            best = en;
        }
    }
    // Auto-fire also cracks glass panes sitting in the run path ahead
    for (const w of listLiveWindows()) {
        const dz = w.z - player.z;
        if (dz < 4 || dz > 34) continue;
        const dx = Math.abs(w.x - player.renderX);
        if (dx > 2.2 * aimSlack) continue;
        const score = dz * 0.8 + dx * (0.55 / aimSlack);
        if (score < bestScore) {
            bestScore = score;
            best = w;
        }
    }
    return best;
}

function setPriorityEnemy(en) {
    if (priorityEnemy && priorityEnemy !== en) priorityEnemy.priority = false;
    priorityEnemy = en;
    if (en) {
        en.priority = true;
        player.lockOnSticky = 0.4; // NVRBIG+047 sticky lock window
        addTrickCallout('TARGET LOCK', 'PRIORITY FIRE', '#ff1744');
        playSound(760, 0.08, 'sine', 0.05);
    }
}

function tryPrioritizeAtScreen(clientX, clientY) {
    if (!scene || !camera || gameState !== 'playing') return false;
    const targets = [...listLiveEnemies(), ...listBlastProps().filter(prop =>
        prop.kind === 'barrel' || activeWeapon().explosive > 0)];
    let best = null;
    let bestScore = 1;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const transform = scene.getTransformMatrix();
    for (const target of targets) {
        const dz = target.z - player.z;
        if (dz <= 0.9 || dz >= 42) continue;
        const projected = B.Vector3.TransformCoordinates(new B.Vector3(target.x, target.y, target.z), transform);
        if (projected.z < 0 || projected.z > 1) continue;
        const dx = (projected.x + 1) * rect.width * 0.5 - sx;
        const dy = (1 - projected.y) * rect.height * 0.5 - sy;
        const hitSize = Math.min(68, Math.max(20, rect.height * (target.radius || 0.52) / dz));
        const score = Math.hypot(dx, dy) / hitSize;
        if (score < bestScore) {
            bestScore = score;
            best = target;
        }
    }
    if (best?.kind === 'barrel' || best?.kind === 'scenery') {
        manualTarget = best;
        return true;
    }
    if (best) {
        manualTarget = null;
        setPriorityEnemy(best);
        return true;
    }
    return false;
}

function createPlayerProjectile(origin, dir, stats, homingTarget, explicitBarrel) {
    const micro = stats.projectile === 'microMissile';
    const mega = stats.weapon.id === 'megaMissile';
    const isRocket = micro || stats.projectile === 'rocket' || stats.projectile === 'missile';
    const isPellet = stats.projectile === 'pellet';
    let mesh;
    if (stats.projectile === 'grenade') {
        mesh = B.MeshBuilder.CreateSphere('pGrenade', { diameter: 0.28, segments: 8 }, scene);
        mesh.material = mats.barrelBand;
    } else if (isRocket) {
        mesh = B.MeshBuilder.CreateCylinder('pRocket', { diameter: micro ? 0.085 : mega ? 0.32 : 0.22, height: micro ? 0.29 : mega ? 0.86 : 0.55, tessellation: micro ? 5 : 8 }, scene);
        mesh.rotation.x = Math.PI * 0.5;
        mesh.material = mega ? mats.barrelBand : stats.projectile === 'rocket' ? mats.redGlow : mats.lowgrav;
    } else if (isPellet) {
        mesh = B.MeshBuilder.CreateSphere('pPellet', { diameter: 0.12, segments: 5 }, scene);
        mesh.material = mats.enemyCore;
    } else if (stats.projectile === 'slug') {
        mesh = B.MeshBuilder.CreateBox('pSlug', { width: 0.1, height: 0.1, depth: 0.5 }, scene);
        mesh.material = mats.gunup;
    } else {
        mesh = B.MeshBuilder.CreateBox('pBullet', { width: 0.08, height: 0.08, depth: 0.75 }, scene);
        mesh.material = mats.bullet;
    }
    mesh.position.copyFrom(origin);
    mesh.isPickable = false;
    playerBullets.push({
        mesh,
        vx: dir.x * stats.speed,
        vy: dir.y * stats.speed,
        vz: dir.z * stats.speed + player.forwardSpeed * 0.28,
        life: stats.life,
        damage: stats.damage,
        explosive: stats.explosive || 0,
        homing: stats.homing || 0,
        homingTarget: homingTarget || null,
        trailTimer: 0,
        explicitBarrel,
        traversalShot: player.moveState === 'vault' || player.moveState === 'wallrun' || player.moveState === 'slide',
        gravity: stats.gravity,
        micro,
        radius: isRocket ? 0.55 : (isPellet ? 0.28 : 0.4)
    });
}

function spawnPlayerBullet(target) {
    if (!scene || !target) return;
    const stats = gunStats();
    if (Number.isFinite(player.weaponAmmo) && player.weaponAmmo <= 0) {
        revertToPistol();
        return;
    }

    const origin = new B.Vector3(
        player.renderX + 0.18 + player.animAimYaw * 0.4,
        player.y + player.eyeHeight - 0.12,
        player.z + 0.65
    );
    const travel = Math.max(0, (target.z - origin.z) / stats.speed);
    const blastRadius = Math.max(stats.explosive, target.kind === 'barrel' ? BARREL_BLAST : 0);
    const blocked = blastRadius > 0 && blastWouldReachRunner(target, blastRadius, travel + 0.06);
    const unsafeProp = stats.explosive > 0 && listBlastProps().some(prop => {
        const dz = prop.z - origin.z;
        if (prop.kind !== 'scenery' || dz <= 0 || prop.z > target.z) return false;
        const fraction = dz / Math.max(0.01, target.z - origin.z);
        const x = origin.x + (target.x - origin.x) * fraction;
        const y = origin.y + (target.y - origin.y) * fraction;
        return Math.hypot(prop.x - x, prop.y - y) <= prop.radius + 0.55 &&
            blastWouldReachRunner(prop, stats.explosive + prop.radius, dz / stats.speed + 0.06);
    });
    if (blocked || unsafeProp) {
        if (blastWarning <= 0) playSound(180, 0.09, 'triangle', 0.045, 105);
        blastWarning = 0.34;
        return false;
    }

    const loft = 0.5 * stats.gravity * travel * travel;
    const dest = new B.Vector3(target.x, target.y + loft, target.z);
    const baseDir = dest.subtract(origin).normalize();
    const fanTargets = stats.homing > 0 && stats.pellets > 1 && !target.kind
        ? listLiveEnemies().filter(enemy => {
            const dz = enemy.z - origin.z;
            return dz > 0 && dz < stats.speed * stats.life &&
                !blastWouldReachRunner(enemy, stats.explosive, dz / stats.speed + 0.06);
        }) : [];

    for (let p = 0; p < stats.pellets; p++) {
        const dir = baseDir.clone();
        dir.x += (Math.random() - 0.5) * stats.spread;
        dir.y += (Math.random() - 0.5) * stats.spread * 0.65;
        dir.z += (Math.random() - 0.5) * stats.spread * 0.25;
        if (stats.projectile === 'microMissile') {
            const angle = p * Math.PI * 2 / stats.pellets;
            dir.x += Math.cos(angle) * 0.19;
            dir.y += Math.sin(angle) * 0.14;
        }
        dir.normalize();
        let home = target;
        if (fanTargets.length) home = fanTargets[p % fanTargets.length];
        createPlayerProjectile(origin, dir, stats, home, target.kind === 'barrel' ? target : null);
    }

    if (Number.isFinite(player.weaponAmmo)) {
        player.weaponAmmo = Math.max(0, player.weaponAmmo - 1);
        if (player.weaponAmmo <= 0) {
            playSound(150, 0.07, 'square', 0.08, 95); // NVR+31 low ammo dry click
            player.gunCooldown = Math.max(player.gunCooldown, 0.2);
        }
    }

    player.gunRecoil = Math.min(stats.recoil * 1.55, player.gunRecoil * 0.5 + stats.recoil);
    player.muzzleFlash = Math.min(0.05, stats.flash);
    player.animFovPunch = Math.max(player.animFovPunch, stats.recoil * 0.12);
    if (stats.weapon.style === 'revolver') gunRotorAngle += Math.PI / 3;
    if (stats.weapon.spinUp) player.weaponSpin = Math.min(1.2, player.weaponSpin + 0.12);
    sfxGun(stats.weapon);
    return true;
}

function destroyBlastProp(prop) {
    prop.alive = false;
    for (const part of prop.parts) part.setEnabled(false);
    if (prop.obstacle) {
        prop.obstacle.cleared = true;
        prop.obstacle.yTop = prop.floor;
    }
    spawnSparkBurst(prop.x, prop.y, prop.z, 'spark', perfTier >= 2 ? 8 : 17,
        { size: 0.27, spread: 0.85, speed: 2.2, life: 2.5, grav: 24,
            bounceY: prop.floor + 0.12, material: prop.kind === 'barrel' ? mats.barrel : mats.obstacle });
}

function detonateBlast(center, radius, damage, barrel = null, micro = false) {
    // Recheck in-flight changes such as a speed pickup or an unexpected impact.
    if (blastWouldReachRunner(center, radius)) {
        blastWarning = 0.34;
        spawnSparkBurst(center.x, center.y, center.z, 'white', 4, { size: 0.07 });
        return false;
    }
    if (barrel) destroyBlastProp(barrel);
    if (!micro && !reducedMotion && blastLight) {
        blastLight.position.set(center.x, center.y, center.z);
        blastLightTime = 0.22;
        const ring = B.MeshBuilder.CreateTorus('blastShockwave',
            { diameter: 1, thickness: 0.027, tessellation: 32 }, scene);
        ring.position.set(center.x, center.y - 0.12, center.z);
        ring.material = mats.blastRing;
        ring.isPickable = false;
        blastRings.push({ mesh: ring, radius, age: 0 });
    }
    const blastScale = Math.max(1, radius / 5);
    if (micro) {
        spawnSparkBurst(center.x, center.y, center.z, 'spark', 4,
            { size: 0.1, speed: 0.9, life: 0.48, grav: 7 });
    } else {
        spawnSparkBurst(center.x, center.y, center.z, 'spark', perfTier >= 2 ? 12 : 25,
            { size: 0.22 * blastScale, speed: 2.5 * blastScale, life: 1, grav: 8 });
        spawnSparkBurst(center.x, center.y, center.z, 'white', 8,
            { size: 0.18, speed: 1.5, life: 0.52, grav: 2 });
        spawnSparkBurst(center.x, center.y, center.z, 'red', 10,
            { size: 0.28, speed: 1.25, life: 1.2, grav: 3 });
        playNoiseBurst(0.23, 340, 0.8, 0.14, 'lowpass');
        playSound(93, 0.3, 'triangle', 0.09, 34);
        player.animFovPunch = Math.max(player.animFovPunch, 0.075 * blastScale);
    }
    const distanceTo = (target) => Math.hypot(target.x - center.x, target.y - center.y, target.z - center.z);
    for (const enemy of listLiveEnemies()) {
        const distance = distanceTo(enemy);
        if (distance >= radius) continue;
        enemy.hp -= damage * (1.55 - distance / radius);
        enemy.hitFlash = 0.22;
        if (enemy.hp <= 0) killEnemy(enemy);
    }
    for (const window of listLiveWindows()) {
        if (distanceTo(window) >= radius + 0.6) continue;
        window.hp -= damage;
        if (window.hp <= 0) shatterWindow(window, true);
    }
    for (const prop of listBlastProps()) {
        if (distanceTo(prop) >= radius + prop.radius * 0.4) continue;
        if (prop.kind === 'scenery') destroyBlastProp(prop);
    }
    return true;
}

function spawnEnemyBullet(en) {
    if (!scene) return;
    const origin = new B.Vector3(en.x, en.y, en.z);
    const dest = new B.Vector3(player.renderX, player.y + 1.1, player.z + 0.2);
    const dir = dest.subtract(origin).normalize();
    const speed = 11 + Math.min(4.5, distance * 0.002);
    const mesh = B.MeshBuilder.CreateSphere('eBullet', { diameter: 0.28, segments: 6 }, scene);
    mesh.position.copyFrom(origin);
    mesh.material = mats.enemyBullet;
    mesh.isPickable = false;
    enemyBullets.push({
        mesh,
        vx: dir.x * speed,
        vy: dir.y * speed * 0.85,
        vz: dir.z * speed,
        life: 2.4,
        grazed: false
    });
    sfxEnemyShot();
}

function killEnemy(en, traversalShot = false) {
    if (!en.alive) return;
    // NVRBIG+041 weak-point bonus on priority core
    const weakBonus = en.priority ? 18 * player.flowMult : 0;
    if (weakBonus > 0) bonusScore += weakBonus;
    if (Number(en.shieldHp) > 0) { // NVRBIG+046 drone shield break slow-mo
        en.shieldHp = 0;
        player.slowMoTimer = Math.max(player.slowMoTimer, 0.35);
    }
    en.alive = false;
    en.priority = false;
    if (priorityEnemy === en) priorityEnemy = null;
    if (en.root && !en.ragdoll) en.root.setEnabled(false);
    player.tricks++;
    player.runKills = (player.runKills || 0) + 1; // NVR+23 kill counter
    if (player.runKills >= 10) unlockAchievement('kills10', 'DRONE SWEEPER', '10 KILLS / RUN');
    addFlow(traversalShot ? 18 : 12);
    const score = (traversalShot ? 50 : 35) * player.flowMult;
    bonusScore += score;
    if (traversalShot) player.speedBurst = Math.max(player.speedBurst, 2.6);
    player.hitstop = Math.max(player.hitstop, 0.03);
    addTrickCallout(en.ragdoll ? 'DRONE KICK' : traversalShot ? 'TRICK SHOT' : 'DRONE DOWN', `+${score}m`, '#ff7ab8');
    sfxEnemyKill();
    spawnSparkBurst(en.x, en.y, en.z, 'red', 16);
    player.animFovPunch = Math.max(player.animFovPunch, 0.04);
    const wpnId = player.weaponId || 'pistol';
    if ((wpnId === 'shotgun' || wpnId === 'sawnOff') && enemy.ragdoll) { // NVRBIG+053 knockback
        enemy.ragdoll.vx += (Math.random() - 0.5) * 6;
        enemy.ragdoll.vz += player.forwardSpeed * 0.15;
    }
    if (wpnId.includes('missile') || wpnId === 'missile' || wpnId === 'multiMissile') {
        manualTarget = en; // NVRBIG+054 paint target
    }
    player.pistolKillStreak = (wpnId === 'pistol') ? (player.pistolKillStreak || 0) + 1 : 0;
    if (player.pistolKillStreak >= 5) { player.overchargeShots = 3; player.pistolKillStreak = 0; } // NVRBIG+042
    player.stylePoints = (player.stylePoints || 0) + (traversalShot ? 14 : 8); // NVRBIG+021 style
    player.hitstop = Math.max(player.hitstop, 0.15); // NVRBIG+064 kill cam micro-hold
    nvrBigHook('kill', { en, traversalShot });
    try { window.NeonVoidAAA && window.NeonVoidAAA.emit('kill', { traversalShot, kills: player.runKills }); } catch (_) {}
}

function kickDrone(enemy, lateralOffset) {
    const side = lateralOffset < 0 ? -1 : 1;
    enemy.ragdoll = {
        life: 2.4, vx: side * (3 + Math.abs(lateralOffset) * 5), vy: 5.8,
        vz: player.forwardSpeed * 0.8 + 4, spinX: 10, spinY: side * 5, spinZ: side * -7
    };
    player.droneKick = 0.34;
    killEnemy(enemy, true);
    sfxWallKick();
}

function updateDroneRagdolls(dt) {
    for (const chunk of chunks) {
        for (const enemy of chunk.enemies) {
            const body = enemy.ragdoll;
            if (!body) continue;
            body.life -= dt;
            if (body.life <= 0 || !enemy.root) {
                enemy.root?.setEnabled(false);
                enemy.ragdoll = null;
                continue;
            }
            const root = enemy.root;
            const oldY = root.position.y;
            body.vy -= 23 * dt;
            root.position.x += body.vx * dt;
            root.position.y += body.vy * dt;
            root.position.z += body.vz * dt;
            root.rotation.x += body.spinX * dt;
            root.rotation.y += body.spinY * dt;
            root.rotation.z += body.spinZ * dt;
            if (enemy.ring) enemy.ring.rotation.z += body.spinX * 1.8 * dt;
            if (body.vy >= 0) continue;
            const roof = findSupportingPlatform(root.position.x, root.position.z,
                root.position.y - 0.43, oldY - 0.43);
            if (roof && oldY >= roof.yTop + 0.43 && root.position.y <= roof.yTop + 0.43) {
                root.position.y = roof.yTop + 0.43;
                if (body.vy < -2.8) {
                    spawnSparkBurst(root.position.x, roof.yTop + 0.1, root.position.z, 'spark', 5);
                }
                body.vy *= -0.32;
                body.vx *= 0.64;
                body.vz *= 0.62;
                body.spinX *= 0.56;
                body.spinY *= 0.56;
                body.spinZ *= 0.56;
            }
        }
    }
}

function updateCombat(dt) {
    updateDroneRagdolls(dt);
    // NVR2+04 aggregate drone threat for HUD telegraphs
    let threat = 0;
    // Animate / fire drones
    for (const en of listLiveEnemies()) {
        en.phase += dt * 3.2;
        en.y = en.baseY + Math.sin(en.phase) * 0.28;
        const dz = en.z - player.z;
        if (dz > 2 && dz < 28) {
            threat = Math.max(threat, 1 - dz / 28);
            if (en.fireCooldown < 0.45) {
                threat = Math.min(1, threat + 0.35);
                enemyShotWarn = Math.max(enemyShotWarn, 0.42);
            }
        }
        if (en.root) {
            en.root.position.y = en.y;
            en.root.rotation.y += dt * (en.priority ? 4.5 : 2.2);
            if (en.ring) en.ring.rotation.z += dt * 5.5;
            // Attack telegraph: core swells and ring spins up right before firing
            const winding = en.fireCooldown < 0.45 && dz > 2 && dz < 28;
            if (winding && en.ring) en.ring.rotation.z += dt * 9;
            const swell = (winding ? 0.34 + Math.sin(en.phase * 4) * 0.1 : 0) + en.hitFlash * 0.35;
            if (en.core) en.core.scaling.setAll(1 + Math.max(0, swell));
            if (en.hitFlash > 0) {
                en.hitFlash = Math.max(0, en.hitFlash - dt);
                if (en.hull) en.hull.scaling.setAll(1 + en.hitFlash * 0.35);
            } else if (en.hull) {
                en.hull.scaling.setAll(1);
            }
            if (winding && !currentCue && distance < 320) currentCue = 'DRONE WINDING UP — STRAFE OR SHOOT';
        }
        const offset = en.x - toWorldX(player.x);
        const rearReach = Math.max(0.75, player.forwardSpeed * dt);
        if (!player.ladder && dz >= -rearReach && dz <= 0.85 && Math.abs(offset) < 0.86 &&
            Math.abs(en.y - (player.y + 1.08)) < 1.06) {
            kickDrone(en, offset);
            continue;
        }
        if (dz > 2 && dz < 28) {
            en.fireCooldown -= dt;
            if (en.fireCooldown <= 0) {
                spawnEnemyBullet(en);
                en.fireCooldown = Math.max(0.75, 1.55 - distance * 0.0008 + Math.random() * 0.35);
            }
        }
    }
    droneThreat += (threat - droneThreat) * Math.min(1, 8 * dt);
    enemyShotWarn = Math.max(0, enemyShotWarn - dt);

    // Auto-fire (ammo-limited pickups revert to pulse pistol when dry)
    if (player.gunCooldown > 0) player.gunCooldown = Math.max(0, player.gunCooldown - dt);
    if (Number.isFinite(player.weaponAmmo) && player.weaponAmmo <= 0 && player.weaponId !== 'pistol') {
        revertToPistol();
    }
    if (manualTarget && (!manualTarget.alive || manualTarget.z <= player.z + 0.9 ||
        (manualTarget.kind === 'scenery' && !activeWeapon().explosive))) manualTarget = null;
    blastWarning = Math.max(0, blastWarning - dt);
    const target = manualTarget || pickAutoTarget();
    player.combatBrace += ((target ? 1 : 0) - player.combatBrace) * (1 - Math.exp(-18 * dt));
    player.hitConfirm = Math.max(0, player.hitConfirm - dt);
    if (target) {
        const toX = target.x - player.renderX;
        const toY = (target.y - (player.y + player.eyeHeight));
        const toZ = Math.max(1, target.z - player.z);
        player.animAimYaw += (Math.atan2(toX, toZ) - player.animAimYaw) * Math.min(1, 10 * dt);
        player.animAimPitch += (Math.atan2(toY, toZ) - player.animAimPitch) * Math.min(1, 10 * dt);
        if (player.gunCooldown <= 0 && player.moveState !== 'roll' && !player.ladder) {
            if (spawnPlayerBullet(target)) {
                player.gunCooldown = gunStats().fireRate * (player.focusActive ? 0.72 : 1);
                if (manualTarget) manualTarget = null;
            } else if (manualTarget) {
                manualTarget = null;
            }
        }
    } else {
        player.animAimYaw *= Math.pow(0.08, dt);
        player.animAimPitch *= Math.pow(0.08, dt);
        player.weaponSpin = Math.max(0, player.weaponSpin - dt * 1.4);
    }

    // Player bullets / rockets / pellets
    const shotTargets = [...listLiveEnemies(), ...listLiveWindows()];
    const scenery = playerBullets.some(b => b.explosive > 0)
        ? listBlastProps().filter(prop => prop.kind === 'scenery') : [];
    for (let i = playerBullets.length - 1; i >= 0; i--) {
        const b = playerBullets[i];
        b.life -= dt;

        if (b.homing > 0) {
            let home = b.homingTarget && b.homingTarget.alive ? b.homingTarget : pickAutoTarget();
            if (home && home.alive) {
                const toX = home.x - b.mesh.position.x;
                const toY = home.y - b.mesh.position.y;
                const toZ = home.z - b.mesh.position.z;
                const len = Math.max(0.001, Math.sqrt(toX * toX + toY * toY + toZ * toZ));
                const steer = Math.min(1, b.homing * dt);
                const spd = Math.sqrt(b.vx * b.vx + b.vy * b.vy + b.vz * b.vz) || 28;
                b.vx = b.vx * (1 - steer) + (toX / len) * spd * steer;
                b.vy = b.vy * (1 - steer) + (toY / len) * spd * steer;
                b.vz = b.vz * (1 - steer) + (toZ / len) * spd * steer;
            }
        }

        const position = b.mesh.position;
        const dx = b.vx * dt;
        const dy = (b.vy - b.gravity * dt * 0.5) * dt;
        const dz = b.vz * dt;
        b.vy -= b.gravity * dt;
        const lengthSq = dx * dx + dy * dy + dz * dz;
        const radiusSq = b.radius * b.radius;
        let impact = null;
        let impactTime = 1;
        const candidates = b.explosive > 0 ? [...shotTargets, ...scenery] : shotTargets;
        const explicit = b.explicitBarrel;
        for (let i = 0; i < candidates.length + (explicit ? 1 : 0); i++) {
            const target = i < candidates.length ? candidates[i] : explicit;
            if (!target.alive) continue;
            const x = target.x - position.x;
            const y = target.y - position.y;
            const z = target.z - position.z;
            const t = Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) / lengthSq));
            const distanceSq = (x - dx * t) ** 2 + (y - dy * t) ** 2 + (z - dz * t) ** 2;
            if (t <= impactTime && distanceSq < radiusSq + (target.radius ? target.radius ** 2 : target.obs ? 0.35 : 0)) {
                impact = target;
                impactTime = t;
            }
        }
        position.x += dx * impactTime;
        position.y += dy * impactTime;
        position.z += dz * impactTime;
        // NVRBIG+055 grenade floor bounce (once)
        if (b.gravity > 0 && !b.bounced && !impact && b.vy < 0) {
            const gLand = findSupportingPlatform(position.x, position.z, position.y - 0.05, position.y + 0.25);
            if (gLand && position.y <= gLand.yTop + 0.28) {
                position.y = gLand.yTop + 0.28;
                b.vy *= -0.38;
                b.vx *= 0.82;
                b.vz *= 0.82;
                b.bounced = true;
            }
        }
        b.mesh.rotation.y = Math.atan2(b.vx, b.vz);
        if (b.explosive > 0) {
            b.mesh.rotation.z += dt * 6;
            b.trailTimer -= dt;
            if (b.trailTimer <= 0 && !reducedMotion) {
                b.trailTimer = b.micro ? 0.15 : perfTier >= 2 ? 0.11 : 0.055;
                spawnSparkBurst(position.x, position.y, position.z, b.gravity ? 'spark' : 'white', 1,
                    { size: b.micro ? 0.064 : 0.12, speed: 0.14, life: b.micro ? 0.38 : 0.52, grav: -0.4 });
            }
        }
        if (impact) {
            player.hitConfirm = 0.14;
            if (impact.kind === 'barrel') {
                detonateBlast(impact, BARREL_BLAST, Math.max(7, b.damage), impact);
            } else if (b.explosive > 0) {
                detonateBlast(position, b.explosive, b.damage, null, b.micro);
            } else {
                impact.hp -= b.damage;
                spawnSparkBurst(position.x, position.y, position.z, 'cyan', 4);
                if (impact.obs) {
                    if (impact.hp <= 0) shatterWindow(impact, true);
                } else {
                    impact.hitFlash = 0.18;
                    if (impact.hp <= 0) killEnemy(impact, b.traversalShot);
                }
            }
        }
        if (!impact && b.life <= 0 && b.explosive > 0) detonateBlast(position, b.explosive, b.damage, null, b.micro);
        if (impact || b.life <= 0) {
            b.mesh.dispose(false, false);
            playerBullets.splice(i, 1);
        }
    }

    // Enemy bullets (clearly dodgeable with active parkour)
    const evading = player.moveState === 'slide' || player.moveState === 'roll' || player.moveState === 'vault' || player.moveState === 'wallrun';
    const hitR = evading ? 0.26 : 0.42;
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const b = enemyBullets[i];
        b.life -= dt;
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;
        b.mesh.rotation.x += dt * 8;
        const dx = b.mesh.position.x - player.renderX;
        const dy = b.mesh.position.y - (player.y + (evading ? 0.45 : 1.05));
        const dz = b.mesh.position.z - player.z;
        const hitPlayer = dx * dx + dy * dy + dz * dz < hitR * hitR;
        if (hitPlayer) {
            b.mesh.dispose(false, false);
            enemyBullets.splice(i, 1);
            if (applyDamage('TOOK ENEMY FIRE')) return;
            continue;
        }
        // NVR2+08 bullet graze bonus (once per bullet, ~0.9m lateral)
        const lateral = Math.hypot(dx, dy);
        if (!b.grazed && Math.abs(dz) < 0.55 && lateral > hitR && lateral < 0.95) {
            b.grazed = true;
            player.grazeStreak = (player.grazeStreak || 0) + 1;
            const pts = Math.floor(8 * player.flowMult);
            addFlow(4 + Math.min(6, player.grazeStreak));
            bonusScore += pts;
            addTrickCallout('GRAZE BULLET', `+${pts}m`, '#fbbf24');
            playSound(990, 0.05, 'sine', 0.05);
            try { window.NeonVoidAAA && window.NeonVoidAAA.emit('graze', { streak: player.grazeStreak, kind: 'bullet' }); } catch (_) {}
        }
        if (b.life <= 0 || b.mesh.position.z < player.z - 4) {
            b.mesh.dispose(false, false);
            enemyBullets.splice(i, 1);
        }
    }

    player.gunRecoil *= Math.exp(-14 * dt);
    if (player.muzzleFlash > 0) player.muzzleFlash = Math.max(0, player.muzzleFlash - dt);
}

document.addEventListener('keydown', (e) => {
    if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
    if (e.repeat && ['Space', 'KeyP', 'Escape', 'KeyM', 'KeyF'].includes(e.code)) return;

    const wasDown = !!keys[e.code];
    keys[e.code] = true;

    if (e.code === 'Space') {
        if (gameState === 'start') startGame(true);
        else if (gameState === 'gameOver') restartGame();
        else if (gameState === 'playing' && !wasDown) triggerJumpInput();
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameState === 'playing') pauseGame();
        else if (gameState === 'paused') resumeGame();
    }

    if (e.code === 'KeyM') toggleMute();
    // NVR2+14 photo mode — freeze a shareable route card mid-run
    if (e.code === 'KeyO' && gameState === 'playing' && !wasDown) {
        const rank = rankForRun(Math.floor(distance), player.peakFlow, player.tricks);
        buildRunShareCard(Math.floor(distance), rank, false);
        shareRunCard();
        addTrickCallout('PHOTO MODE', 'CARD READY', '#fde047');
    }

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

// Touch Controls — swipe parkour, tap to prioritize drones, hold buttons to strafe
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
    touchClientX = touch.clientX;
    touchClientY = touch.clientY;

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

    if (Math.abs(dx) > 16 || Math.abs(dy) > 16) {
        steeringDragged = true;
        if (Math.abs(dx) > Math.abs(dy) * 0.85) {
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
    if (tryPrioritizeAtScreen(touch.clientX, touch.clientY)) return;
    const rect = canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    // Center taps jump; edge taps still shift lanes for one-thumb play
    if (x > rect.width * 0.33 && x < rect.width * 0.67) triggerJumpInput();
    else moveLane(x < rect.width * 0.5 ? -1 : 1);
}, { passive: false });

canvas.addEventListener('touchcancel', (e) => {
    if (Array.from(e.changedTouches).some(c => c.identifier === steeringTouch)) {
        steeringTouch = null;
    }
});
canvas.addEventListener('click', (e) => {
    if (gameState !== 'playing') return;
    tryPrioritizeAtScreen(e.clientX, e.clientY);
});
window.addEventListener('blur', () => {
    steeringTouch = null;
    touchStrafeHeld = 0;
});

// Coarse-pointer on-screen parkour buttons (hold-to-strafe)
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

    const bindTap = (btn, fn) => {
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

    const bindHoldStrafe = (btn, dir) => {
        const press = (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            initAudio();
            if (gameState === 'start') { startGame(); return; }
            if (gameState === 'gameOver') { restartGame(); return; }
            if (gameState !== 'playing') return;
            touchStrafeHeld = dir;
            moveLane(dir);
        };
        const release = (ev) => {
            if (ev) { ev.preventDefault(); ev.stopPropagation(); }
            if (touchStrafeHeld === dir) touchStrafeHeld = 0;
        };
        btn.addEventListener('touchstart', press, { passive: false });
        btn.addEventListener('touchend', release, { passive: false });
        btn.addEventListener('touchcancel', release, { passive: false });
        btn.addEventListener('mousedown', press);
        btn.addEventListener('mouseup', release);
        btn.addEventListener('mouseleave', release);
    };

    bindHoldStrafe(leftBtn, -1);
    bindHoldStrafe(rightBtn, 1);
    bindTap(jumpBtn, triggerJumpInput);
    bindTap(slideBtn, triggerSlideInput);

    // NVR+20 Focus hold button for touch
    const focusBtn = document.createElement('button');
    focusBtn.className = 'nvr-btn-focus';
    focusBtn.textContent = 'FOCUS';
    focusBtn.setAttribute('aria-label', 'Hold Focus Slow-Mo');
    const focusPress = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        initAudio();
        if (gameState === 'start') { startGame(); return; }
        if (gameState === 'gameOver') { restartGame(); return; }
        player.focusHeldTouch = true;
    };
    const focusRelease = (ev) => {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        player.focusHeldTouch = false;
    };
    focusBtn.addEventListener('touchstart', focusPress, { passive: false });
    focusBtn.addEventListener('touchend', focusRelease, { passive: false });
    focusBtn.addEventListener('touchcancel', focusRelease, { passive: false });
    focusBtn.addEventListener('mousedown', focusPress);
    focusBtn.addEventListener('mouseup', focusRelease);
    focusBtn.addEventListener('mouseleave', focusRelease);

    leftCluster.appendChild(leftBtn);
    leftCluster.appendChild(rightBtn);
    rightActions.appendChild(jumpBtn);
    rightActions.appendChild(slideBtn);
    rightActions.appendChild(focusBtn);
    wrap.appendChild(leftCluster);
    wrap.appendChild(rightActions);
    frameEl.appendChild(wrap);

    // NVR+21 mobile Pause + Mute corner chrome
    const chrome = document.createElement('div');
    chrome.className = 'nvr-chrome';
    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'nvr-chrome-btn';
    pauseBtn.id = 'nvr-pause-btn';
    pauseBtn.textContent = 'II';
    pauseBtn.title = 'Pause';
    pauseBtn.setAttribute('aria-label', 'Pause');
    pauseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (gameState === 'playing') pauseGame();
        else if (gameState === 'paused') resumeGame();
    });
    const muteBtn = document.createElement('button');
    muteBtn.className = 'nvr-chrome-btn nvr-mute';
    muteBtn.id = 'nvr-mute-btn';
    muteBtn.textContent = muted ? '🔇' : '🔊';
    muteBtn.title = 'Mute';
    muteBtn.setAttribute('aria-label', 'Mute');
    muteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleMute();
    });
    chrome.appendChild(pauseBtn);
    chrome.appendChild(muteBtn);
    frameEl.appendChild(chrome);
})();

// Template Overlay Buttons
document.getElementById('TEMPLATE-4weird-start-btn').addEventListener('click', () => startGame(true));
document.getElementById('TEMPLATE-4weird-resume-btn').addEventListener('click', resumeGame);
document.getElementById('TEMPLATE-4weird-restart-btn').addEventListener('click', restartGame);
document.getElementById('TEMPLATE-4weird-play-again-btn').addEventListener('click', restartGame);
// NVR+43 / NVR2+09 pause mute / assist / motion / look + share
(function wirePauseExtras() {
    const muteBtn = document.getElementById('nvr-pause-mute-btn');
    const assistBtn = document.getElementById('nvr-pause-assist-btn');
    const motionBtn = document.getElementById('nvr-pause-motion-btn');
    const lookBtn = document.getElementById('nvr-pause-look-btn');
    const shareBtn = document.getElementById('nvr-share-btn');
    if (muteBtn) {
        muteBtn.addEventListener('click', () => {
            toggleMute();
            muteBtn.textContent = muted ? 'Unmute' : 'Mute';
        });
    }
    if (assistBtn) {
        const sync = () => { assistBtn.textContent = assistMode ? 'Assist: ON' : 'Assist'; assistBtn.classList.toggle('is-on', assistMode); };
        sync();
        assistBtn.addEventListener('click', () => { setAssist(!assistMode); sync(); });
    }
    if (motionBtn) {
        nvrSyncPauseMotionBtn();
        motionBtn.addEventListener('click', () => setNvrReducedMotion(!reducedMotion));
    }
    if (lookBtn) {
        lookBtn.addEventListener('click', () => {
            lookYaw = 0; lookPitch = 0; targetLookYaw = 0; targetLookPitch = 0;
        });
    }
    if (shareBtn) shareBtn.addEventListener('click', () => { shareRunCard(); });
    refreshDailyBoardUI();
})();

// NVR2+09 fourweird a11y bridge + matchMedia (honors persisted pause toggle)
(function wireA11y() {
    function fromSettings(s) {
        if (!s || typeof s !== 'object') return;
        if (typeof s.motion !== 'undefined') setNvrReducedMotion(!!s.motion, false);
        else if (typeof s.reducedMotion !== 'undefined') setNvrReducedMotion(!!s.reducedMotion, false);
        else if (typeof s.reduceMotion !== 'undefined') setNvrReducedMotion(!!s.reduceMotion, false);
    }
    const onA11y = (ev) => {
        try {
            const d = ev && ev.detail;
            fromSettings((d && (d.settings || d)) || {});
        } catch (_) {}
    };
    window.addEventListener('fourweird-a11y', onA11y);
    document.addEventListener('fourweird-a11y', onA11y);
    window.addEventListener('message', (event) => {
        try {
            const d = event && event.data;
            if (d && d.version === 1 && d.type === 'a11y') fromSettings(d.settings);
            else if (d && d.type === 'SET_A11Y' && d.settings) fromSettings(d.settings);
        } catch (_) {}
    });
    try {
        const mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
        if (!mq) return;
        const onMq = (e) => {
            if (!nvrHasStoredMotionPref()) setNvrReducedMotion(!!(e && e.matches), false);
        };
        if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onMq);
        else if (typeof mq.addListener === 'function') mq.addListener(onMq);
    } catch (_) {}
})();
const rerollBiomeBtn = document.getElementById('nvr-reroll-biome-btn');
if (rerollBiomeBtn) {
    rerollBiomeBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        initAudio();
        playSound(540, 0.08, 'sine', 0.05, 760);
        pickRandomStartBiome();
        if (babylonReady) {
            clearAllChunks();
            resetSpine();
            for (const t of skylineTowers) {
                t.mesh.position.z = t.initialZ;
                t.mesh.position.x = t.side * t.distOut;
            }
            for (const a of skyArches) {
                a.mesh.position.z = a.initialZ;
                a.mesh.position.x = 0;
            }
            nextChunkZ = -6;
            currentRoofY = 0;
            chunkIndex = 0;
            flyZ = 0;
            applyBiomeAtmosphereImmediate(routeBiome);
            maintainWorldChunks(0, true);
        }
    });
}

// Permanent stat panels: active level dials down from the unlocked max.
// One panel lives on the start screen, one on the run-end screen.
const statPanelRows = [];
function adjustStat(key, delta) {
    const st = statUp[key];
    if (!st) return;
    const next = Math.max(0, Math.min(st.max, st.lvl + delta));
    if (next === st.lvl) return;
    st.lvl = next;
    neonWriteRecord('neonVoidRunner' + key + 'Lvl', st.lvl);
    playSound(delta > 0 ? 660 : 440, 0.07, 'sine', 0.05);
    refreshStatPanels();
}
function refreshStatPanels() {
    for (const row of statPanelRows) {
        const st = statUp[row.key];
        if (!st) continue;
        if (row.lvl) row.lvl.textContent = `${st.lvl}`;
        if (row.max) row.max.textContent = `MAX ${st.max}/5`;
        if (row.minus) row.minus.disabled = st.lvl <= 0;
        if (row.plus) row.plus.disabled = st.lvl >= st.max;
    }
}
function buildStatPanel() {
    const wrap = document.createElement('div');
    wrap.className = 'nvr-stat-panel';
    const title = document.createElement('div');
    title.className = 'nvr-stat-panel-title';
    title.textContent = 'PERMANENT UPGRADES — TUNE TO TASTE';
    wrap.appendChild(title);
    const hint = document.createElement('div');
    hint.className = 'nvr-stat-panel-hint';
    hint.textContent = 'Run pickups raise MAX. − / + dials the active level down from max.';
    wrap.appendChild(hint);
    for (const def of STAT_DEFS) {
        const row = document.createElement('div');
        row.className = 'nvr-stat-row';
        const name = document.createElement('span');
        name.className = 'nvr-stat-name';
        name.textContent = def.name;
        name.style.color = def.color;
        const minus = document.createElement('button');
        minus.type = 'button';
        minus.className = 'nvr-stat-btn';
        minus.textContent = '−';
        minus.setAttribute('aria-label', 'Lower ' + def.name);
        const lvl = document.createElement('span');
        lvl.className = 'nvr-stat-lvl';
        const plus = document.createElement('button');
        plus.type = 'button';
        plus.className = 'nvr-stat-btn';
        plus.textContent = '+';
        plus.setAttribute('aria-label', 'Raise ' + def.name);
        const max = document.createElement('span');
        max.className = 'nvr-stat-max';
        minus.addEventListener('click', (ev) => { ev.stopPropagation(); initAudio(); adjustStat(def.key, -1); });
        plus.addEventListener('click', (ev) => { ev.stopPropagation(); initAudio(); adjustStat(def.key, 1); });
        row.appendChild(name);
        row.appendChild(minus);
        row.appendChild(lvl);
        row.appendChild(plus);
        row.appendChild(max);
        wrap.appendChild(row);
        statPanelRows.push({ key: def.key, lvl, max, minus, plus });
    }
    return wrap;
}
(function installStatPanels() {
    try {
        const startCard = document.querySelector('#TEMPLATE-4weird-start-screen .nvr-overlay-card');
        if (startCard) startCard.appendChild(buildStatPanel());
        const overCard = document.querySelector('#TEMPLATE-4weird-game-over-screen .nvr-overlay-card');
        if (overCard) overCard.appendChild(buildStatPanel());
        refreshStatPanels();
    } catch (_) { /* menus work without the panel */ }
})();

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
    // NVR+06 flow peak achievement
    player.flow = Math.min(100, player.flow + amount);
    player.flowMult = 1 + Math.floor(player.flow / 25);
    if (player.flowMult > player.peakFlow) player.peakFlow = player.flowMult;
    if (player.peakFlow >= 5) unlockAchievement('flow5', 'FLOW x5', 'MAX MULTIPLIER');
}

function startSlide() {
    // NVRBIG+024 double-slide refresh — re-trigger while still sliding extends window
    if (player.moveState === 'slide' && player.slideTimer < 0.35) {
        player.slideTimer = Math.min(0.72, player.slideTimer + 0.28);
        player.speedBurst = Math.max(player.speedBurst, 3.8);
        return;
    }
    player.moveState = 'slide';
    player.slideTimer = 0.62;
    player.speedBurst = Math.max(player.speedBurst, 3.4);
    player.animSlideKick = 1;
    player.animFovPunch = Math.max(player.animFovPunch, 0.05);
    player.camPitchBias = 0.12;
    sfxSlide();
    spawnSparkBurst(player.renderX, player.y + 0.15, player.z + 0.6, 'cyan', 18, { life: 0.55, speed: 0.9 }); // NVR+32 denser slide sparks
}

function startVault(obs) {
    const climb = obs.kind === 'block';
    player.moveState = 'vault';
    player.vaultDuration = climb ? 0.34 : 0.28;
    player.vaultTimer = player.vaultDuration;
    player.coil = false;
    player.vaultStartY = player.y;
    player.vaultEndY = obs.yTop + 0.18;
    player.vy = 5.4;
    player.grounded = false;
    player.jumpBuffer = 0;
    player.speedBurst = Math.max(player.speedBurst, 5.2);
    player.animVaultPunch = 1;
    player.animFovPunch = 0.09;
    player.shakeTimer = 0.12;
    player.shakeAmp = 0.04;
    player.hitstop = Math.max(player.hitstop, 0.045); // NVR+07 vault hitstop
    obs.cleared = true;
    player.tricks++;
    unlockAchievement('firstVault', 'FIRST VAULT', 'RUNNER\'S VISION');
    addFlow(18);
    bonusScore += 25 * player.flowMult;
    addTrickCallout(climb ? 'STEP-UP' : 'SPEED VAULT', `+${25 * player.flowMult}m`, '#ff3d63');
    sfxVault();
    const wpnSpark = activeWeapon().id === 'pistol' ? 'cyan' : 'white'; // NVR+33 vault afterimage by weapon
    spawnSparkBurst(player.renderX, obs.yTop, obs.zMin, wpnSpark, 16);
    spawnSparkBurst(player.renderX, obs.yTop - 0.2, obs.zMin, 'red', 6);
}

function executeJump() {
    player.jumpBuffer = 0;
    player.coil = false;
    if (player.moveState === 'wallrun') {
        player.vy = 11.4 * jumpMult();
        // Carry across a gap even when the player lets go of strafe.
        player.wallKickPose = player.wallSide;
        player.vxBoost = -player.wallSide * 24;
        player.wallSide = 0;
        player.wallCooldown = 0.22;
        player.moveState = 'air';
        player.speedBurst = Math.max(player.speedBurst, 6.2);
        player.animJumpStretch = 1;
        player.animVaultPunch = 0.7;
        player.animFovPunch = 0.11;
        player.tricks++;
        addFlow(24);
        bonusScore += 40 * player.flowMult;
        player.hitstop = Math.max(player.hitstop, 0.05); // NVR+35 wall-kick hitstop
        addTrickCallout('WALL-KICK', `+${40 * player.flowMult}m`, '#00f5ff');
        sfxWallKick();
        spawnSparkBurst(player.renderX, player.y + 1.0, player.z + 0.3, 'red', 16);
        if (player.doubleJumpTimer > 0) player.airJumpsLeft = 1;
        return;
    }

    // Air double-jump while powerup is active
    if (!player.grounded && player.coyoteTimer <= 0 && player.airJumpsLeft > 0) {
        player.airJumpsLeft -= 1;
        player.vy = 10.8 * jumpMult();
        player.moveState = 'air';
        player.animJumpStretch = 1.15;
        player.animFovPunch = 0.08;
        player.speedBurst = Math.max(player.speedBurst, 3.2);
        player.tricks++;
        addFlow(10);
        addTrickCallout('AIR KICK', 'DOUBLE JUMP', '#34d399');
        sfxJump();
        spawnSparkBurst(player.renderX, player.y + 0.4, player.z, 'emerald', 10);
        return;
    }

    const slideJump = player.grounded && player.moveState === 'slide';
    player.vy = (slideJump ? 11.4 : 11.8) * jumpMult();
    player.grounded = false;
    player.coyoteTimer = 0;
    player.moveState = 'air';
    player.fallPeakY = player.y;
    player.animJumpStretch = slideJump ? 1.2 : 1;
    player.animFovPunch = slideJump ? 0.08 : 0.045;
    player.airJumpsLeft = player.doubleJumpTimer > 0 ? 1 : 0;
    if (slideJump) {
        player.speedBurst = Math.max(player.speedBurst, 5.2);
        player.tricks++;
        addFlow(12);
        bonusScore += 15 * player.flowMult;
        addTrickCallout('SLIDE BOOST', `+${15 * player.flowMult}m`, '#00f5ff');
    }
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
  // NVRBIG+016–040 pre-step bridge (wind, ice, orbital, mods)
    nvrBigHook('parkourPre', { DT, keys });
    const shiftHeld = !!(keys['ShiftLeft'] || keys['ShiftRight'] || player.focusHeldTouch);
    const noFocusMod = !!(window.__nvrBigFlags && window.__nvrBigFlags.noFocus);
    const wantFocus = !noFocusMod && shiftHeld && player.focus > 4;
    if (wantFocus && !player.focusActive) sfxFocus(true);
    if (!wantFocus && player.focusActive) sfxFocus(false);
    player.focusActive = wantFocus;

    if (player.focusActive) {
        player.focus = Math.max(0, player.focus - 28 * DT);
    } else {
        player.focus = Math.min(100, player.focus + 7.5 * DT);
    }
    if (player.slowMoTimer > 0) player.slowMoTimer = Math.max(0, player.slowMoTimer - DT);
    if (player.chainTimer > 0) player.chainTimer = Math.max(0, player.chainTimer - DT);
    if (player.chainTimer <= 0) { player.chainCount = 0; player.chainLast = ''; }

    const focusScale = player.focusActive ? 0.54 : (player.slowMoTimer > 0 ? 0.68 : 1.0);
    const speedMult = Number.isFinite(window.speedMultiplier) && window.speedMultiplier > 0 ? window.speedMultiplier : 1;
    const dt = DT * focusScale * speedMult;

    // NVR+13 baseSpeed is distance-derived only; W/S never overwrite it
    player.baseSpeed = Math.min(34 + statLvl('speed') * 1.2, 18.2 + distance * 0.009 + statLvl('speed') * 1.15);
    // NVR+14 grounded W boost / S brake via speedBurst only
    if (player.grounded && player.moveState === 'run') {
        if (keys['KeyW'] || keys['ArrowUp']) player.speedBurst = Math.min(8, player.speedBurst + 6.5 * dt);
        if ((keys['KeyS'] || keys['ArrowDown']) && player.slideTimer <= 0) {
            const braking = player.speedBurst - 5.5 * dt;
            // NVRBIG+023 brake spark FX threshold
            if (player.forwardSpeed > 20 && braking < -1.2 && !reducedMotion) {
                spawnSparkBurst(player.renderX, player.y + 0.14, player.z + 0.5, 'cyan', 6, { life: 0.35, speed: 1.1, up: 0.6, size: 0.06, spread: 0.7, grav: 14 });
            }
            player.speedBurst = Math.max(-2.5, braking);
        }
    }
    if (player.grounded && player.moveState === 'run') {
        player.wallClimbStamina = Math.min(100, (player.wallClimbStamina || 100) + 22 * dt); // NVRBIG+016 regen on run
    }
    // NVRBIG+022 heat meter for sustained sprint
    player.heatSprint = Math.max(0, Math.min(1, (player.heatSprint || 0) + (player.forwardSpeed > 23 ? dt * 0.11 : -dt * 0.2)));
    player.speedBurst = player.speedBurst > 0
        ? Math.max(0, player.speedBurst - 3.6 * dt)
        : Math.min(0, player.speedBurst + 4.2 * dt);
    if (player.damageSlow > 0) player.damageSlow = Math.max(0, player.damageSlow - dt);
    const slowFactor = player.damageSlow > 0 ? 0.55 + 0.2 * (1 - player.damageSlow / 1.35) : 1;
    const targetForward = (player.baseSpeed + player.flowMult * 1.05 + player.speedBurst) * slowFactor;
    player.forwardSpeed += (targetForward - player.forwardSpeed) * Math.min(1, (player.damageSlow > 0 ? 3.2 : 7.5) * (1 + statLvl('accel') * 0.15) * dt);
    speed = Number((player.forwardSpeed / 4.2).toFixed(2));

    // Smooth lateral keyboard / hold-strafe (mobile buttons feed touchStrafeHeld)
    const strafeSpeed = 11.5 + statLvl('accel') * 0.5;
    const strafeDir = ((keys['ArrowRight'] || keys['KeyD'] ? 1 : 0) - (keys['ArrowLeft'] || keys['KeyA'] ? 1 : 0))
        || touchStrafeHeld;
    if (strafeDir) {
        player.x += strafeDir * strafeSpeed * dt;
        player.animStrafeLean += (strafeDir * 0.16 - player.animStrafeLean) * Math.min(1, 12 * dt);
    } else {
        player.animStrafeLean *= Math.pow(0.02, dt);
    }
    if (Math.abs(player.vxBoost) > 0.05) {
        player.x += player.vxBoost * dt;
        player.vxBoost *= Math.pow(0.05, dt);
    } else {
        player.vxBoost = 0;
    }

    // Clamp lateral logical position (expanded while steering into an active Y-fork)
    const inForkSteering = !!(splitActive && player.z >= splitActive.forkStartZ && player.z < splitActive.decideZ);
    const minLat = inForkSteering ? -6.5 : 0.18;
    const maxLat = inForkSteering ? (totalTrackWidth - player.width + 6.5) : (totalTrackWidth - player.width - 0.18);
    player.x = Math.max(minLat, Math.min(maxLat, player.x));

    // Advance forward along +Z
    const dz = player.ladder ? 0 : player.forwardSpeed * dt;
    player.z += dz;
    distance = Math.max(distance, player.z + bonusScore);

    // Passive Flow decay when idle
    player.flow = Math.max(0, player.flow - 2.2 * dt);
    player.flowMult = 1 + Math.floor(player.flow / 25);

    // Timers & temporary upgrades
    if (player.coyoteTimer > 0) player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    if (player.jumpBuffer > 0) player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
    if (player.slideBuffer > 0) player.slideBuffer = Math.max(0, player.slideBuffer - dt);
    if (player.wallCooldown > 0) player.wallCooldown = Math.max(0, player.wallCooldown - dt);
    if (player.iFrames > 0) player.iFrames = Math.max(0, player.iFrames - dt);
    if (player.lowGravTimer > 0) player.lowGravTimer = Math.max(0, player.lowGravTimer - dt);
    if (player.doubleJumpTimer > 0) {
        player.doubleJumpTimer = Math.max(0, player.doubleJumpTimer - dt);
        if (player.doubleJumpTimer <= 0) player.airJumpsLeft = 0;
    }
    if (player.shield) {
        player.shieldTimer--;
        if (player.shieldTimer <= 0) player.shield = false;
    }
    if (player.shakeTimer > 0) player.shakeTimer = Math.max(0, player.shakeTimer - dt);
    player.wallKickPose *= Math.exp(-9 * dt);
    if (player.animLandKick > 0) player.animLandKick = Math.max(0, player.animLandKick - dt * 2.8);
    if (player.animJumpStretch > 0) player.animJumpStretch = Math.max(0, player.animJumpStretch - dt * 2.4);
    if (player.animVaultPunch > 0) player.animVaultPunch = Math.max(0, player.animVaultPunch - dt * 2.6);
    if (player.animSlideKick > 0) player.animSlideKick = Math.max(0, player.animSlideKick - dt * 1.7);
    player.droneKick = Math.max(0, player.droneKick - dt);
    if (player.animHitFlash > 0) player.animHitFlash = Math.max(0, player.animHitFlash - dt * 2.2);
    if (player.weaponSwap > 0) player.weaponSwap = Math.max(0, player.weaponSwap - dt * 2.4);
    if (player.lockOnSticky > 0) player.lockOnSticky = Math.max(0, player.lockOnSticky - dt); // NVRBIG+047
    if (player.hipfireBloom > 0) player.hipfireBloom = Math.max(0, player.hipfireBloom - dt * 1.8);
    if (player.animFovPunch !== 0) player.animFovPunch *= Math.pow(0.0015, dt);

    let worldX = toWorldX(player.x);
    const prevY = player.y;

    // Keep the body at the rungs until the hands clear the top.
    if (player.ladder) {
        const climb = player.ladder;
        const previous = climb.progress;
        climb.progress = Math.min(1, previous + dt / LADDER_TIME);
        const t = climb.progress;
        const rise = Math.sin(Math.min(1, t / 0.78) * Math.PI * 0.5);
        const crest = Math.max(0, (t - 0.72) / 0.28);
        const align = Math.min(1, t / 0.28);
        player.x = climb.startX + (climb.x - climb.startX) * align * (2 - align);
        worldX = toWorldX(player.x);
        player.y = climb.y + (climb.top - climb.y) * rise;
        player.z = climb.z + (climb.exitZ - climb.z) * crest * crest;
        if (Math.floor(t * 5) > Math.floor(previous * 5)) sfxStep(true);
        if (t === 1) {
            player.ladder = null;
            player.moveState = 'air';
            player.vy = 2.6; // NVRBIG+028 ladder leap boost
            player.fallPeakY = player.y;
            player.speedBurst = Math.max(player.speedBurst, 5.4);
            player.animJumpStretch = 0.9;
        }
    // State-specific vertical physics
    } else if (player.moveState === 'vault') {
        player.vaultTimer -= dt;
        const t = 1 - Math.max(0, player.vaultTimer) / player.vaultDuration;
        player.y = player.vaultStartY + (player.vaultEndY - player.vaultStartY) * Math.sin(t * Math.PI * 0.5) + Math.sin(t * Math.PI) * 0.35;
        if (player.vaultTimer <= 0) {
            player.moveState = 'air';
            player.vy = 2.4;
            player.fallPeakY = player.y;
        }
    } else if (player.moveState === 'wallrun') {
        player.wallTimer -= dt;
        player.animWallPump += dt * 9;
        player.vy -= 2.8 * dt;
        player.y += player.vy * dt;
        player.speedBurst = Math.max(player.speedBurst, 1.8);
        const wp = player.wallPanel;
        const stillInZ = wp && player.z >= wp.zMin - 0.2 && player.z <= wp.zMax + 0.2;
        const stillNearX = wp && Math.abs(worldX - wp.xFace) < 1.8;
        if (!stillInZ || !stillNearX || player.wallTimer <= 0 || player.y < wp.yBottom) {
            player.moveState = 'air';
            player.coyoteTimer = Math.max(player.coyoteTimer, 0.24); // NVRBIG+018 coyote after wallrun
            player.wallSide = 0;
            player.wallCooldown = 0.22;
        } else if (Math.random() < 0.45) {
            spawnSparkBurst(wp.xFace - player.wallSide * 0.1, player.y + 1.1, player.z + 0.4, 'red', 2);
        }
    } else {
        // Normal run / slide / roll / air gravity (low-grav powerup softens fall)
        if (!player.grounded) {
            const grav = (player.lowGravTimer > 0 ? 14.5 : 27.8) * (player.vy < 0 && player.animJumpStretch > 0.4 ? 0.88 : 1);
            player.vy -= grav * dt;
            player.y += player.vy * dt;
            if (player.y > player.fallPeakY) player.fallPeakY = player.y;
        } else {
            player.vy = 0;
            const under = findSupportingPlatform(worldX, player.z, player.y - 0.05, player.y + 0.2);
            if (!under) {
                player.grounded = false;
                player.coyoteTimer = 0.28; // NVR+16 longer coyote
                player.fallPeakY = player.y;
                if (player.moveState === 'run') player.moveState = 'air';
            } else {
                player.y = under.yTop;
                if (under.kind === 'springboard') {
                    player.springChain = Math.min(5, (player.springChain || 0) + 1); // NVRBIG+029 chain bonus
                    const chainBonus = 25 + player.springChain * 8;
                    player.vy = 16.2 + player.springChain * 0.6;
                    player.grounded = false;
                    player.moveState = 'air';
                    player.speedBurst = Math.max(player.speedBurst, 6.8 + player.springChain);
                    player.fallPeakY = player.y + 4;
                    player.animJumpStretch = 1.2;
                    player.animFovPunch = 0.12;
                    player.airJumpsLeft = player.doubleJumpTimer > 0 ? 1 : 0;
                    player.tricks++;
                    addFlow(20);
                    bonusScore += chainBonus * player.flowMult;
                    addTrickCallout(player.springChain > 1 ? 'SPRING CHAIN' : 'BOOST LEAP', `+${chainBonus * player.flowMult}m`, '#00f5ff');
                    sfxWallKick();
                    spawnSparkBurst(worldX, player.y + 0.2, player.z + 0.4, 'cyan', 16);
                }
            }
        }
    }

    // Check landing from air
    if (!player.grounded && player.vy <= 0 && player.moveState !== 'wallrun' && player.moveState !== 'vault' && !player.ladder) {
        const land = findSupportingPlatform(worldX, player.z, player.y, prevY);
        if (land) {
            const drop = player.fallPeakY - land.yTop;
            player.coil = false;
            player.y = land.yTop;
            player.vy = 0;
            player.grounded = true;
            if (drop > 2.1 && (player.slideBuffer > 0 || keys['KeyS'] || keys['ArrowDown'] || keys['KeyC'])) {
                // NVR+17 perfect landing when roll was buffered early
                const perfect = player.slideBuffer > 0.12;
                player.moveState = 'roll';
                player.rollTimer = 0.42;
                player.slideBuffer = 0;
                player.speedBurst = Math.max(player.speedBurst, perfect ? 4.4 : 3.0);
                player.tricks++;
                const rollPts = perfect ? 48 : 30;
                addFlow(perfect ? 30 : 22);
                bonusScore += rollPts * player.flowMult;
                if (perfect) player.perfectLands = (player.perfectLands || 0) + 1;
                addTrickCallout(perfect ? 'PERFECT LANDING' : 'CLEAN ROLL', `+${rollPts * player.flowMult}m`, perfect ? '#fde047' : '#00f5ff');
                sfxRoll();
                if (perfect) player.hitstop = Math.max(player.hitstop, 0.035);
            } else {
                if (drop > 1.8) {
                    player.landDip = Math.min(0.5, drop * 0.13);
                    player.animLandKick = Math.min(1.2, 0.45 + drop * 0.12);
                    player.shakeTimer = 0.18;
                    player.shakeAmp = 0.06;
                    player.animFovPunch = -0.04;
                    sfxStep(false);
                    // Impact dust ring scaled by fall distance
                    spawnSparkBurst(worldX, land.yTop + 0.15, player.z + 0.4, 'cyan', Math.min(22, 6 + Math.floor(drop * 2.4)), { life: 0.8, speed: 1.3, up: 1.6, size: 0.11, spread: 1.6, grav: 18 });
                } else {
                    player.landDip = 0.18;
                    player.animLandKick = 0.35;
                    spawnSparkBurst(worldX, land.yTop + 0.1, player.z + 0.3, 'cyan', 4, { life: 0.6, speed: 0.8, up: 1.0, size: 0.08, spread: 0.8, grav: 16 });
                }
                if (player.doubleJumpTimer > 0) player.airJumpsLeft = 1;
                if (player.moveState !== 'slide') player.moveState = 'run';
            }
        }
    }

    // Forgiving Wall-Climb & Building-Side Edge Vault-Up:
    // Catch front ledges up to 5.4m below the roof OR vault cleanly back onto a building side if you slip off!
    if (!player.grounded && player.moveState === 'air') {
        for (const chunk of chunks) {
            if (player.z < chunk.zStart - 3 || player.z > chunk.zEnd + 3) continue;
            for (const p of chunk.platforms) {
                // 1) Front-face wall-climb / scramble-vault onto roof
                if (player.z >= p.zMin - 1.5 && player.z <= p.zMin + 2.8 &&
                    worldX >= p.xMin - 0.75 && worldX <= p.xMax + 0.75 &&
                    player.y >= p.yTop - 5.4 && player.y < p.yTop + 0.25) {
                    const climbDist = p.yTop - player.y;
                    // NVRBIG+016 wall-climb stamina — shorter mantle when drained
                    player.wallClimbStamina = Math.max(0, (player.wallClimbStamina || 100) - (climbDist > 2 ? 28 : 18));
                    const climbExhaust = (player.wallClimbStamina || 100) < 12;
                    player.moveState = 'vault';
                    player.vaultDuration = climbExhaust ? 0.4 : (climbDist > 2.0 ? 0.34 : 0.26);
                    player.vaultTimer = player.vaultDuration;
                    player.coil = false;
                    player.vaultStartY = player.y;
                    player.vaultEndY = p.yTop + 0.24;
                    player.vy = climbExhaust ? 4.6 : 5.4;
                    player.speedBurst = Math.max(player.speedBurst, climbExhaust ? 3.0 : 4.2);
                    player.animVaultPunch = 1;
                    player.animFovPunch = 0.08;
                    player.tricks++;
                    addFlow(16);
                    bonusScore += 25 * player.flowMult;
                    addTrickCallout(climbDist > 2.0 ? 'WALL CLIMB' : 'LEDGE MANTLE', `+${25 * player.flowMult}m`, '#ff3d63');
                    sfxVault();
                    spawnSparkBurst(worldX, p.yTop, p.zMin, 'red', 10);
                    break;
                }
                // 2) Building-side edge vault-up: if alongside a building's left/right facade, vault back onto the roof
                if (player.z >= p.zMin - 0.6 && player.z <= p.zMax + 0.6 &&
                    player.y >= p.yTop - 4.8 && player.y < p.yTop + 0.25 &&
                    (player.vy <= 1.0 || player.jumpBuffer > 0)) {
                    const nearLeft = worldX >= p.xMin - 1.65 && worldX < p.xMin + 0.2;
                    const nearRight = worldX <= p.xMax + 1.65 && worldX > p.xMax - 0.2;
                    if (nearLeft || nearRight) {
                        const targetWorldX = nearLeft ? p.xMin + 1.25 : p.xMax - 1.25;
                        player.x += (targetWorldX - worldX);
                        player.x = Math.max(0.25, Math.min(totalTrackWidth - player.width - 0.25, player.x));
                        worldX = toWorldX(player.x);
                        player.moveState = 'vault';
                        player.vaultDuration = 0.28;
                        player.vaultTimer = player.vaultDuration;
                        player.coil = false;
                        player.vaultStartY = player.y;
                        player.vaultEndY = p.yTop + 0.22;
                        player.vy = 5.0;
                        player.speedBurst = Math.max(player.speedBurst, 3.6);
                        player.animVaultPunch = 1;
                        player.tricks++;
                        addFlow(14);
                        bonusScore += 20 * player.flowMult;
                        addTrickCallout('SIDE VAULT', `+${20 * player.flowMult}m`, '#00f5ff');
                        sfxVault();
                        spawnSparkBurst(worldX, p.yTop, player.z, 'cyan', 10);
                        break;
                    }
                }
            }
            if (player.moveState === 'vault') break;
        }
    }

    // Slide & Roll durations (+ sparking slide trail while grinding low)
    if (player.moveState === 'slide') {
        player.slideTimer -= dt;
        if (!reducedMotion && Math.random() < dt * 26 && player.grounded) {
            spawnSparkBurst(player.renderX + (Math.random() - 0.5) * 0.9, player.y + 0.12, player.z - 0.2, 'cyan', 2, { life: 0.5, speed: 0.7, up: 1.4, size: 0.07, spread: 0.5, grav: 15 });
        }
        if (player.slideTimer <= 0) {
            // NVRBIG+017 slide-cancel into jump when buffered
            if (player.jumpBuffer > 0 && player.grounded) {
                player.moveState = 'air';
                player.grounded = false;
                player.slideCancelReady = 0.12;
                executeJump();
            } else {
                player.moveState = player.grounded ? 'run' : 'air';
            }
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
                    if (Math.abs(worldX - wp.xFace) < 2.2) {
                        player.moveState = 'wallrun';
                        player.coil = false;
                        player.animWallPump = 0;
                        player.wallSide = wp.side;
                        player.wallPanel = wp;
                        player.wallTimer = 1.45;
                        player.vy = Math.max(player.vy, 1.8);
                        player.fallPeakY = player.y;
                        player.tricks++;
                        addFlow(15);
                        unlockAchievement('firstWallrun', 'FIRST WALL-RUN', 'BILLBOARD SPRINT'); // NVR+34
                        player.hitstop = Math.max(player.hitstop, 0.04);
                        player.animFovPunch = Math.max(player.animFovPunch, 0.07);
                        addTrickCallout('WALL-RUN', 'JUMP TO KICK', '#ff3d63');
                        sfxStep(true);
                        break;
                    }
                }
            }
            if (player.moveState === 'wallrun') break;
        }
    }

    // Jump execution (ground, coyote, wall-kick, or double-jump)
    if (player.jumpBuffer > 0) {
        if (player.grounded || player.coyoteTimer > 0 || player.moveState === 'wallrun' || player.airJumpsLeft > 0) {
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

    // True Y-Fork route splits: physical branching across diverging corridors
    if (biomeBannerTimer > 0) biomeBannerTimer = Math.max(0, biomeBannerTimer - DT);
    if (splitActive) {
        if (player.z >= splitActive.decideZ) {
            const goLeft = worldX < splitActive.baseX;
            routeBiome = goLeft ? splitActive.leftBiome : splitActive.rightBiome;
            const chosenExitX = goLeft ? splitActive.leftExitX : splitActive.rightExitX;
            const midX = splitActive.baseX + (goLeft ? -6.5 : 6.5);

            // Commit the spine down the chosen physical branch!
            pushSpinePoint(splitActive.decideZ, midX);
            pushSpinePoint(splitActive.forkEndZ, chosenExitX);
            pushSpinePoint(splitActive.branchEndZ, chosenExitX);

            // Preserve worldX seamlessly while shifting path-relative player.x onto the chosen branch
            const spineAtNow = getPathCenterAt(player.z);
            player.x = Math.max(0.25, Math.min(totalTrackWidth - player.width - 0.25,
                worldX - spineAtNow - player.width * 0.5 + totalTrackWidth * 0.5));
            // Nudge cleanly away from the fork apex if player rode dead-center
            if (Math.abs(worldX - splitActive.baseX) < 3.6) {
                player.vxBoost += (goLeft ? -1 : 1) * 8;
            }
            worldX = toWorldX(player.x);
            currentPathX = chosenExitX;
            nextChunkZ = splitActive.branchEndZ + 6.8;
            pushSpinePoint(nextChunkZ, currentPathX);

            const info = BIOME_INFO[routeBiome] || BIOME_INFO.roof;
            const sub = (info.subs && info.subs[((chunkIndex % 3) + 3) % 3]) || '';
            currentSubZone = sub;
            biomeBannerTimer = 3.0;
            addTrickCallout(info.name, sub || 'NEW ROUTE', '#00f5ff');
            try {
                paintBiomeSky(routeBiome);
                gfxApplyTowerBiome(routeBiome);
            } catch (_) {}
            playSound(660, 0.14, 'sine', 0.06, 990);
            splitActive = null;
            maintainWorldChunks(player.z, false);
        } else if (splitActive.decideZ - player.z < 36) {
            const L = BIOME_INFO[splitActive.leftBiome] || BIOME_INFO.roof;
            const R = BIOME_INFO[splitActive.rightBiome] || BIOME_INFO.roof;
            currentCue = `STEER FORK: ← ${L.name}  |  ${R.name} →`;
            targetLock = true;
        }
    }

    // Obstacles, Runner's Vision target lock, Vault trigger & Near-Misses
    if (!splitActive || splitActive.decideZ - player.z >= 30) {
        targetLock = false;
        currentCue = '';
    }
    const headHeight = (player.moveState === 'slide' || player.moveState === 'roll') ? 0.66 : 1.66;
    const playerBottom = player.y + (player.coil ? 0.53 : 0.08);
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
            if (obs.kind === 'window' && !obs.cleared && distZ > 0 && distZ < 16) {
                targetLock = true;
                if (distance < 200) {
                    currentCue = obs.win && obs.win.hp > 0 && !obs.win.shattered ? 'AUTO-FIRE CRACKS THE GLASS — BURST THROUGH' : currentCue;
                }
            }

            if (obs.kind === 'ladder' && distZ > 0 && distZ < 12 &&
                worldX >= obs.xMin - 0.6 && worldX <= obs.xMax + 0.6 && !obs.cleared) {
                currentCue = 'RUN INTO THE LADDER';
            }

            // Climb/vault blocks & low rails easily with Jump or rising momentum
            if ((obs.kind === 'vault' || obs.kind === 'block') && !obs.cleared && player.moveState !== 'vault') {
                const inX = worldX + halfBody > obs.xMin && worldX - halfBody < obs.xMax;
                const nearVaultZ = player.z >= obs.zMin - 2.1 && player.z <= obs.zMax + 0.5;
                const canTraverse = obs.kind === 'block'
                    ? obs.climbable && !player.coil && (player.jumpBuffer > 0 || player.y >= obs.yBottom + 0.2)
                    : player.jumpBuffer > 0 || (player.y >= obs.yBottom + 0.28 && player.y < obs.yTop);
                if (inX && nearVaultZ && canTraverse) {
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
            if (obs.cleared && (obs.kind === 'vault' || obs.kind === 'block' || obs.kind === 'ladder')) continue;
            const overlapZ = player.z + 0.32 > obs.zMin && player.z - 0.32 < obs.zMax;
            const overlapX = worldX + halfBody > obs.xMin && worldX - halfBody < obs.xMax;
            const overlapY = playerTop > obs.yBottom && playerBottom < obs.yTop;

            if (overlapZ && overlapX && overlapY) {
                if (obs.kind === 'ladder' && !player.ladder) {
                    player.ladder = {
                        startX: player.x,
                        x: (obs.xMin + obs.xMax) * 0.5 - getPathCenterAt(obs.zMin) + (totalTrackWidth - player.width) * 0.5,
                        y: player.y,
                        top: obs.yTop + 0.12,
                        z: obs.zMin - 0.42,
                        exitZ: obs.zMax + 0.5,
                        progress: 0
                    };
                    player.moveState = 'ladder';
                    player.grounded = false;
                    player.vy = 0;
                    player.vxBoost = 0;
                    player.coyoteTimer = 0;
                    player.jumpBuffer = 0;
                    player.coil = false;
                    obs.cleared = true;
                    player.tricks++;
                    addFlow(16);
                    bonusScore += 25 * player.flowMult;
                    addTrickCallout('LADDER CLIMB', `+${25 * player.flowMult}m`);
                    sfxStep(true);
                    continue;
                }
                if (obs.kind === 'window' && !obs.cleared) {
                    // Unshot glass: burst through with a slowdown but NEVER a lost life
                    shatterWindow(obs.win, false);
                    player.damageSlow = Math.max(player.damageSlow, 1.0);
                    player.forwardSpeed *= 0.84;
                    player.iFrames = Math.max(player.iFrames, 0.4);
                    player.animFovPunch = Math.max(player.animFovPunch, 0.07);
                    player.animVaultPunch = Math.max(player.animVaultPunch, 0.5);
                    if (player.grounded) player.vy = Math.max(player.vy, 3.6);
                    player.tricks++;
                    addFlow(6);
                    addTrickCallout('THROUGH THE GLASS', 'SLOWED — KEPT ALL LIVES', '#7df9ff');
                    continue;
                }
                if (obs.kind === 'duct') {
                    // Late duck: slam under it slowed, no life lost (one-shot)
                    obs.cleared = true;
                    obs.yTop = -999;
                    obs.yBottom = -1000;
                    applySlowdown(worldX, 1.15, 'DUCKED LATE', 'KEPT ALL LIVES');
                    continue;
                }
                if (obs.kind === 'vault') {
                    // Clipped rail: stumble over it slowed, no life lost (one-shot)
                    obs.cleared = true;
                    obs.yTop = -999;
                    obs.yBottom = -1000;
                    applySlowdown(worldX, 0.8, 'CLIPPED RAIL', 'KEPT ALL LIVES');
                    continue;
                }
                // Blocks: grazes and edge-swipes only slow you and deflect
                // you clear; only a full head-on slam wounds.
                const penX = Math.min(worldX + halfBody - obs.xMin, obs.xMax - (worldX - halfBody));
                const penZ = Math.min(player.z + 0.32 - obs.zMin, obs.zMax - (player.z - 0.32));
                if (Math.min(penX, penZ) < 0.45) {
                    obs.nearMissed = true;
                    const centerObs = (obs.xMin + obs.xMax) * 0.5;
                    const pushed = worldX < centerObs ? obs.xMin - halfBody - 0.06 : obs.xMax + halfBody + 0.06;
                    player.x = pushed - getPathCenterAt(player.z) - player.width * 0.5 + totalTrackWidth * 0.5;
                    player.renderX = pushed;
                    worldX = pushed;
                    applySlowdown(worldX, 0.9, 'SIDESWIPED', 'KEPT ALL LIVES');
                    continue;
                }
                obs.yTop = -999;
                obs.yBottom = -1000;
                spawnSparkBurst(worldX, player.y + 1.0, obs.zMin, 'red', 14);
                if (applyDamage('IMPACTED ROOFTOP BLOCK')) return;
            } else if (!obs.nearMissed && obs.kind === 'block' && overlapZ && overlapY) {
                // NVR+11 graze streak + assist wider window
                const grazeWindow = assistMode ? 1.45 : 1.15;
                const gapX = Math.min(Math.abs((worldX + halfBody) - obs.xMin), Math.abs(obs.xMax - (worldX - halfBody)));
                if (gapX < grazeWindow) {
                    obs.nearMissed = true;
                    player.grazeStreak = (player.grazeStreak || 0) + 1;
                    const gMult = 1 + Math.min(4, player.grazeStreak - 1) * 0.35;
                    const pts = Math.floor(10 * gMult * player.flowMult);
                    addFlow(10 + Math.min(8, player.grazeStreak));
                    bonusScore += pts;
                    addTrickCallout(player.grazeStreak >= 2 ? `GRAZE x${player.grazeStreak}` : 'NEAR MISS', `+${pts}m`, '#fde047');
                    playSound(880 + player.grazeStreak * 40, 0.07, 'sine', 0.06);
                    try { window.NeonVoidAAA && window.NeonVoidAAA.emit('graze', { streak: player.grazeStreak }); } catch (_) {}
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

        // Collectibles / temporary upgrades
        for (const col of chunk.collectibles) {
            if (col.collected) continue;
            const dx = worldX - col.x;
            const dy = (player.y + headHeight * 0.55) - col.y;
            const dzCol = player.z - col.z;
            const pullR = (player.magnetPull > 0 || (window.__nvrBigFlags && window.__nvrBigFlags.magnetShards)) ? 3.35 : 2.15; // NVRBIG+019/043
            if (dx * dx + dy * dy + dzCol * dzCol < pullR * pullR) {
                col.collected = true;
                col.mesh.isVisible = false;
                collectPowerup(col.type, col.weaponId);
                if (col.tip) col.tip.isVisible = false;
                const sparkType = col.type === 'weapon' ? 'spark'
                    : col.type === 'shield' || col.type === 'doublejump' ? 'emerald'
                    : col.type === 'lowgrav' ? 'cyan'
                    : col.type === 'lifeup' || col.type === 'accup' ? 'red'
                    : col.type === 'spdup' || col.type === 'jmpup' ? 'white'
                    : 'spark';
                spawnSparkBurst(col.x, col.y, col.z, sparkType, col.type === 'weapon' ? 18 : 14);
                player.animFovPunch = Math.max(player.animFovPunch, col.type === 'weapon' ? 0.09 : 0.05);
            }
        }
    }

    // Combat: auto-gun + dodgeable enemy fire
    updateCombat(dt);
    if (gameState !== 'playing') return;

    // Smart Void Fall Rescue — finds the nearest platform ahead/under and launches safely over its centerline
    if (player.y < currentRoofY - 12 || player.y < -15) {
        let rescuePlat = null;
        for (const chunk of chunks) {
            for (const p of chunk.platforms) {
                if (p.zMax >= player.z - 2) {
                    if (!rescuePlat || Math.abs(p.zMin - player.z) < Math.abs(rescuePlat.zMin - player.z)) {
                        rescuePlat = p;
                    }
                }
            }
        }
        const safeWorldX = rescuePlat
            ? (rescuePlat.xCenter !== undefined ? rescuePlat.xCenter : (rescuePlat.xMin + rescuePlat.xMax) * 0.5)
            : getPathCenterAt(player.z);
        const safeY = rescuePlat ? rescuePlat.yTop + 3.4 : currentRoofY + 4.4;
        if (rescuePlat && player.z < rescuePlat.zMin - 1) player.z = rescuePlat.zMin - 0.6;
        player.x = Math.max(0.4, Math.min(totalTrackWidth - player.width - 0.4,
            safeWorldX - getPathCenterAt(player.z) - player.width * 0.5 + totalTrackWidth * 0.5));
        player.renderX = toWorldX(player.x);
        player.y = safeY;
        player.vy = 10.5;
        player.moveState = 'air';
        player.fallPeakY = player.y;
        player.animJumpStretch = 1;
        if (applyDamage('FELL INTO THE NEON VOID')) return;
        addTrickCallout('VOID RECOVER', 'BACK ON ROOF', '#00f5ff');
    }

    if (blastLight) {
        blastLightTime = Math.max(0, blastLightTime - dt);
        blastLight.setEnabled(blastLightTime > 0);
        blastLight.intensity = 1.85 * (blastLightTime / 0.22) ** 2;
    }
    for (let i = blastRings.length - 1; i >= 0; i--) {
        const ring = blastRings[i];
        ring.age += dt;
        const t = Math.min(1, ring.age / 0.29);
        ring.mesh.scaling.setAll(0.6 + ring.radius * 2 * (1 - (1 - t) ** 2));
        ring.mesh.visibility = (1 - t) ** 2;
        if (t === 1) {
            ring.mesh.dispose(false, false);
            blastRings.splice(i, 1);
        }
    }

    // Update sparks, callouts, and smooth render coordinates
    if (activeSparks.length > 420) {
        // Perf cap: recycle oldest ambient particles first on weak hardware
        for (let k = 0; k < 24; k++) {
            const old = activeSparks.shift();
            if (!old) break;
            old.mesh.dispose(false, false);
        }
    }
    for (let i = activeSparks.length - 1; i >= 0; i--) {
        const sp = activeSparks[i];
        sp.life -= dt;
        if (sp.life <= 0) {
            sp.mesh.dispose(false, false);
            activeSparks.splice(i, 1);
        } else {
            sp.vy -= (sp.grav !== undefined ? sp.grav : 14) * dt;
            sp.mesh.position.x += sp.vx * dt;
            sp.mesh.position.y += sp.vy * dt;
            sp.mesh.position.z += sp.vz * dt;
            if (sp.bounceY !== undefined && sp.vy < 0 && sp.mesh.position.y <= sp.bounceY) {
                const supported = chunks.some(chunk => chunk.platforms.some(roof =>
                    sp.mesh.position.x >= roof.xMin && sp.mesh.position.x <= roof.xMax &&
                    sp.mesh.position.z >= roof.zMin && sp.mesh.position.z <= roof.zMax &&
                    Math.abs(roof.yTop + 0.12 - sp.bounceY) < 0.2));
                if (supported) {
                    sp.mesh.position.y = sp.bounceY;
                    sp.vy *= -0.36;
                    sp.vx *= 0.69;
                    sp.vz *= 0.69;
                    sp.sx *= 0.74;
                    sp.sz *= 0.74;
                } else {
                    sp.bounceY = undefined;
                }
            }
            sp.mesh.rotation.x += (sp.sx || 0) * dt;
            sp.mesh.rotation.z += (sp.sz || 0) * dt;
            const fade = sp.maxLife ? Math.min(1, sp.life / (sp.maxLife * 0.45)) : Math.min(1, sp.life * 2.2);
            sp.mesh.scaling.setAll(Math.max(0.08, fade));
        }
    }
    // Ambient biome motes: embers, snow, petals, rain, dust drifting past the run
    moteTimer -= dt;
    if (moteTimer <= 0) {
        moteTimer = perfTier >= 2 ? 0.3 : 0.09;
        const dNow = districtForChunk(Math.max(0, chunkIndex - 1));
        const MOTE = {
            magma: 'red', ice: 'white', garden: 'red', harbor: 'cyan', canyon: 'spark',
            vr: 'cyan', temple: 'spark', abyss: 'white', storm: 'white', ruins: 'emerald',
            orbital: 'white', mirage: 'cyan', market: 'spark', stadium: 'cyan'
        };
        const moteColor = MOTE[dNow] || 'cyan';
        const packAmb = (gfxBiome(dNow) || {}).AMBIENT || null;
        if (!packAmb) { try { gfxEnsureBiome(dNow); } catch (_) {} }
        const ambRate = packAmb ? packAmb.rate : 0.09;
        const ambSize = packAmb ? packAmb.size : 0.07;
        const ambRise = packAmb ? packAmb.rise : 0.5;
        const ambGrav = packAmb ? packAmb.grav : 1.2;
        const rainy = ambGrav >= 20;
        moteTimer = perfTier >= 2 ? 0.3 : ambRate;
        spawnSparkBurst(
            player.renderX + (Math.random() - 0.5) * 22,
            player.y + 2 + Math.random() * 7,
            player.z + 12 + Math.random() * 30,
            moteColor, 2,
            { life: rainy ? 1.6 : 3.2, speed: rainy ? 0.25 : 0.14, up: ambRise, size: ambSize, spread: 2, grav: ambGrav }
        );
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
        : player.ladder ? 1.36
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

    const rollArc = player.moveState === 'roll' ? Math.sin(Math.PI * player.rollTimer / 0.42) : 0;
    const targetPitch = reducedMotion ? 0 : player.ladder ? -0.12 : rollArc * 0.48
        + (player.moveState === 'vault' ? -0.14 : player.moveState === 'slide' ? 0.07 : 0);
    player.camPitchBias += (targetPitch - player.camPitchBias) * Math.min(1, 12 * DT);

    lookYaw += (targetLookYaw - lookYaw) * Math.min(1, 10 * DT);
    lookPitch += (targetLookPitch - lookPitch) * Math.min(1, 10 * DT);

    runTimeSec += dt; // NVR+36 run timer for game-over stats
    if (Math.floor(distance) >= 500) unlockAchievement('m500', 'VOID MARATHON', '500 METERS'); // NVR+37
    if (player.z - ghostLastSampleZ >= 7) {
        ghostLastSampleZ = player.z;
        ghostRunSamples.push({ z: player.z, x: player.x });
        if (ghostRunSamples.length > 140) ghostRunSamples.shift();
    }
    for (const prop of listBlastProps()) {
        if (prop.kind !== 'barrel' || !prop.alive) continue;
        const dzB = prop.z - player.z;
        if (dzB > 0 && dzB < 16 && Math.hypot(prop.x - player.renderX, prop.y - (player.y + 0.9)) < 4.5) {
            barrelHintTimer = 0.45; // NVR+38 barrel auto-hint
            if (!currentCue && distance < 240) currentCue = 'TAP BARREL IN RANGE — SAFE BLAST';
            break;
        }
    }
    if (barrelHintTimer > 0) barrelHintTimer = Math.max(0, barrelHintTimer - dt);

    try { window.NeonVoidAAA && window.NeonVoidAAA.emit('tick', { dt }); } catch (_) {}
    nvrBigHook('parkourPost', { dt, focusScale, routeBiome, distance }); // NVRBIG+031–040 biome/flow bridge

    // Maintain procedural rooftops & background skyline
    maintainWorldChunks(player.z, false);
    updateEnvironmentAndCamera(dt);
}

function updateEnvironmentAndCamera(dt) {
    if (!scene || !camera) return;

    const refZ = gameState === 'start' ? flyZ : player.z;
    const timeSec = performance.now() * 0.001;

    // Scroll infinite Neon Void Grid under the skyline (tracks lateral curve too)
    if (voidGridPlane && voidGridTex) {
        const gridAnchorX = gameState === 'start' ? getPathCenterAt(flyZ) : player.renderX;
        voidGridPlane.position.x = gridAnchorX;
        voidGridPlane.position.z = refZ + 115;
        voidGridTex.vOffset = -(refZ * 0.105) % 1;
        voidGridTex.uOffset = (gridAnchorX * 0.105) % 1;
    }

    // Living neon: Runner's Vision chevrons + boost pads scroll, glow breathes
    try {
        if (mats.redVision && mats.redVision.diffuseTexture) mats.redVision.diffuseTexture.vOffset = (timeSec * 0.55) % 1;
        if (mats.cyanBoost && mats.cyanBoost.diffuseTexture) mats.cyanBoost.diffuseTexture.vOffset = (-timeSec * 1.1) % 1;
        if (typeof glowLayer !== 'undefined' && glowLayer && perfTier === 0 && !reducedMotion) {
            glowLayer.intensity = 0.85 + Math.sin(timeSec * 2.1) * 0.1;
        }
        const pulse = reducedMotion ? 0 : Math.sin(timeSec * 3.2) * 0.06;
        if (mats.cyanGlow) mats.cyanGlow.emissiveColor.set(0.0, 0.85 + pulse, 1.0);
        if (mats.redGlow) mats.redGlow.emissiveColor.set(0.95 + pulse, 0.08, 0.24);
        // Rotating billboard library: shop/stadium signs cycle pack copy
        gfxRotateSigns(dt);
    } catch (_) { /* cosmetic only */ }

    // Recycle skyscrapers & arches anchored along the winding path centerline
    for (const t of skylineTowers) {
        if (t.mesh.position.z < refZ - 42) {
            t.mesh.position.z += t.span;
            t.mesh.position.x = t.side * t.distOut + getPathCenterAt(t.mesh.position.z);
        }
    }
    for (const a of skyArches) {
        if (a.mesh.position.z < refZ - 30) {
            a.mesh.position.z += a.span;
            a.mesh.position.x = getPathCenterAt(a.mesh.position.z);
        }
    }

    // Animate collectible crystals / weapon crates (spin + bob + breathing pulse)
    for (const chunk of chunks) {
        for (const col of chunk.collectibles) {
            if (col.collected) continue;
            const spin = (col.spinSpeed || 2.2) * dt;
            col.mesh.rotation.y += spin;
            const bob = Math.sin(timeSec * 3.4 + col.phase) * (col.type === 'weapon' ? 0.22 : 0.16);
            col.mesh.position.y = col.baseY + bob;
            const pulse = reducedMotion ? 1 : 1 + Math.sin(timeSec * 5.1 + col.phase * 1.7) * 0.09;
            col.mesh.scaling.setAll(pulse);
            // Powerup halos swell harder than plain shards
            if (col.type !== 'coin') col.mesh.rotation.x = Math.sin(timeSec * 2.2 + col.phase) * 0.22;
            if (col.tip) {
                col.tip.position.y = col.baseY + bob + 0.12;
                col.tip.rotation.y += spin * 1.4;
                col.tip.scaling.setAll(pulse);
            }
        }
    }

    if (gameState === 'start') {
        // Live first-person Mirror's Edge flythrough following the winding skyline
        const flyPathX = getPathCenterAt(flyZ);
        const flyYaw = getPathYawAt(flyZ);
        const swayX = flyPathX + Math.sin(timeSec * 0.45) * 1.6;
        camera.position.set(swayX, 3.6 + Math.sin(timeSec * 1.1) * 0.25, flyZ);
        camera.rotation.set(0.08, flyYaw + Math.sin(timeSec * 0.45) * -0.04, -flyYaw * 0.18);
        camera.fov = 1.12;
        if (limbRig) limbRig.setEnabled(false);
        if (runnerLight) runnerLight.position.set(swayX, 3.2, flyZ + 4);
        return;
    }

    if (limbRig) limbRig.setEnabled(true);
    updateGhostRunner(); // NVR2+03

    // Camera position & rotation smoothly track the winding path yaw + lean
    let shakeX = 0;
    let shakeY = 0;
    if (player.shakeTimer > 0 && !reducedMotion) {
        shakeX = (Math.random() - 0.5) * player.shakeAmp;
        shakeY = (Math.random() - 0.5) * player.shakeAmp;
    }

    const targetPathYaw = getPathYawAt(player.z);
    smoothPathYaw += (targetPathYaw - smoothPathYaw) * Math.min(1, 5.5 * dt);
    const targetCurveRoll = reducedMotion ? 0 : -targetPathYaw * 0.14;
    curveRoll += (targetCurveRoll - curveRoll) * Math.min(1, 6 * dt);

    const camY = player.y + player.eyeHeight - player.landDip + player.bobOffset + shakeY;
    camera.position.set(player.renderX + shakeX, camY, player.z);
    camera.rotation.set(player.camPitchBias + lookPitch, smoothPathYaw + lookYaw, player.camRoll + curveRoll);

    // Dynamic FOV widens with Flow & speed, narrows cleanly in Focus Slow-Mo
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    const baseFov = aspect < 0.9 ? 1.24 : 1.06;
    const speedFov = Math.max(0, (player.forwardSpeed - 17) * 0.014) + (player.focusActive ? -0.1 : 0);
    const burstFov = Math.max(0, player.speedBurst) * 0.032; // NVR+39 speedBurst FOV punch
    const wallFov = player.moveState === 'wallrun' ? 0.14 : 0; // NVR+40 wallrun FOV widen
    const punch = player.animFovPunch || 0;
    let targetFov = Math.max(0.88, Math.min(1.52, baseFov + speedFov + burstFov + wallFov + punch));
    // NVRBIG+056 speed FOV curve · NVRBIG+035 subway darkness pinch
    targetFov += Math.max(0, (player.forwardSpeed - 20) * 0.006);
    if (routeBiome === 'subway') targetFov -= 0.06;
    if (window.__nvrBigFlags && window.__nvrBigFlags.bossLetterbox) targetFov -= 0.04;
    const fovEase = player.focusActive ? 11 : 6.5; // NVR+41 FOV settle smoothing
    camera.fov += (targetFov - camera.fov) * Math.min(1, fovEase * dt);

    // Runner dynamic light
    if (runnerLight) {
        runnerLight.position.set(player.renderX, camY + 0.5, player.z + 2.5);
        if (player.moveState === 'wallrun') runnerLight.diffuse.set(1.0, 0.12, 0.28);
        else if (player.shield) runnerLight.diffuse.set(0.1, 1.0, 0.52);
        else runnerLight.diffuse.set(0.0, 0.92, 1.0);
        runnerLight.intensity = 0.42;
        if (player.muzzleFlash > 0 && !reducedMotion) {
            const flash = Math.min(1, player.muzzleFlash * 20);
            runnerLight.diffuse.set(0.32 * flash, 0.92 - 0.25 * flash, 1 - 0.48 * flash);
            runnerLight.intensity += flash * 0.52;
        }
    }

    // District atmosphere: smooth fog/clear lerp per biome (skyTex handles dome colors directly)
    try {
        const dNow = districtForChunk(Math.max(0, chunkIndex - 1));
        const pal = BIOME_INFO[dNow] || BIOME_INFO.roof;
        const k = Math.min(1, 2.2 * dt);
        scene.fogColor.r += (pal.fog[0] - scene.fogColor.r) * k;
        scene.fogColor.g += (pal.fog[1] - scene.fogColor.g) * k;
        scene.fogColor.b += (pal.fog[2] - scene.fogColor.b) * k;
        scene.clearColor.r += (pal.clear[0] - scene.clearColor.r) * k;
        scene.clearColor.g += (pal.clear[1] - scene.clearColor.g) * k;
        scene.clearColor.b += (pal.clear[2] - scene.clearColor.b) * k;
        if (skyMat && skyMat.emissiveColor) {
            skyMat.emissiveColor.set(0, 0, 0);
        }
    } catch (_) { /* atmosphere never breaks the run */ }

    // Animate First-Person 3D Arms & Legs
    animateRunnerLimbs(timeSec, dt);
}

function lerpPose(node, tx, ty, tz, rx, ry, rz, blend) {
    node.position.x += (tx - node.position.x) * blend;
    node.position.y += (ty - node.position.y) * blend;
    node.position.z += (tz - node.position.z) * blend;
    node.rotation.x += (rx - node.rotation.x) * blend;
    node.rotation.y += (ry - node.rotation.y) * blend;
    node.rotation.z += (rz - node.rotation.z) * blend;
}

function animateRunnerLimbs(timeSec, dt) {
    if (!leftArm || !rightArm || !leftLeg || !rightLeg) return;

    const p = player.stridePhase;
    const swing = Math.sin(p);
    const liftL = Math.max(0, Math.cos(p));
    const liftR = Math.max(0, -Math.cos(p));
    const blend = 1 - Math.exp(-24 * dt);
    const recoil = player.gunRecoil || 0;
    const aimY = player.animAimYaw || 0;
    const aimP = player.animAimPitch || 0;
    const jumpS = player.animJumpStretch || 0;
    const plantKick = player.animVaultPunch;
    const landK = player.animLandKick || 0;
    const slideK = player.animSlideKick || 0;
    const w = activeWeapon();
    const heavy = w.style === 'lmg' || w.style === 'minigun' || w.style === 'rocket' || w.style === 'multi';

    // The weapon hand stays available while the free hand plants or balances.
    let lPos = [-0.34, -0.24, 0.48];
    let lRot = [0.1, 0.18, 0.12];
    let rPos = [0.28 + aimY * 0.15, -0.2 + aimP * 0.2, 0.52 - recoil * 0.35];
    let rRot = [-0.05 - aimP * 0.5 - recoil * 0.4, -0.08 + aimY * 0.7, -0.12];
    let llPos = [-0.2, -1.12 + landK * 0.08, 0.16];
    let llRot = [landK * 0.15, 0, 0];
    let rlPos = [0.2, -1.12 + landK * 0.08, 0.16];
    let rlRot = [landK * 0.15, 0, 0];

    if (player.ladder) {
        const t = player.ladder.progress;
        const reach = Math.sin(t * Math.PI * 5);
        const crest = Math.max(0, (t - 0.74) / 0.26);
        lPos = [-0.29, 0.02 + reach * 0.27 - crest * 0.28, 0.43 + crest * 0.16];
        rPos = [0.29, 0.02 - reach * 0.27 - crest * 0.28, 0.43 + crest * 0.16];
        lRot = [-0.86 + reach * 0.16 + crest, 0.15, 0.18];
        rRot = [-0.86 - reach * 0.16 + crest, -0.15, -0.18];
        llPos = [-0.23, -0.87 - reach * 0.2 + crest * 0.3, 0.28 + crest * 0.22];
        rlPos = [0.23, -0.87 + reach * 0.2 + crest * 0.3, 0.28 + crest * 0.22];
        llRot = [-0.54 - reach * 0.26, 0, 0.08];
        rlRot = [-0.54 + reach * 0.26, 0, -0.08];
    } else if (player.moveState === 'vault') {
        const t = 1 - player.vaultTimer / player.vaultDuration;
        const plant = Math.sin(Math.PI * Math.min(1, t / 0.7));
        const tuck = Math.sin(Math.PI * t);
        lPos = [-0.32 - tuck * 0.08, -0.17 - plant * 0.32, 0.43 + plant * 0.28 + plantKick * 0.05];
        lRot = [0.14 + plant * 0.85, 0.02, 0.22 + tuck * 0.2];
        rPos = [0.32, -0.25 + tuck * 0.06, 0.46];
        rRot = [0.12, -0.1, -0.18];
        llPos = [-0.24 - tuck * 0.21, -0.91 + tuck * 0.62, 0.26 + tuck * 0.42];
        llRot = [-0.82 * tuck, -0.24 * tuck, 0.23 * tuck];
        rlPos = [0.2 - tuck * 0.36, -0.94 + tuck * 0.55, 0.19 + tuck * 0.31];
        rlRot = [-0.56 * tuck, -0.26 * tuck, 0.23 * tuck];
    } else if (player.moveState === 'wallrun') {
        const side = player.wallSide;
        const step = Math.sin(p + player.animWallPump * 0.12);
        lPos = [side < 0 ? -0.55 : 0.04, 0.03 + step * 0.08, 0.48 + side * 0.1];
        lRot = [-0.28, side * 0.68, -side * 0.37];
        rPos = [0.35, -0.22 - step * 0.045, 0.49];
        rRot = [0.09, -0.1, -0.14];
        llPos = [-0.25 + side * 0.24, -0.98 + Math.max(0, step) * 0.19, 0.32 + step * 0.19];
        rlPos = [0.25 + side * 0.24, -0.98 + Math.max(0, -step) * 0.19, 0.32 - step * 0.19];
        llRot = [-step * 0.49, 0, side * 0.36];
        rlRot = [step * 0.49, 0, side * 0.36];
    } else if (player.moveState === 'roll') {
        const t = 1 - player.rollTimer / 0.42;
        const tuck = Math.sin(Math.PI * t);
        lPos = [-0.36, -0.22 - tuck * 0.24, 0.45 + tuck * 0.23];
        lRot = [0.72 * tuck, 0.14, 0.35];
        rPos = [0.25, -0.38 - tuck * 0.3, 0.33];
        rRot = [tuck * 0.72, -0.15, -0.4];
        llPos = [-0.19, -0.58 + tuck * 0.34, 0.31 + tuck * 0.1];
        rlPos = [0.22, -0.64 + tuck * 0.37, 0.23 + tuck * 0.09];
        llRot = [tuck * 0.85, 0, 0.1];
        rlRot = [tuck * 0.95, 0, -0.1];
    } else if (player.moveState === 'slide') {
        llPos = [-0.18, -0.32, 0.58 + slideK * 0.15];
        llRot = [-0.2, 0.08, 0.06];
        rlPos = [0.22, -0.38, 0.46];
        rlRot = [-0.1, -0.06, -0.08];
        lPos = [-0.43, -0.32 - slideK * 0.07, 0.36];
        lRot = [0.46, -0.2, 0.38];
        rPos = [0.34, -0.16, 0.54];
        rRot = [0.08, -0.1, -0.19];
    } else if (!player.grounded) {
        // Velocity-aware air pose: rising = stretched launch, falling = braced dive
        const climb = Math.max(-1, Math.min(1, player.vy / 11));
        const flutter = Math.sin(timeSec * 9) * 0.03;
        const rise = Math.max(0, climb);
        const fall = Math.max(0, -climb);
        lPos = [-0.38 - rise * 0.06, -0.16 + flutter - rise * 0.1 + fall * 0.06, 0.56 + rise * 0.04];
        lRot = [-0.28 - jumpS * 0.15 - rise * 0.3 + fall * 0.25, 0.2, 0.2 + fall * 0.15];
        rPos = [0.32 + aimY * 0.12, -0.18 - flutter - aimP * 0.1 - rise * 0.08, 0.54 - recoil * 0.3];
        rRot = [-0.22 - aimP * 0.4 - rise * 0.2 + fall * 0.3, -0.16 + aimY * 0.55, -0.16];
        llPos = [-0.22, -0.92 - jumpS * 0.1 - rise * 0.12 + fall * 0.1, 0.3 + rise * 0.14 - fall * 0.06];
        llRot = [-0.25 * jumpS - rise * 0.4 + fall * 0.3, 0, 0];
        rlPos = [0.22, -0.9 + jumpS * 0.05 - rise * 0.08 + fall * 0.14, 0.26 + rise * 0.1 + fall * 0.08];
        rlRot = [0.2 * jumpS + rise * 0.3 + fall * 0.45, 0, 0];
    } else {
        // Sprint with gun braced — full stride cycle, arms counter-swing legs
        const amp = 0.9 + Math.min(0.5, player.forwardSpeed * 0.015);
        lPos = [-0.34, -0.24 + liftL * 0.1 * amp, 0.46 + swing * 0.17 * amp];
        lRot = [0.1 - swing * 0.38 * amp, 0.18, 0.1 + swing * 0.06];
        rPos = [0.3 + aimY * 0.12, -0.22 + liftR * 0.05 + aimP * 0.15, 0.5 - swing * 0.05 - recoil * 0.35];
        rRot = [0.02 + swing * 0.1 - aimP * 0.45 - recoil * 0.5, -0.12 + aimY * 0.65, heavy ? -0.2 : -0.1];
        llPos = [-0.2, -1.14 + liftL * 0.16 * amp, 0.14 + swing * 0.24 * amp];
        llRot = [-swing * 0.55 * amp, 0, swing * 0.04];
        rlPos = [0.2, -1.14 + liftR * 0.16 * amp, 0.14 - swing * 0.24 * amp];
        rlRot = [swing * 0.55 * amp, 0, -swing * 0.04];
    }

    if (player.coil) {
        llPos = [-0.22, -0.4, 0.66];
        rlPos = [0.22, -0.49, 0.59];
        llRot = [-0.84, 0.08, 0.1];
        rlRot = [-0.7, -0.08, -0.1];
        lPos[2] += 0.15;
    }

    const wallKick = player.wallKickPose;
    if (Math.abs(wallKick) > 0.01 && player.moveState === 'air') {
        lPos[0] += wallKick * 0.23;
        llRot[2] -= wallKick * 0.54;
        rlRot[2] -= wallKick * 0.54;
        llPos[2] += Math.max(0, -wallKick) * 0.36;
        rlPos[2] += Math.max(0, wallKick) * 0.36;
    }

    if (!player.ladder && player.moveState !== 'roll') {
        const brace = player.combatBrace;
        const kick = recoil * (reducedMotion ? 0.45 : 1);
        const stabilization = brace * (heavy ? 0.9 : 0.72);
        rPos[0] += (0.23 + aimY * 0.22 - rPos[0]) * stabilization;
        rPos[1] += (-0.2 + aimP * 0.22 - rPos[1]) * stabilization;
        rPos[2] += (0.55 - rPos[2]) * stabilization - kick * 0.24;
        rRot[0] += (-aimP - rRot[0]) * brace - kick * 0.82;
        rRot[1] += (aimY - rRot[1]) * brace;
        rRot[2] += kick * 0.36;
        if (player.moveState === 'run' && w.style !== 'pistol' && w.style !== 'revolver') {
            lPos[0] += (rPos[0] - 0.2 - lPos[0]) * brace;
            lPos[1] += (rPos[1] - 0.09 - lPos[1]) * brace;
            lPos[2] += (rPos[2] + 0.19 - lPos[2]) * brace;
            lRot[1] += (0.52 + aimY - lRot[1]) * brace;
        }
    }

    // Landing crouch: whole body compresses with the impact
    if (landK > 0) {
        const crouch = Math.min(1.2, landK);
        llPos[1] -= crouch * 0.2;
        rlPos[1] -= crouch * 0.2;
        llRot[0] += crouch * 0.75;
        rlRot[0] += crouch * 0.75;
        llPos[2] += crouch * 0.08;
        rlPos[2] += crouch * 0.08;
        lPos[1] -= crouch * 0.07;
        rPos[1] -= crouch * 0.07;
        lRot[0] -= crouch * 0.2;
    }

    if (player.droneKick > 0) {
        const t = 1 - player.droneKick / 0.34;
        const extension = Math.sin(Math.PI * t ** 0.62);
        rlPos[0] += extension * 0.09;
        rlPos[1] += extension * 0.59;
        rlPos[2] += extension * 0.79;
        rlRot[0] -= extension * 0.51;
        rPos[1] -= extension * 0.085;
        lPos[0] -= extension * 0.12;
    }

    // Weapon swap: gun dips down and back up on pickup
    const swap = player.weaponSwap || 0;
    if (swap > 0) {
        rPos[1] -= swap * 0.24;
        rPos[2] -= swap * 0.1;
        rRot[0] -= swap * 0.55;
        lPos[1] -= swap * 0.1;
    }

    // Hit stagger twitch
    if (player.animHitFlash > 0) {
        rPos[0] += Math.sin(timeSec * 40) * 0.03;
        lPos[1] += Math.cos(timeSec * 36) * 0.02;
    }

    lerpPose(leftArm, lPos[0], lPos[1], lPos[2], lRot[0], lRot[1], lRot[2], blend);
    lerpPose(rightArm, rPos[0], rPos[1], rPos[2], rRot[0], rRot[1], rRot[2], blend);
    lerpPose(leftLeg, llPos[0], llPos[1], llPos[2], llRot[0], llRot[1], llRot[2], blend);
    lerpPose(rightLeg, rlPos[0], rlPos[1], rlPos[2], rlRot[0], rlRot[1], rlRot[2], blend);

    if (gunMesh) {
        gunMesh.setEnabled(!player.ladder);
        gunMesh.rotation.z = 0.1 + (heavy ? 0.08 : 0) + recoil * 0.22;
        gunMesh.rotation.x = -0.08 - recoil * 0.32;
        gunMesh.position.z = 0.34 - recoil * 0.12;
        if (gunRotor) {
            if (w.spinUp) gunRotorAngle += player.weaponSpin * dt * (w.id === 'cycloneMinigun' ? 35 : 52);
            gunRotor.rotation.z += (gunRotorAngle - gunRotor.rotation.z) * Math.min(1, dt * 32);
        }
        if (gunAction) {
            const travel = Math.min(1, recoil / w.recoil);
            gunAction.position.z = gunActionRestZ - travel * (w.style === 'shotgun' ? 0.082 : 0.045);
        }
    }

    if (muzzleFlashMesh) {
        const flash = player.muzzleFlash > 0;
        muzzleFlashMesh.isVisible = flash;
        if (flash) {
            const s = 0.7 + player.muzzleFlash * 14 + (w.pellets > 1 ? 0.5 : 0);
            muzzleFlashMesh.scaling.set(s * 0.65, s * 0.65, s * 2.5);
        }
    }

    if (shieldAuraMesh) {
        shieldAuraMesh.isVisible = !!player.shield;
        if (player.shield) {
            shieldAuraMesh.rotation.z = timeSec * 1.8;
            const pulse = 1 + Math.sin(timeSec * 6) * 0.06;
            shieldAuraMesh.scaling.setAll(pulse);
        }
    }
}

// =========================================================================
// 2D MIRROR'S EDGE HUD OVERLAY CANVAS (#nvr-hud-canvas)
// =========================================================================
function hudPill(c, x, y, w, h, borderCol = 'rgba(0, 245, 255, 0.35)') {
    c.save();
    c.fillStyle = 'rgba(6, 11, 26, 0.68)';
    c.strokeStyle = borderCol;
    c.lineWidth = 1.25;
    if (typeof c.roundRect === 'function') {
        c.beginPath();
        c.roundRect(x, y, w, h, 10);
        c.fill();
        c.stroke();
    } else {
        c.fillRect(x, y, w, h);
        c.strokeRect(x, y, w, h);
    }
    c.restore();
}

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
    const compact = vw < 600;

    // Subtle Mirror's Edge peripheral edge tint (Wall-Run red / Focus cyan)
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

    // Damage / slowdown vignette
    const hurt = Math.max(player.animHitFlash || 0, (player.damageSlow || 0) * 0.35, (player.iFrames || 0) * 0.3);
    if (hurt > 0.03 && !reducedMotion) {
        const dg = hudCtx.createRadialGradient(cx, cy, Math.min(vw, vh) * 0.3, cx, cy, Math.max(vw, vh) * 0.75);
        dg.addColorStop(0, 'rgba(255, 23, 68, 0)');
        dg.addColorStop(1, `rgba(255, 23, 68, ${Math.min(0.5, hurt * 0.55)})`);
        hudCtx.fillStyle = dg;
        hudCtx.fillRect(0, 0, vw, vh);
    }

    // Dynamic radial speed-lines when Flow >= 2 or sprinting fast
    const flowIntensity = Math.max(0, (player.flow - 15) / 85);
    if (flowIntensity > 0.05 && !reducedMotion) {
        const t = performance.now() * 0.008;
        const count = 16;
        hudCtx.lineWidth = 1.4;
        for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2 + Math.sin(t + i) * 0.03;
            const rInner = Math.min(vw, vh) * (0.38 + ((i * 7 + t * 2) % 10) * 0.014);
            const rOuter = Math.max(vw, vh) * 0.72;
            hudCtx.strokeStyle = i % 3 === 0
                ? `rgba(255, 23, 68, ${flowIntensity * 0.32})`
                : `rgba(220, 248, 255, ${flowIntensity * 0.24})`;
            hudCtx.beginPath();
            hudCtx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
            hudCtx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
            hudCtx.stroke();
        }
    }

    // Iconic Mirror's Edge Center Reticle
    const retColor = player.focusActive ? '#00f5ff' : (targetLock ? '#ff1744' : player.combatBrace > 0.5 ? '#75f9ff' : 'rgba(255, 255, 255, 0.9)');
    hudCtx.fillStyle = retColor;
    hudCtx.beginPath();
    hudCtx.arc(cx, cy, targetLock ? 4 : 2.5, 0, Math.PI * 2);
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

    if (player.hitConfirm > 0) {
        hudCtx.save();
        hudCtx.globalAlpha = Math.min(1, player.hitConfirm * 11);
        hudCtx.strokeStyle = '#d8ffff';
        hudCtx.lineWidth = 2;
        hudCtx.beginPath();
        for (const x of [-1, 1]) {
            for (const y of [-1, 1]) {
                hudCtx.moveTo(cx + x * 7, cy + y * 7);
                hudCtx.lineTo(cx + x * 12, cy + y * 12);
            }
        }
        hudCtx.stroke();
        hudCtx.restore();
    }

    if (blastWarning > 0) {
        hudCtx.font = '700 12px Orbitron, system-ui, sans-serif';
        hudCtx.textAlign = 'center';
        hudCtx.fillStyle = '#ffd384';
        hudCtx.fillText('BLAST TOO CLOSE', cx, cy + 30);
    }

    // NVR2+15 priority drone HP pip strip
    if (priorityEnemy && priorityEnemy.alive && gameState === 'playing') {
        const frac = Math.max(0, priorityEnemy.hp / Math.max(1, priorityEnemy.maxHp || priorityEnemy.hp));
        hudCtx.fillStyle = 'rgba(255,255,255,0.14)';
        hudCtx.fillRect(cx - 34, cy + 38, 68, 5);
        hudCtx.fillStyle = '#ff7ab8';
        hudCtx.fillRect(cx - 34, cy + 38, 68 * frac, 5);
        hudCtx.font = '700 9px Orbitron, system-ui, sans-serif';
        hudCtx.textAlign = 'center';
        hudCtx.fillStyle = '#fecdd3';
        hudCtx.fillText('LOCK', cx, cy + 52);
    }

    // NVR2+04 drone threat edge pulse + amber chevrons
    if (droneThreat > 0.12 && gameState === 'playing') {
        hudCtx.save();
        hudCtx.globalAlpha = Math.min(0.55, droneThreat * 0.55);
        const tg = hudCtx.createRadialGradient(cx, cy, Math.min(vw, vh) * 0.35, cx, cy, Math.max(vw, vh) * 0.7);
        tg.addColorStop(0, 'rgba(255,160,40,0)');
        tg.addColorStop(1, 'rgba(255,140,20,0.55)');
        hudCtx.fillStyle = tg;
        hudCtx.fillRect(0, 0, vw, vh);
        hudCtx.globalAlpha = Math.min(1, droneThreat * 1.2);
        hudCtx.strokeStyle = '#ffb04a';
        hudCtx.lineWidth = 2;
        hudCtx.beginPath();
        hudCtx.moveTo(cx - 18, cy - 22); hudCtx.lineTo(cx, cy - 34); hudCtx.lineTo(cx + 18, cy - 22);
        hudCtx.stroke();
        hudCtx.restore();
    }

    // NVR2+10 incoming enemy shot telegraph (amber reticle ring)
    if (enemyShotWarn > 0.06 && gameState === 'playing') {
        hudCtx.save();
        hudCtx.globalAlpha = Math.min(0.92, enemyShotWarn * 2.2);
        hudCtx.strokeStyle = '#ffb04a';
        hudCtx.lineWidth = 2.4;
        hudCtx.beginPath();
        hudCtx.arc(cx, cy, 20 + (1 - enemyShotWarn) * 10, 0, Math.PI * 2);
        hudCtx.stroke();
        if (blastWarning <= 0) {
            hudCtx.font = '700 11px Orbitron, system-ui, sans-serif';
            hudCtx.textAlign = 'center';
            hudCtx.fillStyle = '#ffd384';
            hudCtx.fillText('INCOMING', cx, cy + 26);
        }
        hudCtx.restore();
    }

    // Top-Left Telemetry Card (Distance, Flow, Weapon, Lives)
    const pad = compact ? 10 : 16;
    const leftW = compact ? 148 : 194;
    const leftH = compact ? 86 : 98;
    hudPill(hudCtx, pad, pad, leftW, leftH, 'rgba(0, 245, 255, 0.32)');

    const lx = pad + 11;
    hudCtx.textAlign = 'left';
    hudCtx.fillStyle = '#ffffff';
    hudCtx.font = `800 ${compact ? 22 : 28}px Orbitron, system-ui, sans-serif`;
    hudCtx.fillText(`${Math.floor(distance)}m`, lx, pad + (compact ? 25 : 30));

    // Lives pips on top-right inside left card
    const lifeXEnd = pad + leftW - 10;
    for (let li = 0; li < player.maxLives; li++) {
        hudCtx.fillStyle = li < player.lives ? '#ff3d63' : 'rgba(255, 255, 255, 0.16)';
        hudCtx.fillRect(lifeXEnd - (li + 1) * 11, pad + 12, 8, 8);
    }

    // Flow bar
    const barW = leftW - 22;
    hudCtx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    hudCtx.fillRect(lx, pad + (compact ? 33 : 39), barW, 6);
    const flowGrad = hudCtx.createLinearGradient(lx, 0, lx + barW, 0);
    flowGrad.addColorStop(0, '#ff1744');
    flowGrad.addColorStop(1, '#00f5ff');
    hudCtx.fillStyle = flowGrad;
    hudCtx.fillRect(lx, pad + (compact ? 33 : 39), barW * (player.flow / 100), 6);

    hudCtx.font = `700 ${compact ? 10 : 11}px Orbitron, system-ui, sans-serif`;
    hudCtx.fillStyle = player.flowMult > 1 ? '#00f5ff' : '#e2e8f0';
    hudCtx.fillText(`FLOW x${player.flowMult}`, lx, pad + (compact ? 53 : 59));

    const weapon = activeWeapon();
    const ammo = Number.isFinite(player.weaponAmmo) ? player.weaponAmmo : '∞';
    hudCtx.fillStyle = weapon.color;
    hudCtx.fillText(`${weapon.name} · ${ammo}`, lx, pad + (compact ? 72 : 80));

    // Top-Center Biome Sector Pill (always visible on wider viewports, compact badge on mobile)
    const info = BIOME_INFO[routeBiome] || BIOME_INFO.roof;
    const biomeLabel = compact
        ? info.name
        : `${info.name}${currentSubZone ? ' · ' + currentSubZone : ''}`;
    hudCtx.font = `700 ${compact ? 10 : 11}px Orbitron, system-ui, sans-serif`;
    const bW = Math.min(vw - 20, hudCtx.measureText(biomeLabel).width + 24);
    const bY = compact ? pad + leftH + 6 : pad;
    if (!compact || vw >= 460) {
        const bX = compact ? pad : cx - bW * 0.5;
        hudPill(hudCtx, bX, bY, bW, 26, 'rgba(255, 23, 68, 0.42)');
        hudCtx.textAlign = 'center';
        hudCtx.fillStyle = '#f8fafc';
        hudCtx.fillText(biomeLabel, bX + bW * 0.5, bY + 17);
    }

    // Top-Right Telemetry Card (offset left of #neon-fs-void fullscreen icon so zero overlap)
    const rightReserve = 48; // clearance for #neon-fs-void button at top-right
    const rightW = compact ? 124 : 156;
    const rightH = player.shield ? 86 : (player.lowGravTimer > 0 || player.doubleJumpTimer > 0 ? 78 : 62);
    const rxBox = vw - pad - rightReserve - rightW;
    hudPill(hudCtx, rxBox, pad, rightW, rightH, 'rgba(0, 245, 255, 0.32)');

    const rxText = rxBox + rightW - 11;
    hudCtx.textAlign = 'right';
    hudCtx.fillStyle = '#ffffff';
    hudCtx.font = `700 ${compact ? 14 : 17}px Orbitron, system-ui, sans-serif`;
    hudCtx.fillText(`${player.forwardSpeed.toFixed(1)} m/s`, rxText, pad + 24);

    const focusW = rightW - 22;
    hudCtx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    hudCtx.fillRect(rxBox + 11, pad + 32, focusW, 6);
    hudCtx.fillStyle = player.focusActive ? '#ffffff' : '#00f5ff';
    hudCtx.fillRect(rxBox + 11, pad + 32, focusW * (player.focus / 100), 6);

    hudCtx.font = '700 10px Orbitron, system-ui, sans-serif';
    hudCtx.fillStyle = player.focusActive ? '#00f5ff' : '#cbd5e1';
    hudCtx.fillText(player.focusActive ? 'FOCUS ACTIVE' : 'FOCUS [SHIFT]', rxText, pad + 52);

    // NVR+18 Void Shield visual timer bar
    if (player.shield) {
        const sMax = 420;
        const sFrac = Math.max(0, Math.min(1, player.shieldTimer / sMax));
        hudCtx.fillStyle = 'rgba(16, 255, 136, 0.18)';
        hudCtx.fillRect(rxBox + 11, pad + 58, focusW, 5);
        hudCtx.fillStyle = '#10ff88';
        hudCtx.fillRect(rxBox + 11, pad + 58, focusW * sFrac, 5);
        hudCtx.fillText(`SHIELD ${(player.shieldTimer / 60).toFixed(1)}s`, rxText, pad + 72);
    } else if (player.lowGravTimer > 0) {
        hudCtx.fillStyle = '#a78bfa';
        hudCtx.fillText(`LOW-G ${player.lowGravTimer.toFixed(1)}s`, rxText, pad + 68);
    } else if (player.doubleJumpTimer > 0) {
        hudCtx.fillStyle = '#34d399';
        hudCtx.fillText(`AIR KICK ${player.doubleJumpTimer.toFixed(1)}s`, rxText, pad + 68);
    }

    // NVR+19 invuln chevrons + priority target brackets + ghost meter
    if (player.iFrames > 0.05) {
        hudCtx.save();
        hudCtx.globalAlpha = 0.35 + 0.35 * Math.sin(performance.now() * 0.02);
        hudCtx.strokeStyle = '#ff3d63';
        hudCtx.lineWidth = 2;
        hudCtx.beginPath();
        hudCtx.moveTo(pad + 4, vh * 0.35);
        hudCtx.lineTo(pad + 14, vh * 0.5);
        hudCtx.lineTo(pad + 4, vh * 0.65);
        hudCtx.moveTo(vw - pad - 4, vh * 0.35);
        hudCtx.lineTo(vw - pad - 14, vh * 0.5);
        hudCtx.lineTo(vw - pad - 4, vh * 0.65);
        hudCtx.stroke();
        hudCtx.restore();
    }
    if (manualTarget && !manualTarget.dead) {
        hudCtx.save();
        hudCtx.strokeStyle = '#fbbf24';
        hudCtx.lineWidth = 1.5;
        hudCtx.globalAlpha = 0.85;
        const br = 16;
        hudCtx.beginPath();
        hudCtx.moveTo(cx - br, cy - br + 6); hudCtx.lineTo(cx - br, cy - br); hudCtx.lineTo(cx - br + 6, cy - br);
        hudCtx.moveTo(cx + br, cy - br + 6); hudCtx.lineTo(cx + br, cy - br); hudCtx.lineTo(cx + br - 6, cy - br);
        hudCtx.moveTo(cx - br, cy + br - 6); hudCtx.lineTo(cx - br, cy + br); hudCtx.lineTo(cx - br + 6, cy + br);
        hudCtx.moveTo(cx + br, cy + br - 6); hudCtx.lineTo(cx + br, cy + br); hudCtx.lineTo(cx + br - 6, cy + br);
        hudCtx.stroke();
        hudCtx.restore();
    }
    if (highScore > 40 && distance < highScore) {
        const ghostFrac = Math.min(1, distance / highScore);
        hudCtx.fillStyle = 'rgba(255,255,255,0.12)';
        hudCtx.fillRect(cx - 60, vh - (compact ? 28 : 18), 120, 4);
        hudCtx.fillStyle = 'rgba(253, 224, 71, 0.85)';
        hudCtx.fillRect(cx - 60, vh - (compact ? 28 : 18), 120 * ghostFrac, 4);
        hudCtx.font = '700 9px Orbitron, system-ui, sans-serif';
        hudCtx.textAlign = 'center';
        hudCtx.fillStyle = '#fde68a';
        hudCtx.fillText(`BEST ${highScore}m`, cx, vh - (compact ? 32 : 22));
    }
    // NVR+46 translucent ghost puck on personal-best path
    if (ghostBestSamples.length > 4) {
        let ghostAhead = null;
        let ghostGap = 40;
        for (const s of ghostBestSamples) {
            const dzG = s.z - player.z;
            if (dzG > 1.5 && dzG < ghostGap) {
                ghostGap = dzG;
                ghostAhead = s;
            }
        }
        if (ghostAhead) {
            hudCtx.save();
            hudCtx.globalAlpha = 0.42;
            hudCtx.fillStyle = '#fde047';
            const gx = cx + Math.max(-50, Math.min(50, (ghostAhead.x - player.x) * 10));
            hudCtx.beginPath();
            hudCtx.arc(gx, cy - 24, 6, 0, Math.PI * 2);
            hudCtx.fill();
            hudCtx.font = '700 9px Orbitron, system-ui, sans-serif';
            hudCtx.textAlign = 'center';
            hudCtx.fillStyle = '#fef3c7';
            hudCtx.fillText(`GHOST +${ghostGap.toFixed(0)}m`, gx, cy - 34);
            hudCtx.restore();
        }
    }
    // NVR+47 assist mode HUD badge
    if (assistMode) {
        hudCtx.font = '700 9px Orbitron, system-ui, sans-serif';
        hudCtx.textAlign = 'right';
        hudCtx.fillStyle = '#34d399';
        hudCtx.fillText('ASSIST', vw - pad - rightReserve, vh - (compact ? 18 : 10));
    }
    if (player.grazeStreak >= 2) {
        hudCtx.font = '800 11px Orbitron, system-ui, sans-serif';
        hudCtx.textAlign = 'left';
        hudCtx.fillStyle = '#fde047';
        hudCtx.fillText(`GRAZE x${player.grazeStreak}`, pad, vh - (compact ? 88 : 48));
    }

    // Biome Arrival Banner (top-upper area on start or split, never blocking horizon)
    if (biomeBannerTimer > 0) {
        const bAlpha = Math.min(1, biomeBannerTimer / 0.6, (3.2 - biomeBannerTimer + 0.35) / 0.35);
        hudCtx.save();
        hudCtx.globalAlpha = Math.max(0, bAlpha);
        hudCtx.textAlign = 'center';
        hudCtx.font = `800 ${compact ? 14 : 18}px Orbitron, system-ui, sans-serif`;
        const bTitle = info.name;
        const bw = Math.max(200, hudCtx.measureText(bTitle).width + 44);
        const by = compact ? 116 : 62;
        hudPill(hudCtx, cx - bw * 0.5, by, bw, 40, 'rgba(0, 245, 255, 0.55)');
        hudCtx.fillStyle = '#ffffff';
        hudCtx.fillText(bTitle, cx, by + 20);
        hudCtx.font = '700 10px Orbitron, system-ui, sans-serif';
        hudCtx.fillStyle = '#00f5ff';
        hudCtx.fillText(currentSubZone || 'ENTERING SECTOR', cx, by + 34);
        hudCtx.restore();
    }

    // Floating Parkour Trick Callouts — placed cleanly ABOVE the horizon vanishing point
    hudCtx.textAlign = 'center';
    const baseCalloutY = Math.max(108, cy - Math.max(110, vh * 0.23));
    for (let i = 0; i < callouts.length; i++) {
        const c = callouts[i];
        const alpha = Math.min(1, c.life / 0.3);
        const yOff = baseCalloutY - i * 30 - (1 - c.life / c.maxLife) * 14;
        const txt = `${c.label}  ${c.bonus}`;
        hudCtx.save();
        hudCtx.globalAlpha = alpha;
        hudCtx.font = `800 ${compact ? 12 : 14}px Orbitron, system-ui, sans-serif`;
        const tw = hudCtx.measureText(txt).width + 20;
        hudPill(hudCtx, cx - tw * 0.5, yOff - 16, tw, 24, c.color);
        hudCtx.fillStyle = c.color;
        hudCtx.fillText(txt, cx, yOff);
        hudCtx.restore();
    }

    // Contextual Beginner Runner's Vision Prompt
    if (currentCue) {
        hudCtx.font = `700 ${compact ? 11 : 13}px Orbitron, system-ui, sans-serif`;
        const textW = hudCtx.measureText(currentCue).width + 26;
        const cueY = vh - (compact ? 112 : 64);
        hudPill(hudCtx, cx - textW * 0.5, cueY, textW, 30, '#ff1744');
        hudCtx.fillStyle = '#ffffff';
        hudCtx.fillText(currentCue, cx, cueY + 19);
    }

    nvrBigHook('hud', { hudCtx, vw, vh, compact, cx, cy, pad, hudPill }); // NVRBIG+016–058 HUD overlays

    hudCtx.restore();
}

// =========================================================================
// GAME LIFECYCLE (START, PAUSE, RESUME, GAME OVER, LOOP)
// =========================================================================
function resetPlayerState(keepCurrentBiome = false) {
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
    player.shakeAmp = 0;
    // Run starts with 3 lives (expandable up to 5 via lifeup pickups)
    player.maxLives = Math.max(3, Math.min(5, maxLives || 3));
    player.lives = player.maxLives;
    player.iFrames = 0;
    player.damageSlow = 0;
    player.lowGravTimer = 0;
    player.doubleJumpTimer = 0;
    player.airJumpsLeft = 0;
    player.shieldTimer = 0;
    player.gunCooldown = 0;
    player.gunRecoil = 0;
    player.muzzleFlash = 0;
    player.combatBrace = 0;
    player.hitConfirm = 0;
    player.coil = false;
    player.ladder = null;
    player.wallKickPose = 0;
    player.weaponSpin = 0;
    player.weaponSwap = 0;
    player.animLandKick = 0;
    player.animJumpStretch = 0;
    player.animVaultPunch = 0;
    player.animSlideKick = 0;
    player.animWallPump = 0;
    player.animAimYaw = 0;
    player.animAimPitch = 0;
    player.animStrafeLean = 0;
    player.animFovPunch = 0;
    player.animHitFlash = 0;
    player.droneKick = 0;
    player.vxBoost = 0;
    // NVR+24 reset run meta
    player.hitstop = 0;
    player.grazeStreak = 0;
    player.chainCount = 0;
    player.chainTimer = 0;
    player.chainLast = '';
    player.focusHeldTouch = false;
    player.runKills = 0;
    player.runShards = 0;
    player.runBiomes = routeBiome ? { [routeBiome]: 1 } : {};
    player.perfectLands = 0;
    player.wallClimbStamina = 100;
    player.heatSprint = 0;
    player.stylePoints = 0;
    player.pistolKillStreak = 0;
    player.overchargeShots = 0;
    player.magnetPull = 0;
    player.springChain = 0;
    player.nvrBigPrevMove = 'run';
    if (window.__nvrBigFlags && window.__nvrBigFlags.ironLives) {
        player.maxLives = 1;
        player.lives = 1;
    } else if (window.__nvrBigFlags && window.__nvrBigFlags.hardcore) {
        player.maxLives = 1;
        player.lives = 1;
    }
    player.assist = assistMode;
    ghostRunSamples = [];
    ghostLastSampleZ = -999;
    runTimeSec = 0;
    lastBossGateAt = 0; // NVR2+11
    droneThreat = 0;
    if (ghostMesh) ghostMesh.setEnabled(false);
    // Persistent gun level carries across runs; each run starts on the pistol
    player.weaponId = 'pistol';
    player.weaponAmmo = Infinity;
    // Every run starts in a random biome (preserving the start-screen preview on initial launch)
    if (!keepCurrentBiome) pickRandomStartBiome();
    else biomeBannerTimer = 3.2;
    splitActive = null;
    chunksSinceSplit = 0;
    applyBiomeAtmosphereImmediate(routeBiome);
    priorityEnemy = null;
    touchStrafeHeld = 0;
    lookYaw = 0;
    lookPitch = 0;
    targetLookYaw = 0;
    targetLookPitch = 0;
    if (typeof rebuildGunVisual === 'function') rebuildGunVisual('pistol');

    clearAllChunks();
    resetSpine();
    for (const t of skylineTowers) {
        t.mesh.position.z = t.initialZ;
        t.mesh.position.x = t.side * t.distOut;
    }
    for (const a of skyArches) {
        a.mesh.position.z = a.initialZ;
        a.mesh.position.x = 0;
    }
    nextChunkZ = -6;
    currentRoofY = 0;
    chunkIndex = 0;
    maintainWorldChunks(0, false);
}

function startGame(keepCurrentBiome = false) {
    neonClock.reset();
    if (animationId) cancelAnimationFrame(animationId);
    initAudio();

    resetPlayerState(keepCurrentBiome === true && gameState === 'start');
    gameState = 'playing';
    gameShell?.update('start');

    const dailyName = (BIOME_INFO[nvrDailyBiome] || BIOME_INFO.roof).name;
    addTrickCallout('SECTOR CHALLENGE', dailyName, '#00f5ff'); // NVR+42 daily sector tip
    droneThreat = 0;
    startNvrMusic(routeBiome); // NVR2+05

    if (startScreenEl) startScreenEl.classList.add('hidden');
    if (pauseScreenEl) pauseScreenEl.classList.add('hidden');
    if (gameOverScreenEl) gameOverScreenEl.classList.add('hidden');

    syncCanvasSizes();
    updateEnvironmentAndCamera(DT);
    if (scene) scene.render();
    drawHud();
    animationId = requestAnimationFrame(gameLoop);
    try { window.NeonVoidAAA && window.NeonVoidAAA.emit('runStart', { biome: routeBiome, daily: nvrDailyBiome }); } catch (_) {}
}

function pauseGame() {
    if (gameState !== 'playing') return;
    gameState = 'paused';
    gameShell?.update('pause');
    document.documentElement.style.setProperty('--nvr-pause-blur', '14px'); // NVRBIG+066
    if (pauseScreenEl) pauseScreenEl.classList.remove('hidden');
    if (animationId) cancelAnimationFrame(animationId);
    duckNvrMusic(true); // NVR2+12 duck on pause
}

function resumeGame() {
    if (gameState !== 'paused') return;
    neonClock.reset();
    gameState = 'playing';
    gameShell?.update('resume');
    document.documentElement.style.setProperty('--nvr-pause-blur', '0px'); // NVRBIG+066
    if (pauseScreenEl) pauseScreenEl.classList.add('hidden');
    animationId = requestAnimationFrame(gameLoop);
    duckNvrMusic(false); // NVR2+12 restore on resume
}

function rankForRun(meters, peakFlow, tricks) {
    // NVR+25 letter rank · NVRBIG+008–009 extended ranks + style weight
    const style = player.stylePoints || 0;
    const score = meters + peakFlow * 80 + tricks * 12 + style * 0.45;
    if (score >= 3400) return 'GOD';
    if (score >= 2800) return 'SSS+';
    if (score >= 2400) return 'SSS';
    if (score >= 2200) return 'SS';
    if (score >= 1400) return 'S';
    if (score >= 900) return 'A';
    if (score >= 450) return 'B';
    return 'C';
}

function gameOver() {
    gameState = 'gameOver';
    const finalMeters = Math.floor(distance);
    const previousBest = highScore;
    const isNewBest = finalMeters > highScore;
    if (isNewBest) {
        highScore = finalMeters;
        neonWriteRecord('neonVoidRunnerHighScore', highScore);
        if (highScoreEl) highScoreEl.textContent = highScore + 'm';
        // NVR+26 persist ghost samples for next-run meter
        try {
            localStorage.setItem('neonVoidRunnerGhost', JSON.stringify(ghostRunSamples.slice(-80)));
        } catch (_) {}
    }
    lifetimeMeters += finalMeters;
    neonWriteRecord('neonVoidRunnerLifetimeMeters', lifetimeMeters);
    if (finalMeters >= 500) unlockAchievement('dist500', 'HALF KLICK', '500m RUN');
    if (finalMeters >= 1000) unlockAchievement('dist1000', 'KILOMETER CLUB', '1000m RUN');

    if (finalScoreEl) finalScoreEl.textContent = finalMeters;
    if (highScoreFinalEl) highScoreFinalEl.textContent = highScore;
    if (finalFlowEl) finalFlowEl.textContent = `x${player.peakFlow}`;
    if (finalTricksEl) finalTricksEl.textContent = String(player.tricks);
    if (deathReasonEl) deathReasonEl.textContent = deathReason;
    nvrBigHook('gameOver', { finalMeters, rank: rankForRun(finalMeters, player.peakFlow, player.tricks), deathReason }); // NVRBIG+010

    // NVR+27 richer game-over ribbon
    const rank = rankForRun(finalMeters, player.peakFlow, player.tricks);
    let ribbon = document.getElementById('nvr-run-ribbon');
    if (!ribbon && gameOverScreenEl) {
        ribbon = document.createElement('div');
        ribbon.id = 'nvr-run-ribbon';
        ribbon.className = 'nvr-run-ribbon';
        const host = gameOverScreenEl.querySelector('.TEMPLATE-4weird-overlay-content') || gameOverScreenEl;
        host.insertBefore(ribbon, host.querySelector('#TEMPLATE-4weird-play-again-btn') || null);
    }
    if (ribbon) {
        const biomeCount = player.runBiomes ? Object.keys(player.runBiomes).length : 1;
        ribbon.innerHTML =
            `<div class="nvr-rank${isNewBest ? ' nvr-rank-best' : ''}">RANK ${rank}${isNewBest ? ' · NEW BEST' : ''}</div>` +
            `<div class="nvr-ribbon-stats">Kills ${player.runKills || 0} · Shards ${player.runShards || 0} · Biomes ${biomeCount} · Perfects ${player.perfectLands || 0} · Lifetime ${lifetimeMeters}m</div>`;
    }

    // NVR2+06 daily board — top 5 for today only if run qualifies
    if (qualifiesDailyRun(finalMeters)) {
        recordDailyRun(finalMeters, rank, player.peakFlow, player.tricks);
        refreshDailyBoardUI();
    }
    buildRunShareCard(finalMeters, rank, isNewBest); // NVR2+07
    stopNvrMusic();

    if (gameOverScreenEl) gameOverScreenEl.classList.remove('hidden');
    if (typeof refreshStatPanels === 'function') refreshStatPanels();

    if (animationId) cancelAnimationFrame(animationId);
    drawHud();
    gameShell?.finished({ score: finalMeters, unit: 'm', legacyBest: previousBest, detail: 'Rank ' + rank + ' · ' + player.tricks + ' tricks' });
    gameShell?.update();
    // NVR+50 AAA runEnd hook
    try { window.NeonVoidAAA && window.NeonVoidAAA.emit('runEnd', { meters: finalMeters, rank, newBest: isNewBest }); } catch (_) {}
}

function restartGame() {
    startGame(false);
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
    resetSpine();
    pickRandomStartBiome();
    applyBiomeAtmosphereImmediate(routeBiome);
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

// NVR+28 / NVR2+13 runtime API for AAA pack + tooling
window.__nvrApi = {
    startGame,
    pauseGame,
    resumeGame,
    gameOver,
    restartGame,
    addBonus(n) { bonusScore += Number(n) || 0; },
    addFlow,
    addTrickCallout,
    playSound,
    setMuted,
    toggleMute,
    toggleMuted: toggleMute,
    setAssist,
    setAssistMode: setAssist,
    announce: nvrAnnounce,
    killEnemy,
    applyDamage,
    collectPowerup,
    shareRunCard,
    startNvrMusic,
    stopNvrMusic,
    getPlayer: () => player,
    getState: () => ({
        gameState, distance, routeBiome, highScore, muted, reducedMotion,
        assist: assistMode, lifetimeMeters, achievements,
        kills: player.runKills, shards: player.runShards,
        dailyBoard: readDailyBoard(),
        stylePoints: player.stylePoints || 0,
        heatSprint: player.heatSprint || 0,
        perfTier,
        build: 'nvr-big100-2.2.0' // NVRBIG+090
    })
};
try { window.NeonVoidAAA && window.NeonVoidAAA.attachRuntime && window.NeonVoidAAA.attachRuntime(window.__nvrApi); } catch (_) {}

// NVR+49 extended gameDebug re-exports __nvrApi helpers
window.gameDebug = {
    name: 'Neon Void Runner',
    getScore: () => Math.floor(distance),
    setScore: (s) => {
        distance = Number(s) || 0;
    },
    getHealth: () => player.lives,
    setHealth: (h) => { player.lives = Math.max(0, Number(h) || 0); },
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
    },
    setAssist,
    getAssist: () => assistMode,
    getRank: () => rankForRun(Math.floor(distance), player.peakFlow, player.tricks),
    api: () => window.__nvrApi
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
    window.addEventListener('blur', () => { if (!gameShell) suspend(); });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) suspend();
    });
    window.addEventListener('pagehide', suspend);
})();

gameShell = window.GGGShellAdapter?.connect('neonvoidrunner', {
  hint: 'Change lanes and jump over obstacles.',
  state: () => gameState, pause: pauseGame, resume: resumeGame,
  restart: restartGame, getScore: () => Math.floor(distance), isMuted: () => muted, mute: (value) => setMuted(value, true)
});
