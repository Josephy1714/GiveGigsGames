// GraveGain3DC — Xonotic-inspired Arena FPS (Player, Auto-Battler Roguelite, RTS Squad, 3 Maps)
import { MAPS, MAP_LIST } from './maps.js';
import { CAMPAIGN_MAPS, OP_MISSIONS } from './maps-campaign.js';
import { createWeaponView } from './weapon-view.js';
import { createPlayerStats } from './player-stats.js';
import { createBotComms } from './bot-comms.js';
import { createBotModels } from './bot-models.js';
import { findCover, lineBlocked } from './squad-tactics.js';
import * as BABYLON from './vendor/babylon-arena.js';

const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, false, { preserveDrawingBuffer: false, stencil: false, powerPreference: 'high-performance' });

const GRAVITY = 28;
const PLAYER_RADIUS = 0.55;
const PLAYER_HEIGHT = 2.0;
const BOT_RADIUS = 0.55;
const BOT_HEIGHT = 2.2;
const WALL_HOLD_TIME = 0.32;
const ENEMY_MOVE_SCALE = 0.72;

const WEAPONS = [
    { name: 'DEVASTATOR', speed: 39, color: new BABYLON.Color3(1, 0.45, 0.1), splash: 8, damage: 70, cooldown: 0.6, heatPerShot: 0.34, coolRate: 0.24, overheatCoolRate: 0.16, sound: [155, .24, "sawtooth", 350, 3], hudColor: "#ff8235" },
    { name: 'VORTEX', speed: 123.75, color: new BABYLON.Color3(0, 0.95, 1), splash: 0, damage: 90, cooldown: 0.85, heatPerShot: 0.45, coolRate: 0.22, overheatCoolRate: 0.14, sound: [850, .17, "triangle", 2600, 1.5], hudColor: "#3af4ff" },
    { name: 'SHOTGUN', speed: 67.5, color: new BABYLON.Color3(1, 0.85, 0.2), splash: 0, damage: 50, cooldown: 0.48, heatPerShot: 0.26, coolRate: 0.32, overheatCoolRate: 0.24, sound: [105, .12, "square", 1200, 5], hudColor: "#ffdb59" },
    { name: 'ELECTRO', speed: 51, color: new BABYLON.Color3(0.7, 0.3, 1), splash: 3.5, damage: 26, cooldown: 0.13, heatPerShot: 0.10, coolRate: 0.38, overheatCoolRate: 0.30, sound: [430, .09, "sine", 4600, 2], hudColor: "#ca8bff" }
];

// Lightweight Web Audio synth for Xonotic-style SFX
const audioCtx = typeof AudioContext !== 'undefined' ? new AudioContext() : null;
function playSfx(freq, dur = 0.08, type = 'sawtooth', vol = 0.06) {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.35), audioCtx.currentTime + dur);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
}

let shotNoise;
function playWeaponSound(weapon, volume) {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const [pitch, duration, wave, cutoff, noiseLevel] = weapon.sound;
    const variation = .88 + Math.random() * .24;
    playSfx(pitch * variation, duration, wave, volume);
    if (!shotNoise) {
        shotNoise = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
        const samples = shotNoise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = shotNoise;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff * variation;
    const envelope = audioCtx.createGain();
    const now = audioCtx.currentTime;
    envelope.gain.setValueAtTime(volume * noiseLevel, now);
    envelope.gain.exponentialRampToValueAtTime(.001, now + duration);
    noise.connect(filter).connect(envelope).connect(audioCtx.destination);
    noise.start(now, Math.random() * .7, duration);
}

const SAVE_KEY = 'gravegain3dc_roguelite_v1';
const MAP_KEY = 'gravegain3dc_map_v1';

const defaultUpgrades = () => ({
    scrap: 0,
    reflexes: 0,
    aim: 0,
    tactics: 0,
    maxHp: 0,
    regen: 0,
    speed: 0,
    jump: 0,
    fireRate: 0,
    damage: 0,
    scrapGain: 0
});
let upgrades = defaultUpgrades();
try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (saved) upgrades = { ...upgrades, ...saved };
} catch { /* ignore */ }
const saveUpgrades = () => {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(upgrades)); } catch { /* ignore */ }
};

let selectedMapId = MAP_LIST[0].id;
try {
    const savedMap = localStorage.getItem(MAP_KEY);
    if (savedMap && MAPS[savedMap]) selectedMapId = savedMap;
} catch { /* ignore */ }

const frameBlend = (blendAt60Fps, dt) => 1 - Math.pow(1 - blendAt60Fps, dt * 60);

const toColor3 = ([r, g, b]) => new BABYLON.Color3(r, g, b);

