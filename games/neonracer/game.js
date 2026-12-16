// Neon Racer: Miami '86 — 3D Synthwave Highway Racer
// Powered by Three.js (r128) with graceful 2D Synthwave fallback.

// ===== Storage helpers (safe in private / sandboxed embeds) =====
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
    } catch (_) { /* In-memory record remains available. */ }
}
function neonReadJson(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (_) {
        return fallback;
    }
}
function neonWriteJson(key, obj) {
    try {
        localStorage.setItem(key, JSON.stringify(obj));
    } catch (_) {}
}

// ===== Fixed 60Hz simulation clock =====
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

// ===== DOM & Global Contracts (preserved for tests & shell bridges) =====
const canvas = document.getElementById('TEMPLATE-4weird-gameCanvas');
const highScoreShim = document.getElementById('TEMPLATE-4weird-high-score');
const miamiHudEl = document.getElementById('miami-hud');
const flashEl = document.getElementById('miami-flash');
const calloutStackEl = document.getElementById('miami-callouts');

const startScreenEl = document.getElementById('TEMPLATE-4weird-start-screen');
const pauseScreenEl = document.getElementById('TEMPLATE-4weird-pause-screen');
const gameOverScreenEl = document.getElementById('TEMPLATE-4weird-game-over-screen');
const garageScreenEl = document.getElementById('miami-garage-screen');

const hudDistEl = document.getElementById('hud-distance');
const hudSpeedEl = document.getElementById('hud-speed');
const hudZoneEl = document.getElementById('hud-zone');
const hudCoinsEl = document.getElementById('hud-coins');
const hudBestEl = document.getElementById('hud-best');
const hudComboWrap = document.getElementById('hud-combo-wrap');
const hudComboMult = document.getElementById('hud-combo-mult');
const hudComboFill = document.getElementById('hud-combo-fill');

const buffShieldEl = document.getElementById('buff-shield');
const buffShieldFill = document.getElementById('buff-shield-fill');
const buffMagnetEl = document.getElementById('buff-magnet');
const buffMagnetFill = document.getElementById('buff-magnet-fill');
const buffTurboEl = document.getElementById('buff-turbo');
const buffTurboFill = document.getElementById('buff-turbo-fill');
const buffNitroEl = document.getElementById('buff-nitro');
const buffNitroFill = document.getElementById('buff-nitro-fill');
const buffNitroLabel = buffNitroEl?.querySelector('span');
let touchNitroBtn = null;
const buffSlowEl = document.getElementById('buff-slow');
const buffSlowFill = document.getElementById('buff-slow-fill');
const pauseTaglineEl = document.getElementById('pause-tagline');

const btnCam = document.getElementById('btn-cam');
const btnMute = document.getElementById('btn-mute');
const btnPause = document.getElementById('btn-pause');
const pauseCamBtn = document.getElementById('pause-cam-btn');
const pauseAudioBtn = document.getElementById('pause-audio-btn');

// ===== Garage Catalog & Persistent Profile =====
const CAR_SKINS = [
    {
        id: 'testa_cyan',
        name: 'Testa Cyan',
        tagline: '1986 Miami Vice wedge coupe with electric aqua neon.',
        cost: 0,
        body: 0x00e5d4,
        accent: 0xff2a85,
        underglow: 0x00f5d4,
        tail: 0xff2a85,
        trail: 0x00f5d4,
        style: 'coupe',
        swatch: 'linear-gradient(90deg, #00f5d4, #ff2a85)',
        steerLerp: 0.22,
        speedCap: 8.4,
        shieldInvuln: 1.35,
        magnetBonus: 0,
        statLine: 'Balanced steer · stock top speed · standard shield'
    },
    {
        id: 'vice_white',
        name: 'Vice White',
        tagline: 'Pearl white Ocean Drive Testarossa with coral-aqua trim.',
        cost: 25,
        body: 0xf4f7ff,
        accent: 0x00f5d4,
        underglow: 0xff4fa3,
        tail: 0xff2a6d,
        trail: 0xff62b0,
        style: 'coupe',
        swatch: 'linear-gradient(90deg, #ffffff, #00f5d4, #ff4fa3)',
        steerLerp: 0.27,
        speedCap: 8.45,
        shieldInvuln: 1.35,
        magnetBonus: 3,
        statLine: 'Quicker lane snaps · slightly longer magnet pull'
    },
    {
        id: 'outrun_crimson',
        name: 'OutRun Spyder',
        tagline: 'Sunset crimson open-top roadster built for twilight coasts.',
        cost: 50,
        body: 0xff1e56,
        accent: 0xffd166,
        underglow: 0xff7b00,
        tail: 0xffaa00,
        trail: 0xff9e00,
        style: 'spyder',
        swatch: 'linear-gradient(90deg, #ff1e56, #ffd166)',
        steerLerp: 0.3,
        speedCap: 8.7,
        shieldInvuln: 1.2,
        magnetBonus: 0,
        statLine: 'Fastest lane changes · higher top speed · lighter shield'
    },
    {
        id: 'chrome_delorean',
        name: 'Flux DMC-86',
        tagline: 'Brushed stainless time cruiser with twin cobalt flux coils.',
        cost: 90,
        body: 0xcbd5e1,
        accent: 0x38bdf8,
        underglow: 0x38bdf8,
        tail: 0xff3b3b,
        trail: 0x38bdf8,
        style: 'flux',
        swatch: 'linear-gradient(90deg, #e2e8f0, #38bdf8, #818cf8)',
        steerLerp: 0.2,
        speedCap: 8.5,
        shieldInvuln: 2.15,
        magnetBonus: 2,
        statLine: 'Tougher post-shield grace · steadier handling'
    },
    {
        id: 'solar_countach',
        name: 'Solar Countach',
        tagline: 'Championship sunset gold wedge with twin-tier aero wing.',
        cost: 150,
        body: 0xffc83d,
        accent: 0xff2a85,
        underglow: 0xff2a85,
        tail: 0xff2a85,
        trail: 0xffd166,
        style: 'countach',
        swatch: 'linear-gradient(90deg, #ffd166, #ff2a85, #7b2cbf)',
        steerLerp: 0.18,
        speedCap: 9.05,
        shieldInvuln: 1.45,
        magnetBonus: 0,
        statLine: 'Highest top speed · heavier, wider lane changes'
    }
];

const GARAGE_PERKS = [
    {
        id: 'starterShield',
        name: 'Starter Neon Shield',
        desc: 'Launch every run with a full Neon Shield ready to absorb a crash.',
        cost: 60
    },
    {
        id: 'hyperMagnet',
        name: 'Hyper Coin Magnet',
        desc: 'Magnet pickups pull coins from further ahead and last +3s longer.',
        cost: 80
    }
];

const garageState = (function loadGarage() {
    const saved = neonReadJson('neonRacerGarageV1', null);
    const base = {
        bank: 0,
        ownedCars: ['testa_cyan'],
        equippedCar: 'testa_cyan',
        perks: { starterShield: false, hyperMagnet: false }
    };
    if (!saved) return base;
    return {
        bank: Math.max(0, Math.floor(Number(saved.bank) || 0)),
        ownedCars: Array.isArray(saved.ownedCars) && saved.ownedCars.length ? saved.ownedCars : ['testa_cyan'],
        equippedCar: CAR_SKINS.some(c => c.id === saved.equippedCar) ? saved.equippedCar : 'testa_cyan',
        perks: {
            starterShield: !!(saved.perks && saved.perks.starterShield),
            hyperMagnet: !!(saved.perks && saved.perks.hyperMagnet)
        }
    };
})();
function saveGarage() {
    neonWriteJson('neonRacerGarageV1', garageState);
}
function getEquippedSkin() {
    return CAR_SKINS.find(c => c.id === garageState.equippedCar) || CAR_SKINS[0];
}

// ===== Core Game State (top-level globals kept intact) =====
const laneCount = 5;
const laneWidth = 3.2;
const ROAD_WIDTH = laneCount * laneWidth; // 16
const CENTER_LANE = Math.floor((laneCount - 1) / 2);
const PLAYER_Z = 4.0;
const SPAWN_Z = -148;
const DESPAWN_Z = 22;

function laneToWorldX(lane) {
    return (lane - CENTER_LANE) * laneWidth;
}

let gameState = 'start';
let distance = 0;
let highScore = neonReadRecord('neonRacerHighScore');
let coins = 0;
let speed = 3.2;
let manualSpeedOffset = 0;
let topMph = 0;
let nearMissCount = 0;
let combo = 1;
let comboTimer = 0;
let animationId = null;
let lastFrameMs = 0;
let worldTime = 0;
let garageReturnTo = 'start';

// Timed Buffs & Status (in seconds)
let shieldActive = false;
let shieldPulse = 0;
let invulnTimer = 0;
let magnetTimer = 0;
let magnetMaxTime = 8.0;
let turboTimer = 0;
let turboMaxTime = 5.0;
let nitroCharge = 0;
let nitroTimer = 0;
let nitroWasReady = false;
let nitroMaxTime = 2.2;
let slowTimer = 0;
let slowMaxTime = 6.0;
let oilWobbleTimer = 0;
let shakeIntensity = 0;
let currentZoneIdx = 0;

// Camera mode: 0 = Chase, 1 = Hood, 2 = High Arcade
const CAMERA_MODES = ['Chase', 'Hood', 'Arcade'];
let cameraMode = 0;

const player = {
    lane: CENTER_LANE,
    x: 0,
    targetX: 0,
    y: 0,
    width: 1.75,
    height: 3.6,
    roll: 0,
    pitch: 0,
    color: '#00f5d4'
};

// Entities
let enemies = [];
let coinItems = [];
let powerUps = [];
let roadFeatures = []; // speed pads & oil slicks
let burstParticles = [];
let enemySpawnTimer = 0;
let coinSpawnTimer = 0;
let featureSpawnTimer = 0;
let powerUpCooldown = 180;

// Update high score shim immediately
if (highScoreShim) highScoreShim.textContent = highScore + 'm';

// ===== Miami Web Audio Engine =====
let audioCtx = null;
let muted = false;
let musicTimer = null;
let musicOutput = null;

let gameShell;
function setSynthMuted(m, fromShell = false) {
    muted = !!m;
    if (!fromShell) gameShell?.setting("muted", muted);
    if (muted) stopSynthMusic();
    else if (canDrive()) startSynthMusic();
    syncAudioButtons();
    return muted;
}
function toggleSynthMute() {
    return setSynthMuted(!muted);
}
function syncAudioButtons() {
    if (btnMute) btnMute.textContent = muted ? '🔇' : '🔊';
    if (pauseAudioBtn) pauseAudioBtn.textContent = muted ? '🔇 Synth Audio: OFF' : '🔊 Synth Audio: ON';
}
function initAudio() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    try {
        if (!audioCtx) audioCtx = new AudioCtor();
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    } catch (_) {}
}

function playTone(freq, duration, type = 'sawtooth', volume = 0.06, endFreq = null, delay = 0, output, attack = 0.015) {
    if (!audioCtx || muted) return;
    try {
        const now = audioCtx.currentTime + delay;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(30, freq), now);
        if (endFreq !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
        }
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(volume, now + Math.min(attack, duration * 0.4));
        gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
        osc.connect(gain);
        gain.connect(output || audioCtx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
    } catch (_) {}
}

function playNoise(duration, volume = 0.05, highpass = 1200, delay = 0, output) {
    if (!audioCtx || muted) return;
    try {
        const len = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = highpass;
        const gain = audioCtx.createGain();
        const now = audioCtx.currentTime + delay;
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(output || audioCtx.destination);
        src.start(now);
    } catch (_) {}
}

function playSfx(kind, extra = 1) {
    if (muted) return;
    initAudio();
    if (!audioCtx) return;
    switch (kind) {
        case 'steer':
            playTone(320, 0.065, 'triangle', 0.05, 520);
            break;
        case 'coin':
            playTone(880, 0.07, 'sine', 0.065, 1175);
            playTone(1318, 0.09, 'triangle', 0.045, 1568, 0.045);
            break;
        case 'nearmiss': {
            const base = 520 + Math.min(extra, 5) * 95;
            playTone(base, 0.09, 'sawtooth', 0.045, base * 1.45);
            playTone(base * 1.25, 0.12, 'triangle', 0.045, base * 1.85, 0.04);
            break;
        }
        case 'nitroReady':
            playTone(660, 0.09, 'triangle', 0.04, 880);
            playTone(990, 0.14, 'sine', 0.035, 1320, 0.07);
            break;
        case 'powerup':
            playTone(440, 0.09, 'triangle', 0.06, 660);
            playTone(660, 0.11, 'triangle', 0.06, 880, 0.07);
            playTone(880, 0.15, 'sine', 0.065, 1320, 0.14);
            break;
        case 'speedpad':
            playTone(280, 0.18, 'sawtooth', 0.06, 980);
            playTone(560, 0.16, 'triangle', 0.05, 1240, 0.04);
            break;
        case 'oil':
            playTone(260, 0.16, 'sawtooth', 0.055, 110);
            playNoise(0.14, 0.04, 600);
            break;
        case 'shieldBreak':
            playTone(640, 0.18, 'sawtooth', 0.09, 140);
            playTone(980, 0.22, 'sine', 0.07, 220, 0.03);
            playNoise(0.22, 0.08, 700);
            break;
        case 'crash':
            playTone(135 + extra * 65, 0.38, 'sawtooth', 0.07 + extra * 0.05, 38);
            playTone(740 + extra * 360, 0.3, 'triangle', 0.05, 210, 0.04);
            playNoise(0.42, 0.08 + extra * 0.09, 320);
            break;
        case 'wreckBounce':
            playTone(290 + extra * 90, 0.16, 'triangle', 0.025 + extra * 0.055, 70);
            playTone(1160 + extra * 430, 0.09, 'square', 0.014, 530);
            playNoise(0.14, 0.035 + extra * 0.05, 780);
            break;
        case 'wreckScrape':
            playNoise(0.24, extra * 0.075, 1800);
            playTone(830, 0.21, 'triangle', extra * 0.027, 330);
            break;
        case 'buy':
            playTone(523, 0.08, 'triangle', 0.06, 659);
            playTone(784, 0.12, 'triangle', 0.06, 1046, 0.07);
            break;
    }
}

// Eight bars at 84 BPM. MIDI voicings leave space for the bass and melody.
const VAPORWAVE = [
    { root: 41, chord: [57, 60, 64, 67], lead: [76, 2, 79, 5, 81, 6] }, // Fmaj9
    { root: 40, chord: [55, 59, 62, 66], lead: [78, 1, 74, 4, 71, 7] }, // Em9
    { root: 38, chord: [53, 57, 60, 64], lead: [69, 2, 72, 5, 76, 7] }, // Dm9
    { root: 43, chord: [53, 57, 60, 64], lead: [77, 0, 76, 3, 72, 6] }, // G13sus
    { root: 36, chord: [52, 55, 59, 62], lead: [74, 1, 79, 4, 83, 6] }, // Cmaj9
    { root: 33, chord: [55, 59, 60, 64], lead: [81, 2, 76, 5, 71, 7] }, // Am9
    { root: 38, chord: [53, 57, 60, 64], lead: [72, 0, 76, 3, 81, 6] }, // Dm9
    { root: 43, chord: [53, 57, 59, 64], lead: [77, 2, 74, 5, 71, 7] }  // G13
];
const VAPORWAVE_EIGHTH = 60 / 84 / 2;

function playVaporwaveStep(step, delay, output) {
    const beat = step % 8;
    const { root, chord, lead } = VAPORWAVE[Math.floor(step / 8)];
    const hz = note => 440 * 2 ** ((note - 69) / 12);
    const tone = (freq, length, wave, volume, end = null, offset = 0, attack) =>
        playTone(freq, length, wave, volume, end, delay + offset, output, attack);

    if (beat === 0) {
        chord.forEach((note, i) => {
            const freq = hz(note);
            const stagger = i * 0.032;
            tone(freq * 0.995, 2.85, 'triangle', 0.029, freq * 1.004, stagger, 0.27);
            tone(freq * 1.009, 2.75, 'sine', 0.023, freq * 0.994, stagger, 0.36);
        });
    }

    if (beat === 0 || beat === 3 || beat === 4 || beat === 7) {
        const freq = hz(root + (beat === 3 ? 12 : beat === 7 ? 7 : 0));
        tone(freq, beat === 0 ? 0.72 : 0.32, 'sine', 0.10, freq * 0.995);
        tone(freq * 2, 0.22, 'triangle', 0.031);
    }

    for (let i = 0; i < lead.length; i += 2) {
        if (lead[i + 1] !== beat) continue;
        const freq = hz(lead[i]);
        tone(freq * 1.014, 0.64, 'triangle', 0.060, freq * 0.997, 0, 0.045);
        tone(freq * 2, 0.26, 'sine', 0.021, freq * 1.99);
        tone(freq, 0.48, 'triangle', 0.023, null, VAPORWAVE_EIGHTH * 0.75);
        tone(freq * 0.996, 0.40, 'sine', 0.013, null, VAPORWAVE_EIGHTH * 1.5);
    }

    if (beat === 0 || beat === 4 || (step % 16 === 11)) {
        tone(105, 0.20, 'sine', 0.16, 38);
    }
    if (beat === 2 || beat === 6) {
        playNoise(0.22, 0.11, 1050, delay, output);
        tone(190, 0.13, 'triangle', 0.05, 112);
        playNoise(0.14, 0.035, 1500, delay + 0.10, output);
    }
    if (beat % 2 === 1) {
        playNoise(beat === 7 ? 0.13 : 0.05, 0.041, 5800, delay, output);
    }
}

function startSynthMusic() {
    if (muted || musicTimer !== null || !canDrive() || document.hidden) return;
    initAudio();
    if (!audioCtx) return;

    const output = audioCtx.createGain();
    output.gain.value = 0.62;
    output.connect(audioCtx.destination);
    musicOutput = output;
    let step = 0;
    let nextTime = audioCtx.currentTime + 0.025;

    function schedule() {
        if (document.hidden || audioCtx.state !== 'running') return;
        const now = audioCtx.currentTime;
        // Recover from a throttled timer without playing a backlog of late notes.
        nextTime = Math.max(nextTime, now);
        while (nextTime < now + 0.12) {
            playVaporwaveStep(step, nextTime - now, output);
            nextTime += VAPORWAVE_EIGHTH * (step % 2 === 0 ? 1.10 : 0.90);
            step = (step + 1) % (VAPORWAVE.length * 8);
        }
    }
    schedule();
    musicTimer = window.setInterval(schedule, 35);
}

function stopSynthMusic() {
    if (musicTimer === null) return;
    clearInterval(musicTimer);
    musicTimer = null;
    const output = musicOutput;
    musicOutput = null;
    output.gain.setTargetAtTime(0, audioCtx.currentTime, 0.018);
    window.setTimeout(() => output.disconnect(), 100);
}

// ===== Miami Zones =====
const MIAMI_ZONES = [
    { dist: 0,    name: 'OCEAN DR',     fog: 0x260942, bg: 0x16052c, sunY: 16.5, swapperChance: 0,    vanCut: 0.72, oilChance: 0.44 },
    { dist: 500,  name: 'BISCAYNE BAY', fog: 0x300a4e, bg: 0x1a0636, sunY: 14.5, swapperChance: 0.16, vanCut: 0.64, oilChance: 0.36 },
    { dist: 1200, name: 'VICE OVERDRV', fog: 0x1e0844, bg: 0x0f0428, sunY: 12.2, swapperChance: 0.36, vanCut: 0.70, oilChance: 0.42 },
    { dist: 2200, name: 'MIDNIGHT 86',  fog: 0x12042e, bg: 0x08021a, sunY: 10.5, swapperChance: 0.30, vanCut: 0.56, oilChance: 0.64 }
];

const neonLowFx = (() => {
    try {
        const coarse = window.matchMedia('(pointer: coarse)').matches;
        const narrow = (window.innerWidth || 1280) < 760;
        const weakCpu = navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4;
        const weakMem = navigator.deviceMemory > 0 && navigator.deviceMemory <= 4;
        return coarse || narrow || weakCpu || weakMem;
    } catch (_) {
        return false;
    }
})();
if (neonLowFx) document.documentElement.classList.add('neon-lowfx');

function getPixelCap() {
    return neonLowFx ? 1.25 : 2;
}

function mergeBufferGeometries(geometries) {
    if (!geometries.length) return null;
    const merged = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv']) {
        let itemSize = 0;
        let total = 0;
        const arrays = [];
        for (const geo of geometries) {
            const attr = geo.getAttribute(name);
            if (!attr) continue;
            itemSize = attr.itemSize;
            total += attr.array.length;
            arrays.push(attr.array);
        }
        if (!itemSize || !total) continue;
        const out = new Float32Array(total);
        let offset = 0;
        for (const array of arrays) {
            out.set(array, offset);
            offset += array.length;
        }
        merged.setAttribute(name, new THREE.BufferAttribute(out, itemSize));
    }
    merged.computeBoundingSphere();
    return merged;
}

function mergeGroupMeshes(root) {
    root.updateMatrixWorld(true);
    const buckets = new Map();
    root.traverse(node => {
        if (!node.isMesh || !node.geometry) return;
        const source = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
        source.applyMatrix4(node.matrixWorld);
        const key = node.material.uuid;
        if (!buckets.has(key)) buckets.set(key, { material: node.material, geos: [] });
        buckets.get(key).geos.push(source);
    });
    const merged = new THREE.Group();
    for (const bucket of buckets.values()) {
        const geo = mergeBufferGeometries(bucket.geos);
        bucket.geos.forEach(geoPart => geoPart.dispose());
        if (!geo) continue;
        merged.add(new THREE.Mesh(geo, bucket.material));
        if (!sharedGeo['merged_' + geo.uuid]) sharedGeo['merged_' + geo.uuid] = geo;
    }
    return merged;
}

// ===== Three.js 3D Engine (with automatic 2D fallback) =====
let useWebGL = false;
let fallbackCtx = null;
let scene, camera, renderer;
let roadTex, gridTex, waterTex;
let playerCarGroup, playerWheels = [], playerFlames = [], playerShieldMesh, playerMagnetRing, playerUnderglow;
let playerTrailLeft, playerTrailRight;
let sunMesh, sunHalo, skylineGroup;
let palmPool = [];
let archPool = [];
let pylonPool = [];
let speedlinePool = [];

// Shared geometries & materials for zero-GC spawning
const sharedGeo = {};
const sharedMat = {};
const spriteTextures = {};

function makeCanvasTexture(width, height, drawFn) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const g = c.getContext('2d');
    drawFn(g, width, height);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
}

function buildSkyTexture() {
    return makeCanvasTexture(512, 512, (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0.00, '#070217');
        grad.addColorStop(0.24, '#180638');
        grad.addColorStop(0.46, '#4d1066');
        grad.addColorStop(0.64, '#b81c74');
        grad.addColorStop(0.77, '#ff3f7f');
        grad.addColorStop(0.87, '#ff8e3c');
        grad.addColorStop(0.95, '#ffd166');
        grad.addColorStop(1.00, '#2a0944');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);

        // Twinkling upper-sky stars
        for (let i = 0; i < 160; i++) {
            const x = (Math.sin(i * 127.1) * 0.5 + 0.5) * w;
            const y = (Math.sin(i * 311.7) * 0.5 + 0.5) * h * 0.54;
            const r = (i % 7 === 0) ? 2.0 : 1.1;
            const alpha = 0.35 + (i % 5) * 0.14;
            g.fillStyle = i % 9 === 0 ? `rgba(0, 245, 212, ${alpha})` : `rgba(255, 245, 255, ${alpha})`;
            g.beginPath();
            g.arc(x, y, r, 0, Math.PI * 2);
            g.fill();
        }
    });
}

function buildSunTexture() {
    return makeCanvasTexture(512, 512, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, radius = w * 0.46;

        g.save();
        g.beginPath();
        g.arc(cx, cy, radius, 0, Math.PI * 2);
        g.clip();

        const grad = g.createLinearGradient(0, cy - radius, 0, cy + radius);
        grad.addColorStop(0.00, '#fff7a8');
        grad.addColorStop(0.28, '#ffd166');
        grad.addColorStop(0.54, '#ff7b00');
        grad.addColorStop(0.78, '#ff2a85');
        grad.addColorStop(1.00, '#c9186b');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);

        // Iconic 80s synthwave horizontal scanline slices across lower sun
        g.globalCompositeOperation = 'destination-out';
        const bands = [
            { y: 0.53, h: 0.016 },
            { y: 0.59, h: 0.022 },
            { y: 0.66, h: 0.028 },
            { y: 0.74, h: 0.036 },
            { y: 0.83, h: 0.044 },
            { y: 0.92, h: 0.055 }
        ];
        bands.forEach(b => {
            g.fillStyle = '#000';
            g.fillRect(0, cy - radius + b.y * radius * 2, w, b.h * radius * 2);
        });
        g.restore();
    });
}

function buildSunHaloTexture() {
    return makeCanvasTexture(256, 256, (g, w, h) => {
        const grad = g.createRadialGradient(w / 2, h / 2, w * 0.14, w / 2, h / 2, w * 0.5);
        grad.addColorStop(0.0, 'rgba(255, 196, 86, 0.72)');
        grad.addColorStop(0.38, 'rgba(255, 42, 133, 0.36)');
        grad.addColorStop(0.72, 'rgba(130, 30, 180, 0.12)');
        grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
    });
}

function buildRoadTexture() {
    const tex = makeCanvasTexture(512, 512, (g, w, h) => {
        // Dark midnight wet asphalt
        g.fillStyle = '#120b24';
        g.fillRect(0, 0, w, h);

        // Subtle sunset specular reflection band down center of wet road
        const sheen = g.createLinearGradient(0, 0, w, 0);
        sheen.addColorStop(0.00, 'rgba(0, 245, 212, 0.12)');
        sheen.addColorStop(0.18, 'rgba(255, 42, 133, 0.04)');
        sheen.addColorStop(0.50, 'rgba(255, 158, 0, 0.11)');
        sheen.addColorStop(0.82, 'rgba(255, 42, 133, 0.04)');
        sheen.addColorStop(1.00, 'rgba(0, 245, 212, 0.12)');
        g.fillStyle = sheen;
        g.fillRect(0, 0, w, h);

        // Subtle asphalt grain streaks
        for (let i = 0; i < 420; i++) {
            const rx = (Math.sin(i * 45.2) * 0.5 + 0.5) * w;
            const ry = (Math.cos(i * 91.7) * 0.5 + 0.5) * h;
            g.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.16)';
            g.fillRect(rx, ry, 2, 16);
        }

        // Bright turquoise outer shoulder neon stripes
        g.fillStyle = '#00f5d4';
        g.fillRect(10, 0, 10, h);
        g.fillRect(w - 20, 0, 10, h);
        g.fillStyle = 'rgba(0, 245, 212, 0.25)';
        g.fillRect(20, 0, 14, h);
        g.fillRect(w - 34, 0, 14, h);

        // Hot-pink + white dashed lane dividers (4 dividers for 5 lanes)
        for (let y = 16; y < h; y += 128) {
            for (let i = 1; i < laneCount; i++) {
                const dx = (w * i) / laneCount;
                // Outer neon pink halo
                g.fillStyle = 'rgba(255, 42, 133, 0.55)';
                g.fillRect(dx - 7, y - 4, 14, 72);
                // Crisp white-pink core
                g.fillStyle = '#ffe5f4';
                g.fillRect(dx - 3, y, 6, 64);
            }
        }
    });
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 14);
    tex.anisotropy = 4;
    return tex;
}

function buildSynthGridTexture() {
    const tex = makeCanvasTexture(512, 512, (g, w, h) => {
        g.fillStyle = '#110428';
        g.fillRect(0, 0, w, h);

        // Glowing synthwave perspective grid lines
        const step = 64;
        g.strokeStyle = 'rgba(255, 42, 133, 0.25)';
        g.lineWidth = 7;
        for (let x = 0; x <= w; x += step) {
            g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
        }
        for (let y = 0; y <= h; y += step) {
            g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
        }

        g.strokeStyle = '#ff2a85';
        g.lineWidth = 2.2;
        for (let x = 0; x <= w; x += step) {
            g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
        }
        g.strokeStyle = '#00f5d4';
        g.lineWidth = 2.0;
        for (let y = 0; y <= h; y += step) {
            g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
        }
    });
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 22);
    tex.anisotropy = 4;
    return tex;
}

function buildWaterTexture() {
    const tex = makeCanvasTexture(512, 512, (g, w, h) => {
        g.fillStyle = '#0e0728';
        g.fillRect(0, 0, w, h);
        // Horizontal sunset ocean ripples
        for (let y = 0; y < h; y += 8) {
            const shimmer = Math.sin(y * 0.23) * 0.5 + 0.5;
            g.fillStyle = shimmer > 0.55
                ? `rgba(255, 110, 150, ${0.12 + shimmer * 0.16})`
                : `rgba(0, 245, 212, ${0.08 + shimmer * 0.12})`;
            const sw = 80 + shimmer * 220;
            const sx = (Math.sin(y * 1.7) * 0.5 + 0.5) * (w - sw);
            g.fillRect(sx, y, sw, 3);
        }
    });
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 18);
    return tex;
}

function buildSkylineWindowTexture(accentHex) {
    return makeCanvasTexture(128, 256, (g, w, h) => {
        g.fillStyle = '#0c0520';
        g.fillRect(0, 0, w, h);
        for (let y = 14; y < h - 12; y += 16) {
            for (let x = 10; x < w - 10; x += 18) {
                if (((x * 7 + y * 13) % 11) > 3) {
                    g.fillStyle = ((x + y) % 5 === 0) ? '#ffd166' : accentHex;
                    g.fillRect(x, y, 10, 7);
                }
            }
        }
        // Top neon Art Deco cornice bar
        g.fillStyle = accentHex;
        g.fillRect(0, 0, w, 6);
    });
}

function buildUnderglowTexture(hexStr) {
    return makeCanvasTexture(128, 256, (g, w, h) => {
        const grad = g.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w * 0.5);
        grad.addColorStop(0.0, hexStr);
        grad.addColorStop(0.55, hexStr + '66');
        grad.addColorStop(1.0, hexStr + '00');
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
    });
}

function buildBadgeTexture(symbol, borderColor, bgColor) {
    return makeCanvasTexture(128, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.beginPath();
        g.arc(w / 2, h / 2, 52, 0, Math.PI * 2);
        g.fillStyle = bgColor;
        g.fill();
        g.lineWidth = 7;
        g.strokeStyle = borderColor;
        g.stroke();

        g.fillStyle = '#ffffff';
        g.font = 'bold 54px sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(symbol, w / 2, h / 2 + 3);
    });
}

function buildSpeedPadTexture() {
    return makeCanvasTexture(128, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = 'rgba(0, 245, 212, 0.22)';
        g.fillRect(8, 0, w - 16, h);
        // Three bright forward chevrons
        for (let i = 0; i < 3; i++) {
            const y = 44 + i * 74;
            g.strokeStyle = i === 1 ? '#ffd166' : '#00f5d4';
            g.lineWidth = 14;
            g.lineCap = 'round';
            g.lineJoin = 'round';
            g.beginPath();
            g.moveTo(22, y + 34);
            g.lineTo(w / 2, y);
            g.lineTo(w - 22, y + 34);
            g.stroke();
        }
    });
}

function buildOilSlickTexture() {
    return makeCanvasTexture(128, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const grad = g.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, 58);
        grad.addColorStop(0.0, 'rgba(35, 10, 50, 0.96)');
        grad.addColorStop(0.55, 'rgba(138, 43, 226, 0.78)');
        grad.addColorStop(0.80, 'rgba(255, 158, 0, 0.72)');
        grad.addColorStop(1.0, 'rgba(255, 42, 133, 0)');
        g.fillStyle = grad;
        g.beginPath();
        g.ellipse(w / 2, h / 2, 56, 44, 0.2, 0, Math.PI * 2);
        g.fill();
    });
}

function buildHeadlightBeamTexture() {
    return makeCanvasTexture(128, 256, (g, w, h) => {
        const grad = g.createLinearGradient(0, h, 0, 0);
        grad.addColorStop(0.0, 'rgba(207, 250, 254, 0.55)');
        grad.addColorStop(0.35, 'rgba(0, 245, 212, 0.22)');
        grad.addColorStop(1.0, 'rgba(0, 245, 212, 0.0)');
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(w * 0.32, h);
        g.lineTo(w * 0.68, h);
        g.lineTo(w * 0.96, 0);
        g.lineTo(w * 0.04, 0);
        g.closePath();
        g.fill();
    });
}

// ===== 3D Car & Scenery Builders =====
function createPalmTreeMesh() {
    const group = new THREE.Group();
    const trunkMat = sharedMat.palmTrunk;
    const frondMat = sharedMat.palmFrond;

    // Smoothly connected curved 5-segment palm trunk
    const segCount = 5;
    const segLen = 1.65;
    let curX = 0;
    let curY = 0;
    for (let i = 0; i < segCount; i++) {
        const lean = 0.05 + i * 0.055; // radians tilt outward
        const topX = curX + Math.sin(lean) * segLen;
        const topY = curY + Math.cos(lean) * segLen;
        const seg = new THREE.Mesh(sharedGeo.palmSeg, trunkMat);
        seg.position.set((curX + topX) * 0.5, (curY + topY) * 0.5, 0);
        seg.rotation.z = -lean;
        const taper = 1 - i * 0.11;
        seg.scale.set(taper, 1.06, taper);
        group.add(seg);
        curX = topX;
        curY = topY;
    }

    // Lush crown of 8 seamlessly arched Miami palm fronds (3 connected segments each)
    const crown = new THREE.Group();
    crown.position.set(curX, curY - 0.08, 0);
    const crownCore = new THREE.Mesh(sharedGeo.palmCrown, trunkMat);
    crown.add(crownCore);

    for (let f = 0; f < 8; f++) {
        const angle = (f / 8) * Math.PI * 2 + (f % 2) * 0.12;
        const frondPivot = new THREE.Group();
        frondPivot.rotation.y = angle;
        const lift = (f % 2 === 0) ? 0.14 : -0.05;

        // Inner arched blade
        const seg1 = new THREE.Mesh(sharedGeo.palmLeaf1, frondMat);
        seg1.position.set(0.85, 0.34 + lift, 0);
        seg1.rotation.z = 0.34;
        frondPivot.add(seg1);

        // Mid drooping blade (connected cleanly to seg1 tip)
        const seg2 = new THREE.Mesh(sharedGeo.palmLeaf2, frondMat);
        seg2.position.set(2.35, 0.36 + lift, 0);
        seg2.rotation.z = -0.26;
        frondPivot.add(seg2);

        // Outer graceful drooping tip
        const seg3 = new THREE.Mesh(sharedGeo.palmLeaf3, frondMat);
        seg3.position.set(3.55, -0.25 + lift, 0);
        seg3.rotation.z = -0.78;
        frondPivot.add(seg3);

        crown.add(frondPivot);
    }
    group.add(crown);
    return mergeGroupMeshes(group);
}

function createHighwayArchMesh(index) {
    const group = new THREE.Group();
    const isCyan = index % 2 === 0;
    const neonMat = isCyan ? sharedMat.neonCyan : sharedMat.neonPink;
    const accentMat = isCyan ? sharedMat.neonPink : sharedMat.neonGold;
    const darkMat = sharedMat.archSteel;

    const archX = ROAD_WIDTH / 2 + 0.9;

    // Left & right angled Art Deco pillars
    const leftPost = new THREE.Mesh(sharedGeo.archPost, darkMat);
    leftPost.position.set(-archX, 3.6, 0);
    leftPost.rotation.z = -0.12;
    group.add(leftPost);

    const rightPost = new THREE.Mesh(sharedGeo.archPost, darkMat);
    rightPost.position.set(archX, 3.6, 0);
    rightPost.rotation.z = 0.12;
    group.add(rightPost);

    // Overhead span beam
    const topBeam = new THREE.Mesh(sharedGeo.archBeam, darkMat);
    topBeam.position.set(0, 7.1, 0);
    group.add(topBeam);

    // Glowing neon strips along pillars & top beam
    const leftStrip = new THREE.Mesh(sharedGeo.archPostStrip, neonMat);
    leftStrip.position.set(-archX + 0.25, 3.6, 0.24);
    leftStrip.rotation.z = -0.12;
    group.add(leftStrip);

    const rightStrip = new THREE.Mesh(sharedGeo.archPostStrip, neonMat);
    rightStrip.position.set(archX - 0.25, 3.6, 0.24);
    rightStrip.rotation.z = 0.12;
    group.add(rightStrip);

    const topStrip = new THREE.Mesh(sharedGeo.archBeamStrip, accentMat);
    topStrip.position.set(0, 6.82, 0.26);
    group.add(topStrip);

    return mergeGroupMeshes(group);
}