function createScene() {
    const scene = new BABYLON.Scene(engine);
    scene.skipPointerMovePicking = true;
    const glow = new BABYLON.GlowLayer('arena-glow', scene, { mainTextureRatio: 0.25, blurKernelSize: 16 });
    glow.intensity = 0.28;
    const projectileMaterials = new Map();
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;

    const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
    const dirLight = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-0.4, -1, -0.3), scene);
    // Visuals-only accent rig: rim fill + two arena spot uplights (no gameplay effect).
    const rimLight = new BABYLON.DirectionalLight('rim', new BABYLON.Vector3(0.5, -0.35, 0.6), scene);
    rimLight.intensity = 0.35;
    const spotA = new BABYLON.SpotLight('accentA', new BABYLON.Vector3(-30, 20, -30), new BABYLON.Vector3(0.35, -1, 0.35), 0.65, 2, scene);
    spotA.intensity = 0.7;
    spotA.range = 110;
    const spotB = new BABYLON.SpotLight('accentB', new BABYLON.Vector3(30, 20, 30), new BABYLON.Vector3(-0.35, -1, -0.35), 0.65, 2, scene);
    spotB.intensity = 0.55;
    spotB.range = 110;
    spotB.diffuse = new BABYLON.Color3(1, 0.25, 0.8);
    const hexToColor3 = (hex) => new BABYLON.Color3(
        parseInt(hex.slice(1, 3), 16) / 255,
        parseInt(hex.slice(3, 5), 16) / 255,
        parseInt(hex.slice(5, 7), 16) / 255
    );
    // Visuals-only decor animation state (rebuilt per map, never gameplay).
    const decorSpinners = [];
    let decorTime = 0;
    let decorPulseMat = null;
    let decorPulseBase = null;
    scene.onBeforeRenderObservable.add(() => {
        if (!decorSpinners.length) return;
        const dt = Math.min(0.05, engine.getDeltaTime() / 1000);
        if (dt <= 0) return;
        decorTime += dt;
        for (const d of decorSpinners) {
            if (d.spin) d.mesh.rotation.y += d.spin * dt;
            if (d.bobAmp) d.mesh.position.y = d.baseY + Math.sin(decorTime * d.bobSpeed + d.phase) * d.bobAmp;
        }
        if (decorPulseMat && decorPulseBase) {
            const k = 0.75 + 0.25 * Math.sin(decorTime * 2.1);
            decorPulseMat.emissiveColor = decorPulseBase.scale(k);
        }
    });

    const camera = new BABYLON.UniversalCamera('playerCam', new BABYLON.Vector3(0, 24, -44), scene);
    camera.minZ = 0.1;
    camera.fov = 1.05;

    const weaponView = createWeaponView(scene, camera, WEAPONS);
    const buildBotModel = createBotModels(scene);
    const alienMat = new BABYLON.StandardMaterial('simulated alien wireframe', scene);
    alienMat.diffuseColor = new BABYLON.Color3(0.1, 0.9, 1);
    alienMat.emissiveColor = new BABYLON.Color3(0.05, 0.8, 1);
    alienMat.wireframe = true;
    function buildAlienModel(root) {
        const pieces = [];
        const add = (mesh) => {
            mesh.parent = root;
            mesh.isPickable = false;
            mesh.material = alienMat;
            pieces.push(mesh);
            return mesh;
        };
        const body = add(BABYLON.MeshBuilder.CreateSphere('wireframe fauna body', { diameter: 1, segments: 8 }, scene));
        body.position.set(0, 0.05, 0);
        body.scaling.set(0.63, 0.39, 0.98);
        const head = add(BABYLON.MeshBuilder.CreatePolyhedron('wireframe fauna head', { type: 2, size: 0.47 }, scene));
        head.position.set(0, 0.18, 0.86);
        for (const side of [-1, 1]) {
            const eye = add(BABYLON.MeshBuilder.CreateSphere('wireframe fauna eye', { diameter: 0.12, segments: 6 }, scene));
            eye.position.set(side * 0.22, 0.28, 1.04);
            for (const fore of [-1, 1]) {
                const leg = add(BABYLON.MeshBuilder.CreateCylinder('wireframe fauna leg', { diameterTop: 0.08, diameterBottom: 0.13, height: 0.63, tessellation: 7 }, scene));
                leg.position.set(side * 0.38, -0.34, fore * 0.51);
                leg.rotation.z = side * -0.25;
            }
        }
        const tail = add(BABYLON.MeshBuilder.CreateCylinder('wireframe fauna tail', { diameterTop: 0.035, diameterBottom: 0.18, height: 0.8, tessellation: 7 }, scene));
        tail.position.set(0, 0.1, -0.82);
        tail.rotation.x = Math.PI / 2;
        return pieces;
    }
    const voiceToggle = document.getElementById('voice-toggle');
    const comms = createBotComms(audioCtx, camera, voiceToggle);
    const statsDialog = document.getElementById('stats-dialog');
    const stats = createPlayerStats(statsDialog);
    const wallNormal = BABYLON.Vector3.Zero();
    const wallContact = BABYLON.Vector3.Zero();
    let wallHold = 0;
    let wallUsed = false;
    let jumpQueued = false;
    let lowHealthWarned = false;

    function squadCallout(event, bot) {
        if (mode !== 'player') return;
        const speaker = bot ?? friendlies.reduce((closest, ally) =>
            !closest || BABYLON.Vector3.DistanceSquared(ally.mesh.position, camera.position) <
                BABYLON.Vector3.DistanceSquared(closest.mesh.position, camera.position) ? ally : closest, null);
        comms.say(event, speaker, friendlies.indexOf(speaker));
    }

    voiceToggle.addEventListener('change', () => comms.prepare());

    // Squad rally marker
    const rallyMarker = BABYLON.MeshBuilder.CreateTorus('rallyMarker', { diameter: 3.2, thickness: 0.25, tessellation: 24 }, scene);
    const rallyMat = new BABYLON.StandardMaterial('rallyMat', scene);
    rallyMat.diffuseColor = new BABYLON.Color3(0, 1, 0.75);
    rallyMat.emissiveColor = new BABYLON.Color3(0, 0.85, 0.65);
    rallyMarker.material = rallyMat;
    rallyMarker.isPickable = false;
    rallyMarker.isVisible = false;

    // Objective waypoint marker (points at the current fight during pushes).
    const objectiveMarker = BABYLON.MeshBuilder.CreateTorus('objectiveMarker', { diameter: 3, thickness: 0.28, tessellation: 24 }, scene);
    const objectiveMat = new BABYLON.StandardMaterial('objectiveMat', scene);
    objectiveMat.diffuseColor = new BABYLON.Color3(0.2, 0.9, 1);
    objectiveMat.emissiveColor = new BABYLON.Color3(0.1, 0.7, 1);
    objectiveMarker.material = objectiveMat;
    objectiveMarker.isPickable = false;
    objectiveMarker.isVisible = false;

    // Mission title cards (own overlay div, no dependency on other modules).
    let missionCardEl = null;
    let missionCardTimer = null;
    function showMissionCard(title, sub) {
        try {
            if (!missionCardEl) {
                missionCardEl = document.createElement('div');
                missionCardEl.id = 'op-mission-card';
                missionCardEl.style.cssText = 'position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:60;text-align:center;pointer-events:none;font-family:Verdana,sans-serif;';
                document.body.appendChild(missionCardEl);
            }
            missionCardEl.innerHTML = '';
            const t = document.createElement('div');
            t.textContent = title;
            t.style.cssText = 'font-size:30px;font-weight:800;letter-spacing:.12em;color:#ffd257;text-shadow:0 2px 18px rgba(0,0,0,.9);';
            const s = document.createElement('div');
            s.textContent = sub || '';
            s.style.cssText = 'margin-top:6px;font-size:14px;color:#e8ecf4;text-shadow:0 1px 10px rgba(0,0,0,.9);max-width:560px;';
            missionCardEl.appendChild(t);
            missionCardEl.appendChild(s);
            missionCardEl.style.display = 'block';
            missionCardEl.style.opacity = '1';
            missionCardEl.style.transition = 'opacity .6s';
            if (missionCardTimer) window.clearTimeout(missionCardTimer);
            missionCardTimer = window.setTimeout(() => { try { missionCardEl.style.opacity = '0'; } catch (_) {} }, 3600);
        } catch (_) { /* card is garnish */ }
    }
    function hideMissionCard() {
        try {
            if (missionCardTimer) window.clearTimeout(missionCardTimer);
            if (missionCardEl) missionCardEl.style.display = 'none';
        } catch (_) {}
    }

    // Persistent op completion (localStorage set of mission titles).
    const OPS_DONE_KEY = 'gg3dc_ops_done_v1';
    function loadOpsDone() {
        try {
            const raw = localStorage.getItem(OPS_DONE_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            return new Set(Array.isArray(arr) ? arr : []);
        } catch (_) { return new Set(); }
    }
    let opsDone = loadOpsDone();
    function markOpDone(title) {
        try {
            opsDone.add(title);
            localStorage.setItem(OPS_DONE_KEY, JSON.stringify(Array.from(opsDone)));
        } catch (_) {}
    }

    // Linear-ops extraction beacon (gold ring + rising beam).
    const extractMarker = BABYLON.MeshBuilder.CreateTorus('extractMarker', { diameter: 4.5, thickness: 0.35, tessellation: 32 }, scene);
    const extractMat = new BABYLON.StandardMaterial('extractMat', scene);
    extractMat.diffuseColor = new BABYLON.Color3(1.0, 0.75, 0.2);
    extractMat.emissiveColor = new BABYLON.Color3(1.0, 0.6, 0.1);
    extractMarker.material = extractMat;
    extractMarker.isPickable = false;
    extractMarker.isVisible = false;
    const extractBeam = BABYLON.MeshBuilder.CreateCylinder('extractBeam', { height: 30, diameterTop: 1.2, diameterBottom: 3.2, tessellation: 12 }, scene);
    const extractBeamMat = new BABYLON.StandardMaterial('extractBeamMat', scene);
    extractBeamMat.emissiveColor = new BABYLON.Color3(1.0, 0.7, 0.15);
    extractBeamMat.alpha = 0.35;
    extractBeam.material = extractBeamMat;
    extractBeam.isPickable = false;
    extractBeam.isVisible = false;

    let currentMap = MAPS[selectedMapId];
    const mapMeshes = [];
    const mapMaterials = [];
    const solidBlocks = [];

    function makeMaterial(name, diffuseArr, emissiveArr) {
        const mat = new BABYLON.StandardMaterial(name, scene);
        mat.diffuseColor = toColor3(diffuseArr);
        mat.emissiveColor = toColor3(emissiveArr);
        mat.specularColor = new BABYLON.Color3(0.25, 0.28, 0.35);
        mat.specularPower = 64;
        mapMaterials.push(mat);
        return mat;
    }

    function updateMapSelectionUI() {
        document.getElementById('map-label').textContent = `MAP: ${currentMap.name}`;
        document.querySelectorAll('.map-card').forEach(card => {
            card.classList.toggle('selected', card.dataset.mapId === currentMap.id);
        });
    }

    function loadMap(mapId, extraBlocks = []) {
        const nextMap = MAPS[mapId] || CAMPAIGN_MAPS[mapId] || MAP_LIST[0];
        selectedMapId = nextMap.id;
        currentMap = extraBlocks.length ? { ...nextMap, blocks: [...nextMap.blocks, ...extraBlocks] } : nextMap;
        try { localStorage.setItem(MAP_KEY, selectedMapId); } catch { /* ignore */ }

        while (mapMeshes.length) mapMeshes.pop().dispose();
        while (mapMaterials.length) mapMaterials.pop().dispose();
        solidBlocks.length = 0;

        const [cr, cg, cb, ca] = currentMap.clearColor;
        scene.clearColor = new BABYLON.Color4(cr, cg, cb, ca);
        scene.fogColor = toColor3(currentMap.fogColor);
        scene.fogDensity = currentMap.fogDensity;

        hemi.diffuse = toColor3(currentMap.hemiColor);
        hemi.intensity = currentMap.hemiIntensity;
        hemi.groundColor = toColor3(currentMap.fogColor);
        dirLight.diffuse = toColor3(currentMap.dirColor);
        dirLight.intensity = currentMap.dirIntensity;
        dirLight.specular = new BABYLON.Color3(0.6, 0.65, 0.75);
        // Retint the accent rig from the map accent (visuals only).
        const accent = hexToColor3(currentMap.accent || '#00f0ff');
        rimLight.diffuse = accent;
        spotA.diffuse = accent;
        const hbSpot = currentMap.halfBound || 62;
        spotA.position.set(-hbSpot * 0.6, 20, -hbSpot * 0.6);
        spotB.position.set(hbSpot * 0.6, 20, hbSpot * 0.6);

        if (currentMap.hasFloor) {
            const floor = BABYLON.MeshBuilder.CreateGround('floor', { width: currentMap.floorSize, height: currentMap.floorSize }, scene);
            floor.material = makeMaterial('floorMat', currentMap.floorColor, currentMap.floorEmissive);
            floor.isPickable = true;
            mapMeshes.push(floor);
        }

        const mats = {
            primary: makeMaterial('matPrimary', currentMap.palette.primary, currentMap.palette.primaryEmissive),
            platform: makeMaterial('matPlatform', currentMap.palette.platform, currentMap.palette.platformEmissive),
            trim: makeMaterial('matTrim', currentMap.palette.trim, currentMap.palette.trimEmissive),
            pad: makeMaterial('matPad', currentMap.palette.pad, currentMap.palette.padEmissive)
        };

        currentMap.blocks.forEach((b, idx) => {
            const box = BABYLON.MeshBuilder.CreateBox(`blk_${idx}`, { width: b.w, height: b.h, depth: b.d }, scene);
            box.position.set(b.x, b.y, b.z);
            box.material = mats[b.style] || mats.primary;
            const isSolid = b.solid !== false;
            box.isPickable = isSolid;
            mapMeshes.push(box);

            if (isSolid) {
                solidBlocks.push({
                    x: b.x, y: b.y, z: b.z,
                    w: b.w, h: b.h, d: b.d,
                    minX: b.x - b.w / 2, maxX: b.x + b.w / 2,
                    minY: b.y - b.h / 2, maxY: b.y + b.h / 2,
                    minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2
                });
            }
        });

        currentMap.jumpPads.forEach((pad, idx) => {
            const cyl = BABYLON.MeshBuilder.CreateCylinder(`pad_${idx}`, { diameter: pad.radius * 1.7, height: 0.35 }, scene);
            cyl.position.set(pad.x, pad.y + 0.18, pad.z);
            cyl.material = mats.pad;
            cyl.isPickable = false;
            mapMeshes.push(cyl);
        });

        // --- Visuals-only decor: non-pickable, non-colliding, disposed with the map ---
        decorSpinners.length = 0;
        decorPulseMat = null;
        decorPulseBase = null;
        const decorMat = makeMaterial('matDecor', [0.05, 0.06, 0.1], currentMap.palette.trimEmissive);
        decorPulseBase = hexToColor3(currentMap.accent || '#00f0ff').scale(0.9);
        decorMat.emissiveColor = decorPulseBase.clone();
        decorPulseMat = decorMat;
        const hbDecor = currentMap.halfBound || 62;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            const beacon = BABYLON.MeshBuilder.CreateSphere(`decor_beacon_${sx}_${sz}`, { diameter: 0.9, segments: 8 }, scene);
            beacon.position.set(sx * hbDecor * 0.88, 7, sz * hbDecor * 0.88);
            beacon.material = decorMat;
            beacon.isPickable = false;
            mapMeshes.push(beacon);
            decorSpinners.push({ mesh: beacon, baseY: 7, bobAmp: 0.6, bobSpeed: 1.2, phase: (sx + sz) * 1.3 });
        }
        const halo = BABYLON.MeshBuilder.CreateTorus('decor_halo', { diameter: 11, thickness: 0.28, tessellation: 48 }, scene);
        halo.position.set(0, 13.5, 0);
        halo.rotation.x = Math.PI / 2;
        halo.material = decorMat;
        halo.isPickable = false;
        mapMeshes.push(halo);
        decorSpinners.push({ mesh: halo, spin: 0.25, baseY: 13.5, bobAmp: 0.4, bobSpeed: 0.7, phase: 0 });
        currentMap.jumpPads.forEach((pad, pi) => {
            const beam = BABYLON.MeshBuilder.CreateCylinder(`decor_beam_${pi}`, { diameterTop: 0.45, diameterBottom: 0.9, height: 7, tessellation: 8 }, scene);
            beam.position.set(pad.x, pad.y + 3.8, pad.z);
            beam.material = mats.pad;
            beam.isPickable = false;
            mapMeshes.push(beam);
        });

        updateMapSelectionUI();
    }

    // Build Map Selector UI once on startup
    const mapSelectorEl = document.getElementById('map-selector');
    MAP_LIST.forEach(map => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'map-card';
        card.dataset.mapId = map.id;
        card.style.setProperty('--map-accent', map.accent);
        card.style.setProperty('--map-glow', `${map.accent}55`);
        card.innerHTML = `<div class="map-card-title">${map.name}</div><div class="map-card-tagline">${map.tagline}</div>`;
        card.addEventListener('click', () => loadMap(map.id));
        mapSelectorEl.appendChild(card);
    });

    // Game state
    let mode = 'menu'; // 'menu' | 'player' | 'autobattler' | 'rts'
    let campaignActive = false;
    let campaignMission = 0;
    let campaignStartMission = 0;
    let campaignWave = 0;
    let campaignKillsLeft = 0;
    let campaignAdvanceTimer = null;
    let awaitingExtraction = false;
    let extractionZone = null;
    const campaignMissions = [
        {
            title: '01 · DROP ZONE', map: 'cyber_courtyard',
            briefing: 'Touchdown at Landing Zone Kilo. Secure the south approach, use the emergency pod shells as cover, and stop two hostile pushes before the beacon is overrun.',
            objective: 'Clear the southern probe, then defeat the central-deck reinforcements.',
            blocks: [
                { x: -8, y: 1.05, z: -14, w: 5.4, h: 2.1, d: 1.1, style: 'trim' },
                { x: 8, y: 1.05, z: -14, w: 5.4, h: 2.1, d: 1.1, style: 'trim' },
                { x: -18, y: 2.4, z: -31, w: 1.1, h: 4.8, d: 1.1, style: 'pad' },
                { x: 18, y: 2.4, z: -31, w: 1.1, h: 4.8, d: 1.1, style: 'pad' }
            ],
            waves: [
                { soldiers: 2, wildlife: 0, cue: 'CONTACT · two riflemen are probing from the central deck. Close the distance through the pod-shell cover.', spawns: [[-24, 4, 0], [0, 4, 0]] },
                { soldiers: 2, wildlife: 0, cue: 'REINFORCEMENTS · two soldiers are crossing the north lane. Use the side balconies to break their firing line.', spawns: [[24, 4, 0], [0, 0, 34]] }
            ]
        },
        {
            title: '02 · CARGO BREACH', map: 'cargo_shipment',
            briefing: 'A hostile patrol has occupied the supply yard. Clear the ground lane first, then sweep the elevated freight stacks where unclassified fauna have appeared.',
            objective: 'Break the ground patrol and clear both elevated fauna contacts.',
            blocks: [
                { x: 0, y: 2.25, z: 0, w: 3.2, h: 4.5, d: 3.2, style: 'trim' },
                { x: -17, y: 1.2, z: 8, w: 5, h: 2.4, d: 1, style: 'primary' },
                { x: 17, y: 1.2, z: -8, w: 5, h: 2.4, d: 1, style: 'primary' }
            ],
            waves: [
                { soldiers: 3, wildlife: 0, cue: 'GROUND LANE · three soldiers are holding the container crossfire. Flank through the open freight corridors.', spawns: [[0, 0, 17], [-12, 0, 21], [12, 0, 21]] },
                { soldiers: 0, wildlife: 2, cue: 'ROOF CONTACT · wireframe fauna have dropped onto the upper stacks. Use jump pads or the container ramps to meet them.', spawns: [[-22.5, 4.2, 0], [22.5, 4.2, 0]] }
            ]
        },
        {
            title: '03 · UNKNOWN ECOLOGY', map: 'void_spires',
            briefing: 'The destination field guide has no match for these animals. Fight across separated platforms, watch your footing above the void, and observe how the pack changes its approach.',
            objective: 'Survive the south-deck pack, then clear the central-spire pack.',
            blocks: [
                { x: -14, y: 2, z: -10, w: 8, h: 1, d: 7, style: 'platform' },
                { x: 14, y: 2, z: 10, w: 8, h: 1, d: 7, style: 'platform' },
                { x: 0, y: 3.5, z: 0, w: 7, h: 1, d: 7, style: 'trim' }
            ],
            waves: [
                { soldiers: 0, wildlife: 2, cue: 'PACK A · two wireframe fauna are closing along the south deck. Keep to the platform and use the central jump route.', spawns: [[-6, 0, 29], [6, 0, 29]] },
                { soldiers: 0, wildlife: 2, cue: 'PACK B · two more signatures entered from the high spires. Their approach crosses the exposed center; keep moving between cover points.', spawns: [[-28, 6, 0], [28, 6, 0]] }
            ]
        },
        {
            title: '04 · FOUNDRY RAID', map: 'magma_foundry',
            briefing: 'Hostile troops and native fauna are converging on the colony relay. Lava trenches cut off the shortest route; take the raised catwalks and watch both flanks.',
            objective: 'Defeat the relay-screening patrol and the mixed flank assault.',
            blocks: [
                { x: -8.5, y: 1.1, z: -10, w: 5.5, h: 2.2, d: 1.1, style: 'trim' },
                { x: 8.5, y: 1.1, z: 10, w: 5.5, h: 2.2, d: 1.1, style: 'trim' },
                { x: 0, y: 4.8, z: -18, w: 2.2, h: 2, d: 2.2, style: 'pad' }
            ],
            waves: [
                { soldiers: 2, wildlife: 1, cue: 'RELAY APPROACH · two soldiers screen one fauna model. Break the firing lane from behind the furnace bunker.', spawns: [[-28, 5, 14], [28, 5, 14], [0, 0, 34]] },
                { soldiers: 2, wildlife: 2, cue: 'FLANK ASSAULT · soldiers pressure the west catwalk as fauna rush the east. Choose which threat to intercept first.', spawns: [[-32, 0, 0], [-28, 5, -16], [32, 0, 0], [28, 5, -16]] }
            ]
        },
        {
            track: 'SIM', num: 5,
            title: '05 · COLONY SHIELD', map: 'cyber_courtyard',
            briefing: 'Final readiness test: a coordinated mixed force is attacking the colony shield corridor. Rally your two companions, control the center, and keep the approach lane open.',
            objective: 'Clear the shield vanguard, then stop the converging final push.',
            blocks: [
                { x: -10, y: 1.1, z: -4, w: 1.2, h: 2.2, d: 6, style: 'trim' },
                { x: 10, y: 1.1, z: 4, w: 1.2, h: 2.2, d: 6, style: 'trim' },
                { x: -5, y: 1.6, z: 10, w: 4, h: 3.2, d: 1.2, style: 'platform' },
                { x: 5, y: 1.6, z: -10, w: 4, h: 3.2, d: 1.2, style: 'platform' }
            ],
            waves: [
                { soldiers: 3, wildlife: 2, cue: 'SHIELD VANGUARD · three soldiers establish crossfire while two fauna models rush the gaps. Use the new inner barricades to split the push.', spawns: [[-24, 4, 0], [24, 4, 0], [0, 4, 0], [-16, 0, 30], [16, 0, 30]] },
                { soldiers: 2, wildlife: 2, cue: 'FINAL PUSH · four hostiles converge on the landing corridor from opposite sides. Break their formation before they surround the squad.', spawns: [[0, 0, 34], [-24, 4, 0], [16, 0, 30], [24, 4, 0]] }
            ]
        }
    ];
    campaignMissions.forEach((m, i) => { if (!m.track) m.track = 'SIM'; if (!m.num) m.num = i + 1; });
    for (const op of OP_MISSIONS) campaignMissions.push(op);
    let menuAngle = 0;
    const rallyPoint = new BABYLON.Vector3(0, 0, 0);
    const autoUpgrade = (team, key) => (mode === 'autobattler' && team === 'friendly') ? upgrades[key] : 0;

    const player = {
        pos: new BABYLON.Vector3(0, 0, -34),
        vel: new BABYLON.Vector3(0, 0, 0),
        grounded: true,
        padCooldown: 0,
        padFlightTimer: 0,
        hp: 100,
        score: 0,
        weaponIdx: 0,
        weaponHeat: WEAPONS.map(() => 0),
        weaponOverheated: WEAPONS.map(() => false),
        fireTimer: 0,
        dashTimer: 0
    };

    const friendlies = [];
    const enemies = [];
    const projectiles = [];
    const voxelDebris = [];
    // Visual-only transient effects (hit sparks, death bursts, projectile trails).
    // Meshes are cosmetic: they never affect damage, AI, or game rules.
    const effects = [];
    const effectMats = new Map();
    function spawnFlash(position, color, size = 1, life = 0.28) {
        const key = color.r.toFixed(2) + ',' + color.g.toFixed(2) + ',' + color.b.toFixed(2);
        if (!effectMats.has(key)) {
            const mat = new BABYLON.StandardMaterial('effect-flash-' + key, scene);
            mat.emissiveColor = color;
            mat.disableLighting = true;
            effectMats.set(key, mat);
        }
        const mesh = BABYLON.MeshBuilder.CreateSphere('effect flash', { diameter: 0.5, segments: 6 }, scene);
        mesh.position.copyFrom(position);
        mesh.material = effectMats.get(key);
        mesh.isPickable = false;
        effects.push({ mesh, size, life, maxLife: life });
        if (effects.length > 96) effects.shift().mesh.dispose();
    }
    function updateEffects(dt) {
        for (let i = effects.length - 1; i >= 0; i--) {
            const fx = effects[i];
            fx.life -= dt;
            if (fx.life <= 0) {
                fx.mesh.dispose();
                effects.splice(i, 1);
                continue;
            }
            const t = 1 - fx.life / fx.maxLife;
            const s = fx.size * (0.6 + t * 2.2);
            fx.mesh.scaling.set(s, s, s);
        }
    }
    const salvage = [];
    const salvageMat = new BABYLON.StandardMaterial('salvage', scene);
    salvageMat.emissiveColor = new BABYLON.Color3(1, .72, .12);
    let scrap = 0;
    let squadHolding = false;

    function dropScrap(position) {
        let surface = currentMap.hasFloor ? 0 : -Infinity;
        for (const block of solidBlocks) {
            if (position.x >= block.minX && position.x <= block.maxX &&
                position.z >= block.minZ && position.z <= block.maxZ && block.maxY < position.y - .2) {
                surface = Math.max(surface, block.maxY);
            }
        }
        if (!currentMap.hasFloor && !Number.isFinite(surface)) return;
        const mesh = BABYLON.MeshBuilder.CreateTorus('scrap pickup', {
            diameter: .68, thickness: .17, tessellation: 6
        }, scene);
        mesh.position.copyFrom(position);
        if (Number.isFinite(surface)) mesh.position.y = surface + .85;
        mesh.material = salvageMat;
        mesh.isPickable = false;
        salvage.push({ mesh, y: mesh.position.y, age: 0 });
        if (salvage.length > 32) salvage.shift().mesh.dispose();
    }

    function updateScrap(dt) {
        for (let i = salvage.length - 1; i >= 0; i--) {
            const item = salvage[i];
            item.age += dt;
            item.mesh.position.y = item.y + Math.sin(item.age * 4) * .24;
            item.mesh.rotation.set(item.age * 1.8, item.age * 2.4, .4);
            const collected = BABYLON.Vector3.Distance(camera.position, item.mesh.position) < 2.2;
            if (collected) {
                scrap++;
                playSfx(780, .13, 'triangle', .05);
            }
            if (collected || item.age >= 30) {
                item.mesh.dispose();
                salvage.splice(i, 1);
            }
        }
    }

    function fractureBot(bot, damage, impact, blast) {
        if (!(damage > 0)) return;
        bot.hp -= damage;
        bot.mesh.computeWorldMatrix(true);
        const cells = bot.voxels.map(cell => {
            cell.computeWorldMatrix(true);
            return { cell, distance: BABYLON.Vector3.DistanceSquared(cell.getAbsolutePosition(), impact) };
        });
        cells.sort((a, b) => a.distance - b.distance);
        const count = bot.hp <= 0 ? cells.length : Math.min(cells.length - 1,
            Math.max(1, Math.ceil(cells.length * Math.min(0.45, damage / bot.maxHp) * (blast ? 0.85 : 0.55))));
        const removed = new Set();
        for (let i = 0; i < count; i++) {
            const { cell } = cells[i];
            cell.setParent(null);
            const velocity = cell.position.subtract(impact);
            const length = velocity.length();
            if (length > 0) velocity.scaleInPlace((blast ? 13 : 5) / length);
            velocity.y += 3 + Math.random() * 4;
            voxelDebris.push({ cell, velocity, size: cell.scaling.clone(), life: 0.65 + Math.random() * 0.35 });
            removed.add(cell);
        }
        bot.voxels = bot.voxels.filter(cell => !removed.has(cell));
        while (voxelDebris.length > 128) voxelDebris.shift().cell.dispose();
        if (bot.hp <= 0) {
            const burstColor = bot.alien
                ? new BABYLON.Color3(0.1, 0.9, 1)
                : bot.team === 'friendly'
                    ? new BABYLON.Color3(0.38, 1, 0.47)
                    : new BABYLON.Color3(1, 0.57, 0.14);
            spawnFlash(impact, burstColor, 2.6, 0.4);
        }
    }

    function updateVoxelDebris(dt) {
        for (let i = voxelDebris.length - 1; i >= 0; i--) {
            const chunk = voxelDebris[i];
            chunk.life -= dt;
            if (chunk.life <= 0) {
                chunk.cell.dispose();
                voxelDebris.splice(i, 1);
                continue;
            }
            chunk.velocity.y -= GRAVITY * dt;
            chunk.cell.position.addInPlace(chunk.velocity.scale(dt));
            chunk.cell.rotation.x += 5 * dt;
            chunk.cell.rotation.z += 3 * dt;
            chunk.size.scaleToRef(Math.min(1, chunk.life * 5), chunk.cell.scaling);
        }
    }

    function pickSpawn(list, idx = null) {
        const arr = list && list.length ? list : [[0, 0, 0]];
        return arr[idx !== null ? idx % arr.length : Math.floor(Math.random() * arr.length)];
    }

    function createBot(team, spawnCoord, melee = false, alien = false) {
        const [sx, sy, sz] = spawnCoord;
        const mesh = new BABYLON.TransformNode(team + (melee ? ' melee bot' : ' ranged bot'), scene);
        mesh.position.set(sx, sy + 1.1, sz);
        const maxHp = 100 + autoUpgrade(team, 'maxHp') * 25 - (team === 'friendly' ? 0 : 10);
        return {
            team,
            alien,
            mesh,
            voxels: alien ? buildAlienModel(mesh) : buildBotModel(mesh, team, melee),
            melee,
            windup: 0,
            rank: 0,
            cover: null,
            coverTimer: 0,
            hurtTimer: 0,
            action: 'Following',
            pos: new BABYLON.Vector3(sx, sy, sz),
            vel: new BABYLON.Vector3(0, 0, 0),
            hp: maxHp,
            maxHp,
            gaitPhase: 0,
            fireTimer: Math.random() * 0.5,
            strafeDir: Math.random() < 0.5 ? 1 : -1,
            strafeTimer: 0.6 + Math.random() * 0.8,
            jumpTimer: 0.5 + Math.random() * 1.2,
            grounded: true,
            padCooldown: 0,
            padFlightTimer: 0,
            lives: 3
        };
    }

    function respawnBot(bot) {
        const list = bot.team === 'friendly' ? currentMap.friendlySpawns : currentMap.enemySpawns;
        const [sx, sy, sz] = pickSpawn(list, mode === 'player' && bot.team === 'friendly' ? friendlies.indexOf(bot) + 1 : null);
        bot.hp = bot.maxHp;
        bot.dead = false;
        bot.voxels.forEach(cell => cell.dispose());
        bot.voxels = bot.alien ? buildAlienModel(bot.mesh) : buildBotModel(bot.mesh, bot.team, bot.melee);
        bot.windup = 0;
        bot.cover = null;
        bot.coverTimer = bot.hurtTimer = 0;
        bot.gaitPhase = 0;
        bot.mesh.rotation.set(0, 0, 0);
        bot.mesh.scaling.setAll(1);
        bot.pos.set(sx, sy, sz);
        bot.vel.set(0, 0, 0);
        bot.grounded = true;
        bot.padCooldown = 0;
        bot.padFlightTimer = 0;
        bot.atCover = false;
        bot.mesh.position.set(sx, sy + 1.1, sz);
    }

    function respawnPlayer() {
        const [px, py, pz] = currentMap.playerSpawn;
        player.pos.set(px, py, pz);
        player.vel.set(0, 0, 0);
        player.grounded = true;
        player.padCooldown = 0;
        player.padFlightTimer = 0;
        player.hp = 100;
        wallHold = 0;
        wallUsed = false;
        lowHealthWarned = false;
        camera.position.set(px, py + PLAYER_HEIGHT, pz);
    }

    function losePlayer() {
        stats.record('deaths');
        playSfx(140, 0.2, 'sawtooth', 0.07);
        respawnPlayer();
    }

    function damagePlayer(amount) {
        if ((window.frameElement?.id === "game-frame" && window.parent.GGGTestCheats?.isGodMode(window))) return;
        player.hp -= amount;
        if (player.hp <= 0) losePlayer();
        else if (player.hp <= 30 && !lowHealthWarned) {
            lowHealthWarned = true;
            squadCallout('low');
        }
    }

    function clearEntities() {
        friendlies.forEach(b => b.mesh.dispose());
        enemies.forEach(b => b.mesh.dispose());
        projectiles.forEach(p => p.mesh.dispose());
        voxelDebris.forEach(chunk => chunk.cell.dispose());
        voxelDebris.length = 0;
        effects.forEach(fx => fx.mesh.dispose());
        effects.length = 0;
        salvage.forEach(item => item.mesh.dispose());
        salvage.length = 0;
        friendlies.length = 0;
        enemies.length = 0;
        projectiles.length = 0;
    }

    function spawnEnemyWave(count = 5, aliens = 0, spawnPoints = null) {
        for (let i = 0; i < count; i++) {
            const alien = i >= count - aliens;
            enemies.push(createBot('enemy', pickSpawn(spawnPoints || currentMap.enemySpawns, i), alien || i % 3 === 1, alien));
        }
    }

    // Shared map AABB collision, jump pad & hazard physics (pos = entity feet)
    function moveEntityWithMap(pos, vel, radius, height, dt, entityState, contact) {
        // 1. Horizontal movement + wall/block AABB pushout
        contact?.setAll(0);
        pos.x += vel.x * dt;
        pos.z += vel.z * dt;

        for (const b of solidBlocks) {
            if (pos.y + height > b.minY && pos.y + 0.45 < b.maxY) {
                const halfW = b.w / 2 + radius;
                const halfD = b.d / 2 + radius;
                const dx = pos.x - b.x;
                const dz = pos.z - b.z;
                const ox = halfW - Math.abs(dx);
                const oz = halfD - Math.abs(dz);
                if (ox > 0 && oz > 0) {
                    if (ox < oz) {
                        pos.x += dx >= 0 ? ox : -ox;
                        vel.x = 0;
                        contact?.set(Math.sign(dx) || 1, 0, 0);
                    } else {
                        pos.z += dz >= 0 ? oz : -oz;
                        vel.z = 0;
                        contact?.set(0, 0, Math.sign(dz) || 1);
                    }
                }
            }
        }

        // 2. Vertical movement + floor/platform landing + ceiling clamp
        const prevY = pos.y;
        pos.y += vel.y * dt;
        let supportY = currentMap.hasFloor ? 0 : -Infinity;

        for (const b of solidBlocks) {
            if (Math.abs(pos.x - b.x) < b.w / 2 + radius * 0.85 &&
                Math.abs(pos.z - b.z) < b.d / 2 + radius * 0.85) {
                if (vel.y <= 0 && prevY >= b.maxY - 0.55 && pos.y <= b.maxY) {
                    supportY = Math.max(supportY, b.maxY);
                } else if (vel.y > 0 && prevY + height <= b.minY + 0.3 && pos.y + height >= b.minY) {
                    pos.y = b.minY - height;
                    vel.y = 0;
                }
            }
        }

        if (pos.y <= supportY) {
            pos.y = supportY;
            vel.y = 0;
            entityState.grounded = true;
            entityState.padFlightTimer = 0;
        } else {
            entityState.grounded = false;
        }

        pos.x = Math.max(-currentMap.halfBound, Math.min(currentMap.halfBound, pos.x));
        pos.z = Math.max(-currentMap.halfBound, Math.min(currentMap.halfBound, pos.z));

        // 3. Jump pads
        let jumpedPad = false;
        entityState.padCooldown = Math.max(0, (entityState.padCooldown || 0) - dt);
        if (entityState.padCooldown <= 0) {
            for (const pad of currentMap.jumpPads) {
                if (Math.hypot(pos.x - pad.x, pos.z - pad.z) < pad.radius && Math.abs(pos.y - pad.y) < 1.2) {
                    if (pad.vx !== 0 || pad.vz !== 0) {
                        vel.x = pad.vx;
                        vel.z = pad.vz;
                        entityState.padFlightTimer = 0.95;
                    }
                    vel.y = pad.vy;
                    entityState.grounded = false;
                    entityState.padCooldown = 0.28;
                    jumpedPad = true;
                    break;
                }
            }
        }

        // 4. Hazards (e.g. magma channels)
        let hazardDmg = 0;
        for (const hz of currentMap.hazards) {
            if (Math.abs(pos.x - hz.x) < hz.w / 2 && Math.abs(pos.z - hz.z) < hz.d / 2 && pos.y <= hz.maxY) {
                hazardDmg += hz.dps * dt + (vel.y <= 0.5 ? 18 : 0);
                vel.y = Math.max(vel.y, hz.bounceVy);
                entityState.grounded = false;
            }
        }

        const fellInVoid = currentMap.voidY !== null && pos.y < currentMap.voidY;
        return { jumpedPad, hazardDmg, fellInVoid };
    }

    function hasSurfaceBelow(x, z, footY) {
        if (currentMap.hasFloor) return true;
        for (const b of solidBlocks) {
            if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && b.maxY <= footY + 0.6) {
                return true;
            }
        }
        return false;
    }

    function findDeckCenter(x, z, footY) {
        let best = null;
        let bestArea = -1;
        for (const b of solidBlocks) {
            if (x >= b.minX - 0.8 && x <= b.maxX + 0.8 && z >= b.minZ - 0.8 && z <= b.maxZ + 0.8 && Math.abs(b.maxY - footY) < 0.8) {
                const area = b.w * b.d;
                if (area > bestArea) {
                    bestArea = area;
                    best = b;
                }
            }
        }
        return best ? { x: best.x, z: best.z } : { x: 0, z: 0 };
    }

    function isInsideHazard(x, z, footY) {
        for (const hz of currentMap.hazards) {
            if (Math.abs(x - hz.x) < hz.w / 2 + 0.4 && Math.abs(z - hz.z) < hz.d / 2 + 0.4 && footY <= hz.maxY + 0.6) {
                return true;
            }
        }
        return false;
    }

    // UI Elements
    const overlay = document.getElementById('overlay');
    const upgradeModal = document.getElementById('upgrade-modal');
    const rtsBar = document.getElementById('rts-bar');
    const rtsAddBtn = document.getElementById('rts-add-bot');
    const rtsHint = document.getElementById('rts-hint');
    const livesBox = document.getElementById('lives-box');
    const mobileControls = document.getElementById('mobile-controls');
    const crosshair = document.getElementById('crosshair');
    const campaignStatus = document.getElementById('campaign-status');
    const campaignBriefingEl = document.getElementById('campaign-briefing');
    const campaignObjectiveEl = document.getElementById('campaign-objective');

    function beginCampaignMission(index) {
        campaignMission = index;
        if (index >= campaignMissions.length) {
            campaignActive = false;
            campaignBriefingEl.textContent = 'Training sequence complete · LuckyStarShip420 simulator clear';
            campaignObjectiveEl.textContent = `Exercise ${campaignStartMission + 1} through ${campaignMissions.length} complete. You are cleared for the unknown planetfall.`;
            return;
        }
        awaitingExtraction = false;
        extractionZone = null;
        extractMarker.isVisible = false;
        extractBeam.isVisible = false;
        const mission = campaignMissions[index];
        loadMap(mission.map, mission.blocks);
        clearEntities();
        respawnPlayer();
        friendlies.push(createBot('friendly', pickSpawn(currentMap.friendlySpawns, 1)));
        friendlies.push(createBot('friendly', pickSpawn(currentMap.friendlySpawns, 2)));
        campaignWave = 0;
        objectiveMarker.isVisible = false;
        try {
            const mapDef = (typeof CAMPAIGN_MAPS !== 'undefined' && CAMPAIGN_MAPS[mission.map]) || null;
            showMissionCard(mission.title, (mapDef && mapDef.tagline) || mission.briefing);
        } catch (_) {}
        const trackLabel = mission.track || 'SIM';
        const missionNo = mission.num || (index + 1);
        document.getElementById('campaign-title').textContent = `LUCKYSTARSHIP 420 · ${trackLabel} ${missionNo}/${trackLabel === 'OP' ? OP_MISSIONS.length : campaignMissions.length} · ${mission.title}`;
        campaignBriefingEl.textContent = mission.briefing;
        campaignObjectiveEl.textContent = mission.objective;
        document.getElementById('mode-label').textContent = `MODE: CAMPAIGN ${trackLabel} ${missionNo}`;
        player.score = 0;
        window.setTimeout(() => {
            if (campaignActive && mode === 'player' && campaignMission === index) beginCampaignWave(0);
        }, 900);
    }

    function updateObjectiveWaypoint(dt) {
        if (!campaignActive || mode !== 'player' || awaitingExtraction) {
            objectiveMarker.isVisible = false;
            return;
        }
        let sx = 0, sz = 0, sy = 0, n = 0;
        for (const e of enemies) {
            if (!e || e.dead || !e.mesh) continue;
            sx += e.mesh.position.x; sy += e.mesh.position.y; sz += e.mesh.position.z; n++;
        }
        if (!n) { objectiveMarker.isVisible = false; return; }
        objectiveMarker.position.set(sx / n, sy / n + 3, sz / n);
        objectiveMarker.rotation.y += (dt || 0.016) * 1.2;
        objectiveMarker.isVisible = true;
    }

    function checkExtraction(dt) {
        if (!awaitingExtraction || !extractionZone || mode !== 'player') return;
        extractMarker.rotation.y += (dt || 0.016) * 1.6;
        const dx = player.pos.x - extractionZone.x;
        const dz = player.pos.z - extractionZone.z;
        const r = extractionZone.r || 6;
        if (dx * dx + dz * dz <= r * r) {
            const label = (extractionZone && extractionZone.label) || 'Extraction';
            const finished = campaignMissions[campaignMission];
            awaitingExtraction = false;
            extractionZone = null;
            extractMarker.isVisible = false;
            extractBeam.isVisible = false;
            objectiveMarker.isVisible = false;
            campaignObjectiveEl.textContent = `${label} reached — exfiltrating…`;
            playSfx(660, 0.3, 'sine', 0.2);
            playSfx(880, 0.25, 'sine', 0.15);
            if (finished && finished.track === 'OP') {
                markOpDone(finished.title);
                refreshOpsMenu();
                try { showMissionCard('OP ' + finished.num + ' COMPLETE', label + ' secured. Outstanding work, soldier.'); } catch (_) {}
            }
            campaignAdvanceTimer = window.setTimeout(() => {
                if (campaignActive && mode === 'player') beginCampaignMission(campaignMission + 1);
            }, 2200);
        }
    }

    function beginCampaignWave(index) {
        const mission = campaignMissions[campaignMission];
        if (!mission || index >= mission.waves.length) {
            if (mission && mission.extraction) {
                awaitingExtraction = true;
                extractionZone = mission.extraction;
                extractMarker.position.set(extractionZone.x, (extractionZone.y || 0) + 1, extractionZone.z);
                extractBeam.position.set(extractionZone.x, (extractionZone.y || 0) + 15, extractionZone.z);
                extractMarker.isVisible = true;
                extractBeam.isVisible = true;
                campaignObjectiveEl.textContent = `Route clear — reach EXTRACTION (${extractionZone.label || 'exit'})!`;
                return;
            }
            campaignObjectiveEl.textContent = 'Exercise clear · preparing the next simulator scenario…';
            campaignAdvanceTimer = window.setTimeout(() => {
                if (campaignActive && mode === 'player') beginCampaignMission(campaignMission + 1);
            }, 1800);
            return;
        }
        campaignWave = index;
        const wave = mission.waves[index];
        campaignKillsLeft = wave.soldiers + wave.wildlife;
        campaignBriefingEl.textContent = wave.cue;
        campaignObjectiveEl.textContent = `${mission.objective} · Push ${index + 1}/${mission.waves.length}`;
        spawnEnemyWave(campaignKillsLeft, wave.wildlife, wave.spawns);
    }

    function startMode(newMode, startMission = 0) {
        if (campaignAdvanceTimer) window.clearTimeout(campaignAdvanceTimer);
        campaignAdvanceTimer = null;
        const isCampaign = newMode === 'campaign';
        campaignActive = isCampaign;
        loadMap(selectedMapId);
        clearHeldInput();
        comms.reset();
        if (audioCtx?.state === 'suspended') audioCtx.resume().catch(() => {});
        mode = isCampaign ? 'player' : newMode;
        weaponView.setVisible(mode === 'player');
        player.fireTimer = 0;
        scrap = 0;
        squadHolding = false;
        squadOrderLabel.setAttribute('aria-pressed', 'false');
        squadHud.classList.toggle('hidden', mode !== 'player');
        weaponSwitch.classList.toggle('hidden', mode !== 'player');
        clearEntities();
        overlay.classList.add('hidden');
        upgradeModal.classList.add('hidden');
        player.score = 0;
        respawnPlayer();

        document.getElementById('mode-label').textContent = `MODE: ${newMode.toUpperCase()}`;
        rtsBar.classList.toggle('hidden', newMode !== 'rts');
        livesBox.classList.toggle('hidden', newMode !== 'autobattler');
        mobileControls.classList.toggle('active', isCampaign || newMode === 'player');
        crosshair.classList.toggle('hidden', mode !== 'player');
        rallyMarker.isVisible = newMode === 'rts';
        campaignStatus.classList.toggle('hidden', !isCampaign);

        if (isCampaign) {
            campaignStartMission = startMission;
            campaignMission = startMission;
            campaignStatus.classList.remove('hidden');
            stats.start(currentMap.id);
            comms.prepare();
            camera.rotation.set(0, 0, 0);
            camera.fov = 1.05;
            beginCampaignMission(startMission);
            lockPointer();
        } else if (newMode === 'player') {
            stats.start(currentMap.id);
            comms.prepare();
            camera.rotation.set(0, 0, 0);
            camera.fov = 1.05;
            for (let i = 0; i < 2; i++) {
                friendlies.push(createBot('friendly', pickSpawn(currentMap.friendlySpawns, i + 1)));
            }
            spawnEnemyWave(5);
            lockPointer();
        } else if (newMode === 'autobattler') {
            camera.fov = 1.05;
            const hero = createBot('friendly', pickSpawn(currentMap.friendlySpawns, 0));
            hero.lives = 3;
            friendlies.push(hero);
            spawnEnemyWave(5);
        } else if (newMode === 'rts') {
            rtsHint.textContent = 'Click or tap the floor to rally your squad';
            camera.fov = 1.05;
            const [rx, ry, rz] = currentMap.playerSpawn;
            rallyPoint.set(rx, ry, rz);
            rallyMarker.position.set(rx, ry + 0.15, rz);
            for (let i = 0; i < 4; i++) {
                friendlies.push(createBot('friendly', pickSpawn(currentMap.friendlySpawns, i)));
            }
            rtsAddBtn.textContent = `+ ADD BOT (${friendlies.length})`;
            spawnEnemyWave(6);
            camera.position.set(...currentMap.rtsCamera.pos);
            camera.setTarget(new BABYLON.Vector3(...currentMap.rtsCamera.target));
        }
    }

    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => startMode(btn.dataset.mode));
    });

    const campaignMissionSelector = document.getElementById('campaign-mission-selector');
    const campaignOpsSelector = document.getElementById('campaign-ops-selector');
    campaignMissions.forEach((mission, index) => {
        if (mission.track === 'OP') return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'campaign-mission-btn';
        const hostiles = mission.waves.reduce((total, wave) => total + wave.soldiers + wave.wildlife, 0);
        button.innerHTML = `<span class="campaign-mission-name">SIM ${mission.num} · ${mission.title.slice(5)}</span><span class="campaign-mission-brief">${mission.objective}</span><span class="campaign-mission-count">${mission.waves.length} pushes · ${hostiles} contacts</span>`;
        button.addEventListener('click', () => startMode('campaign', index));
        campaignMissionSelector.appendChild(button);
    });
    function opButtonLabel(mission) {
        const hostiles = mission.waves.reduce((total, wave) => total + wave.soldiers + wave.wildlife, 0);
        const done = opsDone.has(mission.title);
        const name = `${done ? '✓ ' : ''}OP ${mission.num} · ${mission.title.replace(/^OP \d+ · /, '')}`;
        return `<span class="campaign-mission-name">${name}</span><span class="campaign-mission-brief">${mission.objective} Reach the extraction.</span><span class="campaign-mission-count">${mission.waves.length} pushes · ${hostiles} contacts · linear${done ? ' · COMPLETE' : ''}</span>`;
    }
    function refreshOpsMenu() {
        if (!campaignOpsSelector) return;
        const btns = campaignOpsSelector.querySelectorAll('button.op-mission-btn');
        let bi = 0;
        campaignMissions.forEach((mission) => {
            if (mission.track !== 'OP') return;
            const btn = btns[bi++];
            if (!btn) return;
            btn.innerHTML = opButtonLabel(mission);
            btn.classList.toggle('op-complete', opsDone.has(mission.title));
        });
        const head = document.getElementById('campaign-ops-heading');
        if (head) {
            const ops = campaignMissions.filter(m => m.track === 'OP');
            const done = ops.filter(m => opsDone.has(m.title)).length;
            head.textContent = `LINEAR OPERATIONS · HALO-INSPIRED · ${done}/${ops.length} COMPLETE`;
        }
    }
    if (campaignOpsSelector) {
        campaignMissions.forEach((mission, index) => {
            if (mission.track !== 'OP') return;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'campaign-mission-btn op-mission-btn';
            button.innerHTML = opButtonLabel(mission);
            if (opsDone.has(mission.title)) button.classList.add('op-complete');
            button.addEventListener('click', () => startMode('campaign', index));
            campaignOpsSelector.appendChild(button);
        });
        refreshOpsMenu();
    }

    document.getElementById('menu-btn').addEventListener('click', () => {
        campaignActive = false;
        awaitingExtraction = false;
        extractionZone = null;
        extractMarker.isVisible = false;
        extractBeam.isVisible = false;
        objectiveMarker.isVisible = false;
        hideMissionCard();
        refreshOpsMenu();
        if (campaignAdvanceTimer) window.clearTimeout(campaignAdvanceTimer);
        campaignAdvanceTimer = null;
        clearHeldInput();
        mode = 'menu';
        comms.reset();
        weaponView.setVisible(false);
        squadHud.classList.add('hidden');
        rtsBar.classList.add('hidden');
        livesBox.classList.add('hidden');
        weaponSwitch.classList.add('hidden');
        crosshair.classList.add('hidden');
        mobileControls.classList.remove('active');
        rallyMarker.isVisible = false;
        campaignStatus.classList.add('hidden');
        clearEntities();
        if (document.pointerLockElement === canvas) document.exitPointerLock?.();
        overlay.classList.remove('hidden');
        upgradeModal.classList.add('hidden');
    });

    const fullscreenButtons = document.querySelectorAll('[data-fullscreen]');
    async function toggleFullscreen() {
        const status = document.getElementById('fullscreen-status');
        try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else await document.documentElement.requestFullscreen();
            status.textContent = '';
        } catch {
            status.textContent = 'Fullscreen is unavailable here.';
        }
    }
    fullscreenButtons.forEach(button => button.addEventListener('click', toggleFullscreen));
    document.addEventListener('fullscreenchange', () => {
        fullscreenButtons.forEach(button => {
            button.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
        });
        engine.resize();
    });

    function openStats() {
        if (statsDialog.open) return;
        clearHeldInput();
        comms.reset();
        if (document.pointerLockElement === canvas) document.exitPointerLock?.();
        stats.render(mode === 'menu' ? MAPS[selectedMapId] : currentMap);
        statsDialog.showModal();
    }
    document.querySelectorAll('[data-stats]').forEach(button => button.addEventListener('click', openStats));

    rtsAddBtn.addEventListener('click', () => {
        if (mode !== 'rts') return;
        friendlies.push(createBot('friendly', pickSpawn(currentMap.friendlySpawns, friendlies.length)));
        rtsAddBtn.textContent = `+ ADD BOT (${friendlies.length})`;
    });

    // Roguelite Upgrade Shop (10 upgrades)
    const UPGRADE_DEFS = [
        { key: 'reflexes', label: 'Reflexes (Dodge)', baseCost: 2 },
        { key: 'aim', label: 'Aim (Accuracy)', baseCost: 2 },
        { key: 'tactics', label: 'Tactics (Positioning)', baseCost: 3 },
        { key: 'maxHp', label: 'Max HP (+25)', baseCost: 3 },
        { key: 'regen', label: 'HP Regen', baseCost: 4 },
        { key: 'speed', label: 'Strafe Speed', baseCost: 3 },
        { key: 'jump', label: 'Bunny-Hop Boost', baseCost: 3 },
        { key: 'fireRate', label: 'Fire Rate', baseCost: 4 },
        { key: 'damage', label: 'Weapon Damage', baseCost: 4 },
        { key: 'scrapGain', label: 'Scrap Bonus', baseCost: 5 }
    ];

    function openUpgradeShop() {
        clearHeldInput();
        mode = 'menu';
        comms.reset();
        livesBox.classList.add('hidden');
        rallyMarker.isVisible = false;
        clearEntities();
        upgradeModal.classList.remove('hidden');
        document.getElementById('scrap-val').textContent = upgrades.scrap;
        const list = document.getElementById('upgrade-list');
        list.innerHTML = '';
        UPGRADE_DEFS.forEach(def => {
            const lvl = upgrades[def.key];
            const cost = def.baseCost + lvl * 2;
            const card = document.createElement('div');
            card.className = 'upgrade-card';
            card.innerHTML = `<strong>${def.label}</strong><span>Level ${lvl}</span><button ${upgrades.scrap < cost ? 'disabled' : ''}>Upgrade (${cost} Scrap)</button>`;
            card.querySelector('button').addEventListener('click', () => {
                if (upgrades.scrap >= cost) {
                    upgrades.scrap -= cost;
                    upgrades[def.key]++;
                    saveUpgrades();
                    openUpgradeShop();
                }
            });
            list.appendChild(card);
        });
    }

    document.getElementById('next-run-btn').addEventListener('click', () => startMode('autobattler'));

    // Input
    const keys = {};
    const touchMove = { x: 0, y: 0 };
    const coarsePointer = matchMedia('(pointer: coarse)');
    let firing = false;

    function lockPointer() {
        if (coarsePointer.matches) return;
        try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* Pointer lock may be unavailable. */ }
    }

    function clearHeldInput() {
        for (const key of Object.keys(keys)) keys[key] = false;
        touchMove.x = touchMove.y = 0;
        firing = false;
        jumpQueued = false;
    }
    window.addEventListener('blur', clearHeldInput);
    document.addEventListener('pointerlockchange', () => {
        if (document.pointerLockElement !== canvas) clearHeldInput();
    });

    function bindTouch(element, update, release) {
        let active = null;
        element.addEventListener('pointerdown', event => {
            if (event.pointerType !== 'touch' || active !== null || mode !== 'player') return;
            event.preventDefault();
            active = event.pointerId;
            element.setPointerCapture(active);
            update(event, true);
        });
        element.addEventListener('pointermove', event => {
            if (event.pointerId === active && mode === 'player') update(event, false);
        });
        element.addEventListener('lostpointercapture', event => {
            if (event.pointerId !== active) return;
            active = null;
            release();
        });
    }

    const stick = document.getElementById('touch-move');
    bindTouch(stick, event => {
        const bounds = stick.getBoundingClientRect();
        const x = (event.clientX - bounds.left - bounds.width / 2) / (bounds.width * 0.4);
        const y = (bounds.top + bounds.height / 2 - event.clientY) / (bounds.height * 0.4);
        const scale = Math.max(1, Math.hypot(x, y));
        touchMove.x = x / scale;
        touchMove.y = y / scale;
    }, () => { touchMove.x = touchMove.y = 0; });

    let lastLook;
    bindTouch(canvas, (event, start) => {
        if (!start) turnCamera(event.clientX - lastLook.x, event.clientY - lastLook.y, 0.005);
        lastLook = { x: event.clientX, y: event.clientY };
    }, () => { lastLook = null; });
    for (const [id, key] of [['btn-jump', 'Space'], ['btn-dash', 'ShiftLeft']]) {
        bindTouch(document.getElementById(id), (_event, start) => {
            if (start && key === 'Space') jumpQueued = true;
            keys[key] = true;
        }, () => { keys[key] = false; });
    }
    bindTouch(document.getElementById('btn-fire'), () => { firing = true; }, () => { firing = false; });

    function turnCamera(dx, dy, sensitivity) {
        camera.rotation.y += dx * sensitivity;
        camera.rotation.x = Math.max(-1.45, Math.min(1.45, camera.rotation.x + dy * sensitivity));
    }
    window.addEventListener('keydown', (e) => {
        if (statsDialog.open) return;
        if (e.code === 'KeyF' || e.code === 'KeyP') {
            if (e.repeat) return;
            e.preventDefault();
            if (e.code === 'KeyF') toggleFullscreen();
            else openStats();
            return;
        }
        if (mode === 'player' && e.code === 'Space') {
            e.preventDefault();
            if (!e.repeat) jumpQueued = true;
        }
        keys[e.code] = true;
        if (e.code === 'Digit1' || e.key === '1') player.weaponIdx = 0;
        if (e.code === 'Digit2' || e.key === '2') player.weaponIdx = 1;
        if (e.code === 'Digit3' || e.key === '3') player.weaponIdx = 2;
        if (e.code === 'Digit4' || e.key === '4') player.weaponIdx = 3;
        if (!e.repeat && e.code === 'KeyQ') commandSquad();
        if (!e.repeat && e.code === 'KeyE') upgradeCompanion();
    });
    window.addEventListener('wheel', (e) => {
        if (statsDialog.open || mode !== 'player' || e.deltaY === 0) return;
        player.weaponIdx = (player.weaponIdx + (e.deltaY > 0 ? 1 : WEAPONS.length - 1)) % WEAPONS.length;
    }, { passive: true });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });

    window.addEventListener('mousemove', (e) => {
        if (mode !== 'player' || document.pointerLockElement !== canvas) return;
        firing = Boolean(e.buttons & 1);
        turnCamera(e.movementX, e.movementY, 0.0022);
    });
    window.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'touch' && mode === 'player' && (document.pointerLockElement === canvas || firing)) {
            firing = Boolean(e.buttons & 1);
        }
    });

    function spawnProjectile(origin, dir, weapon, ownerTeam, fromPlayer = false, power = 1) {
        const proj = BABYLON.MeshBuilder.CreateSphere('proj', { diameter: 0.36 }, scene);
        proj.position = origin.clone();
        proj.isPickable = false;
        if (!projectileMaterials.has(weapon)) {
            const mat = new BABYLON.StandardMaterial('projectile-' + weapon.name, scene);
            mat.emissiveColor = weapon.color;
            mat.disableLighting = true;
            projectileMaterials.set(weapon, mat);
        }
        proj.material = projectileMaterials.get(weapon);
        proj.scaling.z = weapon.speed > 100 ? 5 : 2;
        proj.lookAt(origin.add(dir));
        const dmgMult = 1 + autoUpgrade(ownerTeam, 'damage') * 0.15;
        projectiles.push({ mesh: proj, vel: dir.scale(weapon.speed), weapon, damage: weapon.damage * dmgMult * power, ownerTeam, fromPlayer, life: 2.4, trail: 0 });
    }

    const shotgunPellet = { ...WEAPONS[2], damage: WEAPONS[2].damage / 3 };

    function firePlayerWeapon() {
        if (player.fireTimer > 0) return;
        const idx = player.weaponIdx;
        if (player.weaponOverheated[idx]) {
            player.fireTimer = 0.18;
            playSfx(95, 0.05, 'square', 0.025);
            return;
        }
        const weapon = WEAPONS[idx];
        player.fireTimer = weapon.cooldown;
        player.fireCycle = weapon.cooldown;
        player.weaponHeat[idx] = Math.min(1, player.weaponHeat[idx] + weapon.heatPerShot);
        if (player.weaponHeat[idx] >= 1) {
            player.weaponOverheated[idx] = true;
            playSfx(180, 0.22, 'sawtooth', 0.06);
        }
        weaponView.fire(idx);
        const forward = camera.getDirection(BABYLON.Axis.Z).normalize();
        const origin = camera.position.add(forward.scale(1.2));
        if (player.weaponIdx === 2) {
            const right = camera.getDirection(BABYLON.Axis.X);
            for (let pellet = -2; pellet <= 2; pellet++) {
                const direction = forward.add(right.scale(pellet * 0.045)).normalize();
                spawnProjectile(origin, direction, shotgunPellet, 'friendly', true);
            }
        } else {
            spawnProjectile(origin, forward, weapon, 'friendly', true);
        }
        playWeaponSound(weapon, .085);
    }

    const stopMouseFire = (e) => {
        if (e.pointerType !== 'touch' && e.button === 0) firing = false;
    };
    const startMouseFire = (e) => {
        if (statsDialog.open || e.pointerType === 'touch' || mode !== 'player' || e.button !== 0) return;
        if (document.pointerLockElement !== canvas &&
            e.target?.closest?.('button, a, input, select, #overlay, #upgrade-modal')) return;
        if (document.pointerLockElement !== canvas) {
            lockPointer();
        }
        firing = true;
        firePlayerWeapon();
    };
    window.addEventListener('pointerup', stopMouseFire);
    window.addEventListener('pointercancel', stopMouseFire);
    window.addEventListener('mouseup', stopMouseFire);
    window.addEventListener('pointerdown', startMouseFire);
    window.addEventListener('mousedown', startMouseFire);

    canvas.addEventListener('pointerdown', e => {
        if (mode !== 'rts' || e.button !== 0) return;
        const rect = canvas.getBoundingClientRect();
        const pick = scene.pick(e.clientX - rect.left, e.clientY - rect.top);
        if (!pick?.hit || !pick.pickedPoint) return;
        rallyPoint.copyFrom(pick.pickedPoint);
        rallyMarker.position.set(rallyPoint.x, rallyPoint.y + 0.15, rallyPoint.z);
        rtsHint.textContent = 'Squad rally point set';
    });

    function handleEnemyDeath(enemy, playerKill = false) {
        if (enemy.dead) return;
        enemy.dead = true;
        if (mode !== 'player' || playerKill) player.score++;
        if (mode === 'player') {
            if (playerKill) stats.record('kills');
            dropScrap(enemy.mesh.position);
            if (playerKill) squadCallout('kill');
            playSfx(1040, .12, 'triangle', .07);
        }
        if (mode === 'autobattler') {
            upgrades.scrap += 1 + upgrades.scrapGain;
            saveUpgrades();
        }
        if (campaignActive) {
            const defeatedIndex = enemies.indexOf(enemy);
            if (defeatedIndex >= 0) enemies.splice(defeatedIndex, 1);
            enemy.mesh.dispose();
            campaignKillsLeft = Math.max(0, campaignKillsLeft - 1);
            campaignObjectiveEl.textContent = campaignKillsLeft
                ? `${campaignMissions[campaignMission].objective} · ${campaignKillsLeft} hostiles remain in push ${campaignWave + 1}/${campaignMissions[campaignMission].waves.length}`
                : 'Push clear · stand by for the next simulator contact…';
            if (!campaignKillsLeft) {
                campaignAdvanceTimer = window.setTimeout(() => {
                    if (campaignActive && mode === 'player') beginCampaignWave(campaignWave + 1);
                }, 1400);
            }
            return;
        }
        respawnBot(enemy);
    }

    function handleFriendlyDeath(bot) {
        if (mode === 'autobattler') {
            bot.lives--;
            if (bot.lives <= 0) {
                openUpgradeShop();
                return true;
            }
        }
        respawnBot(bot);
        return false;
    }

    function commandSquad() {
        if (mode !== 'player') return;
        squadHolding = !squadHolding;
        squadOrderLabel.setAttribute('aria-pressed', String(squadHolding));
        if (squadHolding) rallyPoint.copyFrom(player.pos);
        rallyMarker.position.copyFrom(rallyPoint);
        rallyMarker.position.y += .15;
        rallyMarker.isVisible = squadHolding;
        for (const bot of friendlies) {
            bot.cover = null;
            bot.coverTimer = 0;
        }
        squadCallout(squadHolding ? 'hold' : 'follow');
        playSfx(squadHolding ? 520 : 690, .12, 'triangle', .05);
    }

    function aimedCompanion() {
        const forward = camera.getDirection(BABYLON.Axis.Z);
        let target = null;
        let bestAim = .92;
        for (const bot of friendlies) {
            const offset = bot.mesh.position.subtract(camera.position);
            const distance = offset.length();
            if (distance < .01 || distance > 6 || lineBlocked(camera.position, bot.mesh.position, solidBlocks)) continue;
            const aim = BABYLON.Vector3.Dot(forward, offset.scale(1 / distance));
            if (aim > bestAim) {
                bestAim = aim;
                target = bot;
            }
        }
        return target;
    }

    const MAX_COMPANION_RANK = 3;
    const rankCost = bot => 2 + bot.rank * 2;

    function upgradeCompanion() {
        if (mode !== 'player') return;
        const bot = aimedCompanion();
        if (!bot || bot.rank >= MAX_COMPANION_RANK || scrap < rankCost(bot)) return;
        scrap -= rankCost(bot);
        bot.rank++;
        bot.maxHp += 25;
        bot.hp = bot.maxHp;
        squadCallout('upgrade', bot);
        playSfx(960, .22, 'triangle', .07);
    }

    function setText(element, text) {
        if (element.textContent !== text) element.textContent = text;
    }

    function updateSquadHud() {
        setText(fieldScrap, String(scrap));
        setText(squadOrder, squadHolding ? 'Hold position' : 'Follow');
        for (const [i, bot] of friendlies.entries()) {
            setText(squadStatus[i], `Bot ${i + 1} · Rank ${bot.rank} · ${Math.ceil(bot.hp)} HP · ${bot.action}`);
        }
        const target = aimedCompanion();
        interactPrompt.classList.toggle('hidden', !target);
        if (target) {
            const name = `Bot ${friendlies.indexOf(target) + 1}`;
            setText(interactText, target.rank >= MAX_COMPANION_RANK ? `${name} · Max rank`
                : `${name} · Upgrade for ${rankCost(target)} scrap`);
            interactPrompt.disabled = target.rank >= MAX_COMPANION_RANK || scrap < rankCost(target);
        }
    }

    function safeFooting(x, y, z) {
        if (Math.abs(x) > currentMap.halfBound - 1 || Math.abs(z) > currentMap.halfBound - 1 ||
            isInsideHazard(x, z, y)) return false;
        return (currentMap.hasFloor && Math.abs(y) < .8) || solidBlocks.some(block =>
            Math.abs(block.maxY - y) < .8 &&
            x >= block.minX + .35 && x <= block.maxX - .35 &&
            z >= block.minZ + .35 && z <= block.maxZ - .35);
    }

    function canTakeCoverRoute(from, to) {
        if (lineBlocked(from, to, solidBlocks, BOT_RADIUS)) return false;
        const distance = Math.hypot(to.x - from.x, to.z - from.z);
        const steps = Math.max(1, Math.ceil(distance));
        for (let step = 1; step <= steps; step++) {
            const t = step / steps;
            if (!safeFooting(from.x + (to.x - from.x) * t, from.y - 1.1,
                from.z + (to.z - from.z) * t)) return false;
        }
        return true;
    }

    function steerCompanion(bot, threat, move, dt) {
        const anchor = squadHolding ? rallyPoint : player.pos;
        const ally = friendlies.find(other => other !== bot);
        const side = bot === friendlies[0] ? -1 : 1;
        const follow = bot.mesh.position.clone().set(anchor.x + side * 3, bot.mesh.position.y, anchor.z + 2);
        const playerGap = Math.hypot(bot.pos.x - anchor.x, bot.pos.z - anchor.z);
        const threatGap = BABYLON.Vector3.Distance(bot.mesh.position, threat);
        const recovering = bot.hp < bot.maxHp * .55 || bot.hurtTimer > 0;
        bot.hurtTimer = Math.max(0, bot.hurtTimer - dt);
        bot.coverTimer -= dt;
        let goal = follow;
        bot.action = squadHolding ? 'Holding' : 'Following';

        if (playerGap > 22 || threatGap > 39) {
            bot.cover = null;
            bot.coverTimer = 0;
        } else if (bot.grounded && bot.coverTimer <= 0) {
            bot.coverTimer = .65 + Math.random() * .25;
            bot.cover = findCover(bot, threat, anchor, solidBlocks, canTakeCoverRoute, ally?.cover?.point);
        }

        if (bot.cover && threatGap > 4 && lineBlocked(bot.cover.point, threat, solidBlocks)) {
            const { point, peek } = bot.cover;
            const readyToPeek = !recovering && peek && bot.fireTimer < .14 &&
                !lineBlocked(peek, threat, solidBlocks);
            goal = readyToPeek ? peek : point;
            bot.action = readyToPeek ? 'Peeking' : recovering ? 'Recovering' : 'In cover';
        } else if (recovering && threatGap < 24 && playerGap < 18) {
            const retreat = bot.mesh.position.subtract(threat);
            retreat.y = 0;
            goal = bot.mesh.position.add(retreat.normalize().scale(5));
            bot.action = 'Falling back';
        }

        if (bot.hurtTimer === 0 && lineBlocked(bot.mesh.position, threat, solidBlocks)) {
            bot.hp = Math.min(bot.maxHp, bot.hp + (8 + bot.rank * 2) * dt);
        }

        move.set(goal.x - bot.pos.x, 0, goal.z - bot.pos.z);
        const distance = move.length();
        if (distance < (bot.cover ? .45 : 1.5)) {
            if (bot.action === 'In cover' && !bot.atCover) squadCallout('cover', bot);
            bot.atCover = bot.action === 'In cover';
            move.setAll(0);
            return;
        }
        bot.atCover = false;
        move.scaleInPlace(1 / distance);
        if (!bot.grounded) return;
        const sample = bot.mesh.position.add(move.scale(Math.min(1.8, distance)));
        if (canTakeCoverRoute(bot.mesh.position, sample)) return;

        // Use a nearby pad when the direct route crosses a gap or changes decks.
        const gap = Math.hypot(anchor.x - bot.pos.x, anchor.z - bot.pos.z);
        let padGoal = null;
        let padScore = Infinity;
        if (!bot.cover && (gap > 8 || Math.abs(anchor.y - bot.pos.y) > 3)) {
            for (const pad of currentMap.jumpPads) {
                if (Math.abs(pad.y - bot.pos.y) > .8) continue;
                const padPoint = sample.clone().set(pad.x, sample.y, pad.z);
                const flight = 2 * pad.vy / GRAVITY;
                const landingGap = Math.hypot(anchor.x - pad.x - pad.vx * flight, anchor.z - pad.z - pad.vz * flight);
                const score = BABYLON.Vector3.Distance(bot.mesh.position, padPoint) + landingGap * .5;
                if (landingGap + 4 < gap && score < padScore && canTakeCoverRoute(bot.mesh.position, padPoint)) {
                    padGoal = padPoint;
                    padScore = score;
                }
            }
        }
        if (padGoal) {
            move.set(padGoal.x - bot.pos.x, 0, padGoal.z - bot.pos.z).normalize();
            return;
        }
        const heading = Math.atan2(move.x, move.z);
        for (const turn of [side * .65, -side * .65, side * 1.25, -side * 1.25]) {
            const angle = heading + turn;
            move.set(Math.sin(angle), 0, Math.cos(angle));
            if (canTakeCoverRoute(bot.mesh.position, bot.mesh.position.add(move.scale(1.8)))) return;
        }
        move.setAll(0);
    }

    function damageFriendly(bot, amount, impact) {
        if (mode === 'autobattler' && bot === friendlies[0] &&
            window.frameElement?.id === "game-frame" && window.parent.GGGTestCheats?.isGodMode(window)) return false;
        if (bot.hurtTimer <= 0) {
            squadCallout('hurt', bot);
        }
        fractureBot(bot, amount, impact, false);
        bot.hurtTimer = 1.8;
        return bot.hp <= 0 && handleFriendlyDeath(bot);
    }

    function strikeMelee(bot, target, dt) {
        if (bot.windup > 0) {
            bot.windup = Math.max(0, bot.windup - dt);
            if (bot.windup > 0) return false;
            bot.fireTimer = .85;
            if (BABYLON.Vector3.Distance(bot.mesh.position, target.position) > 2.4 ||
                lineBlocked(bot.mesh.position, target.position, solidBlocks)) return false;
            if (target === camera) {
                playSfx(92, .18, 'triangle', .08);
                damagePlayer(24);
                return false;
            }
            const ally = friendlies.find(friend => friend.mesh === target);
            return ally ? damageFriendly(ally, 23, bot.mesh.position) : false;
        }
        if (bot.fireTimer <= 0 && BABYLON.Vector3.Distance(bot.mesh.position, target.position) < 2.25 &&
            !lineBlocked(bot.mesh.position, target.position, solidBlocks)) {
            bot.windup = .38;
            if (BABYLON.Vector3.Distance(camera.position, bot.mesh.position) < 18) {
                if (target === camera) squadCallout('melee');
                playSfx(330, .16, 'triangle', .05);
            }
        }
        return false;
    }

    function findBestJumpPad(botPos, targetPos, currentDist) {
        let bestPad = null;
        let bestScore = currentDist - 2;
        for (const pad of currentMap.jumpPads) {
            if (Math.abs(pad.y - botPos.y) < 1.5) {
                const landX = pad.x + pad.vx * 1.3;
                const landZ = pad.z + pad.vz * 1.3;
                const landDist = Math.hypot(targetPos.x - landX, targetPos.z - landZ);
                if (landDist < bestScore) {
                    bestScore = landDist;
                    bestPad = pad;
                }
            }
        }
        return bestPad;
    }

    // Intelligent Bot AI (strafe, jump/bunny-hop, jump-pad pursuit, void & hazard avoidance)
    function updateBotAI(bot, targets, dt) {
        bot.fireTimer = Math.max(0, bot.fireTimer - dt);
        bot.strafeTimer -= dt;
        bot.jumpTimer -= dt;
        bot.padFlightTimer = Math.max(0, (bot.padFlightTimer || 0) - dt);
        if (mode !== 'player') bot.hurtTimer = Math.max(0, bot.hurtTimer - dt);

        if (bot.strafeTimer <= 0) {
            bot.strafeDir *= -1;
            const reflexFactor = Math.max(0.25, 1 - autoUpgrade(bot.team, 'reflexes') * 0.08);
            bot.strafeTimer = (0.5 + Math.random() * 0.9) * reflexFactor;
        }

        const regenLvl = autoUpgrade(bot.team, 'regen');
        if (regenLvl > 0) {
            bot.hp = Math.min(bot.maxHp, bot.hp + regenLvl * 1.5 * dt);
        }

        let nearest = null;
        let minDist = Infinity;
        for (const t of targets) {
            const d = BABYLON.Vector3.Distance(bot.mesh.position, t.position);
            if (d < minDist) { minDist = d; nearest = t; }
        }

        const speedBonus = 1 + autoUpgrade(bot.team, 'speed') * 0.1;
        const moveSpeed = (bot.melee ? 15 : 12) * speedBonus * (bot.team === 'enemy' ? ENEMY_MOVE_SCALE : 1);
        const moveDir = new BABYLON.Vector3(0, 0, 0);

        const companion = mode === 'player' && bot.team === 'friendly';
        if (nearest) {
            const toTarget = nearest.position.subtract(bot.mesh.position);
            toTarget.y = 0;
            const dist = toTarget.length() || 1;
            toTarget.scaleInPlace(1 / dist);
            const facing = Math.atan2(toTarget.x, toTarget.z) - bot.mesh.rotation.y;
            bot.mesh.rotation.y += Math.atan2(Math.sin(facing), Math.cos(facing)) * frameBlend(.23, dt);
            const strafe = new BABYLON.Vector3(-toTarget.z, 0, toTarget.x).scale(bot.strafeDir);

            const tacticsLvl = autoUpgrade(bot.team, 'tactics');
            const idealMin = bot.melee ? 0 : 8 + tacticsLvl * 0.8;
            const idealMax = bot.melee ? 1.55 : 16 + tacticsLvl * 1.0;
            if (bot.melee) strafe.scaleInPlace(.18);

            const rallyDist = Math.hypot(bot.pos.x - rallyPoint.x, bot.pos.z - rallyPoint.z);
            if (mode === 'rts' && bot.team === 'friendly' && rallyDist > 6) {
                const rallyPad = (!currentMap.hasFloor && bot.grounded && (rallyDist > 14 || Math.abs(rallyPoint.y - bot.pos.y) > 2.5))
                    ? findBestJumpPad(bot.pos, rallyPoint, rallyDist)
                    : null;
                if (rallyPad) {
                    moveDir.set(rallyPad.x - bot.pos.x, 0, rallyPad.z - bot.pos.z);
                    if (moveDir.lengthSquared() > 0.01) moveDir.normalize();
                } else {
                    const toRally = rallyPoint.subtract(bot.pos);
                    toRally.y = 0;
                    if (toRally.lengthSquared() > 0.01) moveDir.addInPlace(toRally.normalize());
                }
            } else if (!currentMap.hasFloor && bot.grounded && (dist > 18 || Math.abs(nearest.position.y - 1.1 - bot.pos.y) > 2.5)) {
                const bestPad = findBestJumpPad(bot.pos, nearest.position, dist);
                if (bestPad) {
                    moveDir.set(bestPad.x - bot.pos.x, 0, bestPad.z - bot.pos.z);
                    if (moveDir.lengthSquared() > 0.01) moveDir.normalize();
                } else {
                    if (dist > idealMax) moveDir.addInPlace(toTarget);
                    else if (dist < idealMin) moveDir.subtractInPlace(toTarget);
                    moveDir.addInPlace(strafe.scale(1.2));
                }
            } else {
                if (dist > idealMax) moveDir.addInPlace(toTarget);
                else if (dist < idealMin) moveDir.subtractInPlace(toTarget);
                moveDir.addInPlace(strafe.scale(1.2));
            }

            if (companion) steerCompanion(bot, nearest.position, moveDir, dt);

            if (bot.melee && strikeMelee(bot, nearest, dt)) return true;
            if (bot.melee && bot.windup > 0) moveDir.setAll(0);

            // Fire only with a clear shot for player companions.
            if (!bot.melee && bot.fireTimer <= 0 && dist < (companion ? 42 : 50) &&
                (!companion || !lineBlocked(bot.mesh.position, nearest.position, solidBlocks))) {
                const cdMult = bot.team === 'friendly' ? Math.max(0.4, 1 - autoUpgrade(bot.team, 'fireRate') * 0.1) : 1.15;
                bot.fireTimer = (0.55 + Math.random() * 0.35) * cdMult / (1 + bot.rank * .08);
                if (companion && Math.random() < .27) {
                    const heightGap = nearest.position.y - bot.mesh.position.y;
                    squadCallout(heightGap > 3 ? 'above' : heightGap < -3 ? 'below' : 'ranged', bot);
                }
                const aimDir = nearest.position.subtract(bot.mesh.position).normalize();
                const jitter = bot.team === 'friendly' ? Math.max(0.005, 0.09 - autoUpgrade(bot.team, 'aim') * 0.015) : 0.1;
                aimDir.x += (Math.random() - 0.5) * jitter;
                aimDir.z += (Math.random() - 0.5) * jitter;
                spawnProjectile(bot.mesh.position.add(aimDir.scale(1.1)), aimDir.normalize(), WEAPONS[0], bot.team, false, 1 + bot.rank * .18);
            }
        }

        if (moveDir.lengthSquared() > 0) moveDir.normalize();

        // Void-edge & lava-hazard avoidance on ground
        if (bot.grounded && moveDir.lengthSquared() > 0) {
            const nextX = bot.pos.x + moveDir.x * 1.4;
            const nextZ = bot.pos.z + moveDir.z * 1.4;
            if (!currentMap.hasFloor) {
                const nearPad = currentMap.jumpPads.some(
                    p => Math.hypot(nextX - p.x, nextZ - p.z) < p.radius && Math.abs(bot.pos.y - p.y) < 1.5
                );
                if (!hasSurfaceBelow(nextX, nextZ, bot.pos.y) && !nearPad) {
                    const center = findDeckCenter(bot.pos.x, bot.pos.z, bot.pos.y);
                    moveDir.set(center.x - bot.pos.x, 0, center.z - bot.pos.z);
                    if (moveDir.lengthSquared() > 0.01) moveDir.normalize();
                }
            } else if (isInsideHazard(nextX, nextZ, bot.pos.y)) {
                const jumpBoost = 1 + autoUpgrade(bot.team, 'jump') * 0.08;
                bot.vel.y = 11.5 * jumpBoost;
                bot.grounded = false;
            }
        }

        // Preserve ballistic pad velocity while mid-flight from a directional pad
        if (bot.padFlightTimer <= 0) {
            bot.vel.x = moveDir.x * moveSpeed;
            bot.vel.z = moveDir.z * moveSpeed;
        }

        // Active bunny-hop / jumping
        if (!companion && bot.windup <= 0 && (!bot.melee || minDist > 5) && bot.grounded && bot.jumpTimer <= 0) {
            const jumpBoost = 1 + autoUpgrade(bot.team, 'jump') * 0.08;
            bot.vel.y = 10.5 * jumpBoost;
            bot.grounded = false;
            bot.jumpTimer = 0.6 + Math.random() * 1.1;
        }
        bot.vel.y -= GRAVITY * dt;

        const startX = bot.pos.x;
        const startZ = bot.pos.z;
        const phys = moveEntityWithMap(bot.pos, bot.vel, BOT_RADIUS, BOT_HEIGHT, dt, bot);
        bot.mesh.position.set(bot.pos.x, bot.pos.y + 1.1, bot.pos.z);
        const distance = Math.hypot(bot.pos.x - startX, bot.pos.z - startZ);
        bot.gaitPhase = (bot.gaitPhase + distance * 1.8) % (Math.PI * 2);
        const stride = bot.grounded && distance > dt ? Math.sin(bot.gaitPhase) : 0;
        const stretch = bot.grounded ? 1 + stride * 0.045 : 1.09;
        const blend = frameBlend(0.22, dt);
        bot.mesh.scaling.y = BABYLON.Scalar.Lerp(bot.mesh.scaling.y, stretch, blend);
        bot.mesh.rotation.x = BABYLON.Scalar.Lerp(bot.mesh.rotation.x, bot.windup > 0 ? -.27 : 0, blend);
        bot.mesh.rotation.z = BABYLON.Scalar.Lerp(bot.mesh.rotation.z, stride * 0.12, blend);

        if (phys.hazardDmg > 0) bot.hp -= phys.hazardDmg;
        if (phys.fellInVoid || bot.hp <= 0) {
            if (bot.team === 'friendly') {
                return handleFriendlyDeath(bot);
            }
            handleEnemyDeath(bot);
        }
        return false;
    }

    const speedEl = document.getElementById('speedometer');
    const fpsEl = document.getElementById('fps-counter');
    const hpEl = document.getElementById('hp-val');
    const hpBar = document.getElementById('hp-bar');
    const livesEl = document.getElementById('lives-val');
    const weaponEl = document.getElementById('weapon-val');
    const weaponSwitch = document.getElementById('weapon-switch');
    const weaponCharge = document.getElementById('weapon-charge');
    const squadHud = document.getElementById('squad-hud');
    const fieldScrap = document.getElementById('field-scrap');
    const squadOrder = document.getElementById('squad-order');
    const squadOrderLabel = document.getElementById('squad-command');
    const squadStatus = document.querySelectorAll('.squad-status');
    const interactPrompt = document.getElementById('interact-prompt');
    const interactText = document.getElementById('interact-text');
    squadOrderLabel.addEventListener('click', commandSquad);
    interactPrompt.addEventListener('click', upgradeCompanion);
    weaponSwitch.addEventListener('click', () => {
        if (mode !== 'player') return;
        player.weaponIdx = (player.weaponIdx + 1) % WEAPONS.length;
    });
    const scoreEl = document.getElementById('score-val');

    function closestPointOnSegment(point, a, b) {
        const ab = b.subtract(a);
        const lenSq = ab.lengthSquared();
        const t = lenSq > 0 ? Math.max(0, Math.min(1, BABYLON.Vector3.Dot(point.subtract(a), ab) / lenSq)) : 0;
        const closest = a.add(ab.scale(t));
        return { point: closest, dist: BABYLON.Vector3.Distance(point, closest) };
    }

    // Load initial map & start menu showcase
    loadMap(selectedMapId);

    const MENU_TARGET = new BABYLON.Vector3(0, 2, 0);
    const _enemyTargets = [];
    const _friendlyTargets = [];
    const _prevPos = new BABYLON.Vector3();
    const _stepVec = new BABYLON.Vector3();
    const _spectateOffset = new BABYLON.Vector3(0, 7, -13);
    const _targetCam = new BABYLON.Vector3();

    if (window.frameElement?.id === "game-frame" && new URLSearchParams(location.search).get("ggTester") === "1") {
      window.parent.GGGTestCheats?.register(window, {
        heal: ["Restore squad health", () => {
          if (!(mode !== "menu")) throw new Error("Start a run first.");
          player.hp = player.maxHp || 100;
          for (const ally of friendlies) {
            if (ally.hp > 0) ally.hp = ally.maxHp;
          }
        }],
      }, () => {
        if (mode !== "menu") {
          player.hp = player.maxHp || 100;
          const hero = mode === "autobattler" && friendlies[0];
          if (hero?.hp > 0) hero.hp = hero.maxHp;
        }
      });
    }

    const _playerCenter = new BABYLON.Vector3();
    const _pushDir = new BABYLON.Vector3();
    let lastSpeedText = '';
    let lastFpsText = '';
    let lastHpText = '';
    let lastScoreText = '';

    scene.onBeforeRenderObservable.add(() => {
        if (statsDialog.open) return;
        const dt = Math.min(0.05, engine.getDeltaTime() / 1000);
        updateVoxelDebris(dt);
        updateEffects(dt);
        if (mode === 'menu') {
            menuAngle += dt * 0.22;
            camera.position.set(Math.cos(menuAngle) * 44, 24, Math.sin(menuAngle) * 44);
            camera.setTarget(MENU_TARGET);
            return;
        }

        player.fireTimer = Math.max(0, player.fireTimer - dt);
        player.dashTimer = Math.max(0, player.dashTimer - dt);
        for (let i = 0; i < WEAPONS.length; i++) {
            if (player.weaponHeat[i] > 0) {
                const coolRate = player.weaponOverheated[i] ? WEAPONS[i].overheatCoolRate : WEAPONS[i].coolRate;
                player.weaponHeat[i] = Math.max(0, player.weaponHeat[i] - dt * coolRate);
                if (player.weaponHeat[i] <= 0) player.weaponOverheated[i] = false;
            }
        }

        if (mode === 'player') {
            const forward = new BABYLON.Vector3(Math.sin(camera.rotation.y), 0, Math.cos(camera.rotation.y));
            const right = new BABYLON.Vector3(forward.z, 0, -forward.x);
            if (firing) firePlayerWeapon();
            const wish = forward.scale(touchMove.y).addInPlace(right.scale(touchMove.x));
            if (keys['KeyW']) wish.addInPlace(forward);
            if (keys['KeyS']) wish.subtractInPlace(forward);
            if (keys['KeyD']) wish.addInPlace(right);
            if (keys['KeyA']) wish.subtractInPlace(right);
            if (wish.lengthSquared() > 1) wish.normalize();

            if (keys['ShiftLeft'] && player.dashTimer <= 0 && wish.lengthSquared() > 0) {
                player.vel.addInPlace(wish.scale(16));
                player.dashTimer = 1.2;
            }

            const jumpPressed = jumpQueued;
            jumpQueued = false;
            const maxSpd = 15.3;
            if (player.grounded) {
                const spd = Math.hypot(player.vel.x, player.vel.z);
                if (spd > 0.01) {
                    const s = Math.max(0, spd - spd * 6.0 * dt) / spd;
                    player.vel.x *= s; player.vel.z *= s;
                }
                const add = maxSpd - (player.vel.x * wish.x + player.vel.z * wish.z);
                if (add > 0) {
                    const acc = Math.min(add, 14 * maxSpd * dt);
                    player.vel.x += wish.x * acc; player.vel.z += wish.z * acc;
                }
                if (keys.Space || jumpPressed) {
                    player.vel.y = 12.2;
                    player.grounded = false;
                    playSfx(320, 0.06, 'triangle', 0.04);
                }
            } else {
                const airWishCap = 3.2;
                const add = airWishCap - (player.vel.x * wish.x + player.vel.z * wish.z);
                if (add > 0) {
                    const acc = Math.min(add, 18 * airWishCap * dt);
                    player.vel.x += wish.x * acc; player.vel.z += wish.z * acc;
                }
                if (wallHold > 0 && jumpPressed) {
                    player.vel.x = wallNormal.x * 12;
                    player.vel.z = wallNormal.z * 12;
                    player.vel.y = 11.5;
                    wallHold = 0;
                    playSfx(440, .1, 'triangle', .055);
                } else if (wallHold > 0 && BABYLON.Vector3.Dot(wish, wallNormal) < -.1) {
                    player.vel.y = 0;
                    wallHold = Math.max(0, wallHold - dt);
                } else {
                    wallHold = 0;
                    player.vel.y -= GRAVITY * dt;
                }
            }

            const phys = moveEntityWithMap(player.pos, player.vel, PLAYER_RADIUS, PLAYER_HEIGHT, dt, player, wallContact);
            if (player.grounded || phys.jumpedPad) {
                wallHold = 0;
                wallUsed = false;
            } else if (!wallUsed && BABYLON.Vector3.Dot(wish, wallContact) < -.1) {
                wallNormal.copyFrom(wallContact);
                wallHold = WALL_HOLD_TIME;
                wallUsed = true;
            } else if (BABYLON.Vector3.Dot(wallNormal, wallContact) < .5) {
                wallHold = 0;
            }
            if (phys.jumpedPad) playSfx(520, 0.16, 'sine', 0.07);
            if (phys.fellInVoid) losePlayer();
            else if (phys.hazardDmg > 0) damagePlayer(phys.hazardDmg);
            checkExtraction(dt);
            updateObjectiveWaypoint(dt);

            camera.position.set(player.pos.x, player.pos.y + PLAYER_HEIGHT, player.pos.z);
            comms.update();

            const horiz = Math.hypot(player.vel.x, player.vel.z);
            camera.fov = BABYLON.Scalar.Lerp(camera.fov, 1.05 + Math.min(0.28, horiz * 0.01), frameBlend(0.12, dt));
            weaponView.update(player.weaponIdx, horiz, player.grounded, dt);
        }

        // Update AI
        _enemyTargets.length = 0;
        for (let i = 0; i < friendlies.length; i++) _enemyTargets.push(friendlies[i].mesh);
        if (mode === 'player') _enemyTargets.push(camera);
        _friendlyTargets.length = 0;
        for (let i = 0; i < enemies.length; i++) _friendlyTargets.push(enemies[i].mesh);

        for (const f of friendlies) {
            if (updateBotAI(f, _friendlyTargets, dt)) return;
        }
        for (const e of enemies) {
            if (updateBotAI(e, _enemyTargets, dt)) return;
        }

        // Spectator camera for Auto-Battler
        if (mode === 'autobattler' && friendlies[0]) {
            const hero = friendlies[0];
            hero.mesh.position.addToRef(_spectateOffset, _targetCam);
            BABYLON.Vector3.LerpToRef(camera.position, _targetCam, frameBlend(0.08, dt), camera.position);
            camera.setTarget(hero.mesh.position);
            const hpVal = Math.max(0, Math.round(hero.hp));
            const hpText = String(hpVal);
            if (hpText !== lastHpText) {
                hpEl.textContent = hpText;
                hpBar.max = hero.maxHp || 100;
                hpBar.value = hpVal;
                lastHpText = hpText;
            }
            livesEl.textContent = hero.lives;
        } else if (mode === 'rts') {
            let sumHp = 0;
            for (let i = 0; i < friendlies.length; i++) sumHp += friendlies[i].hp;
            const avgHp = friendlies.length ? sumHp / friendlies.length : 0;
            const hpVal = Math.max(0, Math.round(avgHp));
            const hpText = String(hpVal);
            if (hpText !== lastHpText) {
                hpEl.textContent = hpText;
                hpBar.max = 100;
                hpBar.value = hpVal;
                lastHpText = hpText;
            }
        } else {
            const hpVal = Math.max(0, Math.round(player.hp));
            const hpText = String(hpVal);
            if (hpText !== lastHpText) {
                hpEl.textContent = hpText;
                hpBar.max = player.maxHp || 100;
                hpBar.value = hpVal;
                lastHpText = hpText;
            }
        }

        // Projectiles
        for (let i = projectiles.length - 1; i >= 0; i--) {
            const p = projectiles[i];
            p.life -= dt;
            _prevPos.copyFrom(p.mesh.position);
            p.vel.scaleToRef(dt, _stepVec);
            p.mesh.position.addInPlace(_stepVec);
            const prevPos = _prevPos;
            p.trail -= dt;
            if (p.trail <= 0) {
                p.trail = 0.035;
                spawnFlash(p.mesh.position, p.weapon.color, 0.45, 0.18);
            }

            let hit = p.life <= 0 ||
                (currentMap.hasFloor && p.mesh.position.y <= 0.1) ||
                Math.abs(p.mesh.position.x) > currentMap.halfBound + 10 ||
                Math.abs(p.mesh.position.z) > currentMap.halfBound + 10 ||
                p.mesh.position.y < -30;

            if (!hit) {
                const pr = 0.18;
                if (lineBlocked(prevPos, p.mesh.position, solidBlocks, pr)) {
                    hit = true;
                } else {
                    for (const b of solidBlocks) {
                        if (p.mesh.position.x + pr > b.minX && p.mesh.position.x - pr < b.maxX &&
                            p.mesh.position.y + pr > b.minY && p.mesh.position.y - pr < b.maxY &&
                            p.mesh.position.z + pr > b.minZ && p.mesh.position.z - pr < b.maxZ) {
                            hit = true;
                            break;
                        }
                    }
                }
            }

            let directHitEnemy = null;
            let directHitPlayer = false;
            let directHitFriendly = null;
            if (!hit && p.ownerTeam === 'friendly') {
                for (let j = enemies.length - 1; j >= 0; j--) {
                    const hitCheck = closestPointOnSegment(enemies[j].mesh.position, prevPos, p.mesh.position);
                    if (hitCheck.dist < 1.35) {
                        p.mesh.position.copyFrom(hitCheck.point);
                        directHitEnemy = enemies[j];
                        fractureBot(directHitEnemy, p.damage, p.mesh.position, p.weapon.splash > 0);
                        hit = true;
                        if (p.fromPlayer) {
                            crosshair.animate([{ scale: '1.5', filter: 'brightness(2)' }, { scale: '1' }], 115);
                            playSfx(880, .05, 'sine', .05);
                        }
                        if (enemies[j].hp <= 0) handleEnemyDeath(enemies[j], p.fromPlayer);
                        break;
                    }
                }
            } else if (!hit) {
                const playerHit = mode === 'player' ? closestPointOnSegment(camera.position, prevPos, p.mesh.position) : null;
                if (playerHit && playerHit.dist < 1.4) {
                    p.mesh.position.copyFrom(playerHit.point);
                    directHitPlayer = true;
                    hit = true;
                    damagePlayer(12);
                } else {
                    for (const f of friendlies) {
                        const botHit = closestPointOnSegment(f.mesh.position, prevPos, p.mesh.position);
                        if (botHit.dist < 1.35) {
                            p.mesh.position.copyFrom(botHit.point);
                            directHitFriendly = f;
                            hit = true;
                            if (damageFriendly(f, 14, p.mesh.position)) {
                                spawnFlash(p.mesh.position, p.weapon.color, 1.4, 0.3);
                                p.mesh.dispose();
                                projectiles.splice(i, 1);
                                return;
                            }
                            break;
                        }
                    }
                }
            }

            if (hit) {
                if (p.weapon.splash > 0) {
                    if (mode === 'player' && (p.fromPlayer || p.ownerTeam === 'enemy')) {
                        const playerCenter = player.pos.add(new BABYLON.Vector3(0, 1.2, 0));
                        const dist = BABYLON.Vector3.Distance(p.mesh.position, playerCenter);
                        if (dist < p.weapon.splash) {
                            const pushDir = playerCenter.subtract(p.mesh.position);
                            if (pushDir.lengthSquared() < 0.001) pushDir.set(0, 1, 0);
                            pushDir.normalize();
                            player.vel.addInPlace(pushDir.scale((1 - dist / p.weapon.splash) * 20));
                            player.grounded = false;
                            if (p.ownerTeam === 'enemy' && !directHitPlayer) {
                                damagePlayer(12 * 0.65 * (1 - dist / p.weapon.splash));
                            }
                        }
                    }
                    if (p.ownerTeam === 'friendly') {
                        for (let j = enemies.length - 1; j >= 0; j--) {
                            if (enemies[j] === directHitEnemy) continue;
                            const dist = BABYLON.Vector3.Distance(p.mesh.position, enemies[j].mesh.position);
                            if (dist < p.weapon.splash) {
                                fractureBot(enemies[j], p.damage * 0.6 * (1 - dist / p.weapon.splash), p.mesh.position, true);
                                if (enemies[j].hp <= 0) handleEnemyDeath(enemies[j], p.fromPlayer);
                            }
                        }
                    } else if (p.ownerTeam === 'enemy') {
                        for (const f of friendlies) {
                            if (f === directHitFriendly) continue;
                            const dist = BABYLON.Vector3.Distance(p.mesh.position, f.mesh.position);
                            if (dist < p.weapon.splash) {
                                const splashDmg = 14 * 0.65 * (1 - dist / p.weapon.splash);
                                if (damageFriendly(f, splashDmg, p.mesh.position)) {
                                    spawnFlash(p.mesh.position, p.weapon.color, 1.8, 0.32);
                                    p.mesh.dispose();
                                    projectiles.splice(i, 1);
                                    return;
                                }
                            }
                        }
                    }
                }
                spawnFlash(p.mesh.position, p.weapon.color, p.weapon.splash > 0 ? 2.4 : 1.2, p.weapon.splash > 0 ? 0.36 : 0.25);
                p.mesh.dispose();
                projectiles.splice(i, 1);
            }
        }

        const activeSpeed = mode === 'autobattler' && friendlies[0]
            ? Math.hypot(friendlies[0].vel.x, friendlies[0].vel.z)
            : mode === 'rts'
                ? (friendlies.length ? friendlies.reduce((sum, f) => sum + Math.hypot(f.vel.x, f.vel.z), 0) / friendlies.length : 0)
                : Math.hypot(player.vel.x, player.vel.z);
        const speedText = `${Math.round(activeSpeed * 20)} u/s`;
        if (speedText !== lastSpeedText) { speedEl.textContent = speedText; lastSpeedText = speedText; }
        const fpsText = `${Math.round(engine.getFps())} FPS`;
        if (fpsText !== lastFpsText) { fpsEl.textContent = fpsText; lastFpsText = fpsText; }
        if (mode === 'player') {
            const idx = player.weaponIdx;
            const weapon = WEAPONS[idx];
            const isOverheated = player.weaponOverheated[idx];
            const label = isOverheated ? `${weapon.name} (OVERHEAT)` : weapon.name;
            if (weaponEl.textContent !== label) {
                weaponEl.textContent = label;
                weaponSwitch.style.setProperty('--weapon-color', isOverheated ? '#ff3d5a' : weapon.hudColor);
                weaponSwitch.classList.toggle('overheated', isOverheated);
            }
            weaponCharge.value = isOverheated ? 0 : Math.max(0, 1 - player.weaponHeat[idx]);
            updateScrap(dt);
            updateSquadHud();
        }
        const scoreText = String(player.score);
        if (scoreText !== lastScoreText) { scoreEl.textContent = scoreText; lastScoreText = scoreText; }
    });

    return scene;
}

const scene = createScene();
engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