function createWireframeMountainRange(side) {
    const group = new THREE.Group();
    const count = 9;
    for (let i = 0; i < count; i++) {
        const radius = 14 + (i % 3) * 6;
        const height = 16 + ((i * 11) % 18);
        const geo = new THREE.ConeGeometry(radius, height, 4);
        const fill = new THREE.Mesh(geo, sharedMat.mountainFill);
        fill.position.set(
            side * (24 + i * 16 + (i % 2) * 7),
            height * 0.5 - 1.2,
            -166 + (i % 3) * 14
        );
        fill.rotation.y = Math.PI * 0.25 + i * 0.3;
        group.add(fill);

        const edges = new THREE.EdgesGeometry(geo);
        const wire = new THREE.LineSegments(edges, side < 0 ? sharedMat.mountainWirePink : sharedMat.mountainWireCyan);
        wire.position.copy(fill.position);
        wire.rotation.copy(fill.rotation);
        wire.scale.set(1.006, 1.006, 1.006);
        group.add(wire);
    }
    return group;
}

function createMiamiSkyline() {
    const group = new THREE.Group();
    const texCyan = buildSkylineWindowTexture('#00f5d4');
    const texPink = buildSkylineWindowTexture('#ff2a85');
    const texGold = buildSkylineWindowTexture('#ffd166');
    const mats = [
        new THREE.MeshBasicMaterial({ map: texCyan, fog: true }),
        new THREE.MeshBasicMaterial({ map: texPink, fog: true }),
        new THREE.MeshBasicMaterial({ map: texGold, fog: true })
    ];

    for (let side of [-1, 1]) {
        for (let i = 0; i < 10; i++) {
            const w = 4.2 + (i % 3) * 2.2;
            const h = 10 + ((i * 17) % 24);
            const d = 4.5 + (i % 2) * 2.0;
            const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats[(i + (side > 0 ? 1 : 0)) % mats.length]);
            tower.position.set(
                side * (16 + i * 5.6),
                h * 0.5 - 1.0,
                -132 - (i % 4) * 9
            );
            group.add(tower);

            // Art Deco stepped rooftop spire on every other building
            if (i % 2 === 0) {
                const cap = new THREE.Mesh(
                    new THREE.BoxGeometry(w * 0.55, 2.8, d * 0.55),
                    i % 4 === 0 ? sharedMat.neonCyan : sharedMat.neonPink
                );
                cap.position.set(tower.position.x, h + 0.4, tower.position.z);
                group.add(cap);
            }
        }
    }
    return group;
}

function removeEntityMesh(root) {
    if (!root) return;
    scene.remove(root);

    const geometries = new Set();
    const materials = new Set();
    const maps = new Set();
    root.traverse(node => {
        // Three.js owns the common Sprite geometry.
        if (node.geometry && !node.isSprite) geometries.add(node.geometry);
        if (node.material) {
            materials.add(node.material);
            if (node.material.map) maps.add(node.material.map);
        }
    });
    Object.values(sharedGeo).forEach(geo => geometries.delete(geo));
    Object.values(sharedMat).forEach(mat => {
        materials.delete(mat);
        maps.delete(mat.map);
    });
    Object.values(spriteTextures).forEach(map => maps.delete(map));
    geometries.forEach(geo => geo.dispose());
    materials.forEach(mat => mat.dispose());
    maps.forEach(map => map.dispose());
}

function buildPlayerCar(skin) {
    removeEntityMesh(playerCarGroup);
    playerWheels = [];
    playerFlames = [];

    const root = new THREE.Group();
    const bodyMat = new THREE.MeshPhongMaterial({
        color: skin.body,
        emissive: skin.body,
        emissiveIntensity: 0.14,
        specular: 0xffffff,
        shininess: 110
    });
    const trimMat = new THREE.MeshBasicMaterial({ color: skin.accent });
    const glassMat = new THREE.MeshPhongMaterial({
        color: 0x0b0724,
        emissive: 0x1e1b4b,
        emissiveIntensity: 0.45,
        specular: 0x00f5d4,
        shininess: 140
    });
    const darkMat = new THREE.MeshPhongMaterial({ color: 0x111020, shininess: 40 });
    const tailMat = new THREE.MeshBasicMaterial({ color: skin.tail });

    // Lower wide 80s wedge chassis
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.44, 3.85), bodyMat);
    lower.position.set(0, 0.46, 0);
    root.add(lower);

    // Sloped wedge nose hood
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.28, 1.5), bodyMat);
    nose.position.set(0, 0.64, -1.02);
    nose.rotation.x = 0.17;
    root.add(nose);
    root.userData.crumplePanels = [lower, nose];

    // Cabin / cockpit
    if (skin.style === 'spyder') {
        // Open-top convertible cockpit + sleek windshield frame
        const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.36, 0.16), glassMat);
        windshield.position.set(0, 0.90, -0.45);
        windshield.rotation.x = -0.55;
        root.add(windshield);
        const seats = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.34, 0.95), darkMat);
        seats.position.set(0, 0.78, 0.25);
        root.add(seats);
    } else {
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.44, 1.55), glassMat);
        cabin.position.set(0, 0.88, 0.05);
        root.add(cabin);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.09, 1.0), bodyMat);
        roof.position.set(0, 1.11, 0.12);
        root.add(roof);
    }

    // Rear slatted 80s louvers
    for (let i = 0; i < 4; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.06, 0.16), darkMat);
        slat.position.set(0, 0.88 - i * 0.055, 0.92 + i * 0.22);
        root.add(slat);
    }

    // Side neon accent strips (Testarossa strakes)
    for (const side of [-1, 1]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 3.25), trimMat);
        stripe.position.set(side * 0.94, 0.48, 0.08);
        root.add(stripe);
    }

    // Iconic wide 80s rear spoiler wing
    const wingY = skin.style === 'countach' ? 1.18 : 1.05;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.09, 0.42), bodyMat);
    wing.position.set(0, wingY, 1.66);
    root.add(wing);
    const wingLip = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.05, 0.08), trimMat);
    wingLip.position.set(0, wingY + 0.05, 1.84);
    root.add(wingLip);
    for (const side of [-0.74, 0.74]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.26), darkMat);
        strut.position.set(side, 0.85, 1.66);
        root.add(strut);
    }
    if (skin.style === 'flux') {
        // DeLorean twin glowing rear flux vents
        for (const side of [-0.42, 0.42]) {
            const flux = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.56), trimMat);
            flux.position.set(side, 0.86, 1.68);
            root.add(flux);
        }
    }

    // Full-width 80s glowing LED taillight bar
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 0.08), tailMat);
    tailBar.position.set(0, 0.52, 1.94);
    root.add(tailBar);

    // Pop-up headlights + soft tapered forward glow cones
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });
    const beamMat = sharedMat.headlightBeam;
    for (const side of [-0.62, 0.62]) {
        const light = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.08), headMat);
        light.position.set(side, 0.56, -1.94);
        root.add(light);

        const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 9.5), beamMat);
        beam.rotation.x = -Math.PI / 2;
        beam.position.set(side * 0.85, 0.045, -6.55);
        root.add(beam);
    }

    // Twin exhaust nozzles + animated afterburner flames
    const flameMat = new THREE.MeshBasicMaterial({
        color: skin.trail,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    for (const side of [-0.46, 0.46]) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 8), darkMat);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(side, 0.30, 1.96);
        root.add(pipe);

        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.95, 8), flameMat);
        flame.rotation.x = Math.PI / 2;
        flame.position.set(side, 0.30, 2.48);
        root.add(flame);
        playerFlames.push(flame);
    }

    // 4 rotating wheels with neon rims
    const tireGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.28, 12);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.30, 8);
    rimGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshPhongMaterial({ color: 0x161622, shininess: 20 });
    const wheelCoords = [
        [-0.96, 0.34, -1.18], [0.96, 0.34, -1.18],
        [-0.96, 0.34,  1.18], [0.96, 0.34,  1.18]
    ];
    wheelCoords.forEach(([wx, wy, wz]) => {
        const wg = new THREE.Group();
        wg.position.set(wx, wy, wz);
        wg.add(new THREE.Mesh(tireGeo, tireMat));
        wg.add(new THREE.Mesh(rimGeo, trimMat));
        root.add(wg);
        playerWheels.push(wg);
    });

    // Underglow pool beneath car
    const glowHex = '#' + skin.underglow.toString(16).padStart(6, '0');
    const underglowMat = new THREE.MeshBasicMaterial({
        map: buildUnderglowTexture(glowHex),
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    playerUnderglow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.4), underglowMat);
    playerUnderglow.rotation.x = -Math.PI / 2;
    playerUnderglow.position.set(0, 0.035, 0.1);
    root.add(playerUnderglow);

    // Dual neon tire light trails
    const trailMat = new THREE.MeshBasicMaterial({
        color: skin.trail,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    playerTrailLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 5.5), trailMat);
    playerTrailLeft.rotation.x = -Math.PI / 2;
    playerTrailLeft.position.set(-0.76, 0.04, 4.5);
    root.add(playerTrailLeft);

    playerTrailRight = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 5.5), trailMat);
    playerTrailRight.rotation.x = -Math.PI / 2;
    playerTrailRight.position.set(0.76, 0.04, 4.5);
    root.add(playerTrailRight);

    // Neon Shield energy bubble (shown when shieldActive)
    const shieldGroup = new THREE.Group();
    const shieldWire = new THREE.Mesh(
        new THREE.IcosahedronGeometry(2.35, 1),
        new THREE.MeshBasicMaterial({
            color: 0x00f5d4,
            wireframe: true,
            transparent: true,
            opacity: 0.55,
            blending: THREE.AdditiveBlending
        })
    );
    const shieldShell = new THREE.Mesh(
        new THREE.SphereGeometry(2.26, 18, 12),
        new THREE.MeshBasicMaterial({
            color: 0x00f5d4,
            transparent: true,
            opacity: 0.12,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })
    );
    shieldGroup.add(shieldWire);
    shieldGroup.add(shieldShell);
    shieldGroup.position.set(0, 0.78, 0);
    shieldGroup.scale.set(0.95, 0.62, 1.18);
    shieldGroup.visible = shieldActive;
    root.add(shieldGroup);
    playerShieldMesh = shieldGroup;

    // Coin Magnet neon aura ring (shown when magnetTimer > 0)
    playerMagnetRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.2, 0.07, 8, 32),
        new THREE.MeshBasicMaterial({
            color: 0xff2a85,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending
        })
    );
    playerMagnetRing.rotation.x = Math.PI / 2;
    playerMagnetRing.position.set(0, 0.24, 0);
    playerMagnetRing.visible = magnetTimer > 0;
    root.add(playerMagnetRing);

    root.position.set(player.x, 0, PLAYER_Z);
    scene.add(root);
    playerCarGroup = root;
}

function createEnemyMesh(type, colorHex) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshPhongMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.16,
        shininess: 90
    });

    if (type === 'van') {
        const body = new THREE.Mesh(sharedGeo.vanBody, bodyMat);
        body.position.set(0, 0.92, 0);
        group.add(body);
        const stripe = new THREE.Mesh(sharedGeo.vanStripe, sharedMat.neonGold);
        stripe.position.set(0, 0.74, 0);
        group.add(stripe);
        const windshield = new THREE.Mesh(sharedGeo.vanGlass, sharedMat.enemyGlass);
        windshield.position.set(0, 1.18, 0.05);
        group.add(windshield);
        const tail = new THREE.Mesh(sharedGeo.enemyTail, sharedMat.tailGlow);
        tail.position.set(0, 0.56, 2.02);
        group.add(tail);
        for (const side of [-0.62, 0.62]) {
            const head = new THREE.Mesh(sharedGeo.enemyHead, sharedMat.enemyHead);
            head.position.set(side, 0.78, -2.02);
            group.add(head);
        }
    } else {
        const lower = new THREE.Mesh(sharedGeo.enemyBody, bodyMat);
        lower.position.set(0, 0.48, 0);
        group.add(lower);
        const cabin = new THREE.Mesh(sharedGeo.enemyCabin, sharedMat.enemyGlass);
        cabin.position.set(0, 0.92, 0.06);
        group.add(cabin);
        const tail = new THREE.Mesh(sharedGeo.enemyTail, type === 'swapper' ? sharedMat.neonGold : sharedMat.tailGlow);
        tail.position.set(0, 0.54, 1.84);
        group.add(tail);
        for (const side of [-0.58, 0.58]) {
            const head = new THREE.Mesh(sharedGeo.enemyHead, sharedMat.enemyHead);
            head.position.set(side, 0.5, -1.84);
            group.add(head);
        }
        if (type === 'swapper') {
            // Telegraphing side turn-signal pods + floating warning arrow sprite
            const leftBlinker = new THREE.Mesh(sharedGeo.blinker, sharedMat.blinkerMat.clone());
            leftBlinker.position.set(-0.95, 0.58, 1.55);
            leftBlinker.visible = false;
            group.add(leftBlinker);

            const rightBlinker = new THREE.Mesh(sharedGeo.blinker, sharedMat.blinkerMat.clone());
            rightBlinker.position.set(0.95, 0.58, 1.55);
            rightBlinker.visible = false;
            group.add(rightBlinker);

            const warnSprite = new THREE.Sprite(new THREE.SpriteMaterial({
                map: spriteTextures.warnLeft,
                transparent: true,
                depthWrite: false
            }));
            warnSprite.position.set(0, 2.35, 0);
            warnSprite.scale.set(1.5, 1.5, 1);
            warnSprite.visible = false;
            group.add(warnSprite);

            group.userData = { leftBlinker, rightBlinker, warnSprite };
        }
    }

    // Simple dark tires
    const wheelOffsets = [[-0.92, 0.30, -1.12], [0.92, 0.30, -1.12], [-0.92, 0.30, 1.12], [0.92, 0.30, 1.12]];
    wheelOffsets.forEach(([wx, wy, wz]) => {
        const w = new THREE.Mesh(sharedGeo.enemyWheel, sharedMat.tireDark);
        w.position.set(wx, wy, wz);
        group.add(w);
    });

    return group;
}

function createCoinMesh() {
    const group = new THREE.Group();
    const disc = new THREE.Mesh(sharedGeo.coinDisc, sharedMat.coinGold);
    const rim = new THREE.Mesh(sharedGeo.coinRim, sharedMat.neonGold);
    group.add(disc);
    group.add(rim);
    return group;
}

function createPowerUpMesh(type) {
    const group = new THREE.Group();
    const palette = {
        speed:  { color: 0xffd166, tex: spriteTextures.puSpeed },
        slow:   { color: 0x38bdf8, tex: spriteTextures.puSlow },
        shield: { color: 0x00f5d4, tex: spriteTextures.puShield },
        magnet: { color: 0xff2a85, tex: spriteTextures.puMagnet }
    }[type];

    const core = new THREE.Mesh(
        sharedGeo.puCore,
        new THREE.MeshPhongMaterial({
            color: palette.color,
            emissive: palette.color,
            emissiveIntensity: 0.65,
            shininess: 120
        })
    );
    const ring = new THREE.Mesh(
        sharedGeo.puRing,
        new THREE.MeshBasicMaterial({ color: palette.color, transparent: true, opacity: 0.85 })
    );
    const badge = new THREE.Sprite(new THREE.SpriteMaterial({
        map: palette.tex,
        transparent: true,
        depthWrite: false
    }));
    badge.position.set(0, 1.35, 0);
    badge.scale.set(1.35, 1.35, 1);

    group.add(core);
    group.add(ring);
    group.add(badge);
    group.userData = { core, ring };
    return group;
}

function init3D() {
    if (typeof window.THREE === 'undefined') {
        initFallback2D();
        return;
    }
    try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !neonLowFx, powerPreference: 'high-performance' });
    } catch (_) {
        initFallback2D();
        return;
    }

    useWebGL = true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getPixelCap()));

    scene = new THREE.Scene();
    scene.background = new THREE.Color(MIAMI_ZONES[0].bg);
    scene.fog = new THREE.FogExp2(MIAMI_ZONES[0].fog, 0.0085);

    camera = new THREE.PerspectiveCamera(64, 16 / 9, 0.2, 260);
    camera.position.set(0, 3.3, 10.6);

    // Rich 80s Sunset & Miami Neon Lighting
    const hemi = new THREE.HemisphereLight(0xff8fab, 0x1e1142, 1.05);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xffb703, 1.25);
    sunLight.position.set(0, 22, -65);
    scene.add(sunLight);

    const cyanRim = new THREE.DirectionalLight(0x00f5d4, 0.72);
    cyanRim.position.set(-14, 10, 12);
    scene.add(cyanRim);

    const pinkRim = new THREE.DirectionalLight(0xff2a85, 0.65);
    pinkRim.position.set(14, 8, 12);
    scene.add(pinkRim);

    // Shared geometries & materials
    sharedGeo.palmSeg = new THREE.CylinderGeometry(0.18, 0.24, 1.72, 7);
    sharedGeo.palmCrown = new THREE.SphereGeometry(0.32, 7, 6);
    sharedGeo.palmLeaf1 = new THREE.BoxGeometry(1.75, 0.08, 0.68);
    sharedGeo.palmLeaf2 = new THREE.BoxGeometry(1.65, 0.06, 0.54);
    sharedGeo.palmLeaf3 = new THREE.BoxGeometry(1.35, 0.04, 0.34);
    const archSpan = ROAD_WIDTH + 1.8;
    sharedGeo.archPost = new THREE.BoxGeometry(0.45, 7.6, 0.45);
    sharedGeo.archBeam = new THREE.BoxGeometry(archSpan, 0.55, 0.52);
    sharedGeo.archPostStrip = new THREE.BoxGeometry(0.14, 7.2, 0.12);
    sharedGeo.archBeamStrip = new THREE.BoxGeometry(archSpan - 0.8, 0.16, 0.14);
    sharedGeo.pylon = new THREE.BoxGeometry(0.16, 1.15, 0.16);
    sharedGeo.enemyBody = new THREE.BoxGeometry(1.78, 0.52, 3.6);
    sharedGeo.enemyCabin = new THREE.BoxGeometry(1.42, 0.46, 1.7);
    sharedGeo.enemyTail = new THREE.BoxGeometry(1.62, 0.18, 0.08);
    sharedGeo.vanBody = new THREE.BoxGeometry(1.88, 1.24, 3.96);
    sharedGeo.vanStripe = new THREE.BoxGeometry(1.92, 0.14, 3.8);
    sharedGeo.vanGlass = new THREE.BoxGeometry(1.78, 0.42, 1.4);
    sharedGeo.enemyWheel = new THREE.CylinderGeometry(0.30, 0.30, 0.24, 10);
    sharedGeo.enemyWheel.rotateZ(Math.PI / 2);
    sharedGeo.blinker = new THREE.SphereGeometry(0.16, 8, 8);
    sharedGeo.enemyHead = new THREE.BoxGeometry(0.28, 0.1, 0.08);
    sharedGeo.coinDisc = new THREE.CylinderGeometry(0.55, 0.55, 0.14, 16);
    sharedGeo.coinDisc.rotateX(Math.PI / 2);
    sharedGeo.coinRim = new THREE.TorusGeometry(0.56, 0.07, 8, 18);
    sharedGeo.puCore = new THREE.OctahedronGeometry(0.58, 0);
    sharedGeo.puRing = new THREE.TorusGeometry(0.82, 0.06, 8, 20);
    sharedGeo.spark = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    sharedGeo.speedPad = new THREE.PlaneGeometry(2.4, 5.2);
    sharedGeo.oilSlick = new THREE.PlaneGeometry(2.5, 3.4);
    sharedGeo.speedline = new THREE.BoxGeometry(0.05, 0.05, 5.5);

    sharedMat.palmTrunk = new THREE.MeshPhongMaterial({ color: 0x261233, emissive: 0x160624, shininess: 10 });
    sharedMat.palmFrond = new THREE.MeshPhongMaterial({ color: 0x102838, emissive: 0x1f0a3a, specular: 0xff2a85, shininess: 32 });
    sharedMat.archSteel = new THREE.MeshPhongMaterial({ color: 0x170c2e, shininess: 40 });
    sharedMat.neonCyan = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    sharedMat.neonPink = new THREE.MeshBasicMaterial({ color: 0xff2a85 });
    sharedMat.neonGold = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    sharedMat.mountainFill = new THREE.MeshBasicMaterial({ color: 0x14062b, fog: false });
    sharedMat.mountainWirePink = new THREE.LineBasicMaterial({ color: 0xff2a85, fog: false });
    sharedMat.mountainWireCyan = new THREE.LineBasicMaterial({ color: 0x00f5d4, fog: false });
    sharedMat.enemyGlass = new THREE.MeshPhongMaterial({ color: 0x0b0a1c, emissive: 0x1e1b4b, emissiveIntensity: 0.35, shininess: 100 });
    sharedMat.tailRed = new THREE.MeshBasicMaterial({ color: 0xff1e42 });
    sharedMat.tireDark = new THREE.MeshBasicMaterial({ color: 0x14141f });
    sharedMat.blinkerMat = new THREE.MeshBasicMaterial({ color: 0xffb703 });
    sharedMat.enemyHead = new THREE.MeshBasicMaterial({ color: 0xfff4c8 });
    sharedMat.tailGlow = new THREE.MeshBasicMaterial({ color: 0xff4d6d });
    sharedMat.coinGold = new THREE.MeshPhongMaterial({ color: 0xffd166, emissive: 0xff9e00, emissiveIntensity: 0.55, shininess: 130 });
    sharedMat.headlightBeam = new THREE.MeshBasicMaterial({
        map: buildHeadlightBeamTexture(),
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    sharedMat.speedPad = new THREE.MeshBasicMaterial({
        map: buildSpeedPadTexture(),
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    sharedMat.oilSlick = new THREE.MeshBasicMaterial({
        map: buildOilSlickTexture(),
        transparent: true,
        opacity: 0.9,
        depthWrite: false
    });

    spriteTextures.puSpeed  = buildBadgeTexture('⚡', '#ffd166', 'rgba(30, 14, 0, 0.85)');
    spriteTextures.puSlow   = buildBadgeTexture('🐢', '#38bdf8', 'rgba(5, 22, 42, 0.85)');
    spriteTextures.puShield = buildBadgeTexture('🛡️', '#00f5d4', 'rgba(4, 34, 34, 0.85)');
    spriteTextures.puMagnet = buildBadgeTexture('🧲', '#ff2a85', 'rgba(40, 6, 30, 0.85)');
    spriteTextures.warnLeft  = buildBadgeTexture('◀', '#ffd166', 'rgba(45, 18, 0, 0.9)');
    spriteTextures.warnRight = buildBadgeTexture('▶', '#ffd166', 'rgba(45, 18, 0, 0.9)');

    // 1. Twilight Synthwave Sky Backdrop Plane
    const skyTex = buildSkyTexture();
    const skyPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(420, 170),
        new THREE.MeshBasicMaterial({ map: skyTex, fog: false, depthWrite: false })
    );
    skyPlane.position.set(0, 52, -205);
    scene.add(skyPlane);

    // 2. Giant Striped Synthwave Sun + Warm Glow Halo
    const sunHaloTex = buildSunHaloTexture();
    sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: sunHaloTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        fog: false,
        depthWrite: false
    }));
    sunHalo.scale.set(92, 92, 1);
    sunHalo.position.set(0, MIAMI_ZONES[0].sunY, -192);
    scene.add(sunHalo);

    const sunTex = buildSunTexture();
    sunMesh = new THREE.Mesh(
        new THREE.CircleGeometry(23.5, 48),
        new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, fog: false, depthWrite: false })
    );
    sunMesh.position.set(0, MIAMI_ZONES[0].sunY, -188);
    scene.add(sunMesh);

    // 3. OutRun Wireframe Mountains + Miami Art Deco Skyline
    scene.add(createWireframeMountainRange(-1));
    scene.add(createWireframeMountainRange(1));
    skylineGroup = createMiamiSkyline();
    scene.add(skylineGroup);

    // 4. Flanking Synthwave Perspective Grid (Left) + Shimmering Biscayne Bay Ocean (Right)
    gridTex = buildSynthGridTexture();
    const leftGrid = new THREE.Mesh(
        new THREE.PlaneGeometry(180, 260),
        new THREE.MeshBasicMaterial({ map: gridTex })
    );
    leftGrid.rotation.x = -Math.PI / 2;
    leftGrid.position.set(-95.5, -0.35, -90);
    scene.add(leftGrid);

    waterTex = buildWaterTexture();
    const rightBay = new THREE.Mesh(
        new THREE.PlaneGeometry(180, 260),
        new THREE.MeshBasicMaterial({ map: waterTex })
    );
    rightBay.rotation.x = -Math.PI / 2;
    rightBay.position.set(95.5, -0.35, -90);
    scene.add(rightBay);

    // Overlay thin cyan grid shimmer on right bay too for cohesive synthwave horizon
    const rightGridOverlay = new THREE.Mesh(
        new THREE.PlaneGeometry(180, 260),
        new THREE.MeshBasicMaterial({ map: gridTex, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending })
    );
    rightGridOverlay.rotation.x = -Math.PI / 2;
    rightGridOverlay.position.set(95.5, -0.31, -90);
    scene.add(rightGridOverlay);

    // 5. 5-Lane Reflective Wet Asphalt Causeway + Neon Guardrails
    roadTex = buildRoadTexture();
    const roadMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(ROAD_WIDTH, 240),
        new THREE.MeshPhongMaterial({ map: roadTex, specular: 0x3b1c5a, shininess: 35 })
    );
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0, -90);
    scene.add(roadMesh);

    // Raised curb borders & continuous neon guardrail tubes
    const curbGeo = new THREE.BoxGeometry(0.45, 0.36, 240);
    const railGeo = new THREE.BoxGeometry(0.14, 0.14, 240);
    for (const side of [-1, 1]) {
        const curb = new THREE.Mesh(curbGeo, sharedMat.archSteel);
        curb.position.set(side * (ROAD_WIDTH / 2 + 0.28), 0.18, -90);
        scene.add(curb);

        const rail = new THREE.Mesh(railGeo, side < 0 ? sharedMat.neonCyan : sharedMat.neonPink);
        rail.position.set(side * (ROAD_WIDTH / 2 + 0.28), 0.72, -90);
        scene.add(rail);
    }

    // 6. Pooled Roadside Neon Light Pylons
    pylonPool = [];
    for (let i = 0; i < 24; i++) {
        const z = 14 - i * 8.2;
        for (const side of [-1, 1]) {
            const p = new THREE.Mesh(sharedGeo.pylon, (i % 2 === 0) ? sharedMat.neonCyan : sharedMat.neonPink);
            p.position.set(side * (ROAD_WIDTH / 2 + 0.28), 0.56, z);
            scene.add(p);
            pylonPool.push(p);
        }
    }

    // 7. Pooled 3D Miami Palm Trees lining both sides of the causeway
    palmPool = [];
    for (let i = 0; i < 16; i++) {
        const z = 12 - i * 12.2;
        for (const side of [-1, 1]) {
            const palm = createPalmTreeMesh();
            const scale = 0.88 + ((i * 7 + (side > 0 ? 3 : 0)) % 5) * 0.08;
            palm.scale.set(side * scale, scale, scale);
            palm.position.set(side * (ROAD_WIDTH / 2 + 2.3 + (i % 2) * 1.1), -0.15, z - (side > 0 ? 5.5 : 0));
            palm.rotation.y = (i * 0.9) % (Math.PI * 2);
            scene.add(palm);
            palmPool.push(palm);
        }
    }

    // 8. Pooled Overhead Neon Highway Arches
    archPool = [];
    for (let i = 0; i < 5; i++) {
        const arch = createHighwayArchMesh(i);
        arch.position.set(0, 0, -18 - i * 38);
        scene.add(arch);
        archPool.push(arch);
    }

    // 9. Peripheral Speedlines (visible during fast driving & Turbo)
    speedlinePool = [];
    const slMatCyan = new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.45 });
    const slMatPink = new THREE.MeshBasicMaterial({ color: 0xff2a85, transparent: true, opacity: 0.45 });
    for (let i = 0; i < 28; i++) {
        const sl = new THREE.Mesh(sharedGeo.speedline, i % 2 === 0 ? slMatCyan : slMatPink);
        const side = i % 2 === 0 ? -1 : 1;
        sl.position.set(side * (6.2 + Math.random() * 8), 1.0 + Math.random() * 6.5, -Math.random() * 110);
        sl.visible = false;
        scene.add(sl);
        speedlinePool.push(sl);
    }

    // 10. Player Supercar
    buildPlayerCar(getEquippedSkin());

    handleResize();
}

function initFallback2D() {
    useWebGL = false;
    fallbackCtx = canvas.getContext('2d');
    handleResize();
}

let lastViewportW = 0;
let lastViewportH = 0;
function handleResize() {
    const frame = document.querySelector('.TEMPLATE-4weird-game-frame') || document.body;
    const w = Math.max(240, Math.floor(frame.clientWidth || window.innerWidth || 800));
    const h = Math.max(240, Math.floor(frame.clientHeight || window.innerHeight || 600));
    if (w === lastViewportW && h === lastViewportH) return;
    lastViewportW = w;
    lastViewportH = h;
    if (useWebGL && renderer && camera) {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getPixelCap()));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    } else if (fallbackCtx) {
        canvas.width = w;
        canvas.height = h;
    }
}

// ===== Floating Callouts & Screen Flash =====
function showCallout(text, color = '#00f5d4') {
    if (!calloutStackEl) return;
    const item = document.createElement('div');
    item.className = 'callout-item';
    item.style.color = color;
    item.textContent = text;
    calloutStackEl.appendChild(item);
    while (calloutStackEl.children.length > 3) {
        calloutStackEl.removeChild(calloutStackEl.firstChild);
    }
    window.setTimeout(() => {
        if (item.parentNode) item.parentNode.removeChild(item);
    }, 1060);
}

let flashTimeout = null;
function triggerFlash(kind) {
    if (!flashEl) return;
    flashEl.className = 'damage-flash ' + kind;
    if (flashTimeout) clearTimeout(flashTimeout);
    flashTimeout = window.setTimeout(() => {
        flashEl.className = 'damage-flash';
    }, 240);
}

// ===== Particle Bursts =====
function removeBurstParticle(particle) {
    if (!particle.mesh) return;
    scene.remove(particle.mesh);
    if (--particle.batch.remaining === 0) particle.batch.material.dispose();
}

function spawnBurst(x, y, z, colorHex, count = 12, spread = 0.25) {
    if (count <= 0) return;
    const batch = useWebGL ? {
        material: new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 }),
        remaining: count
    } : null;
    const color = '#' + colorHex.toString(16).padStart(6, '0');

    for (let i = 0; i < count; i++) {
        if (burstParticles.length >= 90) removeBurstParticle(burstParticles.shift());
        const mesh = batch ? new THREE.Mesh(sharedGeo.spark, batch.material) : null;
        if (mesh) {
            mesh.position.set(x, y, z);
            scene.add(mesh);
        }
        burstParticles.push({
            mesh, batch, color, x, y, z,
            vx: (Math.random() - 0.5) * spread * 2,
            vy: Math.random() * spread * 1.4 + 0.04,
            vz: (Math.random() - 0.5) * spread * 2,
            life: 24 + Math.floor(Math.random() * 14),
            maxLife: 38
        });
    }
}

// ===== HUD Sync (only writes DOM when values change) =====
const hudCache = { dist: '', speed: '', zone: '', coins: '', best: '', combo: '' };
function updateHudDOM() {
    const dStr = Math.floor(distance) + 'm';
    if (hudCache.dist !== dStr && hudDistEl) {
        hudCache.dist = dStr;
        hudDistEl.textContent = dStr;
    }

    const effSpeed = getEffectiveSpeed();
    const mph = Math.round(78 + effSpeed * 18.5);
    if (mph > topMph) topMph = mph;
    const sStr = String(mph);
    if (hudCache.speed !== sStr && hudSpeedEl) {
        hudCache.speed = sStr;
        hudSpeedEl.innerHTML = `${mph} <small>MPH</small>`;
    }

    const zName = MIAMI_ZONES[currentZoneIdx].name;
    if (hudCache.zone !== zName && hudZoneEl) {
        hudCache.zone = zName;
        hudZoneEl.textContent = zName;
    }

    const cStr = String(coins);
    if (hudCache.coins !== cStr && hudCoinsEl) {
        hudCache.coins = cStr;
        hudCoinsEl.textContent = cStr;
    }

    const bestVal = Math.max(highScore, Math.floor(distance));
    const bStr = bestVal + 'm';
    if (hudCache.best !== bStr && hudBestEl) {
        hudCache.best = bStr;
        hudBestEl.textContent = bStr;
    }

    // Combo badge
    if (hudComboWrap) {
        if (combo > 1 && comboTimer > 0) {
            hudComboWrap.classList.remove('hidden');
            const cm = 'x' + combo;
            if (hudCache.combo !== cm) {
                hudCache.combo = cm;
                hudComboMult.textContent = cm;
            }
            hudComboFill.style.width = Math.max(0, Math.min(100, (comboTimer / 4.2) * 100)).toFixed(1) + '%';
        } else {
            hudComboWrap.classList.add('hidden');
        }
    }

    // Active Buff Bars
    if (buffShieldEl) {
        buffShieldEl.classList.toggle('hidden', !shieldActive);
        if (shieldActive) buffShieldFill.style.width = '100%';
    }
    if (buffMagnetEl) {
        buffMagnetEl.classList.toggle('hidden', magnetTimer <= 0);
        if (magnetTimer > 0) buffMagnetFill.style.width = Math.min(100, (magnetTimer / magnetMaxTime) * 100).toFixed(1) + '%';
    }
    if (buffTurboEl) {
        buffTurboEl.classList.toggle('hidden', turboTimer <= 0);
        if (turboTimer > 0) buffTurboFill.style.width = Math.min(100, (turboTimer / turboMaxTime) * 100).toFixed(1) + '%';
    }
    if (buffNitroEl && buffNitroFill) {
        const ready = nitroCharge >= 0.45 && nitroTimer <= 0;
        if (gameState === 'playing' && ready && !nitroWasReady) {
            playSfx('nitroReady');
            showCallout('NITRO READY!', '#ffb347');
        }
        nitroWasReady = ready;
        const label = nitroTimer > 0 ? '🔥 NITRO ACTIVE' : ready ? '🔥 NITRO READY' : '🔥 NITRO · SHIFT';
        if (buffNitroLabel && buffNitroLabel.textContent !== label) buffNitroLabel.textContent = label;
        if (touchNitroBtn) {
            const disabled = String(!ready);
            if (touchNitroBtn.getAttribute('aria-disabled') !== disabled) {
                touchNitroBtn.classList.toggle('ready', ready);
                touchNitroBtn.setAttribute('aria-disabled', disabled);
            }
        }
        const nitroPct = nitroTimer > 0
            ? Math.min(100, (nitroTimer / nitroMaxTime) * 100)
            : Math.min(100, nitroCharge * 100);
        buffNitroEl.classList.toggle('ready', ready);
        buffNitroEl.classList.toggle('active', nitroTimer > 0);
        buffNitroFill.style.width = nitroPct.toFixed(1) + '%';
    }
    if (buffSlowEl) {
        buffSlowEl.classList.toggle('hidden', slowTimer <= 0);
        if (slowTimer > 0) buffSlowFill.style.width = Math.min(100, (slowTimer / slowMaxTime) * 100).toFixed(1) + '%';
    }
}

function refreshOverlayStats() {
    const bestText = highScore + 'm';
    const bankText = '🪙 ' + garageState.bank;
    const skin = getEquippedSkin();
    const elStartBest = document.getElementById('start-best-score');
    const elStartBank = document.getElementById('start-coin-bank');
    const elStartCar = document.getElementById('start-active-car');
    const elOverBank = document.getElementById('gameover-coin-bank');
    const elGarageBank = document.getElementById('garage-coin-bank');
    if (elStartBest) elStartBest.textContent = bestText;
    if (elStartBank) elStartBank.textContent = bankText;
    if (elStartCar) elStartCar.textContent = skin.name;
    if (elOverBank) elOverBank.textContent = bankText;
    if (elGarageBank) elGarageBank.textContent = bankText;
    if (highScoreShim) highScoreShim.textContent = bestText;
}

// ===== Miami Coin Garage UI =====
function renderGarage() {
    refreshOverlayStats();
    const carsGrid = document.getElementById('garage-cars-grid');
    const perksGrid = document.getElementById('garage-perks-grid');
    if (!carsGrid || !perksGrid) return;

    carsGrid.innerHTML = '';
    CAR_SKINS.forEach(car => {
        const owned = garageState.ownedCars.includes(car.id);
        const equipped = garageState.equippedCar === car.id;
        const canAfford = garageState.bank >= car.cost;

        const card = document.createElement('div');
        card.className = 'garage-item' + (equipped ? ' equipped' : '');
        card.innerHTML = `
            <div class="garage-swatch-row">
                <h3>${car.name}</h3>
                <span class="car-swatch" style="background:${car.swatch}"></span>
            </div>
            <p>${car.tagline}</p>
            <p class="garage-stats">${car.statLine || ''}</p>
        `;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'garage-action-btn' + (equipped ? ' active' : owned ? ' owned' : '');
        if (equipped) {
            btn.textContent = '★ EQUIPPED';
        } else if (owned) {
            btn.textContent = 'SELECT RIDE';
        } else {
            btn.textContent = `🪙 UNLOCK (${car.cost})`;
            btn.disabled = !canAfford;
        }
        btn.addEventListener('click', () => {
            if (owned) {
                garageState.equippedCar = car.id;
                saveGarage();
                playSfx('steer');
                if (useWebGL) buildPlayerCar(getEquippedSkin());
                renderGarage();
            } else if (garageState.bank >= car.cost) {
                garageState.bank -= car.cost;
                garageState.ownedCars.push(car.id);
                garageState.equippedCar = car.id;
                saveGarage();
                playSfx('buy');
                if (useWebGL) buildPlayerCar(getEquippedSkin());
                renderGarage();
            }
        });
        card.appendChild(btn);
        carsGrid.appendChild(card);
    });

    perksGrid.innerHTML = '';
    GARAGE_PERKS.forEach(perk => {
        const owned = !!garageState.perks[perk.id];
        const canAfford = garageState.bank >= perk.cost;
        const card = document.createElement('div');
        card.className = 'garage-item' + (owned ? ' equipped' : '');
        card.innerHTML = `<h3>${perk.name}</h3><p>${perk.desc}</p>`;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'garage-action-btn' + (owned ? ' active' : '');
        if (owned) {
            btn.textContent = '✓ INSTALLED';
            btn.disabled = true;
        } else {
            btn.textContent = `🪙 INSTALL (${perk.cost})`;
            btn.disabled = !canAfford;
            btn.addEventListener('click', () => {
                if (garageState.bank >= perk.cost) {
                    garageState.bank -= perk.cost;
                    garageState.perks[perk.id] = true;
                    saveGarage();
                    playSfx('buy');
                    renderGarage();
                }
            });
        }
        card.appendChild(btn);
        perksGrid.appendChild(card);
    });
}

function openGarage(returnTo) {
    if (gameState !== returnTo) return;
    releaseControls();
    garageReturnTo = returnTo;
    startScreenEl.classList.add('hidden');
    gameOverScreenEl.classList.add('hidden');
    garageScreenEl.classList.remove('hidden');
    syncDrivingControls();
    renderGarage();
}
function closeGarage() {
    garageScreenEl.classList.add('hidden');
    refreshOverlayStats();
    if (garageReturnTo === 'gameOver') gameOverScreenEl.classList.remove('hidden');
    else startScreenEl.classList.remove('hidden');
    syncDrivingControls();
}

// ===== Speed & Steering Helpers =====
function getEquippedHandling() {
    const skin = getEquippedSkin();
    return {
        steerLerp: skin.steerLerp || 0.22,
        speedCap: skin.speedCap || 8.4,
        shieldInvuln: skin.shieldInvuln || 1.35,
        magnetBonus: skin.magnetBonus || 0
    };
}

function getEffectiveSpeed() {
    const extMult = (typeof window.speedMultiplier === 'number' && window.speedMultiplier > 0) ? window.speedMultiplier : 1;
    const handling = getEquippedHandling();
    let s = Math.max(2.0, Math.min(handling.speedCap + 1.1, speed + manualSpeedOffset));
    if (turboTimer > 0) s *= 1.38;
    if (nitroTimer > 0) s *= 1.32;
    if (slowTimer > 0) s *= 0.64;
    if (oilWobbleTimer > 0) s *= 0.78;
    return s * extMult;
}

function trySpendNitro() {
    if (!canDrive() || nitroTimer > 0 || nitroCharge < 0.45) return false;
    nitroTimer = nitroMaxTime * Math.min(1, nitroCharge);
    nitroCharge = 0;
    triggerFlash('boost');
    playSfx('speedpad');
    showCallout('🔥 NITRO BURST', '#ff9e00');
    return true;
}

function steerLane(dir) {
    if (!canDrive()) return;
    if (dir < 0 && player.lane > 0) {
        player.lane--;
    } else if (dir > 0 && player.lane < laneCount - 1) {
        player.lane++;
    } else {
        return;
    }
    player.targetX = laneToWorldX(player.lane);
    playSfx('steer');
}

function cycleCamera() {
    cameraMode = (cameraMode + 1) % CAMERA_MODES.length;
    const label = CAMERA_MODES[cameraMode];
    if (pauseCamBtn) pauseCamBtn.textContent = '🎥 Cam: ' + label;
    if (gameState === 'playing') showCallout('CAM: ' + label.toUpperCase(), '#00f5d4');
}

// ===== Input Handling (Keyboard + Touch + Mobile Pedals + Gyro Tilt with Calibration) =====
const keys = {};
let raceTouchSX = 0;
let steeringTouch = null;
let steeringDragged = false;
let tiltEnabled = false;
let tiltZeroGamma = 0;
let latestGamma = 0;
let gasHeld = false;
let brakeHeld = false;
let hostPaused = false;
const controlsFrame = canvas.closest('.TEMPLATE-4weird-game-frame');

function canDrive() {
    return gameState === 'playing' && !hostPaused && garageScreenEl.classList.contains('hidden');
}

function syncDrivingControls() {
    if (controlsFrame) controlsFrame.classList.toggle('neon-driving', canDrive());
}

function releaseControls() {
    Object.keys(keys).forEach(key => { keys[key] = false; });
    gasHeld = false;
    brakeHeld = false;
    steeringTouch = null;
    steeringDragged = false;
}

document.addEventListener('keydown', (e) => {
    if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
    // Let focused buttons retain their native Space activation.
    if (e.code === 'Space' && e.target?.closest?.('button, a[href]')) return;
    if (e.repeat && ['Space', 'KeyP', 'Escape', 'KeyM', 'KeyC'].includes(e.code)) return;
    if (canDrive() && !e.repeat) keys[e.code] = true;

    if (e.code === 'Space') {
        if (!garageScreenEl.classList.contains('hidden')) {
            closeGarage();
        } else if (gameState === 'start') {
            startGame();
        } else if (gameState === 'gameOver') {
            restartGame();
        }
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
        if (!garageScreenEl.classList.contains('hidden')) closeGarage();
        else if (gameState === 'playing') pauseGame();
        else if (gameState === 'paused') resumeGame();
    }
    if (e.code === 'KeyM') toggleSynthMute();
    if (e.code === 'KeyC') cycleCamera();

    if (canDrive()) {
        if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyN') && !e.repeat) trySpendNitro();
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') steerLane(-1);
        if (e.code === 'ArrowRight' || e.code === 'KeyD') steerLane(1);
        if (!e.repeat && (e.code === 'ArrowUp' || e.code === 'KeyW')) manualSpeedOffset = Math.min(manualSpeedOffset + 0.5, 3.0);
        if (!e.repeat && (e.code === 'ArrowDown' || e.code === 'KeyS')) manualSpeedOffset = Math.max(manualSpeedOffset - 0.5, -2.0);
    }

    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ShiftLeft', 'ShiftRight', 'KeyN'].includes(e.code)) e.preventDefault();
});

document.addEventListener('keyup', (e) => { keys[e.code] = false; });

canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (hostPaused || !garageScreenEl.classList.contains('hidden')) return;
    if (gameState === 'start') { startGame(); return; }
    if (gameState === 'gameOver') { restartGame(); return; }
    if (!canDrive() || steeringTouch !== null) return;
    initAudio();
    const touch = e.changedTouches[0];
    steeringTouch = touch.identifier;
    steeringDragged = false;
    const rect = canvas.getBoundingClientRect();
    raceTouchSX = touch.clientX - rect.left;
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (!canDrive()) return;
    const touch = Array.from(e.changedTouches).find(contact => contact.identifier === steeringTouch);
    if (!touch) return;
    const rect = canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const dx = x - raceTouchSX;
    const laneCss = rect.width / laneCount;
    if (Math.abs(dx) > laneCss * 0.35) {
        steeringDragged = true;
        steerLane(dx > 0 ? 1 : -1);
        raceTouchSX = x;
    }
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    const touch = Array.from(e.changedTouches).find(contact => contact.identifier === steeringTouch);
    if (!touch) return;
    steeringTouch = null;
    if (!canDrive() || steeringDragged) return;
    const rect = canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    if (Math.abs(x - raceTouchSX) < 12) steerLane(x < rect.width / 2 ? -1 : 1);
}, { passive: false });

canvas.addEventListener('touchcancel', (e) => {
    if (Array.from(e.changedTouches).some(contact => contact.identifier === steeringTouch)) {
        steeringTouch = null;
    }
});

// Mobile buttons & Gyro Tilt with Calibration
(function installTouchControls() {
    const frame = document.querySelector('.TEMPLATE-4weird-game-frame');
    if (!frame) return;
    frame.addEventListener('touchmove', (ev) => { if (gameState === 'playing') ev.preventDefault(); }, { passive: false });

    const wrap = document.createElement('div');
    wrap.className = 'neon-racer-btns';

    const steer = document.createElement('div');
    steer.className = 'steer';
    const bl = document.createElement('button'); bl.type = 'button'; bl.textContent = '◀'; bl.setAttribute('aria-label', 'Steer left');
    const br = document.createElement('button'); br.type = 'button'; br.textContent = '▶'; br.setAttribute('aria-label', 'Steer right');

    const pedals = document.createElement('div');
    pedals.className = 'pedals';
    const brake = document.createElement('button'); brake.type = 'button'; brake.textContent = '▼'; brake.className = 'brake'; brake.setAttribute('aria-label', 'Brake');
    const gas = document.createElement('button'); gas.type = 'button'; gas.textContent = '▲ GAS'; gas.className = 'gas'; gas.setAttribute('aria-label', 'Accelerate');
    const nitroBtn = document.createElement('button'); nitroBtn.type = 'button'; nitroBtn.textContent = 'NITRO'; nitroBtn.className = 'nitro'; nitroBtn.setAttribute('aria-label', 'Spend nitro');
    touchNitroBtn = nitroBtn;
    nitroBtn.setAttribute('aria-disabled', 'true');

    const tapSteer = (btn, dir) => {
        btn.addEventListener('touchstart', (ev) => {
            ev.preventDefault(); ev.stopPropagation();
            if (!canDrive()) return;
            initAudio();
            steerLane(dir);
        }, { passive: false });
        btn.addEventListener('mousedown', (ev) => { ev.stopPropagation(); steerLane(dir); });
    };
    tapSteer(bl, -1);
    tapSteer(br, 1);

    const hold = (btn, set) => {
        btn.addEventListener('touchstart', (ev) => { ev.preventDefault(); ev.stopPropagation(); if (canDrive()) { initAudio(); set(true); } }, { passive: false });
        const off = (ev) => { ev.preventDefault(); set(false); };
        btn.addEventListener('touchend', off, { passive: false });
        btn.addEventListener('touchcancel', off, { passive: false });
        btn.addEventListener('mousedown', () => { if (canDrive()) set(true); });
        btn.addEventListener('mouseup', () => set(false));
        btn.addEventListener('mouseleave', () => set(false));
    };
    hold(gas, (v) => { gasHeld = v; });
    hold(brake, (v) => { brakeHeld = v; });
    nitroBtn.addEventListener('touchstart', (ev) => {
        ev.preventDefault(); ev.stopPropagation();
        if (!canDrive()) return;
        initAudio();
        trySpendNitro();
    }, { passive: false });
    nitroBtn.addEventListener('mousedown', (ev) => { ev.stopPropagation(); trySpendNitro(); });
    // Keyboard and assistive-technology activation generates a click without a pointer.
    nitroBtn.addEventListener('click', (ev) => { if (ev.detail === 0) trySpendNitro(); });

    steer.appendChild(bl);
    steer.appendChild(br);
    pedals.appendChild(brake);
    pedals.appendChild(nitroBtn);
    pedals.appendChild(gas);
    wrap.appendChild(steer);
    wrap.appendChild(pedals);
    frame.appendChild(wrap);

    // Tilt dock + ZERO calibrate button
    const tiltDock = document.createElement('div');
    tiltDock.className = 'tilt-dock';
    const tiltBtn = document.createElement('button');
    tiltBtn.type = 'button';
    tiltBtn.id = 'neon-racer-tilt';
    tiltBtn.textContent = 'TILT: OFF';
    const zeroBtn = document.createElement('button');
    zeroBtn.type = 'button';
    zeroBtn.id = 'neon-racer-tilt-zero';
    zeroBtn.textContent = 'ZERO';
    zeroBtn.className = 'hidden';

    const setTilt = (v) => {
        tiltEnabled = v;
        if (v) tiltZeroGamma = latestGamma;
        tiltBtn.textContent = v ? 'TILT: ON' : 'TILT: OFF';
        tiltBtn.classList.toggle('on', v);
        zeroBtn.classList.toggle('hidden', !v);
    };
    const handleTiltToggle = async (ev) => {
        ev.preventDefault(); ev.stopPropagation();
        if (!canDrive()) return;
        try {
            if (!tiltEnabled && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
                const res = await DeviceOrientationEvent.requestPermission();
                if (res !== 'granted') return;
            }
        } catch (_) {}
        if (canDrive()) setTilt(!tiltEnabled);
    };
    tiltBtn.addEventListener('click', handleTiltToggle);

    const calibrateZero = (ev) => {
        ev.preventDefault(); ev.stopPropagation();
        if (!canDrive()) return;
        tiltZeroGamma = latestGamma;
        showCallout('TILT ZEROED', '#00f5d4');
    };
    zeroBtn.addEventListener('touchstart', calibrateZero, { passive: false });
    zeroBtn.addEventListener('click', calibrateZero);

    tiltDock.appendChild(tiltBtn);
    tiltDock.appendChild(zeroBtn);
    frame.appendChild(tiltDock);

    let lastTiltLane = 0;
    window.addEventListener('deviceorientation', (ev) => {
        if (ev.gamma == null) return;
        latestGamma = ev.gamma;
        if (!tiltEnabled || !canDrive()) { lastTiltLane = 0; return; }
        const rel = ev.gamma - tiltZeroGamma;
        if (rel > 14 && lastTiltLane <= 0) { steerLane(1); lastTiltLane = 1; }
        else if (rel < -14 && lastTiltLane >= 0) { steerLane(-1); lastTiltLane = -1; }
        else if (Math.abs(rel) < 6) { lastTiltLane = 0; }
    });
})();

// ===== Button Bindings =====
document.getElementById('TEMPLATE-4weird-start-btn').addEventListener('click', startGame);
document.getElementById('TEMPLATE-4weird-resume-btn').addEventListener('click', resumeGame);
document.getElementById('TEMPLATE-4weird-restart-btn').addEventListener('click', restartGame);
document.getElementById('TEMPLATE-4weird-play-again-btn').addEventListener('click', restartGame);
document.getElementById('open-garage-start-btn').addEventListener('click', () => openGarage('start'));
document.getElementById('open-garage-over-btn').addEventListener('click', () => openGarage('gameOver'));
document.getElementById('close-garage-btn').addEventListener('click', closeGarage);

if (btnCam) btnCam.addEventListener('click', (e) => { e.stopPropagation(); cycleCamera(); });
if (btnMute) btnMute.addEventListener('click', (e) => { e.stopPropagation(); toggleSynthMute(); });
if (btnPause) btnPause.addEventListener('click', (e) => { e.stopPropagation(); if (gameState === 'playing') pauseGame(); else if (gameState === 'paused') resumeGame(); });
if (pauseCamBtn) pauseCamBtn.addEventListener('click', cycleCamera);
if (pauseAudioBtn) pauseAudioBtn.addEventListener('click', toggleSynthMute);

// ===== Entity Cleanup =====
function clearWorldEntities() {
    if (useWebGL) {
        enemies.forEach(e => removeEntityMesh(e.mesh));
        coinItems.forEach(c => removeEntityMesh(c.mesh));
        powerUps.forEach(p => removeEntityMesh(p.mesh));
        roadFeatures.forEach(f => removeEntityMesh(f.mesh));
        burstParticles.forEach(removeBurstParticle);
    }
    enemies = [];
    coinItems = [];
    powerUps = [];
    roadFeatures = [];
    burstParticles = [];
}

// ===== Game Session Lifecycle =====
const CRASH_DURATION = 5;
let wreck = null;

function startGame() {
    if (hostPaused || !garageScreenEl.classList.contains('hidden')) return;
    releaseControls();
    clearWreckEffects();
    wreck = null;
    neonClock.reset();
    initAudio();
    clearWorldEntities();

    gameState = 'playing';
    gameShell?.update('start');
    distance = 0;
    coins = 0;
    speed = 3.2;
    manualSpeedOffset = 0;
    topMph = 110;
    nearMissCount = 0;
    combo = 1;
    comboTimer = 0;
    currentZoneIdx = 0;

    shieldActive = !!garageState.perks.starterShield;
    invulnTimer = 0;
    magnetTimer = 0;
    turboTimer = 0;
    nitroCharge = 0;
    nitroTimer = 0;
    nitroWasReady = false;
    slowTimer = 0;
    oilWobbleTimer = 0;
    shakeIntensity = 0;

    player.lane = CENTER_LANE;
    player.x = laneToWorldX(CENTER_LANE);
    player.targetX = player.x;
    player.roll = 0;
    player.pitch = 0;

    enemySpawnTimer = 15;
    coinSpawnTimer = 25;
    featureSpawnTimer = 140;
    powerUpCooldown = 190;

    if (useWebGL) {
        buildPlayerCar(getEquippedSkin());
        applyZoneAtmosphere(0);
    }

    startScreenEl.classList.add('hidden');
    pauseScreenEl.classList.add('hidden');
    gameOverScreenEl.classList.add('hidden');
    garageScreenEl.classList.add('hidden');
    miamiHudEl.classList.remove('hidden');
    syncDrivingControls();

    if (calloutStackEl) calloutStackEl.innerHTML = '';
    if (shieldActive) showCallout('STARTER SHIELD READY!', '#00f5d4');
    else showCallout('MIAMI 1986 • GO!', '#ff2a85');

    updateHudDOM();
    startSynthMusic();
    ensureLoopRunning();
}

function pauseGame() {
    if (gameState !== 'playing') return;
    gameState = 'paused';
    gameShell?.update('pause');
    releaseControls();
    syncDrivingControls();
    stopSynthMusic();
    if (pauseTaglineEl) {
        const zoneName = (MIAMI_ZONES[currentZoneIdx] && MIAMI_ZONES[currentZoneIdx].name) || 'Ocean Drive';
        pauseTaglineEl.textContent = 'Take a breather on ' + zoneName + '. Your streak and speed are locked in.';
    }
    pauseScreenEl.classList.remove('hidden');
}

function resumeGame() {
    if (gameState !== 'paused' || hostPaused) return;
    neonClock.reset();
    gameState = 'playing';
    gameShell?.update('resume');
    pauseScreenEl.classList.add('hidden');
    syncDrivingControls();
    startSynthMusic();
    ensureLoopRunning();
}

function gameOver(rival = null) {
    if (gameState !== 'playing' && gameState !== 'paused') return;
    const force = Math.min(1, Math.max(0, (getEffectiveSpeed() - 2) / 9));
    const direction = rival && Math.abs(player.x - rival.x) > 0.15
        ? Math.sign(player.x - rival.x)
        : (player.x > 0 ? -1 : 1);
    wreck = {
        elapsed: 0,
        scrapeCooldown: 0,
        smokeCooldown: 0,
        direction,
        effects: [],
        car: createWreckBody(player.x, PLAYER_Z, direction, force),
        rival,
        rivalBody: rival ? createWreckBody(rival.x, rival.z, -direction, force * 0.72) : null
    };
    gameState = 'crashing';
    releaseControls();
    syncDrivingControls();
    miamiHudEl.classList.add('hidden');
    pauseScreenEl.classList.add('hidden');
    stopSynthMusic();
    triggerFlash('crash');
    shakeIntensity = 0.45 + force;
    playSfx('crash', force);
    if (useWebGL) {
        const [chassis, hood] = playerCarGroup.userData.crumplePanels;
        chassis.scale.z = 1 - force * 0.12;
        hood.scale.z = 1 - force * 0.35;
        hood.rotation.x += 0.16 + force * 0.58;
        hood.rotation.z = direction * force * 0.24;
        hood.position.z += force * 0.31;
        hood.position.y += force * 0.15;
    }
    spawnWreckImpact(player.x, 0.65, PLAYER_Z - 1.4, direction, force);
    ensureLoopRunning();
}

function createWreckBody(x, z, direction, force) {
    return {
        x, y: 0, z,
        vx: direction * (2.8 + 8 * force), vy: 2.8 + 7 * force, vz: -(3 + 12 * force),
        pitch: 0, yaw: 0, roll: 0,
        pitchRate: 1.5 + 7 * force, yawRate: direction * (2 + 6 * force),
        rollRate: -direction * (2.5 + 9 * force)
    };
}

let wreckSmokeTexture;

function spawnWreckSmoke(x, y, z, opacity) {
    if (!useWebGL) return;
    if (!wreckSmokeTexture) {
        wreckSmokeTexture = makeCanvasTexture(64, 64, (ctx) => {
            const cloud = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
            cloud.addColorStop(0, 'rgba(255,255,255,0.85)');
            cloud.addColorStop(0.5, 'rgba(255,255,255,0.44)');
            cloud.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = cloud;
            ctx.fillRect(0, 0, 64, 64);
        });
    }
    const mesh = new THREE.Sprite(new THREE.SpriteMaterial({
        map: wreckSmokeTexture, color: 0x82758b, opacity, transparent: true, depthWrite: false
    }));
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(0.55);
    scene.add(mesh);
    wreck.effects.push({
        mesh, kind: 'smoke', opacity, age: 0, life: 1.15 + Math.random() * 0.65,
        vx: (Math.random() - 0.5) * 0.9, vy: 0.8 + Math.random() * 0.6, vz: 0.5
    });
}

function spawnWreckImpact(x, y, z, direction, strength) {
    if (!useWebGL) return;
    const count = Math.round(7 + strength * 30);
    for (let i = 0; i < count; i++) {
        const debris = strength > 0.36 && i % 5 === 0;
        const color = i % 3 === 0 ? 0xff9455 : 0xffe7ac;
        const material = debris
            ? new THREE.MeshPhongMaterial({ color: i % 2 ? 0x383744 : 0x87818b, shininess: 75 })
            : new THREE.MeshBasicMaterial({ color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
        const mesh = new THREE.Mesh(sharedGeo.spark, material);
        mesh.position.set(x + (Math.random() - 0.5) * 0.4, y, z + (Math.random() - 0.5) * 0.8);
        mesh.scale.set(debris ? 0.75 : 0.11, debris ? 0.25 : 0.11, debris ? 0.6 : 1);
        scene.add(mesh);
        wreck.effects.push({
            mesh, kind: debris ? 'debris' : 'spark', age: 0,
            life: debris ? 4.8 : 0.16 + Math.random() * 0.47,
            vx: direction * (2 + Math.random() * (3 + strength * 7)),
            vy: 0.9 + Math.random() * (2 + strength * 5),
            vz: (Math.random() - 0.62) * (8 + strength * 12)
        });
    }
    if (strength > 0.3) {
        spawnWreckSmoke(x, y, z, 0.42);
        spawnWreckSmoke(x, y + 0.25, z + 0.45, 0.34);
    }
}

function updateWreckEffects(dt) {
    for (let i = wreck.effects.length - 1; i >= 0; i--) {
        const effect = wreck.effects[i];
        const { mesh, kind } = effect;
        effect.age += dt;
        if (effect.age >= effect.life) {
            scene.remove(mesh);
            mesh.material.dispose();
            wreck.effects.splice(i, 1);
            continue;
        }
        const remaining = 1 - effect.age / effect.life;
        mesh.position.x += effect.vx * dt;
        mesh.position.y += effect.vy * dt;
        mesh.position.z += effect.vz * dt;
        if (kind === 'smoke') {
            mesh.scale.setScalar(0.55 + effect.age * 2.1);
            mesh.material.opacity = effect.opacity * remaining;
            continue;
        }
        effect.vy -= 17 * dt;
        if (mesh.position.y < 0.06) {
            mesh.position.y = 0.06;
            effect.vy = effect.vy < -1 ? -effect.vy * 0.32 : 0;
            effect.vx *= 0.75;
            effect.vz *= 0.75;
        }
        if (kind === 'spark') {
            mesh.lookAt(mesh.position.x + effect.vx, mesh.position.y + effect.vy, mesh.position.z + effect.vz + 0.001);
            mesh.scale.z = Math.max(0.25, Math.hypot(effect.vx, effect.vy, effect.vz) * remaining * 0.34);
            mesh.material.opacity = remaining;
        } else if (Math.abs(effect.vx) + Math.abs(effect.vy) + Math.abs(effect.vz) > 0.4) {
            mesh.rotation.x += dt * 11;
            mesh.rotation.z += dt * 7;
        }
    }
}

function clearWreckEffects() {
    if (!wreck) return;
    for (const { mesh } of wreck.effects) {
        scene.remove(mesh);
        mesh.material.dispose();
    }
}

function wreckPose(mesh, body) {
    mesh.rotation.set(body.pitch, body.yaw, body.roll);
    const height = 0.55;
    // Shift the model around its center and keep its rotated bounds above the asphalt.
    const [a, b] = [Math.cos(body.pitch), Math.sin(body.pitch)];
    const [c, d] = [Math.cos(body.yaw), Math.sin(body.yaw)];
    const [e, f] = [Math.cos(body.roll), Math.sin(body.roll)];
    const lift = Math.abs(a * f + b * e * d) * 0.88
        + Math.abs(a * e - b * f * d) * height + Math.abs(b * c) * 1.72;
    mesh.position.set(0, -height, 0).applyEuler(mesh.rotation);
    mesh.position.x += body.x;
    mesh.position.y += body.y + lift;
    mesh.position.z += body.z;
}

function updateWreckBody(body, dt) {
    const airborne = body.y > 0 || body.vy > 0;
    const drag = Math.exp(-(airborne ? 0.45 : 1.8) * dt);
    body.vx *= drag;
    body.vz *= drag;
    body.x += body.vx * dt;
    body.z += body.vz * dt;
    body.pitch += body.pitchRate * dt;
    body.yaw += body.yawRate * dt;
    body.roll += body.rollRate * dt;
    body.pitchRate *= drag;
    body.yawRate *= drag;
    body.rollRate *= drag;

    const rail = ROAD_WIDTH / 2 - 0.7;
    let impact = 0;
    let contactX = 0;
    if (Math.abs(body.x) > rail) {
        impact = Math.abs(body.vx);
        body.x = Math.sign(body.x) * rail;
        body.vx *= -0.65;
        body.vy = Math.max(body.vy, impact * 0.35);
        body.rollRate *= -0.8;
        contactX = Math.sign(body.x) * ROAD_WIDTH / 2;
    }
    if (airborne || body.vy > 0) {
        body.vy -= 19 * dt;
        body.y += body.vy * dt;
        if (body.y <= 0 && body.vy < 0) {
            body.y = 0;
            impact = Math.max(impact, -body.vy);
            body.vy = body.vy < -2.5 ? -body.vy * 0.48 : 0;
            body.vx *= 0.78;
            body.vz *= 0.82;
            body.pitchRate *= 0.65;
            body.rollRate *= 0.76;
        }
    }
    if (body.y === 0 && body.vy === 0) {
        body.pitch *= Math.exp(-5 * dt);
        body.roll += (Math.round(body.roll / Math.PI) * Math.PI - body.roll) * (1 - Math.exp(-5 * dt));
    }
    if (impact > 2.5) {
        const strength = Math.min(1, impact / 12);
        playSfx('wreckBounce', strength);
        shakeIntensity = Math.max(shakeIntensity, strength * 0.65);
        spawnWreckImpact(contactX || body.x, contactX ? body.y + 0.35 : 0.08, body.z,
            Math.sign(body.vx) || 1, strength);
    }
}

function updateCrash(dt, elapsed) {
    wreck.elapsed += elapsed;
    shakeIntensity *= Math.exp(-6 * dt);
    // Slow the first impact, then ease back to full-speed motion.
    const motion = Math.min(1, 0.46 + wreck.elapsed * 0.34);
    const physicsDt = dt * motion / 3;
    for (let step = 0; step < 3; step++) {
        updateWreckBody(wreck.car, physicsDt);
        if (wreck.rivalBody) updateWreckBody(wreck.rivalBody, physicsDt);
    }
    if (wreck.rivalBody) {
        const body = wreck.rivalBody;
        wreck.rival.x = body.x;
        wreck.rival.z = body.z;
        if (wreck.rival.mesh) wreckPose(wreck.rival.mesh, body);
    }
    wreck.scrapeCooldown -= dt;
    const car = wreck.car;
    const slide = Math.hypot(car.vx, car.vz);
    if (wreck.scrapeCooldown <= 0 && car.y === 0 && car.vy === 0 && slide > 0.65) {
        wreck.scrapeCooldown = 0.17;
        playSfx('wreckScrape', Math.min(1, slide / 5));
        spawnWreckImpact(car.x, 0.09, car.z, Math.sign(car.vx) || 1, 0.12);
    }
    wreck.smokeCooldown -= dt;
    if (wreck.smokeCooldown <= 0 && wreck.elapsed < 4.4) {
        wreck.smokeCooldown = 0.13;
        spawnWreckSmoke(car.x, car.y + 0.65, car.z - 0.9, 0.22);
    }
    updateWreckEffects(dt * motion);
    updateBurstParticles(0, dt * 60);
    if (wreck.elapsed >= CRASH_DURATION) finishCrash();
}

function finishCrash() {
    gameState = 'gameOver';
    shakeIntensity = 0;

    const finalDist = Math.floor(distance);
    const previousBest = highScore;
    const isNewRecord = finalDist > highScore;
    if (isNewRecord) {
        highScore = finalDist;
        neonWriteRecord('neonRacerHighScore', highScore);
    }

    // Bank run coins into persistent Miami Garage wallet
    if (coins > 0) {
        garageState.bank += coins;
        saveGarage();
    }

    document.getElementById('TEMPLATE-4weird-final-score').textContent = String(finalDist);
    document.getElementById('TEMPLATE-4weird-final-coins').textContent = String(coins);
    const nmEl = document.getElementById('final-near-misses');
    const tsEl = document.getElementById('final-top-speed');
    const nrBanner = document.getElementById('new-record-banner');
    if (nmEl) nmEl.textContent = String(nearMissCount);
    if (tsEl) tsEl.textContent = topMph + ' MPH';
    if (nrBanner) nrBanner.classList.toggle('hidden', !isNewRecord);

    refreshOverlayStats();
    gameOverScreenEl.classList.remove('hidden');
    gameShell?.finished({ score: finalDist, unit: 'm', legacyBest: previousBest, detail: coins + ' coins · ' + topMph + ' MPH' });
    gameShell?.update();
}

function restartGame() {
    startGame();
}

// ===== Spawners (Fair Traffic Guaranteed!) =====
function isLaneBlockedNearZ(lane, zCenter, halfWindow) {
    for (const e of enemies) {
        if (e.blasted) continue;
        if (Math.abs(e.z - zCenter) < halfWindow) {
            if (e.lane === lane || e.targetLane === lane) return true;
        }
    }
    return false;
}

const SPAWN_CLEARANCE = 14;
const PICKUP_SPEED_RATIO = 0.92;

function pathsOverlap(z, ratio, otherZ, otherRatio, clearance) {
    const gap = z - otherZ;
    if (Math.abs(gap) < clearance) return true;
    const endZ = PLAYER_Z + 5;
    const travel = Math.max(0, Math.min((endZ - z) / ratio, (endZ - otherZ) / otherRatio));
    const finalGap = gap + travel * (ratio - otherRatio);
    return gap > 0 ? finalGap < clearance : finalGap > -clearance;
}

function hasRoadObjectNear(lane, z, ratio, clearance) {
    const overlaps = (item, itemRatio) => item.lane === lane
        && pathsOverlap(z, ratio, item.z, itemRatio, clearance);
    return coinItems.some(item => overlaps(item, PICKUP_SPEED_RATIO))
        || powerUps.some(item => overlaps(item, PICKUP_SPEED_RATIO))
        || roadFeatures.some(item => overlaps(item, 1));
}

function pickRoadObjectLane(zPositions, ratio) {
    const open = [];
    for (let lane = 0; lane < laneCount; lane++) {
        if (zPositions.every(z => !hasRoadObjectNear(lane, z, ratio, SPAWN_CLEARANCE)
            && !enemies.some(enemy => !enemy.blasted && (enemy.lane === lane || enemy.targetLane === lane)
                && pathsOverlap(z, ratio, enemy.z, enemy.speedRatio, SPAWN_CLEARANCE)))) open.push(lane);
    }
    return open.length ? open[Math.floor(Math.random() * open.length)] : null;
}

function spawnEnemy() {
    // Introduce telegraphing lane-swappers past 350m. Later strips remix the mix.
    const zone = MIAMI_ZONES[currentZoneIdx] || MIAMI_ZONES[0];
    const roll = Math.random();
    const swapperChance = distance >= 350 ? (zone.swapperChance || 0.24) : 0;
    const type = distance >= 350 && roll < swapperChance ? 'swapper' : roll > (zone.vanCut || 0.72) ? 'van' : 'coupe';
    const speedRatio = type === 'van' ? 0.56 : (0.64 + Math.random() * 0.22);
    const trafficWindow = Math.max(24, getEffectiveSpeed() * 4.4);
    const open = [];
    for (let lane = 0; lane < laneCount; lane++) {
        if (!isLaneBlockedNearZ(lane, SPAWN_Z, trafficWindow)
            && !hasRoadObjectNear(lane, SPAWN_Z, speedRatio, SPAWN_CLEARANCE)) open.push(lane);
    }
    if (open.length < 2) return;
    const lane = open[Math.floor(Math.random() * open.length)];

    const palette = type === 'swapper'
        ? [0x9d4edd, 0xff2a85]
        : [0xff2a85, 0xff6b35, 0xffd166, 0x7b2cbf, 0xff4d6d, 0x00bbf9];
    const colorHex = palette[Math.floor(Math.random() * palette.length)];

    const enemy = {
        lane,
        targetLane: lane,
        x: laneToWorldX(lane),
        z: SPAWN_Z,
        width: type === 'van' ? 1.88 : 1.78,
        length: type === 'van' ? 3.96 : 3.6,
        type,
        colorHex,
        speedRatio,
        nearMissed: false,
        blasted: false,
        blastVx: 0,
        blastVy: 0,
        blastVz: 0,
        swapState: 'idle', // idle -> telegraph -> shifting -> done
        swapDir: 0,
        telegraphTimer: 0,
        mesh: useWebGL ? createEnemyMesh(type, colorHex) : null
    };

    if (enemy.mesh) {
        enemy.mesh.position.set(enemy.x, 0, enemy.z);
        scene.add(enemy.mesh);
    }
    enemies.push(enemy);
}

function spawnCoinLine() {
    const count = Math.random() < 0.55 ? 3 : 1;
    const positions = Array.from({ length: count }, (_, i) => SPAWN_Z - i * 4.4);
    const lane = pickRoadObjectLane(positions, PICKUP_SPEED_RATIO);
    if (lane === null) return;
    for (const [i, z] of positions.entries()) {
        const coin = {
            lane,
            x: laneToWorldX(lane),
            y: 0.95,
            z,
            rot: i * 0.6,
            mesh: useWebGL ? createCoinMesh() : null
        };
        if (coin.mesh) {
            coin.mesh.position.set(coin.x, coin.y, coin.z);
            scene.add(coin.mesh);
        }
        coinItems.push(coin);
    }
}

function spawnPowerUp() {
    const lane = pickRoadObjectLane([SPAWN_Z], PICKUP_SPEED_RATIO);
    if (lane === null) return;
    const types = ['speed', 'slow', 'shield', 'magnet'];
    const type = types[Math.floor(Math.random() * types.length)];
    const pu = {
        lane,
        x: laneToWorldX(lane),
        y: 1.05,
        z: SPAWN_Z,
        type,
        mesh: useWebGL ? createPowerUpMesh(type) : null
    };
    if (pu.mesh) {
        pu.mesh.position.set(pu.x, pu.y, pu.z);
        scene.add(pu.mesh);
    }
    powerUps.push(pu);
}

function spawnRoadFeature() {
    if (distance < 380) return;
    const lane = pickRoadObjectLane([SPAWN_Z], 1);
    if (lane === null) return;
    const oilChance = (MIAMI_ZONES[currentZoneIdx] && MIAMI_ZONES[currentZoneIdx].oilChance) || 0.44;
    const isPad = Math.random() > oilChance;
    const kind = isPad ? 'speedpad' : 'oil';
    let mesh = null;
    if (useWebGL) {
        mesh = new THREE.Mesh(
            isPad ? sharedGeo.speedPad : sharedGeo.oilSlick,
            isPad ? sharedMat.speedPad : sharedMat.oilSlick
        );
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(laneToWorldX(lane), 0.03, SPAWN_Z);
        scene.add(mesh);
    }
    roadFeatures.push({
        lane,
        x: laneToWorldX(lane),
        z: SPAWN_Z,
        kind,
        triggered: false,
        mesh
    });
}

function applyPowerUp(type) {
    playSfx('powerup');
    switch (type) {
        case 'speed':
            turboTimer = turboMaxTime;
            triggerFlash('boost');
            showCallout('⚡ TURBO OVERDRIVE!', '#ffd166');
            break;
        case 'slow':
            slowTimer = slowMaxTime;
            showCallout('🐢 CHILL WAVE SLOW-MO', '#38bdf8');
            break;
        case 'shield':
            if (shieldActive) {
                distance += 100;
                showCallout('🛡️ SHIELD OVERCHARGE +100m', '#00f5d4');
            } else {
                shieldActive = true;
                showCallout('🛡️ NEON SHIELD ONLINE', '#00f5d4');
            }
            break;
        case 'magnet':
            magnetMaxTime = garageState.perks.hyperMagnet ? 11.0 : 8.0;
            magnetTimer = magnetMaxTime;
            showCallout('🧲 COIN MAGNET ACTIVE', '#ff7ac6');
            break;
    }
}

function applyZoneAtmosphere(zoneIdx) {
    if (!useWebGL || !scene) return;
    const z = MIAMI_ZONES[zoneIdx];
    scene.background.setHex(z.bg);
    scene.fog.color.setHex(z.fog);
}

// ===== Fixed-Step Simulation (60Hz) =====
function update() {
    const dt = 1 / 60;
    worldTime += dt;

    // Sync targetX in case test harness mutated player.lane directly
    player.targetX = laneToWorldX(player.lane);

    // Smooth lateral steering & realistic car banking
    const dxSteer = player.targetX - player.x;
    player.x += dxSteer * getEquippedHandling().steerLerp;
    const wobble = oilWobbleTimer > 0 ? Math.sin(worldTime * 34) * 0.22 : 0;
    const desiredRoll = Math.max(-0.24, Math.min(0.24, -dxSteer * 0.11 + wobble));
    player.roll += (desiredRoll - player.roll) * 0.24;

    // Continuous gas/brake holds (keyboard or mobile buttons)
    const gasDown = gasHeld || keys['ArrowUp'] || keys['KeyW'];
    const brakeDown = brakeHeld || keys['ArrowDown'] || keys['KeyS'];
    if (gasDown) manualSpeedOffset = Math.min(manualSpeedOffset + 0.055, 3.0);
    else if (brakeDown) manualSpeedOffset = Math.max(manualSpeedOffset - 0.065, -2.0);
    else manualSpeedOffset *= 0.985;

    const desiredPitch = gasDown || turboTimer > 0 ? 0.055 : (brakeDown ? -0.055 : 0);
    player.pitch += (desiredPitch - player.pitch) * 0.16;

    // Timers
    if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
    if (magnetTimer > 0) magnetTimer = Math.max(0, magnetTimer - dt);
    if (turboTimer > 0) turboTimer = Math.max(0, turboTimer - dt);
    if (nitroTimer > 0) nitroTimer = Math.max(0, nitroTimer - dt);
    if (slowTimer > 0) slowTimer = Math.max(0, slowTimer - dt);
    if (oilWobbleTimer > 0) oilWobbleTimer = Math.max(0, oilWobbleTimer - dt);
    if (shakeIntensity > 0) shakeIntensity = Math.max(0, shakeIntensity - dt * 2.4);

    if (comboTimer > 0) {
        comboTimer -= dt;
        if (comboTimer <= 0) {
            combo = 1;
            comboTimer = 0;
        }
    }

    // Natural speed progression
    speed = Math.min(getEquippedHandling().speedCap, speed + 0.0012);
    const effSpeed = getEffectiveSpeed();
    const worldAdvance = effSpeed * 0.34; // world Z units per 60Hz tick

    // Distance gain (Turbo grants 1.5x distance flow)
    distance += effSpeed * ((turboTimer > 0 || nitroTimer > 0) ? 0.145 : 0.10);

    // Zone progression check
    let nextZone = 0;
    for (let i = MIAMI_ZONES.length - 1; i >= 0; i--) {
        if (distance >= MIAMI_ZONES[i].dist) { nextZone = i; break; }
    }
    if (nextZone !== currentZoneIdx) {
        currentZoneIdx = nextZone;
        applyZoneAtmosphere(currentZoneIdx);
        showCallout('ENTERING ' + MIAMI_ZONES[currentZoneIdx].name, '#ffd166');
        coins += 2;
        showCallout('CAUSEWAY MARK +2 COINS', '#00f5d4');
    }

    // Spawners — traffic keeps thickening a little the longer the run lasts,
    // then levels off so the highway never becomes a wall of cars.
    enemySpawnTimer++;
    const spawnRate = Math.max(18, Math.max(28, 82 - distance * 0.022) - Math.min(10, Math.max(0, (distance - 1800) / 400)));
    if (enemySpawnTimer >= spawnRate) {
        spawnEnemy();
        const extraChance = Math.min(0.22, Math.max(0, (distance - 1200) / 8000));
        if (Math.random() < extraChance) spawnEnemy();
        enemySpawnTimer = 0;
    }

    coinSpawnTimer++;
    if (coinSpawnTimer >= 66) {
        spawnCoinLine();
        coinSpawnTimer = 0;
    }

    powerUpCooldown--;
    if (powerUpCooldown <= 0) {
        spawnPowerUp();
        powerUpCooldown = 260 + Math.floor(Math.random() * 190);
    }

    featureSpawnTimer--;
    if (featureSpawnTimer <= 0) {
        spawnRoadFeature();
        featureSpawnTimer = 175 + Math.floor(Math.random() * 130);
    }

    // Update enemies (including lane-swappers & blasted cars)
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (e.blasted) {
            e.x += e.blastVx;
            e.z += e.blastVz;
            e.blastVy -= 0.022;
            e.blastY = Math.max(0, e.blastY + e.blastVy);
            if (e.mesh) {
                e.mesh.position.x = e.x;
                e.mesh.position.y = e.blastY;
                e.mesh.position.z = e.z;
                e.mesh.rotation.x += 0.18;
                e.mesh.rotation.z += 0.24;
            }
            if (++e.blastFrames >= 60 || Math.abs(e.x) > ROAD_WIDTH || e.z < SPAWN_Z || e.z > DESPAWN_Z) {
                removeEntityMesh(e.mesh);
                enemies.splice(i, 1);
            }
            continue;
        }

        e.z += worldAdvance * e.speedRatio;

        // Telegraphing lane-swapper logic
        if (e.type === 'swapper' && e.swapState === 'idle' && e.z > -76 && e.z < -42) {
            const candidates = [];
            if (e.lane > 0) candidates.push(e.lane - 1);
            if (e.lane < laneCount - 1) candidates.push(e.lane + 1);
            const safeTargets = candidates.filter(tl => {
                if (isLaneBlockedNearZ(tl, e.z, 18) || hasRoadObjectNear(tl, e.z, e.speedRatio, SPAWN_CLEARANCE)) return false;
                // Keep at least one alternate escape lane open (never create a full wall)
                let otherOpen = 0;
                for (let l = 0; l < laneCount; l++) {
                    if (l === e.lane || l === tl) continue;
                    if (!isLaneBlockedNearZ(l, e.z, 20)) otherOpen++;
                }
                return otherOpen >= 1;
            });
            if (safeTargets.length > 0) {
                e.targetLane = safeTargets[Math.floor(Math.random() * safeTargets.length)];
                e.swapDir = e.targetLane > e.lane ? 1 : -1;
                e.swapState = 'telegraph';
                e.telegraphTimer = 1.05;
                if (e.mesh && e.mesh.userData && e.mesh.userData.warnSprite) {
                    e.mesh.userData.warnSprite.material.map = e.swapDir < 0 ? spriteTextures.warnLeft : spriteTextures.warnRight;
                    e.mesh.userData.warnSprite.visible = true;
                }
            } else {
                e.swapState = 'done';
            }
        } else if (e.swapState === 'telegraph') {
            e.telegraphTimer -= dt;
            const blinkOn = Math.floor(worldTime * 12) % 2 === 0;
            if (e.mesh && e.mesh.userData) {
                e.mesh.userData.leftBlinker.visible = e.swapDir < 0 && blinkOn;
                e.mesh.userData.rightBlinker.visible = e.swapDir > 0 && blinkOn;
                e.mesh.userData.warnSprite.visible = blinkOn;
            }
            if (e.telegraphTimer <= 0) {
                e.swapState = 'shifting';
                e.lane = e.targetLane;
            }
        } else if (e.swapState === 'shifting') {
            const destX = laneToWorldX(e.targetLane);
            e.x += (destX - e.x) * 0.14;
            if (Math.abs(destX - e.x) < 0.05) {
                e.x = destX;
                e.swapState = 'done';
                if (e.mesh && e.mesh.userData) {
                    e.mesh.userData.leftBlinker.visible = false;
                    e.mesh.userData.rightBlinker.visible = false;
                    e.mesh.userData.warnSprite.visible = false;
                }
            }
        }

        if (e.mesh) {
            e.mesh.position.set(e.x, 0, e.z);
        }

        // Collision & Near-Miss Check
        const dz = Math.abs(e.z - PLAYER_Z);
        const dx = Math.abs(e.x - player.x);
        const hitZ = (e.length + player.height) * 0.43;
        const hitX = (e.width + player.width) * 0.43;

        if (dz < hitZ && dx < hitX) {
            if (window.gameDebug && window.gameDebug.godMode) {
                // God mode ignores collision
            } else if (invulnTimer > 0) {
                // Post-shield grace window
            } else if (shieldActive) {
                // Shield absorbs collision & blasts rival car away!
                shieldActive = false;
                invulnTimer = getEquippedHandling().shieldInvuln;
                distance += 100;
                shakeIntensity = 0.55;
                e.blasted = true;
                e.blastFrames = 0;
                e.blastY = 0;
                e.blastVx = (e.x >= player.x ? 1 : -1) * 0.32;
                e.blastVy = 0.42;
                e.blastVz = -0.38;
                triggerFlash('shield');
                playSfx('shieldBreak');
                spawnBurst(e.x, 1.0, e.z, 0x00f5d4, 22, 0.42);
                showCallout('🛡️ SHIELD SAVED +100m!', '#00f5d4');
            } else {
                gameOver(e);
                return;
            }
        } else if (!e.nearMissed && e.z > PLAYER_Z + 0.6 && e.z < PLAYER_Z + 5.2 && dx >= hitX && dx < laneWidth * 1.18) {
            // Crisp Near-Miss Combo!
            e.nearMissed = true;
            nearMissCount++;
            combo = Math.min(5, combo + 1);
            comboTimer = 4.2;
            const bonus = 15 * combo;
            distance += bonus;
            nitroCharge = Math.min(1, nitroCharge + 0.28 + combo * 0.04);
            shakeIntensity = Math.max(shakeIntensity, 0.14);
            triggerFlash('near-miss');
            playSfx('nearmiss', combo);
            spawnBurst(player.x + (e.x > player.x ? 1.0 : -1.0), 0.7, PLAYER_Z, 0x00f5d4, 10, 0.22);
            showCallout(combo > 1 ? `NEAR MISS x${combo}! +${bonus}m` : `NEAR MISS! +${bonus}m`, combo >= 4 ? '#ffd166' : '#00f5d4');
        }

        if (e.z > DESPAWN_Z) {
            removeEntityMesh(e.mesh);
            enemies.splice(i, 1);
        }
    }

    // Update Coins (with true 3D Magnet attraction!)
    const magnetRangeZ = (garageState.perks.hyperMagnet ? 34 : 23) + getEquippedHandling().magnetBonus;
    for (let i = coinItems.length - 1; i >= 0; i--) {
        const c = coinItems[i];
        c.z += worldAdvance * PICKUP_SPEED_RATIO;
        c.rot += 0.08;

        if (magnetTimer > 0 && c.z > PLAYER_Z - magnetRangeZ && c.z < PLAYER_Z + 4) {
            c.x += (player.x - c.x) * 0.18;
            c.z += (PLAYER_Z - c.z) * 0.11;
        }

        if (c.mesh) {
            c.mesh.position.set(c.x, c.y + Math.sin(worldTime * 5 + c.rot) * 0.14, c.z);
            c.mesh.rotation.y = c.rot;
        }

        const dx = Math.abs(c.x - player.x);
        const dz = Math.abs(c.z - PLAYER_Z);
        if (dx < 1.45 && dz < 2.2) {
            const value = combo >= 4 ? 2 : 1;
            coins += value;
            playSfx('coin');
            spawnBurst(c.x, c.y, c.z, 0xffd166, 7, 0.18);
            removeEntityMesh(c.mesh);
            coinItems.splice(i, 1);
            continue;
        }

        if (c.z > DESPAWN_Z) {
            removeEntityMesh(c.mesh);
            coinItems.splice(i, 1);
        }
    }

    // Update Power-Ups
    for (let i = powerUps.length - 1; i >= 0; i--) {
        const pu = powerUps[i];
        pu.z += worldAdvance * PICKUP_SPEED_RATIO;
        if (pu.mesh) {
            pu.mesh.position.set(pu.x, pu.y + Math.sin(worldTime * 4 + i) * 0.18, pu.z);
            if (pu.mesh.userData) {
                pu.mesh.userData.core.rotation.y += 0.06;
                pu.mesh.userData.core.rotation.x += 0.03;
                pu.mesh.userData.ring.rotation.z -= 0.05;
            }
        }
        const dx = Math.abs(pu.x - player.x);
        const dz = Math.abs(pu.z - PLAYER_Z);
        if (dx < 1.55 && dz < 2.4) {
            applyPowerUp(pu.type);
            spawnBurst(pu.x, pu.y, pu.z, 0x00f5d4, 14, 0.28);
            removeEntityMesh(pu.mesh);
            powerUps.splice(i, 1);
            continue;
        }
        if (pu.z > DESPAWN_Z) {
            removeEntityMesh(pu.mesh);
            powerUps.splice(i, 1);
        }
    }

    // Update Road Features (Speed Pads & Oil Slicks)
    for (let i = roadFeatures.length - 1; i >= 0; i--) {
        const f = roadFeatures[i];
        f.z += worldAdvance;
        if (f.mesh) f.mesh.position.z = f.z;

        if (!f.triggered && Math.abs(f.x - player.x) < 1.5 && Math.abs(f.z - PLAYER_Z) < 2.8) {
            f.triggered = true;
            if (f.kind === 'speedpad') {
                distance += 25;
                turboTimer = Math.max(turboTimer, 1.8);
                triggerFlash('boost');
                playSfx('speedpad');
                spawnBurst(player.x, 0.3, PLAYER_Z, 0x00f5d4, 12, 0.25);
                showCallout('>>> BOOST PAD +25m', '#00f5d4');
            } else if (!shieldActive && invulnTimer <= 0) {
                oilWobbleTimer = 1.25;
                shakeIntensity = Math.max(shakeIntensity, 0.25);
                playSfx('oil');
                spawnBurst(player.x, 0.25, PLAYER_Z, 0xff9e00, 10, 0.22);
                showCallout('OIL SLICK!', '#ff9e00');
            }
        }
        if (f.z > DESPAWN_Z) {
            removeEntityMesh(f.mesh);
            roadFeatures.splice(i, 1);
        }
    }

    updateBurstParticles(worldAdvance);
    scrollScenery(worldAdvance, effSpeed);
    updateHudDOM();
}

function updateBurstParticles(worldAdvance, steps = 1) {
    for (let i = burstParticles.length - 1; i >= 0; i--) {
        const p = burstParticles[i];
        p.life -= steps;
        if (p.life <= 0) {
            removeBurstParticle(p);
            burstParticles.splice(i, 1);
            continue;
        }
        p.x += p.vx * steps;
        p.y = Math.max(0.05, p.y + p.vy * steps);
        p.z += p.vz * steps + worldAdvance * 0.2;
        p.vy -= 0.015 * steps;
        if (p.mesh) {
            p.mesh.position.set(p.x, p.y, p.z);
            p.mesh.scale.setScalar(Math.max(0.05, p.life / p.maxLife));
        }
    }
}

function scrollScenery(worldAdvance, effSpeed) {
    if (!useWebGL) return;

    if (roadTex) roadTex.offset.y = (roadTex.offset.y + worldAdvance * 0.058) % 1;
    if (gridTex) gridTex.offset.y = (gridTex.offset.y + worldAdvance * 0.084) % 1;
    if (waterTex) waterTex.offset.y = (waterTex.offset.y + worldAdvance * 0.055) % 1;

    // Recycle roadside light pylons
    for (const p of pylonPool) {
        p.position.z += worldAdvance;
        if (p.position.z > 20) p.position.z -= 24 * 8.2;
    }
    // Recycle Miami palms
    for (const palm of palmPool) {
        palm.position.z += worldAdvance;
        if (palm.position.z > 22) palm.position.z -= 16 * 12.2;
    }
    // Recycle overhead highway arches
    for (const arch of archPool) {
        arch.position.z += worldAdvance;
        if (arch.position.z > 22) arch.position.z -= 5 * 38;
    }
    // Peripheral speedlines
    const showLines = effSpeed > 4.6 || turboTimer > 0 || nitroTimer > 0;
    for (const sl of speedlinePool) {
        sl.visible = showLines;
        if (showLines) {
            sl.position.z += worldAdvance * ((turboTimer > 0 || nitroTimer > 0) ? 2.4 : 1.7);
            if (sl.position.z > 16) sl.position.z = -95 - Math.random() * 30;
        }
    }
}

// ===== 3D Render Frame =====
function renderScene(dtSec) {
    if (!useWebGL) {
        renderFallback2D();
        return;
    }

    const effSpeed = gameState === 'playing' ? getEffectiveSpeed() : 2.8;

    // Attract-mode gentle highway cruise when on start/gameover/garage
    if (!wreck && gameState !== 'playing' && gameState !== 'paused') {
        worldTime += dtSec;
        scrollScenery(0.55, 2.8);
        player.x = Math.sin(worldTime * 0.65) * 1.4;
        player.roll = -Math.cos(worldTime * 0.65) * 0.06;
    }

    // Update player car transform & FX
    if (playerCarGroup) {
        const hover = Math.sin(worldTime * 18) * 0.014;
        playerCarGroup.position.set(player.x, hover, PLAYER_Z);
        playerCarGroup.rotation.z = player.roll;
        playerCarGroup.rotation.x = player.pitch;
        playerCarGroup.rotation.y = -player.roll * 0.25;
        if (wreck) {
            wreckPose(playerCarGroup, wreck.car);
        }

        // Blink car subtly during post-shield invulnerability
        playerCarGroup.visible = Boolean(wreck) || invulnTimer <= 0 || Math.floor(worldTime * 20) % 2 === 0;

        // Spin wheels
        const wheelSpin = wreck ? -wreck.car.vz * dtSec : effSpeed * 0.095;
        for (const w of playerWheels) w.rotation.x -= wheelSpin;

        // Animate twin afterburner flames
        const flameBoost = (turboTimer > 0 || nitroTimer > 0) ? 1.85 : (effSpeed / 4.2);
        for (const f of playerFlames) {
            f.visible = !wreck;
            const jitter = 0.78 + Math.random() * 0.45;
            f.scale.set(1, flameBoost * jitter, 1);
        }

        // Light-trails flare on Turbo or hard lane carving
        const trailAlpha = Math.min(0.85, 0.22 + Math.abs(player.roll) * 1.8 + ((turboTimer > 0 || nitroTimer > 0) ? 0.35 : 0));
        if (playerTrailLeft) {
            playerTrailLeft.material.opacity = wreck ? 0 : trailAlpha;
            playerTrailRight.material.opacity = wreck ? 0 : trailAlpha;
            const trailScaleZ = (turboTimer > 0 || nitroTimer > 0) ? 1.9 : 1.0;
            playerTrailLeft.scale.y = trailScaleZ;
            playerTrailRight.scale.y = trailScaleZ;
        }

        // Shield & Magnet meshes
        if (playerShieldMesh) {
            playerShieldMesh.visible = !wreck && shieldActive;
            if (shieldActive) {
                shieldPulse += dtSec * 3.5;
                playerShieldMesh.rotation.y += dtSec * 1.1;
                const s = 1 + Math.sin(shieldPulse) * 0.04;
                playerShieldMesh.scale.set(0.95 * s, 0.62 * s, 1.18 * s);
            }
        }
        if (playerMagnetRing) {
            playerMagnetRing.visible = !wreck && magnetTimer > 0;
            if (magnetTimer > 0) {
                const ms = 0.9 + (Math.sin(worldTime * 9) * 0.5 + 0.5) * 0.42;
                playerMagnetRing.scale.set(ms, ms, 1);
                playerMagnetRing.rotation.z += dtSec * 2.4;
            }
        }
    }

    // Subtle synthwave sun breathing
    if (sunMesh && sunHalo) {
        const targetSunY = MIAMI_ZONES[currentZoneIdx].sunY;
        sunMesh.position.y += (targetSunY - sunMesh.position.y) * 0.03;
        sunHalo.position.y = sunMesh.position.y;
        const haloPulse = 92 + Math.sin(worldTime * 1.8) * 4;
        sunHalo.scale.set(haloPulse, haloPulse, 1);
    }

    // Dynamic Camera & FOV Warp (portrait-adaptive so phone screens show all 5 lanes above touch pedals)
    const isPortrait = camera.aspect < 1;
    const portraitPull = isPortrait ? Math.min(6.6, (1 - camera.aspect) * 11.5) : 0;
    const shakeX = shakeIntensity > 0 ? (Math.random() - 0.5) * shakeIntensity * 0.85 : 0;
    const shakeY = shakeIntensity > 0 ? (Math.random() - 0.5) * shakeIntensity * 0.55 : 0;
    let camTargetX = player.x * (isPortrait ? 0.1 : 0.55);
    let camTargetY = isPortrait ? 4.85 : 3.55;
    let camTargetZ = PLAYER_Z + (isPortrait ? 10.4 : 7.1);
    let lookZ = PLAYER_Z - (isPortrait ? 30 : 26);
    let lookY = isPortrait ? 1.05 : 1.45;
    let lookX = isPortrait ? player.x * 0.12 : player.x * 0.35;
    let targetFov = (isPortrait ? 84 : 66) + Math.min(18, (effSpeed - 3.0) * 2.5) + ((turboTimer > 0 || nitroTimer > 0) ? 10 : 0);

    if (wreck) {
        const angle = -wreck.direction * (0.32 + Math.min(wreck.elapsed, 4.5) * 0.28);
        const radius = 7.2 + portraitPull + Math.min(wreck.elapsed, 5) * 0.42;
        camTargetX = wreck.car.x + Math.sin(angle) * radius;
        camTargetY = 2.6 + wreck.car.y * 0.75 + portraitPull * 0.32 + wreck.elapsed * 0.3;
        camTargetZ = wreck.car.z + Math.cos(angle) * radius;
        lookY = 0.75 + wreck.car.y * 0.92;
        lookZ = wreck.car.z;
        targetFov = isPortrait ? 72 : 56;
    } else if (gameState === 'start') {
        camTargetX = Math.sin(worldTime * 0.4) * 2.2;
        camTargetY = 3.6 + (isPortrait ? 0.8 : 0);
        camTargetZ = PLAYER_Z + (isPortrait ? 9.4 : 7.2);
        lookY = 3.0;
        lookX = camTargetX;
        targetFov = isPortrait ? 82 : 66;
    } else if (cameraMode === 1) {
        // Hood cam sits above the cabin so the roof stays at the bottom edge.
        camTargetX = player.x;
        camTargetY = isPortrait ? 2.35 : 2.08;
        camTargetZ = PLAYER_Z + 0.35;
        lookZ = PLAYER_Z - (isPortrait ? 46 : 42);
        lookY = 0.72;
        lookX = player.x;
        targetFov += isPortrait ? 10 : 6;
    } else if (cameraMode === 2) {
        // High Arcade Cam
        camTargetX = player.x * (isPortrait ? 0.12 : 0.42);
        camTargetY = isPortrait ? 8.4 : 6.8;
        camTargetZ = PLAYER_Z + (isPortrait ? 12.2 : 10.0);
        lookZ = PLAYER_Z - 20;
        lookY = 0.8;
        lookX = isPortrait ? player.x * 0.1 : player.x * 0.28;
    }

    const camFollow = 1 - Math.exp(-9.05 * Math.max(0.001, dtSec));
    camera.position.x += (camTargetX - camera.position.x) * camFollow;
    camera.position.y += (camTargetY - camera.position.y) * camFollow;
    camera.position.z += (camTargetZ - camera.position.z) * camFollow;
    camera.position.x += shakeX;
    camera.position.y += shakeY;
    camera.lookAt(wreck ? wreck.car.x : lookX, lookY, lookZ);
    if (!wreck) camera.rotation.z += player.roll * 0.22;

    const fovFollow = 1 - Math.exp(-6.3 * Math.max(0.001, dtSec));
    if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * fovFollow;
        camera.updateProjectionMatrix();
    }

    renderer.render(scene, camera);
}

// ===== Graceful 2D Synthwave Perspective Fallback (only if WebGL unavailable) =====
function renderFallback2D() {
    if (!fallbackCtx) return;
    const g = fallbackCtx;
    const w = canvas.width, h = canvas.height;
    const horizon = h * 0.42;

    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#09031c');
    sky.addColorStop(0.55, '#6b146b');
    sky.addColorStop(1, '#ff5d73');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, horizon);

    // Striped sun
    const sr = Math.min(w, h) * 0.14;
    g.fillStyle = '#ffd166';
    g.beginPath();
    g.arc(w / 2, horizon - sr * 0.3, sr, 0, Math.PI * 2);
    g.fill();

    // Ground
    g.fillStyle = '#14062b';
    g.fillRect(0, horizon, w, h - horizon);

    // Perspective trapezoid road (5-lane wide)
    const topW = w * 0.18;
    const botW = w * 0.88;
    g.fillStyle = '#18102e';
    g.beginPath();
    g.moveTo(w / 2 - topW / 2, horizon);
    g.lineTo(w / 2 + topW / 2, horizon);
    g.lineTo(w / 2 + botW / 2, h);
    g.lineTo(w / 2 - botW / 2, h);
    g.closePath();
    g.fill();
    g.strokeStyle = '#00f5d4';
    g.lineWidth = 3;
    g.stroke();

    // Project Z helper
    const proj = (wx, wz) => {
        const t = Math.max(0.02, Math.min(1.2, (wz - SPAWN_Z) / (PLAYER_Z + 6 - SPAWN_Z)));
        const p = Math.pow(t, 2.2);
        const roadW = topW + (botW - topW) * p;
        return {
            x: w / 2 + (wx / ROAD_WIDTH) * roadW,
            y: horizon + (h - horizon) * p,
            scale: 0.15 + p * 0.95
        };
    };

    roadFeatures.forEach(feature => {
        const { x, y, scale } = proj(feature.x, feature.z);
        g.save();
        g.translate(x, y);
        g.globalAlpha = feature.triggered ? 0.35 : 1;
        if (feature.kind === 'speedpad') {
            g.strokeStyle = '#00f5d4';
            g.lineWidth = Math.max(1, 3 * scale);
            for (const offset of [0, 7]) {
                g.beginPath();
                g.moveTo(-22 * scale, offset * scale);
                g.lineTo(0, (offset - 7) * scale);
                g.lineTo(22 * scale, offset * scale);
                g.stroke();
            }
        } else {
            g.fillStyle = '#080618';
            g.strokeStyle = '#c084fc';
            g.beginPath();
            g.ellipse(0, 0, 25 * scale, 9 * scale, 0, 0, Math.PI * 2);
            g.fill();
            g.stroke();
        }
        g.restore();
    });

    const badges = {
        speed: ['#ffd166', '⚡'],
        slow: ['#38bdf8', '🐢'],
        shield: ['#00f5d4', '🛡'],
        magnet: ['#ff2a85', '🧲']
    };
    [...coinItems, ...powerUps, ...enemies].sort((a, b) => a.z - b.z).forEach(e => {
        if (e.colorHex === undefined) {
            const { x, y, scale } = proj(e.x, e.z);
            const height = y - e.y * 16 * scale;
            const badge = badges[e.type];
            g.beginPath();
            if (badge) {
                g.moveTo(x, height - 15 * scale);
                g.lineTo(x + 15 * scale, height);
                g.lineTo(x, height + 15 * scale);
                g.lineTo(x - 15 * scale, height);
                g.closePath();
                g.fillStyle = badge[0];
            } else {
                const spin = 0.25 + 0.75 * Math.abs(Math.cos(e.rot));
                g.ellipse(x, height, 9 * scale * spin, 9 * scale, 0, 0, Math.PI * 2);
                g.fillStyle = '#ffd166';
            }
            g.fill();
            if (badge) {
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                g.font = Math.max(6, 15 * scale) + 'px sans-serif';
                g.fillStyle = '#18102e';
                g.fillText(badge[1], x, height);
            }
            return;
        }
        const pt = proj(e.x, e.z);
        g.fillStyle = '#' + e.colorHex.toString(16).padStart(6, '0');
        const cw = 54 * pt.scale, ch = 36 * pt.scale;
        const body = wreck && e === wreck.rival ? wreck.rivalBody : null;
        g.save();
        g.translate(pt.x, pt.y - ch / 2 - (body?.y || e.blastY || 0) * h * 0.055);
        if (body) g.rotate(body.roll + body.yaw * 0.25);
        g.fillRect(-cw / 2, -ch / 2, cw, ch);
        g.restore();
    });
    const car = wreck && wreck.car;
    const pp = car ? proj(car.x, car.z) : proj(player.x, PLAYER_Z);
    g.save();
    g.translate(pp.x, pp.y - 10 - (car ? car.y * h * 0.055 : 0));
    if (car) g.rotate(car.roll + car.yaw * 0.25);
    g.fillStyle = '#00f5d4';
    g.fillRect(-32, -14, 64, 28);
    g.restore();

    g.save();
    for (const particle of burstParticles) {
        const { x, y, scale } = proj(particle.x, particle.z);
        const remaining = particle.life / particle.maxLife;
        const size = Math.max(1, 7 * scale * remaining);
        g.globalAlpha = remaining;
        g.fillStyle = particle.color;
        g.fillRect(x - size / 2, y - particle.y * 16 * scale, size, size);
    }
    g.restore();
}

// ===== Main Animation Loop =====
function frameLoop(timestamp) {
    if (document.hidden || hostPaused) {
        animationId = null;
        lastFrameMs = 0;
        return;
    }
    const elapsed = lastFrameMs ? Math.max(0, (timestamp - lastFrameMs) / 1000) : 0;
    const dtSec = Math.min(0.05, elapsed || 1 / 60);
    lastFrameMs = timestamp;

    if (gameState === 'crashing') {
        updateCrash(dtSec, elapsed);
    } else if (gameState === 'playing') {
        neonClock.advance(timestamp, update, () => gameState === 'playing');
    } else if (wreck && wreck.effects.length) {
        updateWreckEffects(dtSec);
    }
    renderScene(dtSec);

    if (gameState !== 'paused') {
        animationId = requestAnimationFrame(frameLoop);
    } else {
        animationId = null;
    }
}

function ensureLoopRunning() {
    if (!animationId && !hostPaused && !document.hidden) {
        lastFrameMs = 0;
        animationId = requestAnimationFrame(frameLoop);
    }
}

// ===== Fullscreen & Bridge Integrations =====
(function installFullscreenAndShellHooks() {
    const frame = document.querySelector('.TEMPLATE-4weird-game-frame') || document.body;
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

    const legacyFsBtn = document.getElementById('TEMPLATE-4weird-fullscreen-btn');
    if (legacyFsBtn) legacyFsBtn.addEventListener('click', toggleFS);

    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'neon-fs-racer';
    b.textContent = '⛶';
    b.title = 'Toggle fullscreen (F)';
    b.setAttribute('aria-label', 'Toggle fullscreen');
    b.addEventListener('click', (e) => { e.stopPropagation(); toggleFS(); });
    frame.appendChild(b);

    document.addEventListener('keydown', (e) => {
        if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
        if (e.code === 'KeyF') toggleFS();
    });
    document.addEventListener('fullscreenchange', handleResize);
    document.addEventListener('webkitfullscreenchange', handleResize);
    window.addEventListener('resize', handleResize);
})();

window.addEventListener('fourweird-pause', () => {
    hostPaused = true;
    releaseControls();
    syncDrivingControls();
    stopSynthMusic();
    if (animationId !== null) cancelAnimationFrame(animationId);
    animationId = null;
    lastFrameMs = 0;
    neonClock.reset();
});
window.addEventListener('fourweird-resume', () => {
    if (!hostPaused) return;
    hostPaused = false;
    syncDrivingControls();
    if (canDrive()) startSynthMusic();
    if (gameState !== 'paused') ensureLoopRunning();
});
window.addEventListener('fourweird-mute', event => {
    // Use the event exclusively so the bridge's legacy audio hooks cannot toggle it again.
    if (typeof event.detail?.muted === 'boolean') setSynthMuted(event.detail.muted);
});

window.addEventListener('message', (event) => {
    if (!event.data) return;
    if (event.data.type === 'SET_GAME_SPEED') {
        const s = parseFloat(event.data.speed);
        if (!isNaN(s) && s > 0) window.speedMultiplier = s;
    }
    if (event.data.type === 'SET_MUTED') {
        setSynthMuted(!!event.data.muted);
    }
});

// ===== Developer Debugging API =====
window.gameDebug = {
    name: 'Neon Racer: Miami 86',
    getScore: () => Math.floor(distance),
    setScore: (s) => { distance = Number(s) || 0; },
    getHealth: () => (shieldActive ? 200 : 100),
    setHealth: (h) => { shieldActive = h > 100; },
    addCoins: (n) => { garageState.bank += Math.max(0, Math.floor(n || 50)); saveGarage(); refreshOverlayStats(); },
    win: () => { distance += 500; },
    lose: () => { gameOver(); },
    godMode: false,
    toggleGodMode: function () {
        this.godMode = !this.godMode;
        return this.godMode;
    }
};

// ===== Session Lifecycle (pause cleanly & release controls on blur/hide) =====
(function installSessionLifecycle() {
    function suspend() {
        lastFrameMs = 0;
        releaseControls();
        stopSynthMusic();
        if (canDrive()) {
            pauseGame();
            const resume = document.getElementById('TEMPLATE-4weird-resume-btn');
            if (resume) resume.focus({ preventScroll: true });
        }
    }
    window.addEventListener('blur', () => { if (gameShell) releaseControls(); else suspend(); });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) suspend();
        else if (gameState !== 'paused') ensureLoopRunning();
    });
    window.addEventListener('pagehide', suspend);
})();

// ===== Boot =====
init3D();
refreshOverlayStats();
syncAudioButtons();
ensureLoopRunning();

gameShell = window.GGGShellAdapter?.connect('neonracer', {
  hint: 'Change lanes to dodge traffic.',
  state: () => gameState, pause: pauseGame, resume: resumeGame, restart: restartGame,
  getScore: () => Math.floor(distance), isMuted: () => muted, mute: (value) => setSynthMuted(value, true)
});
