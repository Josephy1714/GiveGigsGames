// BattleSharks 3D — Third-Person Cyber-Shark Arena
// Built with Three.js (r128) + Procedural Web Audio

(() => {
    'use strict';

    // ==================== AUDIO SYSTEM ====================
    const sfx = {
        ctx: null,
        muted: localStorage.getItem('battlesharks_muted') === 'true',
        musicInterval: null,
        step: 0,
        init() {
            if (!this.ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (AC) this.ctx = new AC();
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
        },
        toggleMute() {
            this.muted = !this.muted;
            localStorage.setItem('battlesharks_muted', String(this.muted));
            return this.muted;
        },
        tone(freq, type, dur, vol = 0.15, slideTo = null) {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
            gain.gain.setValueAtTime(vol, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + dur);
        },
        chomp() { this.tone(180, 'sawtooth', 0.12, 0.18, 70); },
        laser() {
            this.tone(1320, 'square', 0.11, 0.08, 240);
            this.tone(720, 'sawtooth', 0.13, 0.07, 140);
        },
        dash() { this.tone(140, 'triangle', 0.25, 0.22, 420); },
        hit() { this.tone(110, 'sawtooth', 0.22, 0.25, 45); },
        electric() { this.tone(640, 'sawtooth', 0.18, 0.12, 1280); },
        missile() { this.tone(320, 'triangle', 0.2, 0.14, 780); },
        explosion() { this.tone(95, 'sawtooth', 0.45, 0.28, 28); },
        blockBreak() {
            this.tone(150, 'square', 0.08, 0.14, 65);
            setTimeout(() => this.tone(240, 'triangle', 0.07, 0.10, 90), 25);
        },
        upgrade() {
            this.tone(440, 'sine', 0.12, 0.16);
            setTimeout(() => this.tone(660, 'sine', 0.14, 0.16), 90);
            setTimeout(() => this.tone(880, 'sine', 0.22, 0.18), 180);
        },
        bossAlert() {
            this.tone(220, 'sawtooth', 0.35, 0.2, 160);
            setTimeout(() => this.tone(220, 'sawtooth', 0.35, 0.2, 160), 400);
        },
        startMusic() {
            if (this.musicInterval) return;
            const notes = [110, 130.8, 110, 146.8, 110, 164.8, 110, 146.8];
            this.musicInterval = setInterval(() => {
                if (!state.running || state.paused || this.muted || !this.ctx) return;
                const f = notes[this.step % notes.length];
                this.tone(f * 0.5, 'triangle', 0.18, 0.06);
                this.step++;
            }, 240);
        },
        stopMusic() {
            if (this.musicInterval) {
                clearInterval(this.musicInterval);
                this.musicInterval = null;
            }
        }
    };

    // ==================== CONFIG & UPGRADES ====================
    const ARENA_RADIUS = 160;
    const FLOOR_Y = -280;
    const SURFACE_Y = 34;

    const UPGRADE_DEFS = [
        { id: 'lasers', name: 'Twin Laser Eyes', desc: 'Unlock cyber lasers (LMB / F). Starts slow — upgrade fire rate & velocity in the Lab.', cost: { biomass: 12, debris: 4, mutagens: 0 } },
        { id: 'laserRapid', name: 'Rapid Capacitors', desc: 'Cuts laser cooldown nearly in half for snappier combat volleys.', cost: { biomass: 18, debris: 8, mutagens: 1 }, requires: 'lasers' },
        { id: 'laserHyper', name: 'Hyper-Velocity Lenses', desc: 'Beams travel much faster and hit harder at range.', cost: { biomass: 22, debris: 12, mutagens: 1 }, requires: 'lasers' },
        { id: 'laserPrism', name: 'Prism Quad Array', desc: 'Splits fire into a 4-beam prism barrage.', cost: { biomass: 28, debris: 14, mutagens: 2 }, requires: 'laserRapid' },
        { id: 'thruster', name: 'Jet Thrusters', desc: 'Hold Space to burn a refillable jet meter for continuous hydro-sprint.', cost: { biomass: 15, debris: 5, mutagens: 0 } },
        { id: 'shield', name: 'Plasma Shield', desc: 'Absorbs 1 hit completely and recharges every 10 seconds.', cost: { biomass: 18, debris: 8, mutagens: 1 } },
        { id: 'electric', name: 'Electric Aura', desc: 'Emits a shockwave every 3.5s that zaps nearby prey & enemies.', cost: { biomass: 22, debris: 10, mutagens: 1 } },
        { id: 'acid', name: 'Acidic Blood', desc: 'Leaves toxic acid clouds behind you that dissolve pursuers.', cost: { biomass: 20, debris: 8, mutagens: 1 } },
        { id: 'scales', name: 'Armored Scales', desc: 'Cyber-alloy dorsal plating reduces all incoming damage by 40%.', cost: { biomass: 25, debris: 12, mutagens: 2 } },
        { id: 'torpedoBay2', name: 'Dual Torpedo Bays', desc: 'Carry 2 homing torpedoes. Hold RMB to launch. Reloads one every 10s.', cost: { biomass: 16, debris: 8, mutagens: 0 } },
        { id: 'torpedoBay4', name: 'Quad Torpedo Rack', desc: 'Expand payload to 4 torpedoes (still 10s per reload).', cost: { biomass: 22, debris: 12, mutagens: 1 }, requires: 'torpedoBay2' },
        { id: 'torpedoBay6', name: 'Hex Torpedo Battery', desc: 'Expand payload to 6 torpedoes (still 10s per reload).', cost: { biomass: 28, debris: 14, mutagens: 2 }, requires: 'torpedoBay4' },
        { id: 'torpedoBay8', name: 'Octo Torpedo Arsenal', desc: 'Max payload of 8 torpedoes — reload drops to every 3 seconds.', cost: { biomass: 36, debris: 18, mutagens: 3 }, requires: 'torpedoBay6' },
        { id: 'aquariumRegen', name: 'BS-07 Bio-Regen Tank', desc: 'Upgrades your BS-07 Aquarium to rapidly heal your shark when inside.', cost: { biomass: 10, debris: 4, mutagens: 0 } },
        { id: 'aquariumTurret', name: 'BS-07 Defense Turret', desc: 'Mounts an automated laser turret on BS-07 that zaps nearby enemies.', cost: { biomass: 16, debris: 8, mutagens: 1 } },
        { id: 'flashlightMK2', name: 'Abyssal Flashlight MK-II', desc: 'Doubles your shark flashlight range, brightness, and beam width for deep caves.', cost: { biomass: 14, debris: 6, mutagens: 0 } }
    ];

    const PREY_TYPES = [
        { name: 'Blue Fish', color: 0x38bdf8, size: 1.0, biomass: 1, speed: 6, score: 10 },
        { name: 'Tang Fish', color: 0xfacc15, size: 1.15, biomass: 2, speed: 7, score: 15 },
        { name: 'Puffer Fish', color: 0xfb923c, size: 1.35, biomass: 3, speed: 4.5, score: 20, spiky: true },
        { name: 'Shrimp', color: 0xf472b6, size: 0.85, biomass: 1, speed: 5.5, score: 8 },
        { name: 'Crab', color: 0xef4444, size: 1.2, biomass: 2, speed: 3.5, score: 15, bottomWalker: true },
        { name: 'Octopus', color: 0xa855f7, size: 1.7, biomass: 5, speed: 5.5, score: 40 },
        { name: 'Squid', color: 0x2dd4bf, size: 1.5, biomass: 4, speed: 9, score: 35 }
    ];

    const ENEMY_TYPES = [
        { id: 'mine', name: 'Naval Mine', color: 0x334155, size: 2.2, damage: 35, hp: 30, debris: 3, speed: 0, isStatic: true },
        { id: 'toxic', name: 'Toxic Waste', color: 0x84cc16, size: 1.9, damage: 20, hp: 25, debris: 2, speed: 2.2, isDrifting: true },
        { id: 'diver', name: 'Cyber Diver', color: 0x0ea5e9, size: 2.0, damage: 15, hp: 40, debris: 5, speed: 7.5, shoots: true },
        { id: 'sentinel', name: 'Mecha Sentinel', color: 0xf43f5e, size: 2.5, damage: 25, hp: 70, debris: 8, speed: 9.5, shoots: true },
        { id: 'scorpion', name: 'Sea Scorpion', color: 0x854d0e, size: 3.2, damage: 30, hp: 110, debris: 12, speed: 10.5, elite: true },
        { id: 'jawfish', name: 'Bone-Plated Jaw Fish', color: 0x94a3b8, size: 3.4, damage: 35, hp: 140, debris: 15, speed: 8.5, elite: true },
        { id: 'cyclops', name: 'Cyclops: Winged Relic', color: 0x7c3aed, size: 4.5, damage: 40, hp: 220, debris: 25, speed: 11.0, shoots: true, elite: true }
    ];

    const BOSS_ROSTER = [
        { name: 'LEVIATHAN MECHA-SUB', color: 0x1e293b, glow: 0xff0044 },
        { name: 'KRAKEN: TERROR OF THE ABYSS', color: 0x7f1d1d, glow: 0xf97316 },
        { name: 'MEGALODON: GIANT HUNTER', color: 0x0f172a, glow: 0x00e5ff },
        { name: 'MOSASAUR: ANCIENT APEX', color: 0x14532d, glow: 0x4ade80 },
        { name: 'COLOSSUS: BEHEMOTH', color: 0x312e81, glow: 0xa855f7 },
        { name: 'SCOURGE: DEEP DESTROYER', color: 0x4c0519, glow: 0xf43f5e }
    ];

    const SHOP_ITEMS = [
        { id: 'skin_abyssal', name: 'Abyssal Shark Skin', type: 'skin', skin: 'magma', cost: 150, desc: 'Deep void scales with glowing violet-crimson cracks.' },
        { id: 'skin_gold', name: 'Golden Apex Skin', type: 'skin', skin: 'gold', cost: 200, desc: 'Pure gilded armor plating for the ultimate predator.' },
        { id: 'plushie', name: 'Shark Plushie Companion', type: 'companion', cost: 120, desc: 'A cute mini-shark plushie that swims alongside you!' },
        { id: 'decor_chest', name: 'Treasure Chest Decor', type: 'decor', cost: 80, desc: 'Places a glowing gold Treasure Chest inside BS-07.' },
        { id: 'decor_castle', name: 'Scottish Medieval Castle', type: 'decor', cost: 180, desc: 'Builds a miniature Highland Castle in your BS-07 Aquarium!' },
        { id: 'decor_skeleton', name: 'Drunken Skeleton Decor', type: 'decor', cost: 160, desc: 'A legendary rum-loving skeleton blowing bubbles in BS-07.' },
        { id: 'decor_ship', name: 'Sunken Ship Decor', type: 'decor', cost: 140, desc: 'Adds a weathered sunken galleon outside BS-07.' }
    ];

    // ==================== GAME STATE ====================
    const state = {
        mode: 'shark', // 'shark' or 'human' (Ocean Hunter Sub Gunner)
        running: false,
        paused: false,
        score: 0,
        biomass: 0,
        debris: 0,
        mutagens: 0,
        coins: parseInt(localStorage.getItem('battlesharks_coins') || '0', 10),
        shopOwned: JSON.parse(localStorage.getItem('battlesharks_shop') || '{}'),
        upgrades: {
            lasers: false, laserRapid: false, laserHyper: false, laserPrism: false,
            thruster: false, shield: false,
            electric: false, acid: false, scales: false,
            torpedoBay2: false, torpedoBay4: false, torpedoBay6: false, torpedoBay8: false
        },
        shieldActive: false,
        shieldTimer: 0,
        electricTimer: 0,
        acidTimer: 0,
        missileTimer: 0,
        torpedoAmmo: 1,
        torpedoRecharge: 0,
        spawnTimer: 0,
        difficultyTimer: 0,
        difficulty: 1,
        cameraShake: 0,
        bossActive: false,
        bossDefeated: false,
        nextBossScore: 600,
        combo: 1,
        comboTimer: 0,
        frenzyTimer: 0,
        turretHeat: 0,
        turretOverheated: false,
        humanCamFirstPerson: true, // Sub Gunner is always ball-turret FP
        photoMode: false,
        humanWeapon: 'harpoon',
        shotsFired: 0,
        shotsHit: 0,
        humanStage: 1,
        thermalVision: false,
        lastTime: 0,
        railT: 0,
        railSpeed: 0.012,
        railBoost: 0,
        railWaveTimer: 0,
        railComplete: false
    };

    const railPoints = (window.BSOceanHunter && window.BSOceanHunter.buildRailPoints)
        ? window.BSOceanHunter.buildRailPoints()
        : [];
    let ballTurretCockpit = null; // camera-local interior ribs / guns
    let subTurretDome = null;

    const player = {
        pos: new THREE.Vector3(0, 6, 0),
        yaw: 0,
        pitch: 0,
        speed: 0,
        baseMaxSpeed: 24,
        health: 100,
        maxHealth: 100,
        level: 1,
        xp: 0,
        nextLevelXp: 120,
        scale: 1.0,
        dashCooldown: 0,
        dashTimer: 0,
        isDashing: false,
        jetFuel: 100,
        jetMax: 100,
        jetHold: false,
        laserCooldown: 0,
        jawTimer: 0,
        invulnTimer: 0,
        tailPhase: 0,
        swimPhase: 0,
        finPhase: 0,
        bankSmoothed: 0,
        pitchSmoothed: 0,
        isAirborne: false,
        airVelY: 0,
        breachCooldown: 0,
        torpedoCooldown: 0,
        lungeCooldown: 0,
        recentEats: [],
        grabbedEnemy: null,
        grabTimer: 0,
        scars: 0,
        sonarPulseTimer: 0
    };

    const boss = {
        mesh: null,
        active: false,
        pos: new THREE.Vector3(0, 12, -65),
        hp: 1000,
        maxHp: 1000,
        shootTimer: 1.5,
        angle: 0
    };

    // ==================== THREE.JS SETUP ====================
    const canvas = document.getElementById('gameCanvas');
    const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0;
    document.body.classList.toggle('touch-device', isTouchDevice);
    let lastSurfaceUpdate = -Infinity;
    let lastSurfaceNormals = -Infinity;
    let nextRadarUpdate = 0;
    let nextLavaSound = 0;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouchDevice, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouchDevice ? 0.8 : 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = false;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x03182d);
    scene.fog = new THREE.FogExp2(0x03182d, 0.0115);

    const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.5, 1400);
    const camCurrentPos = new THREE.Vector3(0, 12, 16);
    const camCurrentLook = new THREE.Vector3(0, 6, 0);

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x020b18, 1.15);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0x7dd3fc, 1.1);
    dirLight.position.set(30, 80, 25);
    scene.add(dirLight);

    const sharkLight = new THREE.PointLight(0x00e5ff, 1.2, 26);
    scene.add(sharkLight);

    // ==================== ENVIRONMENT ====================
    const kelpList = [];
    const surfaceProps = []; // boats, buoys, rafts — bob on the water plane
    const swayProps = []; // anemones / seagrass / soft coral sway
    let waterSurface;
    let waterSurfaceGeo = null;
    let skyDome = null;
    let sunMesh = null;
    let landRing = null;
    let planktonPoints;
    let bubblePoints;
    let aboveWater = false;
    const SKY_COLOR = new THREE.Color(0x87ceeb);
    const SKY_FOG = new THREE.Color(0xb8daf0);

    const AQUARIUM_POS = new THREE.Vector3(0, 6, 12);
    const tutorial = {
        active: false,
        step: 0,
        preyEaten: 0,
        enemiesKilled: 0
    };

    let treasureChests = [];
    let plushieCompanion = null;
    let voxelWorld = null;
    function buildAquariumBase() {
        if (window.BSWorld) {
            window.BSWorld.buildAquariumComplex(scene, AQUARIUM_POS, state.shopOwned || {});
            treasureChests = window.BSWorld.buildTreasureChests(scene, ARENA_RADIUS, FLOOR_Y, voxelWorld);
        }
        if (window.BSCreatures) {
            plushieCompanion = window.BSCreatures.buildPlushieCompanion(scene);
        }
    }

    function buildEnvironment() {
        // Subnautica-Inspired Multi-Biome Voxel Ocean & Complex Cave Systems
        if (window.BSWorld && window.BSWorld.buildVoxelWorld) {
            voxelWorld = window.BSWorld.buildVoxelWorld(scene, AQUARIUM_POS, { lowDetail: isTouchDevice });
        }

        // Abyssal Lava Zone Hydrothermal Vents (inside deep volcanic cavern) — scalding hot
        const ventMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
        const magmaMat = new THREE.MeshBasicMaterial({ color: 0xff4500 });
        lavaHazards.length = 0;
        for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.3;
            const rad = 14 + Math.random() * 40;
            const vent = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 4.2, 12, 10), ventMat);
            vent.position.set(Math.cos(ang) * rad, FLOOR_Y + 10, Math.sin(ang) * rad);
            const core = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 8), magmaMat);
            core.position.set(vent.position.x, FLOOR_Y + 16, vent.position.z);
            scene.add(vent, core);
            lavaHazards.push({ pos: core.position.clone(), radius: 7.5, dps: 28 });
            // Magma plume column above vent
            lavaHazards.push({ pos: new THREE.Vector3(core.position.x, FLOOR_Y + 22, core.position.z), radius: 5.5, dps: 18 });
        }

        // Dynamic wavy water surface (dense grid, vertex-animated each frame)
        // Low opacity + DoubleSide so looking up near surface reveals sky through the waves
        const waterSegments = isTouchDevice ? 48 : 128;
        waterSurfaceGeo = new THREE.PlaneGeometry(ARENA_RADIUS * 3.8, ARENA_RADIUS * 3.8, waterSegments, waterSegments);
        waterSurfaceGeo.rotateX(-Math.PI / 2);
        const surfPos = waterSurfaceGeo.attributes.position;
        waterSurfaceGeo.userData.baseY = new Float32Array(surfPos.count);
        for (let i = 0; i < surfPos.count; i++) {
            waterSurfaceGeo.userData.baseY[i] = 0;
        }
        const surfMat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.32,
            side: THREE.DoubleSide,
            metalness: 0.35,
            roughness: 0.22,
            emissive: 0x7dd3fc,
            emissiveIntensity: 0.35,
            depthWrite: false
        });
        waterSurface = new THREE.Mesh(waterSurfaceGeo, surfMat);
        waterSurface.position.y = SURFACE_Y;
        waterSurface.renderOrder = 2;
        scene.add(waterSurface);

        // Bright shimmer sheet just under the surface — readable chop from below
        const shimmerSegments = isTouchDevice ? 24 : 64;
        const shimmerGeo = new THREE.PlaneGeometry(ARENA_RADIUS * 3.6, ARENA_RADIUS * 3.6, shimmerSegments, shimmerSegments);
        shimmerGeo.rotateX(-Math.PI / 2);
        const shimmerMat = new THREE.MeshBasicMaterial({
            color: 0xa5f3fc,
            transparent: true,
            opacity: 0.18,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        const waterShimmer = new THREE.Mesh(shimmerGeo, shimmerMat);
        waterShimmer.position.y = SURFACE_Y - 0.8;
        waterShimmer.renderOrder = 1;
        scene.add(waterShimmer);
        waterSurface.userData.shimmer = waterShimmer;
        waterSurface.userData.shimmerGeo = shimmerGeo;

        // Sky dome + sun (visible near surface / on breach)
        const skyGeo = new THREE.SphereGeometry(900, 40, 24);
        const skyMat = new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            uniforms: {
                topColor: { value: new THREE.Color(0x1d4ed8) },
                midColor: { value: new THREE.Color(0x7dd3fc) },
                botColor: { value: new THREE.Color(0xfef9c3) },
                sunDir: { value: new THREE.Vector3(0.35, 0.72, -0.45).normalize() }
            },
            vertexShader: `
                varying vec3 vWorldPos;
                void main() {
                    vec4 wp = modelMatrix * vec4(position, 1.0);
                    vWorldPos = wp.xyz;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 topColor;
                uniform vec3 midColor;
                uniform vec3 botColor;
                uniform vec3 sunDir;
                varying vec3 vWorldPos;
                void main() {
                    vec3 n = normalize(vWorldPos);
                    float h = n.y;
                    vec3 col = mix(botColor, midColor, smoothstep(-0.05, 0.28, h));
                    col = mix(col, topColor, smoothstep(0.28, 0.9, h));
                    float sun = pow(max(0.0, dot(n, sunDir)), 48.0);
                    col += vec3(1.0, 0.92, 0.65) * sun * 1.35;
                    // Soft horizon haze
                    col = mix(col, vec3(0.95, 0.88, 0.72), 1.0 - smoothstep(0.0, 0.18, abs(h)));
                    gl_FragColor = vec4(col, 1.0);
                }
            `
        });
        skyDome = new THREE.Mesh(skyGeo, skyMat);
        skyDome.position.y = SURFACE_Y + 20;
        skyDome.renderOrder = -2;
        skyDome.frustumCulled = false;
        skyDome.visible = true;
        scene.add(skyDome);

        sunMesh = new THREE.Mesh(
            new THREE.SphereGeometry(18, 20, 20),
            new THREE.MeshBasicMaterial({ color: 0xfff7c2, fog: false })
        );
        sunMesh.position.set(140, SURFACE_Y + 180, -200);
        sunMesh.visible = true;
        scene.add(sunMesh);
        const sunGlow = new THREE.PointLight(0xfff3c4, 2.2, 700);
        sunGlow.position.copy(sunMesh.position);
        scene.add(sunGlow);

        // Surrounding land: volcanic / tropical island ring outside the playable ocean
        landRing = new THREE.Group();
        const sandMat = new THREE.MeshStandardMaterial({ color: 0xd2b48c, roughness: 0.92, metalness: 0.05 });
        const grassMat = new THREE.MeshStandardMaterial({ color: 0x3f7d4e, roughness: 0.85 });
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x5b6572, roughness: 0.9, metalness: 0.15 });
        const dirtMat = new THREE.MeshStandardMaterial({ color: 0x6b4f2a, roughness: 0.95 });
        // Continuous beach shelf just outside arena
        const beach = new THREE.Mesh(
            new THREE.RingGeometry(ARENA_RADIUS + 2, ARENA_RADIUS + 48, 96),
            sandMat
        );
        beach.rotation.x = -Math.PI / 2;
        beach.position.y = SURFACE_Y + 0.4;
        landRing.add(beach);
        // Cliff / island bluffs around the rim
        for (let i = 0; i < 28; i++) {
            const ang = (i / 28) * Math.PI * 2 + Math.random() * 0.08;
            const rad = ARENA_RADIUS + 18 + Math.random() * 36;
            const island = new THREE.Group();
            island.position.set(Math.cos(ang) * rad, SURFACE_Y, Math.sin(ang) * rad);
            const h = 8 + Math.random() * 22;
            const bluff = new THREE.Mesh(
                new THREE.ConeGeometry(6 + Math.random() * 8, h, 6 + (i % 4)),
                i % 3 === 0 ? rockMat : dirtMat
            );
            bluff.position.y = h * 0.35;
            const cap = new THREE.Mesh(
                new THREE.SphereGeometry(4 + Math.random() * 5, 10, 8),
                grassMat
            );
            cap.scale.set(1.3, 0.55, 1.3);
            cap.position.y = h * 0.65;
            island.add(bluff, cap);
            // Palm-ish trees
            if (Math.random() > 0.35) {
                const trunk = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.35, 0.55, 6 + Math.random() * 4, 6),
                    dirtMat
                );
                trunk.position.y = h * 0.55 + 3;
                const frond = new THREE.Mesh(
                    new THREE.ConeGeometry(2.4, 3.2, 5),
                    grassMat
                );
                frond.position.y = trunk.position.y + 3.2;
                island.add(trunk, frond);
            }
            landRing.add(island);
        }
        // Distant mountain silhouettes
        for (let i = 0; i < 10; i++) {
            const ang = (i / 10) * Math.PI * 2;
            const mt = new THREE.Mesh(
                new THREE.ConeGeometry(18 + Math.random() * 14, 40 + Math.random() * 50, 5),
                rockMat
            );
            mt.position.set(Math.cos(ang) * (ARENA_RADIUS + 95), SURFACE_Y + 10, Math.sin(ang) * (ARENA_RADIUS + 95));
            landRing.add(mt);
        }
        // Tall coastal cliffs / headlands ringing the horizon (outside swim radius)
        for (let i = 0; i < 16; i++) {
            const ang = (i / 16) * Math.PI * 2 + 0.1;
            const cliff = new THREE.Mesh(
                new THREE.ConeGeometry(14 + (i % 3) * 5, 48 + (i % 5) * 14, 7),
                i % 2 === 0 ? rockMat : dirtMat
            );
            cliff.position.set(
                Math.cos(ang) * (ARENA_RADIUS + 22),
                SURFACE_Y + 14,
                Math.sin(ang) * (ARENA_RADIUS + 22)
            );
            const grassCap = new THREE.Mesh(new THREE.SphereGeometry(9, 10, 8), grassMat);
            grassCap.scale.set(1.5, 0.42, 1.5);
            grassCap.position.y = 26;
            cliff.add(grassCap);
            landRing.add(cliff);
        }
        // Low green islets just outside the beach for a continuous shoreline
        for (let i = 0; i < 20; i++) {
            const ang = (i / 20) * Math.PI * 2 + Math.random() * 0.12;
            const islet = new THREE.Mesh(
                new THREE.SphereGeometry(5 + Math.random() * 4, 10, 8),
                grassMat
            );
            islet.scale.set(1.6, 0.35 + Math.random() * 0.25, 1.6);
            islet.position.set(
                Math.cos(ang) * (ARENA_RADIUS + 10 + Math.random() * 8),
                SURFACE_Y + 1.2,
                Math.sin(ang) * (ARENA_RADIUS + 10 + Math.random() * 8)
            );
            landRing.add(islet);
        }
        scene.add(landRing);

        // Surface boats, buoys, rafts floating on the waves
        surfaceProps.length = 0;
        const hullMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.55, metalness: 0.25 });
        const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
        const buoyMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4, metalness: 0.3 });
        for (let i = 0; i < 16; i++) {
            const ang = (i / 16) * Math.PI * 2 + Math.random() * 0.35;
            const rad = 30 + Math.random() * (ARENA_RADIUS - 45);
            const boat = new THREE.Group();
            const hull = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.4, 12), hullMat);
            const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 4), whiteMat);
            cabin.position.set(0, 1.6, -1.5);
            const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7, 6), woodMat);
            mast.position.set(0, 4.2, 1.5);
            const sail = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 4.5), whiteMat);
            sail.position.set(1.2, 4.5, 1.5);
            boat.add(hull, cabin, mast, sail);
            boat.position.set(Math.cos(ang) * rad, SURFACE_Y + 0.6, Math.sin(ang) * rad);
            boat.rotation.y = ang + Math.PI / 2;
            boat.userData = { phase: Math.random() * Math.PI * 2, amp: 0.45 + Math.random() * 0.35, kind: 'boat' };
            scene.add(boat);
            surfaceProps.push(boat);
        }
        for (let i = 0; i < 14; i++) {
            const ang = Math.random() * Math.PI * 2;
            const rad = 20 + Math.random() * (ARENA_RADIUS - 30);
            const buoy = new THREE.Group();
            const body = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), buoyMat);
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.4, 6), whiteMat);
            pole.position.y = 1.6;
            const light = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
            light.position.y = 2.7;
            buoy.add(body, pole, light);
            buoy.position.set(Math.cos(ang) * rad, SURFACE_Y + 0.4, Math.sin(ang) * rad);
            buoy.userData = { phase: Math.random() * Math.PI * 2, amp: 0.55 + Math.random() * 0.4, kind: 'buoy' };
            scene.add(buoy);
            surfaceProps.push(buoy);
        }
        for (let i = 0; i < 5; i++) {
            const ang = Math.random() * Math.PI * 2;
            const rad = 40 + Math.random() * (ARENA_RADIUS - 60);
            const raft = new THREE.Group();
            const deck = new THREE.Mesh(new THREE.BoxGeometry(6, 0.45, 8), woodMat);
            raft.add(deck);
            for (let p = 0; p < 4; p++) {
                const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.4, 10), hullMat);
                barrel.rotation.z = Math.PI / 2;
                barrel.position.set((p % 2) * 2.2 - 1.1, 0.7, Math.floor(p / 2) * 3 - 1.5);
                raft.add(barrel);
            }
            raft.position.set(Math.cos(ang) * rad, SURFACE_Y + 0.35, Math.sin(ang) * rad);
            raft.rotation.y = Math.random() * Math.PI;
            raft.userData = { phase: Math.random() * Math.PI * 2, amp: 0.35, kind: 'raft' };
            scene.add(raft);
            surfaceProps.push(raft);
        }

        // Arena Cyber Boundary Ring (underwater only markers)
        const ringGeo = new THREE.TorusGeometry(ARENA_RADIUS, 0.6, 12, 72);
        ringGeo.rotateX(Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.35 });
        for (let y = FLOOR_Y + 6; y <= SURFACE_Y - 6; y += 16) {
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.position.y = y;
            scene.add(ring);
        }

        // Dense reef gardens — branched coral, fans, anemones, seagrass
        const coralColors = [0xf43f5e, 0xa855f7, 0xfb923c, 0x14b8a6, 0x38bdf8, 0xf472b6, 0xfacc15];
        const baseRockMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
        swayProps.length = 0;
        for (let i = 0; i < 95; i++) {
            const spot = voxelWorld
                ? voxelWorld.findOpenSpot(-22, 2, 18, ARENA_RADIUS - 18, 2.5)
                : new THREE.Vector3(Math.cos(i) * 45, -10, Math.sin(i) * 45);
            const col = coralColors[i % coralColors.length];
            const coralGroup = new THREE.Group();
            coralGroup.position.copy(spot);
            const pedestal = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 + Math.random(), 0), baseRockMat);
            pedestal.scale.set(1.1, 0.45, 1.1);
            coralGroup.add(pedestal);
            const branchMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, emissive: col, emissiveIntensity: 0.28 });
            const tipMat = new THREE.MeshBasicMaterial({ color: col });
            const kind = i % 3;
            if (kind === 0) {
                const branches = 4 + (i % 4);
                for (let b = 0; b < branches; b++) {
                    const h = 2.2 + Math.random() * 5;
                    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.5, h, 7), branchMat);
                    const bAng = (b / branches) * Math.PI * 2;
                    branch.position.set(Math.cos(bAng) * 0.85, h * 0.5, Math.sin(bAng) * 0.85);
                    branch.rotation.z = (Math.random() - 0.5) * 0.55;
                    branch.rotation.x = (Math.random() - 0.5) * 0.55;
                    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 7), tipMat);
                    tip.position.y = h * 0.5;
                    branch.add(tip);
                    coralGroup.add(branch);
                }
            } else if (kind === 1) {
                // Sea fan
                const fan = new THREE.Mesh(new THREE.CircleGeometry(2.2 + Math.random(), 10), branchMat);
                fan.rotation.y = Math.random() * Math.PI;
                fan.position.y = 2.2;
                coralGroup.add(fan);
                coralGroup.userData = { phase: Math.random() * Math.PI * 2 };
                swayProps.push(coralGroup);
            } else {
                // Anemone
                for (let t = 0; t < 8; t++) {
                    const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.4, 5), branchMat);
                    const a = (t / 8) * Math.PI * 2;
                    tent.position.set(Math.cos(a) * 0.45, 1.4, Math.sin(a) * 0.45);
                    tent.rotation.z = Math.cos(a) * 0.35;
                    tent.rotation.x = Math.sin(a) * 0.35;
                    coralGroup.add(tent);
                }
                coralGroup.userData = { phase: Math.random() * Math.PI * 2 };
                swayProps.push(coralGroup);
            }
            scene.add(coralGroup);
        }

        // Seagrass beds
        const seaGrassMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85, side: THREE.DoubleSide });
        for (let i = 0; i < 55; i++) {
            const spot = voxelWorld
                ? voxelWorld.findOpenSpot(-18, 4, 16, ARENA_RADIUS - 20, 1.5)
                : new THREE.Vector3((Math.random() - 0.5) * 100, -8, (Math.random() - 0.5) * 100);
            const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 2.8 + Math.random() * 2), seaGrassMat);
            blade.position.copy(spot);
            blade.position.y += 1.2;
            blade.userData = { phase: Math.random() * Math.PI * 2 };
            scene.add(blade);
            swayProps.push(blade);
        }

        // Sunken debris field (crates, pipes, cages)
        const rustMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, metalness: 0.55, roughness: 0.5 });
        const steelMat2 = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.35 });
        for (let i = 0; i < 24; i++) {
            const spot = voxelWorld
                ? voxelWorld.findOpenSpot(-40, -5, 25, ARENA_RADIUS - 25, 2)
                : new THREE.Vector3((Math.random() - 0.5) * 120, -16, (Math.random() - 0.5) * 120);
            const debris = new THREE.Group();
            debris.position.copy(spot);
            if (i % 3 === 0) {
                debris.add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 2.2), rustMat));
            } else if (i % 3 === 1) {
                const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 5 + Math.random() * 4, 8), steelMat2);
                pipe.rotation.z = Math.PI / 2;
                pipe.rotation.y = Math.random();
                debris.add(pipe);
            } else {
                const cage = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), new THREE.MeshStandardMaterial({
                    color: 0x475569, metalness: 0.7, roughness: 0.4, wireframe: true
                }));
                debris.add(cage);
            }
            debris.rotation.y = Math.random() * Math.PI;
            scene.add(debris);
        }

        // Swaying Subnautica Creepvine Kelp forests
        const kelpGeo = new THREE.CylinderGeometry(0.18, 0.35, 18, 6);
        kelpGeo.translate(0, 9, 0);
        const kelpMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.8 });
        const seedMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
        const seedGeo = new THREE.SphereGeometry(0.45, 8, 8);
        for (let i = 0; i < 65; i++) {
            const spot = voxelWorld
                ? voxelWorld.findOpenSpot(-28, -6, 18, ARENA_RADIUS - 16, 2.2)
                : new THREE.Vector3(Math.cos(i) * 50, -16, Math.sin(i) * 50);
            const kelp = new THREE.Mesh(kelpGeo, kelpMat);
            kelp.position.copy(spot);
            for (let s = 0; s < 3; s++) {
                const seed = new THREE.Mesh(seedGeo, seedMat);
                seed.position.set((Math.random() - 0.5) * 0.8, 5 + s * 4.2, (Math.random() - 0.5) * 0.8);
                kelp.add(seed);
            }
            kelp.userData = { phase: Math.random() * Math.PI * 2 };
            scene.add(kelp);
            kelpList.push(kelp);
        }

        // God Rays (light shafts from surface)
        const rayGeo = new THREE.ConeGeometry(7, 55, 12, 1, true);
        const rayMat = new THREE.MeshBasicMaterial({
            color: 0x7dd3fc,
            transparent: true,
            opacity: 0.055,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        for (let i = 0; i < 16; i++) {
            const ray = new THREE.Mesh(rayGeo, rayMat);
            ray.position.set((Math.random() - 0.5) * 140, 6 + Math.random() * 10, (Math.random() - 0.5) * 140);
            ray.rotation.z = (Math.random() - 0.5) * 0.25;
            scene.add(ray);
        }

        // Floating Bioluminescent Plankton (denser)
        const pCount = 1200;
        const pGeo = new THREE.BufferGeometry();
        const pPos = new Float32Array(pCount * 3);
        for (let i = 0; i < pCount; i++) {
            pPos[i * 3] = (Math.random() - 0.5) * ARENA_RADIUS * 2;
            pPos[i * 3 + 1] = FLOOR_Y + Math.random() * (SURFACE_Y - FLOOR_Y);
            pPos[i * 3 + 2] = (Math.random() - 0.5) * ARENA_RADIUS * 2;
        }
        pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
        const pMat = new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.45, transparent: true, opacity: 0.65 });
        planktonPoints = new THREE.Points(pGeo, pMat);
        scene.add(planktonPoints);

        // Rising bubble particles near surface
        const bCount = 260;
        const bGeo = new THREE.BufferGeometry();
        const bPos = new Float32Array(bCount * 3);
        for (let i = 0; i < bCount; i++) {
            bPos[i * 3] = (Math.random() - 0.5) * ARENA_RADIUS * 1.6;
            bPos[i * 3 + 1] = SURFACE_Y - 5 - Math.random() * 40;
            bPos[i * 3 + 2] = (Math.random() - 0.5) * ARENA_RADIUS * 1.6;
        }
        bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
        bubblePoints = new THREE.Points(bGeo, new THREE.PointsMaterial({
            color: 0xbae6fd, size: 0.35, transparent: true, opacity: 0.45
        }));
        scene.add(bubblePoints);

        buildAquariumBase();
    }

    // ==================== 3D SHARK MODEL ====================
    let sharkGroup, sharkTail, sharkJaw, sharkShieldMesh, sharkAuraMesh, sharkLaserGroup, sharkJetGroup, sharkScalesGroup, sharkMissileGroup, sharkFlashlight;
    let flashlightOn = true;
    // Articulated swim rig — every major fin/body segment animates
    const sharkAnim = {
        head: null,
        torso: null,
        mid: null,
        pecL: null,
        pecR: null,
        pelvL: null,
        pelvR: null,
        dorsal: null,
        dorsal2: null,
        tailSegs: [],
        caudal: null,
        gills: [],
        eyes: [],
        jetFlames: [],
        belly: null
    };

    const SHARK_SKINS = {
        slate:  { top: '#0b1d33', mid: '#16385c', low: '#1e4a73', belly: '#f8fafc', glow: '#00e5ff' },
        blue:   { top: '#0369a1', mid: '#0284c7', low: '#38bdf8', belly: '#f0f9ff', glow: '#38bdf8' },
        camo:   { top: '#14532d', mid: '#15803d', low: '#22c55e', belly: '#ecfdf5', glow: '#4ade80' },
        arctic: { top: '#7dd3fc', mid: '#bae6fd', low: '#e0f2fe', belly: '#ffffff', glow: '#00f0ff' },
        magma:  { top: '#09090b', mid: '#27272a', low: '#7f1d1d', belly: '#fca5a5', glow: '#ef4444' },
        gold:   { top: '#a16207', mid: '#ca8a04', low: '#eab308', belly: '#fefce8', glow: '#fde047' }
    };
    let currentSkin = localStorage.getItem('battlesharks_skin') || 'slate';
    let sharkBodyMat = null;

    function createSharkSkinTextures(skinKey = currentSkin) {
        const pal = SHARK_SKINS[skinKey] || SHARK_SKINS.slate;
        const w = 512, h = 512;
        const diffCanvas = document.createElement('canvas');
        diffCanvas.width = w; diffCanvas.height = h;
        const dCtx = diffCanvas.getContext('2d');

        // Great White countershading
        const grad = dCtx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0.0, pal.top);
        grad.addColorStop(0.45, pal.mid);
        grad.addColorStop(0.56, pal.low);
        grad.addColorStop(0.60, '#e2e8f0');
        grad.addColorStop(1.0, pal.belly);
        dCtx.fillStyle = grad;
        dCtx.fillRect(0, 0, w, h);

        // Subtle cyber-scale micro-pattern & scars
        dCtx.strokeStyle = 'rgba(0, 229, 255, 0.14)';
        dCtx.lineWidth = 1.2;
        for (let y = 20; y < h * 0.55; y += 22) {
            dCtx.beginPath();
            for (let x = 0; x <= w; x += 24) {
                const jy = y + Math.sin(x * 0.08 + y) * 3;
                if (x === 0) dCtx.moveTo(x, jy);
                else dCtx.lineTo(x, jy);
            }
            dCtx.stroke();
        }

        const emCanvas = document.createElement('canvas');
        emCanvas.width = w; emCanvas.height = h;
        const eCtx = emCanvas.getContext('2d');
        eCtx.fillStyle = '#000000';
        eCtx.fillRect(0, 0, w, h);
        eCtx.strokeStyle = pal.glow;
        eCtx.lineWidth = 2;
        for (let i = 0; i < 18; i++) {
            eCtx.beginPath();
            let cx = Math.random() * w;
            let cy = Math.random() * (h * 0.5);
            eCtx.moveTo(cx, cy);
            for (let s = 0; s < 4; s++) {
                cx += (Math.random() - 0.5) * 60;
                cy += (Math.random() - 0.5) * 40;
                eCtx.lineTo(cx, cy);
            }
            eCtx.stroke();
        }

        const map = new THREE.CanvasTexture(diffCanvas);
        const emissiveMap = new THREE.CanvasTexture(emCanvas);
        return { map, emissiveMap };
    }

    function applySharkSkin(skinKey) {
        currentSkin = skinKey;
        localStorage.setItem('battlesharks_skin', skinKey);
        if (!sharkBodyMat) return;
        const { map, emissiveMap } = createSharkSkinTextures(skinKey);
        sharkBodyMat.map = map;
        sharkBodyMat.emissiveMap = emissiveMap;
        sharkBodyMat.needsUpdate = true;
    }

    function buildSharkMesh() {
        sharkGroup = new THREE.Group();
        // Reset anim rig
        Object.keys(sharkAnim).forEach((k) => {
            sharkAnim[k] = Array.isArray(sharkAnim[k]) ? [] : null;
        });

        const { map, emissiveMap } = createSharkSkinTextures();
        const bodyMat = new THREE.MeshStandardMaterial({
            map,
            emissive: 0x00a8cc,
            emissiveMap,
            emissiveIntensity: 0.45,
            roughness: 0.28,
            metalness: 0.38
        });
        sharkBodyMat = bodyMat;
        const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.1 });
        const finMat = new THREE.MeshStandardMaterial({ color: 0x0b1f38, roughness: 0.32, metalness: 0.42 });
        const gumMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.6 });
        const toothMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.15 });
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.3, metalness: 0.8 });
        const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });

        // --- Hierarchical body: head → torso → mid → multi-seg tail ---
        const head = new THREE.Group();
        head.position.set(0, 0, -1.55);
        sharkAnim.head = head;

        const torso = new THREE.Group();
        sharkAnim.torso = torso;
        const mid = new THREE.Group();
        mid.position.set(0, 0, 1.35);
        sharkAnim.mid = mid;

        const torsoMesh = new THREE.Mesh(new THREE.SphereGeometry(1.18, 48, 32), bodyMat);
        torsoMesh.scale.set(0.92, 0.86, 1.55);
        torsoMesh.position.z = 0.15;
        const belly = new THREE.Mesh(new THREE.SphereGeometry(1.05, 32, 24), bellyMat);
        belly.scale.set(0.78, 0.45, 1.35);
        belly.position.set(0, -0.42, 0.1);
        sharkAnim.belly = belly;
        torso.add(torsoMesh, belly);

        // Head / snout
        const snout = new THREE.Mesh(new THREE.SphereGeometry(0.92, 36, 24), bodyMat);
        snout.scale.set(0.88, 0.72, 1.55);
        snout.position.set(0, 0.14, -0.55);
        head.add(snout);

        const upperGum = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.08, 10, 24, Math.PI), gumMat);
        upperGum.rotation.x = Math.PI / 2;
        upperGum.position.set(0, -0.08, -0.7);
        head.add(upperGum);

        const toothGeo = new THREE.ConeGeometry(0.055, 0.2, 8);
        for (let i = 0; i < 9; i++) {
            const ang = (i / 8) * Math.PI;
            const tooth = new THREE.Mesh(toothGeo, toothMat);
            tooth.position.set(Math.cos(ang) * 0.44, -0.18, -0.7 - Math.sin(ang) * 0.35);
            tooth.rotation.x = Math.PI;
            head.add(tooth);
        }

        // Articulated Lower Jaw
        sharkJaw = new THREE.Group();
        sharkJaw.position.set(0, -0.22, -0.15);
        const jawMesh = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), bellyMat);
        jawMesh.scale.set(0.82, 0.35, 1.35);
        jawMesh.position.z = -0.5;
        sharkJaw.add(jawMesh);
        for (let i = 0; i < 7; i++) {
            const ang = (i / 6) * Math.PI;
            const lTooth = new THREE.Mesh(toothGeo, toothMat);
            lTooth.position.set(Math.cos(ang) * 0.38, 0.08, -0.5 - Math.sin(ang) * 0.35);
            sharkJaw.add(lTooth);
        }
        head.add(sharkJaw);

        // Eyes
        const eyeRingGeo = new THREE.TorusGeometry(0.18, 0.04, 12, 24);
        const eyeGeo = new THREE.SphereGeometry(0.15, 20, 20);
        [-1, 1].forEach((side) => {
            const ring = new THREE.Mesh(eyeRingGeo, darkMat);
            ring.position.set(side * 0.66, 0.26, -0.55);
            ring.rotation.y = side * 1.15;
            const eye = new THREE.Mesh(eyeGeo, eyeMat);
            eye.position.set(side * 0.64, 0.26, -0.55);
            head.add(ring, eye);
            sharkAnim.eyes.push(eye);
        });

        // Gills on torso
        const gillGeo = new THREE.BoxGeometry(0.06, 0.52, 0.08);
        for (let g = 0; g < 5; g++) {
            const zPos = -0.55 + g * 0.19;
            const lg = new THREE.Mesh(gillGeo, darkMat);
            lg.position.set(-0.92, -0.05, zPos);
            lg.rotation.z = 0.12;
            const rg = new THREE.Mesh(gillGeo, darkMat);
            rg.position.set(0.92, -0.05, zPos);
            rg.rotation.z = -0.12;
            torso.add(lg, rg);
            sharkAnim.gills.push(lg, rg);
        }

        // Dorsal fins (pivot groups for sway)
        const dorsalPivot = new THREE.Group();
        dorsalPivot.position.set(0, 0.95, 0.05);
        const dorsalGeo = new THREE.ConeGeometry(0.62, 1.85, 24);
        dorsalGeo.scale(0.18, 1, 1.25);
        const dorsal = new THREE.Mesh(dorsalGeo, finMat);
        dorsal.position.y = 0.55;
        dorsal.rotation.x = 0.36;
        dorsalPivot.add(dorsal);
        sharkAnim.dorsal = dorsalPivot;
        torso.add(dorsalPivot);

        const dorsal2Pivot = new THREE.Group();
        dorsal2Pivot.position.set(0, 0.55, 0.55);
        const dorsal2 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 16), finMat);
        dorsal2.scale.set(0.2, 1, 1.1);
        dorsal2.position.y = 0.25;
        dorsal2.rotation.x = 0.4;
        dorsal2Pivot.add(dorsal2);
        sharkAnim.dorsal2 = dorsal2Pivot;
        mid.add(dorsal2Pivot);

        // Pectoral + pelvic fins
        const pecGeo = new THREE.ConeGeometry(0.65, 2.05, 20);
        pecGeo.scale(0.16, 1, 0.85);
        [-1, 1].forEach((side) => {
            const pecPivot = new THREE.Group();
            pecPivot.position.set(side * 0.95, -0.25, -0.2);
            const pec = new THREE.Mesh(pecGeo, finMat);
            pec.position.set(side * 0.35, 0, 0);
            pec.rotation.z = -side * 1.22;
            pec.rotation.y = -side * 0.35;
            pecPivot.add(pec);
            torso.add(pecPivot);
            if (side < 0) sharkAnim.pecL = pecPivot; else sharkAnim.pecR = pecPivot;

            const pelvPivot = new THREE.Group();
            pelvPivot.position.set(side * 0.45, -0.5, 0.35);
            const pelv = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.8, 12), finMat);
            pelv.scale.set(0.16, 1, 0.8);
            pelv.rotation.z = -side * 1.1;
            pelvPivot.add(pelv);
            mid.add(pelvPivot);
            if (side < 0) sharkAnim.pelvL = pelvPivot; else sharkAnim.pelvR = pelvPivot;
        });

        // Multi-segment cascading tail
        sharkTail = new THREE.Group();
        sharkTail.position.set(0, 0, 0.85);
        let parent = sharkTail;
        const segLens = [0.85, 0.75, 0.7];
        for (let i = 0; i < segLens.length; i++) {
            const seg = new THREE.Group();
            if (i > 0) seg.position.z = segLens[i - 1] * 0.85;
            const stem = new THREE.Mesh(new THREE.SphereGeometry(0.55 - i * 0.1, 20, 14), bodyMat);
            stem.scale.set(0.7 - i * 0.08, 0.55 - i * 0.06, 1.1);
            stem.position.z = segLens[i] * 0.35;
            seg.add(stem);
            parent.add(seg);
            sharkAnim.tailSegs.push(seg);
            parent = seg;
        }
        const caudal = new THREE.Group();
        caudal.position.z = 0.65;
        const upperCaudal = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.4, 16), finMat);
        upperCaudal.scale.set(0.14, 1, 0.7);
        upperCaudal.position.set(0, 0.55, 0.35);
        upperCaudal.rotation.x = -0.55;
        const lowerCaudal = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.0, 14), finMat);
        lowerCaudal.scale.set(0.14, 1, 0.65);
        lowerCaudal.position.set(0, -0.35, 0.25);
        lowerCaudal.rotation.x = 0.65;
        caudal.add(upperCaudal, lowerCaudal);
        parent.add(caudal);
        sharkAnim.caudal = caudal;
        mid.add(sharkTail);

        // Assemble hierarchy
        torso.add(head);
        torso.add(mid);
        sharkGroup.add(torso);

        // --- Mutation Attachments (hidden until unlocked) ---
        // 1. Laser Emitters (on head)
        sharkLaserGroup = new THREE.Group();
        const emitterGeo = new THREE.CylinderGeometry(0.1, 0.14, 0.5, 8);
        emitterGeo.rotateX(Math.PI / 2);
        const emitterMat = new THREE.MeshBasicMaterial({ color: 0xff0055 });
        const le = new THREE.Mesh(emitterGeo, emitterMat);
        le.position.set(-0.55, 0.28, -0.85);
        const re = new THREE.Mesh(emitterGeo, emitterMat);
        re.position.set(0.55, 0.28, -0.85);
        sharkLaserGroup.add(le, re);
        sharkLaserGroup.visible = false;
        head.add(sharkLaserGroup);

        // 2. Jet Thrusters + flame cones
        sharkJetGroup = new THREE.Group();
        const jetGeo = new THREE.CylinderGeometry(0.24, 0.32, 1.1, 10);
        jetGeo.rotateX(Math.PI / 2);
        const jetMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6 });
        [-1, 1].forEach((side) => {
            const jet = new THREE.Mesh(jetGeo, jetMat);
            jet.position.set(side * 0.85, 0.35, 0.55);
            const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 8), flameMat);
            flame.rotation.x = Math.PI / 2;
            flame.position.set(side * 0.85, 0.35, 1.25);
            flame.visible = false;
            sharkJetGroup.add(jet, flame);
            sharkAnim.jetFlames.push(flame);
        });
        sharkJetGroup.visible = false;
        torso.add(sharkJetGroup);

        // 3. Plasma Shield
        const shieldGeo = new THREE.SphereGeometry(2.8, 18, 14);
        const shieldMat = new THREE.MeshBasicMaterial({
            color: 0x00e5ff,
            transparent: true,
            opacity: 0.22,
            wireframe: true
        });
        sharkShieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
        sharkShieldMesh.visible = false;
        sharkGroup.add(sharkShieldMesh);

        // 4. Electric Aura
        const auraGeo = new THREE.TorusGeometry(2.9, 0.08, 8, 32);
        const auraMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.7 });
        sharkAuraMesh = new THREE.Mesh(auraGeo, auraMat);
        sharkAuraMesh.rotation.x = Math.PI / 2;
        sharkAuraMesh.visible = false;
        sharkGroup.add(sharkAuraMesh);

        // 5. Armored Scales
        sharkScalesGroup = new THREE.Group();
        const scaleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 });
        for (let i = 0; i < 4; i++) {
            const plate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.55), scaleMat);
            plate.position.set(0, 0.82, -1.0 + i * 0.75);
            sharkScalesGroup.add(plate);
        }
        sharkScalesGroup.visible = false;
        sharkGroup.add(sharkScalesGroup);

        // 6. Torpedo tubes (always equipped — ammo capacity upgrades in Lab)
        sharkMissileGroup = new THREE.Group();
        const podMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.35 });
        const noseMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, metalness: 0.5, roughness: 0.4, emissive: 0x7f1d1d, emissiveIntensity: 0.35 });
        for (const side of [-1, 1]) {
            const tube = new THREE.Group();
            const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.15, 8), podMat);
            body.rotation.x = Math.PI / 2;
            const nose = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.35, 8), noseMat);
            nose.rotation.x = Math.PI / 2;
            nose.position.z = -0.7;
            tube.add(body, nose);
            tube.position.set(side * 0.78, 0.55, 0.15);
            sharkMissileGroup.add(tube);
        }
        sharkMissileGroup.visible = true;
        sharkGroup.add(sharkMissileGroup);

        // 7. Cyber-Flashlight (SpotLight pointing -Z)
        sharkFlashlight = new THREE.SpotLight(0xa5f3fc, 2.8, 75, Math.PI / 5, 0.45, 1.2);
        sharkFlashlight.position.set(0, 0.45, -2.5);
        const flashTarget = new THREE.Object3D();
        flashTarget.position.set(0, 0, -20);
        sharkGroup.add(flashTarget);
        sharkFlashlight.target = flashTarget;
        sharkGroup.add(sharkFlashlight);

        scene.add(sharkGroup);
    }

    // ==================== ENTITIES ====================
    const preys = [];
    const enemies = [];
    const friendlySharks = [];
    const projectiles = [];
    const particles = [];
    const acidClouds = [];
    const lavaHazards = []; // vent cores + magma plumes that scald the shark

    function spawnFriendlySharks() {
        for (const f of friendlySharks) scene.remove(f.mesh);
        friendlySharks.length = 0;

        const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.4 });
        const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.5 });
        const finMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.4 });
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x00f5a0 });

        for (let i = 0; i < 3; i++) {
            const g = new THREE.Group();
            const torso = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), bodyMat);
            torso.scale.set(0.9, 0.85, 2.4);
            const belly = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 10), bellyMat);
            belly.scale.set(0.8, 0.5, 2.1);
            belly.position.y = -0.28;
            const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.3, 8), finMat);
            dorsal.scale.set(0.2, 1, 1);
            dorsal.position.set(0, 1.0, 0.2);
            const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), eyeMat);
            eyeL.position.set(-0.5, 0.2, -1.5);
            const eyeR = eyeL.clone();
            eyeR.position.x = 0.5;
            g.add(torso, belly, dorsal, eyeL, eyeR);

            const ang = (i / 3) * Math.PI * 2;
            g.position.set(AQUARIUM_POS.x + Math.cos(ang) * 20, AQUARIUM_POS.y + 2, AQUARIUM_POS.z + Math.sin(ang) * 20);
            scene.add(g);
            friendlySharks.push({ mesh: g, pos: g.position, angle: ang, biteCooldown: 0 });
        }
    }

    function spawnPrey() {
        if (preys.length >= 38) return;
        const type = PREY_TYPES[Math.floor(Math.random() * PREY_TYPES.length)];
        const group = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: type.color, roughness: 0.35, metalness: 0.2 });
        const finMat = new THREE.MeshStandardMaterial({ color: type.color, roughness: 0.45, transparent: true, opacity: 0.85 });
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const pupilMat = new THREE.MeshBasicMaterial({ color: 0x020617 });

        const s = type.size;
        const body = new THREE.Mesh(new THREE.SphereGeometry(s * 0.65, 20, 14), mat);
        body.scale.set(0.72, 0.88, 1.65);
        group.add(body);

        // Dorsal & Pectoral Fins
        const dorsal = new THREE.Mesh(new THREE.ConeGeometry(s * 0.3, s * 0.7, 6), finMat);
        dorsal.scale.set(0.2, 1, 1.2);
        dorsal.position.set(0, s * 0.68, 0);
        group.add(dorsal);

        [-1, 1].forEach((side) => {
            const pec = new THREE.Mesh(new THREE.ConeGeometry(s * 0.22, s * 0.6, 5), finMat);
            pec.scale.set(0.2, 1, 0.8);
            pec.position.set(side * s * 0.48, -s * 0.1, -s * 0.15);
            pec.rotation.z = -side * 1.1;
            group.add(pec);

            const eye = new THREE.Mesh(new THREE.SphereGeometry(s * 0.14, 10, 10), eyeMat);
            eye.position.set(side * s * 0.34, s * 0.15, -s * 0.72);
            const pupil = new THREE.Mesh(new THREE.SphereGeometry(s * 0.08, 8, 8), pupilMat);
            pupil.position.set(side * s * 0.42, s * 0.15, -s * 0.76);
            group.add(eye, pupil);
        });

        // Forked Tail Fin
        const tail = new THREE.Mesh(new THREE.ConeGeometry(s * 0.48, s * 0.85, 6), finMat);
        tail.scale.set(0.22, 1, 1);
        tail.rotation.x = Math.PI / 2;
        tail.position.z = s * 1.05;
        group.add(tail);

        if (voxelWorld) {
            const minY = type.bottomWalker ? -30 : FLOOR_Y + 14;
            const maxY = type.bottomWalker ? 0 : SURFACE_Y - 4;
            group.position.copy(voxelWorld.findOpenSpot(minY, maxY, 14, ARENA_RADIUS - 18, type.size + 1.5));
        } else {
            const ang = Math.random() * Math.PI * 2;
            const rad = 10 + Math.random() * (ARENA_RADIUS - 18);
            const y = type.bottomWalker ? FLOOR_Y + 1.5 : FLOOR_Y + 5 + Math.random() * (SURFACE_Y - FLOOR_Y - 10);
            group.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
        }

        scene.add(group);
        preys.push({
            mesh: group,
            type,
            pos: group.position,
            yaw: Math.random() * Math.PI * 2,
            turnTimer: 1 + Math.random() * 2
        });
    }

    function spawnEnemy(forcedType = null) {
        const maxEnemies = 8 + Math.floor(state.difficulty * 2);
        if (enemies.length >= maxEnemies) return;

        const pool = state.difficulty < 1.5 ? ENEMY_TYPES.slice(0, 3) : ENEMY_TYPES;
        const type = forcedType || pool[Math.floor(Math.random() * pool.length)];
        let group;
        let anim = null;

        if (window.BSCreatures && window.BSCreatures.buildEnemyMesh) {
            const built = window.BSCreatures.buildEnemyMesh(type);
            group = built.mesh || built.group || built;
            anim = built.anim || null;
            if (!group || !group.isObject3D) {
                // Fallback if API returns unexpected shape
                group = new THREE.Group();
                anim = null;
            }
        }

        if (!group || group.children.length === 0) {
        group = new THREE.Group();

        if (type.id === 'mine') {
            const sphere = new THREE.Mesh(
                new THREE.SphereGeometry(type.size * 0.7, 18, 14),
                new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 })
            );
            const core = new THREE.Mesh(
                new THREE.SphereGeometry(type.size * 0.35, 10, 10),
                new THREE.MeshBasicMaterial({ color: 0xff0033 })
            );
            group.add(sphere, core);
            const spikeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85 });
            for (let s = 0; s < 10; s++) {
                const spike = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 6), spikeMat);
                const phi = Math.acos(1 - 2 * (s + 0.5) / 10);
                const theta = Math.PI * (1 + Math.sqrt(5)) * s;
                spike.position.setFromSphericalCoords(type.size * 0.82, phi, theta);
                spike.lookAt(spike.position.clone().multiplyScalar(2));
                spike.rotateX(Math.PI / 2);
                group.add(spike);
            }
        } else if (type.id === 'toxic') {
            const barrel = new THREE.Mesh(
                new THREE.CylinderGeometry(type.size * 0.55, type.size * 0.55, type.size * 1.4, 16),
                new THREE.MeshStandardMaterial({ color: 0x84cc16, emissive: 0x3f6212, roughness: 0.35 })
            );
            const rimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 });
            const rim1 = new THREE.Mesh(new THREE.TorusGeometry(type.size * 0.56, 0.1, 8, 18), rimMat);
            rim1.rotation.x = Math.PI / 2;
            rim1.position.y = type.size * 0.5;
            const rim2 = rim1.clone();
            rim2.position.y = -type.size * 0.5;
            group.add(barrel, rim1, rim2);
        } else if (type.id === 'diver') {
            const suitMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.4 });
            const armorMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.7, roughness: 0.25 });
            const visorMat = new THREE.MeshBasicMaterial({ color: 0xff0055 });
            const torso = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.7), suitMat);
            const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 14), armorMat);
            helmet.position.y = 1.1;
            const visor = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.32, 0.35), visorMat);
            visor.position.set(0, 1.12, -0.35);
            const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.2, 10), armorMat);
            tank.position.set(-0.26, 0.1, 0.5);
            const tank2 = tank.clone();
            tank2.position.x = 0.26;
            const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.6, 8), armorMat);
            gun.rotation.x = Math.PI / 2;
            gun.position.set(0.65, 0.2, -0.7);
            group.add(torso, helmet, visor, tank, tank2, gun);
        } else if (type.id === 'sentinel') {
            const hullMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, metalness: 0.75, roughness: 0.25 });
            const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.3 });
            const glowMat = new THREE.MeshBasicMaterial({ color: 0xff0055 });
            const core = new THREE.Mesh(new THREE.SphereGeometry(type.size * 0.55, 16, 14), hullMat);
            const ring = new THREE.Mesh(new THREE.TorusGeometry(type.size * 0.8, 0.14, 8, 24), darkMat);
            const eye = new THREE.Mesh(new THREE.SphereGeometry(type.size * 0.25, 10, 10), glowMat);
            eye.position.z = -type.size * 0.5;
            [-1, 1].forEach((side) => {
                const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 1.8, 10), darkMat);
                pod.rotation.x = Math.PI / 2;
                pod.position.set(side * type.size * 0.75, 0, 0);
                group.add(pod);
            });
            group.add(core, ring, eye);
        } else if (type.id === 'cyclops') {
            const relicMat = new THREE.MeshStandardMaterial({ color: 0x3b0764, metalness: 0.5, roughness: 0.4 });
            const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
            const body = new THREE.Mesh(new THREE.SphereGeometry(type.size * 0.65, 18, 14), relicMat);
            body.scale.set(1, 0.9, 1.6);
            const eye = new THREE.Mesh(new THREE.SphereGeometry(type.size * 0.32, 14, 14), eyeMat);
            eye.position.set(0, 0.2, -type.size * 0.85);
            [-1, 1].forEach((side) => {
                const wing = new THREE.Mesh(new THREE.ConeGeometry(type.size * 0.9, type.size * 2.2, 4), relicMat);
                wing.scale.set(0.15, 1, 1.1);
                wing.position.set(side * type.size * 1.1, 0.2, 0);
                wing.rotation.z = -side * 1.35;
                group.add(wing);
            });
            group.add(body, eye);
        } else {
            const body = new THREE.Mesh(
                new THREE.SphereGeometry(type.size * 0.65, 16, 12),
                new THREE.MeshStandardMaterial({ color: type.color, metalness: 0.6, roughness: 0.3 })
            );
            body.scale.set(0.85, 0.75, 1.8);
            const visor = new THREE.Mesh(
                new THREE.SphereGeometry(type.size * 0.32, 10, 10),
                new THREE.MeshBasicMaterial({ color: 0xff0055 })
            );
            visor.position.z = -type.size * 0.95;
            group.add(body, visor);
        }
        } // end fallback mesh builder

        if (voxelWorld) {
            group.position.copy(voxelWorld.findOpenSpot(FLOOR_Y + 16, SURFACE_Y - 6, 24, ARENA_RADIUS - 22, type.size + 2.5));
        } else {
            const ang = Math.random() * Math.PI * 2;
            const rad = 25 + Math.random() * (ARENA_RADIUS - 30);
            const y = FLOOR_Y + 6 + Math.random() * (SURFACE_Y - FLOOR_Y - 12);
            group.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
        }

        scene.add(group);
        enemies.push({
            mesh: group,
            type,
            pos: group.position,
            hp: type.hp * (1 + (state.difficulty - 1) * 0.25),
            shootTimer: 1.5 + Math.random() * 2,
            yaw: Math.random() * Math.PI * 2,
            anim
        });
    }

    function spawnBoss() {
        if (boss.active) return;
        boss.active = true;
        state.bossActive = true;
        boss.maxHp = 900 + state.difficulty * 250;
        boss.hp = boss.maxHp;
        boss.pos.set(0, 10, -ARENA_RADIUS + 18);

        boss.name = 'Leviathan Mecha-Sub';
        let group;
        let anim = null;
        const rosterIdx = Math.floor(Math.random() * BOSS_ROSTER.length);
        if (window.BSCreatures && window.BSCreatures.buildBossMesh) {
            const built = window.BSCreatures.buildBossMesh(rosterIdx);
            group = built.group;
            anim = built.anim;
            if (built.entry) {
                boss.name = built.entry.name;
                const nameEl = document.querySelector('#bossHud .boss-name');
                if (nameEl) nameEl.textContent = built.entry.name;
            }
        }
        if (!group) {
            group = new THREE.Group();
            const hullMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.22 });
            const ribMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, roughness: 0.2 });
            const glowMat = new THREE.MeshBasicMaterial({ color: 0xff0044 });
            const hull = new THREE.Mesh(new THREE.SphereGeometry(5.5, 28, 20), hullMat);
            hull.scale.set(1.1, 0.85, 2.5);
            group.add(hull);
            for (let r = -6; r <= 6; r += 4) {
                const rib = new THREE.Mesh(new THREE.TorusGeometry(5.3, 0.35, 8, 24), ribMat);
                rib.position.z = r;
                group.add(rib);
            }
            const eye = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 16), glowMat);
            eye.position.set(0, 0.6, -12.2);
            group.add(eye);
        }

        boss.mesh = group;
        boss.anim = anim;
        boss.mesh.position.copy(boss.pos);
        scene.add(boss.mesh);

        document.getElementById('bossHud').classList.remove('hidden');
        const alertEl = document.getElementById('bossAlert');
        alertEl.classList.remove('hidden');
        sfx.bossAlert();
        setTimeout(() => alertEl.classList.add('hidden'), 3200);
    }

    const laserBeams = [];
    const laserMuzzleLight = new THREE.PointLight(0xff1e6e, 0, 34);
    scene.add(laserMuzzleLight);

    function spawnLaserTracer(startPos, endPos, color, radius = 0.14, duration = 0.13) {
        const dist = Math.max(0.5, startPos.distanceTo(endPos));
        const grp = new THREE.Group();
        const coreGeo = new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, dist, 6);
        coreGeo.rotateX(Math.PI / 2);
        const coreMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const haloGeo = new THREE.CylinderGeometry(radius * 1.8, radius * 1.8, dist, 8);
        haloGeo.rotateX(Math.PI / 2);
        const haloMat = new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.55,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        grp.add(new THREE.Mesh(coreGeo, coreMat), new THREE.Mesh(haloGeo, haloMat));
        grp.position.copy(startPos).lerp(endPos, 0.5);
        grp.lookAt(endPos);
        scene.add(grp);
        laserBeams.push({ mesh: grp, coreMat, haloMat, age: 0, maxAge: duration });
    }

    function spawnLaserImpact(pos, color) {
        spawnParticles(pos, color, 8, 13);
        spawnParticles(pos, 0xffffff, 4, 8);
        const ringGeo = new THREE.TorusGeometry(0.9, 0.12, 6, 16);
        const ringMat = new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.copy(pos);
        ring.lookAt(camera.position);
        scene.add(ring);
        laserBeams.push({ mesh: ring, coreMat: ringMat, haloMat: null, age: 0, maxAge: 0.2, isRing: true });
    }

    function spawnProjectile(pos, dir, speed, color, isPlayer, isMissile = false, damage = 25, isLaser = false, source) {
        let mesh;
        if (isMissile) {
            // Homing torpedo: tube body + glowing nose + fin
            mesh = new THREE.Group();
            const body = new THREE.Mesh(
                new THREE.CylinderGeometry(0.22, 0.26, 1.55, 8),
                new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 })
            );
            body.rotation.x = Math.PI / 2;
            const nose = new THREE.Mesh(
                new THREE.ConeGeometry(0.26, 0.55, 8),
                new THREE.MeshBasicMaterial({ color })
            );
            nose.rotation.x = Math.PI / 2;
            nose.position.z = -0.95;
            const fin = new THREE.Mesh(
                new THREE.BoxGeometry(0.55, 0.08, 0.35),
                new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5, roughness: 0.4 })
            );
            fin.position.z = 0.55;
            mesh.add(body, nose, fin);
        } else if (isLaser) {
            mesh = new THREE.Group();
            const len = 10.5;
            const coreGeo = new THREE.CylinderGeometry(0.09, 0.09, len, 6);
            coreGeo.rotateX(Math.PI / 2);
            const innerGeo = new THREE.CylinderGeometry(0.24, 0.24, len * 1.08, 8);
            innerGeo.rotateX(Math.PI / 2);
            const outerGeo = new THREE.CylinderGeometry(0.52, 0.52, len * 1.15, 8);
            outerGeo.rotateX(Math.PI / 2);
            mesh.add(
                new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: 0xffffff })),
                new THREE.Mesh(innerGeo, new THREE.MeshBasicMaterial({
                    color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false
                })),
                new THREE.Mesh(outerGeo, new THREE.MeshBasicMaterial({
                    color, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false
                }))
            );
        } else {
            const geo = new THREE.SphereGeometry(0.32, 8, 8);
            mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
        }
        mesh.position.copy(pos);
        mesh.lookAt(pos.clone().add(dir));
        scene.add(mesh);

        projectiles.push({
            mesh,
            pos: mesh.position,
            vel: dir.clone().normalize().multiplyScalar(speed),
            color,
            isPlayer,
            isMissile,
            isLaser,
            damage,
            source,
            life: isMissile ? 5.5 : (isLaser ? 1.4 : 2.5),
            homing: !!isMissile,
            turnRate: isMissile ? 3.2 : 0
        });
    }

    function spawnFloatingText(worldPos, text, color = '#ffffff') {
        if (!camera || !worldPos) return;
        const v = worldPos.clone().project(camera);
        if (v.z > 1) return; // behind camera
        const x = (v.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
        const el = document.createElement('div');
        el.className = 'bs-float-text';
        el.textContent = text;
        el.style.left = `${Math.round(x)}px`;
        el.style.top = `${Math.round(y)}px`;
        el.style.color = color;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 850);
    }

    function getSharkRank(level) {
        if (level >= 8) return 'Abyssal Apex';
        if (level >= 5) return 'Trench Terror';
        if (level >= 3) return 'Reef Stalker';
        return 'Cyber Pup';
    }

    // #12 Cave Echo-Location Pulse
    const sonarRings = [];
    function triggerSonarRing() {
        player.sonarPulseTimer = 3.5;
        const ringGeo = new THREE.TorusGeometry(1.5, 0.14, 8, 36);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.85 });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.copy(player.pos);
        ring.rotation.x = Math.PI / 2;
        scene.add(ring);
        sonarRings.push({ mesh: ring, age: 0, maxAge: 1.2 });
        spawnFloatingText(player.pos, 'SONAR PULSE', '#00e5ff');
    }

    // #6 Dynamic Scar System
    function addSharkScar() {
        if (!sharkGroup || player.scars >= 6) return;
        player.scars++;
        const scarGeo = new THREE.BoxGeometry(0.06, 0.35 + Math.random() * 0.35, 0.9 + Math.random() * 0.5);
        const scarMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
        const scar = new THREE.Mesh(scarGeo, scarMat);
        const side = Math.random() < 0.5 ? -1 : 1;
        scar.position.set(side * 0.72, 0.1 + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 2.2);
        scar.rotation.z = (Math.random() - 0.5) * 0.5;
        sharkGroup.add(scar);
    }

    // #7 Glowing Fin Mutation, #8 Extra-Eye Mutation, #9 Bigger Teeth Mutation
    let thirdEyeMesh = null;
    function updateMutationVisuals() {
        if (!sharkGroup) return;
        const unlockedCount = Object.values(state.upgrades).filter(Boolean).length;
        // #7 Glowing Fin Mutation
        if (unlockedCount >= 3) {
            sharkGroup.traverse((obj) => {
                if (obj.isMesh && obj.material && obj.material.emissive && obj.geometry && obj.geometry.type === 'BoxGeometry') {
                    obj.material.emissive.setHex(0x00e5ff);
                    obj.material.emissiveIntensity = 0.65;
                }
            });
        }
        // #8 Extra-Eye Mutation
        if (unlockedCount >= 2 && !thirdEyeMesh) {
            const eyeGeo = new THREE.SphereGeometry(0.16, 12, 12);
            const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
            thirdEyeMesh = new THREE.Mesh(eyeGeo, eyeMat);
            thirdEyeMesh.position.set(0, 0.68, -1.65);
            sharkGroup.add(thirdEyeMesh);
        }
        // #9 Bigger Teeth Mutation
        if (unlockedCount >= 4 && sharkJaw) {
            sharkJaw.scale.setScalar(1.28);
        }
    }

    function particleCount(count) {
        return isTouchDevice ? Math.min(Math.ceil(count / 2), Math.max(0, 64 - particles.length)) : count;
    }

    function releaseParticle(particle) {
        scene.remove(particle.mesh);
        if (particle.batch && --particle.batch.remaining > 0) return;
        particle.mesh.geometry.dispose();
        particle.mesh.material.dispose();
    }

    function spawnParticles(pos, color, count = 12, speed = 10) {
        count = particleCount(count);
        if (!count) return;
        const geo = new THREE.SphereGeometry(0.24, 6, 6);
        const mat = new THREE.MeshBasicMaterial({ color });
        const batch = { remaining: count };
        for (let i = 0; i < count; i++) {
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(pos);
            scene.add(mesh);
            const vel = new THREE.Vector3(
                (Math.random() - 0.5) * speed,
                (Math.random() - 0.5) * speed,
                (Math.random() - 0.5) * speed
            );
            particles.push({ mesh, vel, batch, life: 0.5 + Math.random() * 0.4 });
        }
    }

    function spawnVoxelDebris(pos, color, opts = {}) {
        const requestedCount = opts.count || (10 + Math.floor(Math.random() * 6));
        const blast = opts.blast || 1;
        // Flash burst
        spawnParticles(pos, 0xfff7ed, 10, 16 * blast);
        spawnParticles(pos, color, 8, 12 * blast);
        const count = particleCount(requestedCount);
        for (let i = 0; i < count; i++) {
            const s = 0.35 + Math.random() * 1.1;
            const geo = new THREE.BoxGeometry(s, s * (0.5 + Math.random()), s * (0.5 + Math.random()));
            const mat = new THREE.MeshStandardMaterial({
                color,
                roughness: 0.9,
                metalness: 0.08,
                flatShading: true
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set(
                pos.x + (Math.random() - 0.5) * 2.4,
                pos.y + (Math.random() - 0.5) * 2.4,
                pos.z + (Math.random() - 0.5) * 2.4
            );
            mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
            scene.add(mesh);
            const vel = new THREE.Vector3(
                (Math.random() - 0.5) * 22 * blast,
                (6 + Math.random() * 14) * blast,
                (Math.random() - 0.5) * 22 * blast
            );
            particles.push({
                mesh,
                vel,
                life: 1.1 + Math.random() * 0.9,
                maxLife: 1.6,
                spin: true,
                debris: true,
                angVel: new THREE.Vector3(
                    (Math.random() - 0.5) * 10,
                    (Math.random() - 0.5) * 10,
                    (Math.random() - 0.5) * 8
                ),
                bounce: 0.35 + Math.random() * 0.25
            });
        }
        // Fine dust motes
        const dustCount = particleCount(8);
        for (let i = 0; i < dustCount; i++) {
            const dust = new THREE.Mesh(
                new THREE.SphereGeometry(0.12 + Math.random() * 0.18, 5, 5),
                new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
            );
            dust.position.copy(pos);
            scene.add(dust);
            particles.push({
                mesh: dust,
                vel: new THREE.Vector3((Math.random() - 0.5) * 8, Math.random() * 5, (Math.random() - 0.5) * 8),
                life: 0.7 + Math.random() * 0.5,
                spin: false,
                dust: true
            });
        }
    }

    function spawnBlockChips(pos, color) {
        const count = particleCount(4);
        for (let i = 0; i < count; i++) {
            const s = 0.18 + Math.random() * 0.28;
            const mesh = new THREE.Mesh(
                new THREE.BoxGeometry(s, s, s),
                new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true })
            );
            mesh.position.copy(pos);
            scene.add(mesh);
            particles.push({
                mesh,
                vel: new THREE.Vector3((Math.random() - 0.5) * 9, 2 + Math.random() * 6, (Math.random() - 0.5) * 9),
                life: 0.45 + Math.random() * 0.35,
                spin: true,
                debris: true,
                angVel: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8),
                bounce: 0.2
            });
        }
    }

    // ==================== INPUT ====================
    // Pointer-lock mouse look + WASD thrust/strafe (Subnautica-style).
    // Keyboard-only fallback: A/D turn, Q/E pitch when lock is unavailable.
    const keys = {};
    const touchState = { x: 0, y: 0, up: false, down: false, laser: false, dash: false };
    let mouseDownLeft = false;
    let mouseDownRight = false;
    let pointerLocked = false;

    function getTorpedoMax() {
        if (state.upgrades.torpedoBay8) return 8;
        if (state.upgrades.torpedoBay6) return 6;
        if (state.upgrades.torpedoBay4) return 4;
        if (state.upgrades.torpedoBay2) return 2;
        return 1;
    }

    function getTorpedoRechargeTime() {
        // Fully upgraded arsenal reloads much faster
        return state.upgrades.torpedoBay8 ? 3 : 10;
    }

    function findTorpedoTarget() {
        let best = null;
        let bestD = 95;
        if (boss.active && boss.pos) {
            const d = boss.pos.distanceTo(player.pos);
            if (d < bestD) { bestD = d; best = boss.pos; }
        }
        for (const e of enemies) {
            const d = e.pos.distanceTo(player.pos);
            if (d < bestD) { bestD = d; best = e.pos; }
        }
        return best;
    }

    function fireTorpedo() {
        if ((state.mode !== 'shark' && state.mode !== 'human') || !state.running || state.paused) return;
        if (player.torpedoCooldown > 0 || state.torpedoAmmo < 1) return;
        state.torpedoAmmo -= 1;
        player.torpedoCooldown = state.mode === 'human' ? 0.45 : 0.32;
        if (state.torpedoAmmo < getTorpedoMax() && state.torpedoRecharge <= 0) {
            state.torpedoRecharge = getTorpedoRechargeTime();
        }

        const euler = new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ');
        const forward = new THREE.Vector3(0, 0, -1).applyEuler(euler);
        let origin;
        if (state.mode === 'human') {
            const side = (state.torpedoAmmo % 2 === 0) ? -1 : 1;
            origin = camera.position.clone().add(new THREE.Vector3(side * 0.25, -0.2, 0).applyEuler(euler));
            origin.addScaledVector(forward, 1.4);
        } else {
            const side = (state.torpedoAmmo % 2 === 0) ? -1 : 1;
            origin = new THREE.Vector3(side * 0.85 * player.scale, 0.35 * player.scale, -1.1 * player.scale)
                .applyQuaternion(sharkGroup.quaternion)
                .add(player.pos);
        }

        let dir = forward.clone();
        const target = findTorpedoTarget();
        if (target) {
            dir = target.clone().sub(origin).normalize();
            dir.lerp(forward, 0.35).normalize();
        }

        sfx.missile();
        state.cameraShake = Math.max(state.cameraShake, 0.12);
        spawnParticles(origin, 0xf97316, 8, 10);
        spawnFloatingText(origin, state.mode === 'human' ? 'DEPTH TORPEDO!' : 'TORPEDO!', '#fb7185');
        spawnProjectile(origin, dir, state.mode === 'human' ? 40 : 32, 0xf43f5e, true, true, 55 + player.level * 4);
    }
    const LOOK_SENS_X = 0.0024;
    const LOOK_SENS_Y = 0.0020;

    function requestGamePointerLock() {
        if (!state.running || state.paused) return;
        if (document.pointerLockElement === canvas) return;
        if ('ontouchstart' in window || navigator.maxTouchPoints > 0) return;
        try { canvas.requestPointerLock(); } catch (_) { /* ignore */ }
    }

    function exitGamePointerLock() {
        if (document.pointerLockElement === canvas) {
            try { document.exitPointerLock(); } catch (_) { /* ignore */ }
        }
    }

    document.addEventListener('pointerlockchange', () => {
        pointerLocked = document.pointerLockElement === canvas;
        const hint = document.getElementById('controlsHint');
        if (hint) {
            hint.classList.toggle('locked', pointerLocked);
        }
        const lockBanner = document.getElementById('pointerLockBanner');
        if (lockBanner) {
            lockBanner.classList.toggle('hidden', pointerLocked || !state.running || state.paused);
        }
    });

    window.addEventListener('keydown', (e) => {
        keys[e.code] = true;
        if (e.code === 'Tab' || e.code === 'KeyU') {
            if (state.running) {
                e.preventDefault();
                toggleLab();
            }
        } else if (e.code === 'KeyI' && state.running) {
            toggleInventory();
        } else if (e.code === 'KeyL' && state.running && !state.paused) {
            toggleFlashlight();
        } else if (e.code === 'KeyC' && state.running && !state.paused) {
            // Echo-location sonar pulse
            spawnParticles(player.pos, 0x00e5ff, 22, 24);
            sfx.electric();
            triggerSonarRing();
        } else if (e.code === 'KeyV' && state.running && state.mode === 'human') {
            state.humanCamFirstPerson = !state.humanCamFirstPerson;
        } else if (e.code === 'KeyR' && state.running && state.mode === 'human') {
            state.turretHeat = 0;
            state.turretOverheated = false;
        } else if (e.code === 'Escape') {
            if (!document.getElementById('aquariumShopModal')?.classList.contains('hidden')) {
                document.getElementById('aquariumShopModal').classList.add('hidden');
            } else if (!document.getElementById('aquariumModal')?.classList.contains('hidden') && window.BSAquarium) {
                BSAquarium.close();
            } else if (!document.getElementById('baseBuilderModal')?.classList.contains('hidden') && window.BSBaseBuilder) {
                BSBaseBuilder.close();
            } else if (!document.getElementById('colosseumModal')?.classList.contains('hidden') && window.BSColosseum) {
                BSColosseum.close();
            } else if (!document.getElementById('humanArsenalModal')?.classList.contains('hidden') && window.BSColosseum) {
                BSColosseum.closeArsenal();
            } else if (!document.getElementById('inventoryModal').classList.contains('hidden')) {
                toggleInventory(false);
            } else if (!document.getElementById('labModal').classList.contains('hidden')) {
                toggleLab(false);
            } else if (state.running) {
                if (pointerLocked) {
                    exitGamePointerLock();
                }
                togglePause();
            }
        } else if (e.code === 'Space' && state.running && !state.paused) {
            e.preventDefault();
            triggerDash();
        } else if (e.code === 'KeyF' && state.running && !state.paused) {
            fireLasers();
        } else if (e.code === 'KeyB' && state.running && !state.paused && state.mode === 'shark') {
            triggerBiteLunge();
        } else if (e.code === 'KeyP' && state.running) {
            state.photoMode = !state.photoMode;
            state.paused = state.photoMode;
            if (state.photoMode) exitGamePointerLock();
            spawnFloatingText(player.pos, state.photoMode ? 'PHOTO MODE ON' : 'PHOTO MODE OFF', '#38bdf8');
        } else if (e.code === 'KeyT' && state.running && state.mode === 'human') {
            state.thermalVision = !state.thermalVision;
            canvas.style.filter = state.thermalVision ? 'hue-rotate(150deg) contrast(1.45) saturate(1.8)' : '';
            spawnFloatingText(player.pos, state.thermalVision ? 'THERMAL VISOR ON' : 'THERMAL VISOR OFF', '#f97316');
        } else if (e.code === 'Digit1' && state.running && state.mode === 'human') {
            state.humanWeapon = 'harpoon';
            spawnFloatingText(player.pos, 'HARPOON BOLTS', '#38bdf8');
        } else if (e.code === 'Digit2' && state.running && state.mode === 'human') {
            state.humanWeapon = 'sonic';
            spawnFloatingText(player.pos, 'SONIC DISRUPTOR', '#a855f7');
        }
    });

    window.addEventListener('keyup', (e) => {
        keys[e.code] = false;
        if (e.code === 'Space') player.jetHold = false;
    });

    canvas.addEventListener('mousedown', (e) => {
        if (!state.running || state.paused) return;
        if (e.button === 0) {
            if (!pointerLocked) {
                requestGamePointerLock();
            }
            mouseDownLeft = true;
            fireLasers();
        } else if (e.button === 2 && state.mode === 'shark') {
            mouseDownRight = true;
            fireTorpedo();
        }
    });

    window.addEventListener('mouseup', (e) => {
        if (e.button === 0) mouseDownLeft = false;
        if (e.button === 2) mouseDownRight = false;
    });

    window.addEventListener('mousemove', (e) => {
        if (!state.running || state.paused) return;
        // Pointer-lock mouse look (RMB is reserved for torpedoes when unlocked)
        if (pointerLocked || document.pointerLockElement === canvas) {
            player.yaw -= e.movementX * LOOK_SENS_X;
            player.pitch = Math.max(-1.15, Math.min(1.15, player.pitch - e.movementY * LOOK_SENS_Y));
        }
    });

    window.addEventListener('blur', () => {
        mouseDownLeft = false;
        mouseDownRight = false;
        resetTouchControls();
        exitGamePointerLock();
    });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // ==================== ACTIONS & MECHANICS ====================
    function triggerBiteLunge() {
        if (player.lungeCooldown > 0) return;
        player.lungeCooldown = 0.75;
        player.jawTimer = 0.28;
        player.speed = Math.max(player.speed, player.baseMaxSpeed * 1.45);
        sfx.chomp();
        const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
        const bitePoint = player.pos.clone().addScaledVector(forward, 3.2 * player.scale);
        spawnParticles(bitePoint, 0x00e5ff, 8, 8);
        const unlockedCount = Object.values(state.upgrades).filter(Boolean).length;
        const teethMult = unlockedCount >= 4 ? 1.25 : 1.0;
        const dmg = Math.round(35 * (state.frenzyTimer > 0 ? 1.3 : 1.0) * teethMult);
        for (let i = enemies.length - 1; i >= 0; i--) {
            if (enemies[i].pos.distanceTo(bitePoint) < 4.5 * player.scale) {
                if (player.level >= 5 && enemies[i].hp <= 55) {
                    enemies[i].hp = 0;
                    spawnFloatingText(enemies[i].pos, 'SWALLOWED!', '#00f5a0');
                    destroyEnemy(i);
                } else {
                    enemies[i].hp -= dmg;
                    spawnFloatingText(enemies[i].pos, `-${dmg}`, '#f87171');
                    if (enemies[i].hp <= 0) destroyEnemy(i);
                }
            }
        }
    }

    function triggerSurfaceBreach(boost = 1) {
        if (player.isAirborne || state.mode !== 'shark') return false;
        if (player.breachCooldown > 0) return false;
        // Only leap when you're clearly charging upward at speed — no surface bouncing
        if (player.pos.y < SURFACE_Y - 1.8) return false;
        if (player.speed < 14 || player.pitch < 0.38) return false;
        player.isAirborne = true;
        player.breachCooldown = 1.6;
        const upFactor = Math.sin(Math.min(1.15, Math.max(0.38, player.pitch)));
        player.airVelY = (10 + player.speed * 0.7 * upFactor) * boost;
        spawnParticles(player.pos, 0x99eeff, 40, 24);
        spawnFloatingText(player.pos, 'BREACH!', '#38bdf8');
        if (skyDome) skyDome.visible = true;
        if (sunMesh) sunMesh.visible = true;
        state.cameraShake = Math.max(state.cameraShake, 0.28);
        sfx.dash();
        return true;
    }

    function triggerDash() {
        if (state.mode === 'human') {
            // Rail afterburner + proximity concussion
            if (player.dashCooldown > 0) return;
            player.dashCooldown = 2.4;
            state.railBoost = 1.6;
            sfx.dash();
            sfx.explosion();
            spawnParticles(player.pos, 0x38bdf8, 24, 22);
            spawnFloatingText(player.pos, 'AFTERBURNER!', '#38bdf8');
            for (let i = enemies.length - 1; i >= 0; i--) {
                if (enemies[i].pos.distanceTo(player.pos) < 22) {
                    enemies[i].hp -= 40;
                    spawnFloatingText(enemies[i].pos, '-40', '#38bdf8');
                    if (enemies[i].hp <= 0) destroyEnemy(i);
                }
            }
            return;
        }
        if (!state.upgrades.thruster) return;
        if (player.jetFuel < 8) {
            spawnFloatingText(player.pos, 'JET EMPTY', '#94a3b8');
            return;
        }
        // Hold Space = continuous hydro-jet while fuel lasts
        player.jetHold = true;
        player.isDashing = true;
        player.dashTimer = 0.2;
        sfx.dash();
        spawnParticles(player.pos, 0x00e5ff, 10, 12);
    }

    function traceLaserEnd(startPos, dir, maxDist = 88) {
        let bestDist = maxDist;
        let endPoint = startPos.clone().addScaledVector(dir, maxDist);
        if (voxelWorld && voxelWorld.raycastVoxel) {
            const hit = voxelWorld.raycastVoxel(startPos, dir, maxDist);
            if (hit && hit.dist < bestDist) {
                bestDist = hit.dist;
                endPoint = hit.hitPos;
            }
        }
        const step = 3.5;
        const probe = startPos.clone();
        for (let d = step; d <= bestDist; d += step) {
            probe.copy(startPos).addScaledVector(dir, d);
            for (let j = 0; j < enemies.length; j++) {
                if (probe.distanceTo(enemies[j].pos) < enemies[j].type.size + 1.5) return probe;
            }
            if (boss.active && probe.distanceTo(boss.pos) < 7.0) return probe;
        }
        return endPoint;
    }

    function fireLasers() {
        if (state.mode === 'human') {
            if (state.turretOverheated || player.laserCooldown > 0) return;
            const isSonic = state.humanWeapon === 'sonic';
            player.laserCooldown = isSonic ? 0.22 : 0.1;
            state.shotsFired++;
            state.turretHeat = Math.min(100, state.turretHeat + (isSonic ? 12 : 6.5));
            if (state.turretHeat >= 100) {
                state.turretOverheated = true;
                spawnFloatingText(player.pos, 'OVERHEAT! [R]', '#f97316');
            }
            sfx.laser();
            state.cameraShake = Math.max(state.cameraShake, isSonic ? 0.16 : 0.09);
            const aim = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
            const isCrit = Math.random() < 0.28;
            const baseDmg = isSonic ? 70 : 42;
            const dmg = isCrit ? Math.round(baseDmg * 2.5) : baseDmg;
            const beamCol = isCrit ? 0xfacc15 : (isSonic ? 0xa855f7 : 0x00e5ff);
            // Twin ball-turret barrels
            for (const side of [-1, 1]) {
                const origin = camera.position.clone()
                    .add(new THREE.Vector3(side * 0.22, -0.28, 0).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ')))
                    .addScaledVector(aim, 1.6);
                spawnParticles(origin, beamCol, 3, 10);
                const endPos = traceLaserEnd(origin, aim, 110);
                spawnLaserTracer(origin, endPos, beamCol, isSonic ? 0.2 : 0.13, 0.1);
                spawnProjectile(origin, aim, isSonic ? 150 : 140, beamCol, true, false, dmg, true);
            }
            laserMuzzleLight.color.setHex(beamCol);
            laserMuzzleLight.position.copy(camera.position).addScaledVector(aim, 1.2);
            laserMuzzleLight.intensity = 3.4;
            // Ball-turret kick: FOV punch + cockpit flash
            camera.fov = Math.min(78, camera.fov + (isSonic ? 3.5 : 2.2));
            camera.updateProjectionMatrix();
            const flash = document.getElementById('turretFlash');
            if (flash) {
                flash.classList.remove('hidden');
                flash.style.opacity = isCrit ? '0.55' : '0.28';
                clearTimeout(flash._t);
                flash._t = setTimeout(() => { flash.style.opacity = '0'; flash.classList.add('hidden'); }, 70);
            }
            return;
        }
        if (!state.upgrades.lasers || player.laserCooldown > 0) return;
        // Slow starter lasers — Lab Rapid/Hyper/Prism upgrade the feel
        let cd = 0.38;
        let beamSpd = 95;
        let dmg = 28 + player.level * 4;
        if (state.upgrades.laserRapid) cd = 0.18;
        if (state.upgrades.laserHyper) { beamSpd = 160; dmg += 12; }
        player.laserCooldown = cd;
        sfx.laser();
        state.cameraShake = Math.max(state.cameraShake, 0.045);

        const euler = new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ');
        const forward = new THREE.Vector3(0, 0, -1).applyEuler(euler);
        const aimPoint = player.pos.clone().addScaledVector(forward, 72);
        const laserCol = state.upgrades.laserPrism ? 0x00ffaa
            : (state.upgrades.laserHyper ? 0x00f0ff : 0xff1e6e);

        const muzzleOffsets = state.upgrades.laserPrism
            ? [[-0.65, 0.35, -2.2], [0.65, 0.35, -2.2], [-1.05, 0.12, -1.8], [1.05, 0.12, -1.8]]
            : [[-0.65, 0.35, -2.2], [0.65, 0.35, -2.2]];

        for (const [ox, oy, oz] of muzzleOffsets) {
            const emitterPos = new THREE.Vector3(ox * player.scale, oy * player.scale, oz * player.scale)
                .applyQuaternion(sharkGroup.quaternion)
                .add(player.pos);
            const beamDir = aimPoint.clone().sub(emitterPos).normalize();
            const tracerEnd = traceLaserEnd(emitterPos, beamDir, 88);
            spawnLaserTracer(emitterPos, tracerEnd, laserCol, state.upgrades.laserHyper ? 0.16 : 0.12, 0.12);
            spawnParticles(emitterPos, laserCol, 3, 7);
            spawnProjectile(emitterPos, beamDir, beamSpd, laserCol, true, false, dmg, true);
        }

        laserMuzzleLight.color.setHex(laserCol);
        laserMuzzleLight.position.copy(player.pos).addScaledVector(forward, 2.5 * player.scale);
        laserMuzzleLight.intensity = 3.5;
    }

    function damagePlayer(amount, opts = {}) {
        const environmental = !!opts.environmental; // lava / vents ignore full i-frames
        if (!environmental && player.invulnTimer > 0) return;
        if (environmental && player.invulnTimer > 0.2) return;
        if (state.upgrades.shield && state.shieldActive && !environmental) {
            state.shieldActive = false;
            state.shieldTimer = 10;
            player.invulnTimer = 0.8;
            sfx.electric();
            showEvent('damage', `Shield blocked ${opts.source || 'a hit'}`);
            spawnParticles(player.pos, 0x00e5ff, 18, 12);
            return;
        }
        // Plasma shield only soaks a burst of lava, then pops
        if (state.upgrades.shield && state.shieldActive && environmental && amount >= 8) {
            state.shieldActive = false;
            state.shieldTimer = 10;
            player.invulnTimer = 0.35;
            sfx.electric();
            spawnParticles(player.pos, 0xf97316, 14, 12);
            showEvent('damage', 'Lava melted the shield');
            return;
        }
        const mult = state.upgrades.scales ? 0.6 : 1.0;
        if ((window.frameElement?.id === "game-frame" && window.parent.GGGTestCheats?.isGodMode(window))) return;
        const previousHealth = player.health;
        player.health = Math.max(0, previousHealth - amount * mult);
        const hpLost = Math.round((previousHealth - player.health) * 10) / 10;
        if (hpLost > 0) showEvent('damage', `${opts.source || 'Enemy hit'} · −${hpLost} HP`);
        state.combo = 1;
        state.comboTimer = 0;
        if (amount * mult >= 15) addSharkScar();
        player.invulnTimer = environmental ? 0.16 : 0.45;
        state.cameraShake = environmental ? Math.max(state.cameraShake, 0.2) : 0.55;
        const now = performance.now();
        if (!environmental || now >= nextLavaSound) {
            sfx.hit();
            if (environmental) nextLavaSound = now + 650;
        }

        const vig = document.getElementById('vignette');
        vig.classList.add('damage');
        setTimeout(() => vig.classList.remove('damage'), environmental ? 120 : 220);

        if (player.health <= 0) {
            player.health = 0;
            gameOver();
        }
    }

    function gainXp(amount) {
        const previousMax = player.maxHealth;
        updateMutationVisuals();
        player.xp += amount;
        while (player.xp >= player.nextLevelXp) {
            player.xp -= player.nextLevelXp;
            player.level++;
            player.nextLevelXp = Math.floor(player.nextLevelXp * 1.35);
            player.maxHealth += 25;
            player.health = player.maxHealth;
            player.scale = Math.min(2.2, 1.0 + (player.level - 1) * 0.14);
            sharkGroup.scale.setScalar(player.scale);
            sfx.upgrade();
            spawnParticles(player.pos, 0x00f5a0, 20, 14);
        }
        if (player.maxHealth !== previousMax) {
            showEvent('growth', `Level ${player.level} · +${player.maxHealth - previousMax} max HP · HP restored`);
        }
    }

    // ==================== GAME LOOP ====================
    function update(dt, present = true) {
        if (!state.running || state.paused) return;

        state.difficultyTimer += dt;
        state.difficulty = 1 + state.difficultyTimer / 45;

        const usingMouseLook = pointerLocked || document.pointerLockElement === canvas;
        let turnInput = 0;
        let strafeInput = 0;
        let prevSpeed = player.speed;
        let bankInput = 0;
        let forward = new THREE.Vector3(0, 0, -1);

        if (state.mode === 'human') {
            // Ball-turret gunner: mouse aims the sphere; rail moves the sub
            if (!usingMouseLook) {
                if (keys['KeyA'] || keys['ArrowLeft']) player.yaw += 2.4 * dt;
                if (keys['KeyD'] || keys['ArrowRight']) player.yaw -= 2.4 * dt;
                if (keys['KeyQ'] || keys['ArrowDown']) player.pitch -= 1.8 * dt;
                if (keys['KeyE'] || keys['ArrowUp']) player.pitch += 1.8 * dt;
                player.yaw -= touchState.x * 2.2 * dt;
                player.pitch += ((Number(touchState.up) - Number(touchState.down)) - touchState.y) * 1.8 * dt;
            }
            // Wider aim cone than shark swim — ball turret sweeps nearly a hemisphere
            player.pitch = Math.max(-1.35, Math.min(1.25, player.pitch));
            updateBallTurretRail(dt);
            forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
        } else {
            // Shark free-swim movement
            if (usingMouseLook) {
                if (keys['KeyA'] || keys['ArrowLeft']) strafeInput -= 1;
                if (keys['KeyD'] || keys['ArrowRight']) strafeInput += 1;
            } else {
                if (keys['KeyA'] || keys['ArrowLeft']) turnInput += 1;
                if (keys['KeyD'] || keys['ArrowRight']) turnInput -= 1;
                turnInput -= touchState.x;
                turnInput = Math.max(-1.25, Math.min(1.25, turnInput));
                player.yaw += turnInput * 2.6 * dt;
            }

            let pitchInput = 0;
            if (keys['KeyQ']) pitchInput -= 1;
            if (keys['KeyE']) pitchInput += 1;
            if (touchState.up) pitchInput += 1;
            if (touchState.down) pitchInput -= 1;
            pitchInput = Math.max(-1.1, Math.min(1.1, pitchInput));
            player.pitch = Math.max(-1.15, Math.min(1.15, player.pitch + pitchInput * 2.1 * dt));

            let moveInput = 0;
            if (keys['KeyW'] || keys['ArrowUp']) moveInput += 1;
            if (keys['KeyS'] || keys['ArrowDown']) moveInput -= 0.65;
            if (Math.abs(moveInput) < 0.05 && Math.abs(strafeInput) < 0.05) moveInput = 0.42;
            if (!usingMouseLook && touchState.y) {
                const stickThrottle = touchState.y < 0 ? 1 : -0.75;
                moveInput += (stickThrottle - moveInput) * Math.abs(touchState.y);
            }
            if (player.isDashing) moveInput = Math.max(moveInput, 1);

            const frenzyMult = state.frenzyTimer > 0 ? 1.3 : 1.0;
            const maxSpd = (player.isDashing ? player.baseMaxSpeed * 2.2 : player.baseMaxSpeed) * frenzyMult;
            const targetSpeed = moveInput * maxSpd;
            prevSpeed = player.speed;
            const speedBlend = isTouchDevice ? 1 - Math.exp(-dt * 13) : Math.min(1, dt * 7.5);
            player.speed += (targetSpeed - player.speed) * speedBlend;

            const euler = new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ');
            forward = new THREE.Vector3(0, 0, -1).applyEuler(euler);
            const right = new THREE.Vector3(1, 0, 0).applyEuler(euler);
            player.pos.addScaledVector(forward, player.speed * dt);
            if (Math.abs(strafeInput) > 0.01) {
                player.pos.addScaledVector(right, maxSpd * 0.72 * strafeInput * dt);
            }

            if (player.breachCooldown > 0) player.breachCooldown -= dt;
            if (!player.isAirborne && player.pos.y >= SURFACE_Y - 1.8 && player.speed > 14 && player.pitch > 0.38) {
                triggerSurfaceBreach(1);
            }
            if (player.isAirborne) {
                player.airVelY -= 22 * dt;
                player.pos.y += player.airVelY * dt;
                if (player.pos.y > SURFACE_Y + 70) {
                    player.pos.y = SURFACE_Y + 70;
                    player.airVelY = Math.min(player.airVelY, 0);
                }
                if (player.pos.y <= SURFACE_Y - 1.2 && player.airVelY < 0) {
                    player.isAirborne = false;
                    player.airVelY = 0;
                    player.pos.y = SURFACE_Y - 1.2;
                    player.breachCooldown = Math.max(player.breachCooldown, 1.25);
                    spawnParticles(player.pos, 0x99eeff, 40, 24);
                    state.cameraShake = Math.max(state.cameraShake, 0.35);
                }
            } else {
                player.pos.y = Math.max(FLOOR_Y + 2, Math.min(SURFACE_Y - 0.35, player.pos.y));
            }
            const horizLen = Math.hypot(player.pos.x, player.pos.z);
            if (horizLen > ARENA_RADIUS - 3) {
                const scaleBack = (ARENA_RADIUS - 3) / horizLen;
                player.pos.x *= scaleBack;
                player.pos.z *= scaleBack;
            }
            if (voxelWorld) voxelWorld.resolveSphereCollision(player.pos, 1.55 * player.scale);
            bankInput = usingMouseLook ? -strafeInput : turnInput;
        }

        // Hold-to-fire
        if (mouseDownLeft || keys['KeyF'] || touchState.laser) {
            fireLasers();
        }
        if (state.mode === 'shark' && (mouseDownRight || keys['KeyR'])) {
            fireTorpedo();
        }
        if (state.mode === 'human' && mouseDownRight) {
            fireTorpedo(); // depth torpedoes from the ball turret
        }
        if (player.torpedoCooldown > 0) player.torpedoCooldown -= dt;
        if (state.mode === 'shark' || state.mode === 'human') {
            if (state.torpedoAmmo < getTorpedoMax()) {
                if (state.torpedoRecharge <= 0) state.torpedoRecharge = getTorpedoRechargeTime();
                state.torpedoRecharge -= dt;
                if (state.torpedoRecharge <= 0) {
                    state.torpedoAmmo = Math.min(getTorpedoMax(), state.torpedoAmmo + 1);
                    state.torpedoRecharge = state.torpedoAmmo < getTorpedoMax() ? getTorpedoRechargeTime() : 0;
                }
            } else {
                state.torpedoRecharge = 0;
            }
        }

        // Shark mesh / full articulated swim anim
        if (state.mode === 'shark') {
            sharkGroup.visible = true;
            if (subGroup) subGroup.visible = false;
            if (ballTurretCockpit) ballTurretCockpit.visible = false;
            sharkGroup.position.copy(player.pos);
            const breachTilt = player.isAirborne ? Math.sin(performance.now() * 0.008) * 0.12 : 0;
            sharkGroup.rotation.set(player.pitch, player.yaw, -bankInput * 0.32 + breachTilt, 'YXZ');
            sharkLight.position.copy(player.pos).add(new THREE.Vector3(0, 4, 0));

            const spd = Math.abs(player.speed);
            const accelFactor = Math.min(1.8, Math.abs(spd - Math.abs(prevSpeed)) / Math.max(0.001, dt) * 0.02 + Math.abs(bankInput) * 0.5);
            const dashBoost = player.isDashing ? 1.55 : 1;
            const swimFreq = (4.2 + spd * 0.42 + Math.abs(bankInput) * 3.2) * dashBoost;
            const tailAmp = (0.22 + Math.min(0.42, spd * 0.014 + accelFactor * 0.18)) * (player.isAirborne ? 1.35 : 1);
            player.tailPhase += dt * swimFreq;
            player.swimPhase += dt * swimFreq * 0.85;
            player.finPhase += dt * (3.5 + spd * 0.25);
            player.bankSmoothed += (bankInput - player.bankSmoothed) * Math.min(1, dt * 6);
            const t = player.tailPhase;

            if (sharkAnim.tailSegs) {
                sharkAnim.tailSegs.forEach((seg, i) => {
                    const lag = i * 0.55;
                    seg.rotation.y = Math.sin(t - lag) * tailAmp * (1 - i * 0.12);
                    seg.rotation.x = Math.cos(t * 0.7 - lag) * tailAmp * 0.12;
                });
            }
            if (sharkAnim.caudal) sharkAnim.caudal.rotation.y = Math.sin(t - 1.6) * tailAmp * 1.15;
            if (sharkTail) sharkTail.rotation.y = Math.sin(t) * tailAmp * 0.35;

            if (sharkAnim.head) {
                sharkAnim.head.rotation.y = Math.sin(t + 0.4) * tailAmp * 0.18 - player.bankSmoothed * 0.08;
                sharkAnim.head.rotation.x = Math.sin(player.swimPhase * 0.5) * 0.04;
            }
            if (sharkAnim.torso) {
                sharkAnim.torso.rotation.y = Math.sin(t + 0.15) * tailAmp * 0.1;
                sharkAnim.torso.rotation.z = -player.bankSmoothed * 0.12;
            }
            if (sharkAnim.mid) sharkAnim.mid.rotation.y = Math.sin(t - 0.35) * tailAmp * 0.22;

            const finStroke = Math.sin(player.finPhase) * (0.18 + spd * 0.008);
            if (sharkAnim.pecL) {
                sharkAnim.pecL.rotation.z = finStroke + player.bankSmoothed * 0.35;
                sharkAnim.pecL.rotation.x = Math.sin(player.finPhase * 0.7) * 0.12;
            }
            if (sharkAnim.pecR) {
                sharkAnim.pecR.rotation.z = -finStroke - player.bankSmoothed * 0.35;
                sharkAnim.pecR.rotation.x = Math.sin(player.finPhase * 0.7 + 0.4) * 0.12;
            }
            if (sharkAnim.pelvL) sharkAnim.pelvL.rotation.z = finStroke * 0.6;
            if (sharkAnim.pelvR) sharkAnim.pelvR.rotation.z = -finStroke * 0.6;
            if (sharkAnim.dorsal) sharkAnim.dorsal.rotation.z = Math.sin(t * 0.8) * tailAmp * 0.15;
            if (sharkAnim.dorsal2) sharkAnim.dorsal2.rotation.z = Math.sin(t * 0.8 - 0.5) * tailAmp * 0.2;

            sharkAnim.gills.forEach((g, i) => {
                g.scale.x = 1 + Math.sin(performance.now() * 0.008 + i) * 0.15;
            });

            if (player.jawTimer > 0) {
                player.jawTimer -= dt;
                sharkJaw.rotation.x = Math.sin((player.jawTimer / 0.28) * Math.PI) * 0.72;
            } else {
                sharkJaw.rotation.x = 0.06 + Math.sin(performance.now() * 0.003) * 0.04;
            }

            const jetsOn = player.isDashing && state.upgrades.thruster;
            sharkAnim.jetFlames.forEach((f, i) => {
                f.visible = jetsOn;
                if (jetsOn) {
                    f.scale.setScalar(0.85 + Math.random() * 0.45 + Math.sin(performance.now() * 0.02 + i) * 0.15);
                    f.material.opacity = 0.55 + Math.random() * 0.4;
                }
            });

            sharkAnim.eyes.forEach((eye) => {
                const pulse = player.isDashing || player.jawTimer > 0 ? 1.25 : 1 + Math.sin(performance.now() * 0.006) * 0.06;
                eye.scale.setScalar(pulse);
            });
        } else {
            sharkLight.position.copy(player.pos).add(new THREE.Vector3(0, 2, 0));
        }

        // Cooldowns & Upgrades
        if (player.dashCooldown > 0) player.dashCooldown -= dt;
        if (player.lungeCooldown > 0) player.lungeCooldown -= dt;
        if (player.sonarPulseTimer > 0) player.sonarPulseTimer = Math.max(0, player.sonarPulseTimer - dt);
        for (let i = sonarRings.length - 1; i >= 0; i--) {
            const sr = sonarRings[i];
            sr.age += dt;
            const s = 1 + sr.age * 28;
            sr.mesh.scale.set(s, s, 1);
            sr.mesh.material.opacity = Math.max(0, 0.85 * (1 - sr.age / sr.maxAge));
            if (sr.age >= sr.maxAge) {
                scene.remove(sr.mesh);
                sonarRings.splice(i, 1);
            }
        }
        // Lava / magma / vent heat — burns the shark on contact
        {
            let lavaDps = 0;
            // Voxel magma blocks (Abyssal Lava Zone floor seams)
            if (voxelWorld && voxelWorld.isLavaNear) {
                if (voxelWorld.isLavaNear(player.pos.x, player.pos.y, player.pos.z, 3.8 * player.scale)) {
                    lavaDps = Math.max(lavaDps, 32);
                } else if (voxelWorld.isLavaNear(player.pos.x, player.pos.y - 2.2, player.pos.z, 4.5 * player.scale)) {
                    lavaDps = Math.max(lavaDps, 22); // swimming just above magma
                }
            }
            // Decorative hydrothermal vent plumes
            for (let i = 0; i < lavaHazards.length; i++) {
                const hz = lavaHazards[i];
                const d = player.pos.distanceTo(hz.pos);
                if (d < hz.radius + 1.2 * player.scale) {
                    const falloff = 1 - d / (hz.radius + 1.2 * player.scale);
                    lavaDps = Math.max(lavaDps, hz.dps * (0.45 + falloff * 0.55));
                }
            }
            // Deep lava-zone ambient cook when hugging the abyssal floor
            if (player.pos.y < FLOOR_Y + 10 && lavaDps <= 0) {
                const biome = voxelWorld && voxelWorld.getBiomeAt
                    ? voxelWorld.getBiomeAt(player.pos.x, player.pos.y, player.pos.z)
                    : null;
                if (biome && biome.name === 'Abyssal Lava Zone') {
                    lavaDps = 8;
                }
            }
            if (lavaDps > 0) {
                damagePlayer(lavaDps * dt, { environmental: true, source: 'Lava' });
                if (Math.random() < 0.55) spawnParticles(player.pos, 0xff6b2d, 2, 7);
                if (Math.random() < 0.08) spawnFloatingText(player.pos, 'LAVA!', '#f97316');
            }
        }
        // Residual vent updraft (safe heat shimmer only when not standing in magma)
        if (state.mode === 'shark' && player.pos.y < FLOOR_Y + 6.5) {
            if (Math.sin(player.pos.x * 0.15) * Math.cos(player.pos.z * 0.15) > 0.85) {
                player.pos.y += 10 * dt;
                if (Math.random() < 0.25) spawnParticles(player.pos, 0xf97316, 1, 6);
            }
        }
        // #18 Jet Pack Flame Trails
        if (state.upgrades.thruster && player.isDashing && Math.random() < 0.7) {
            spawnParticles(player.pos, Math.random() < 0.5 ? 0xf97316 : 0x38bdf8, 2, 8);
        }
        // #35 3D Bubble Trail
        if (Math.abs(player.speed) > 15 && Math.random() < 0.45) {
            spawnParticles(player.pos, 0xbfefff, 1, 4);
        }
        // Depth fog is owned by the atmosphere block below (sky vs biome)
        if (state.frenzyTimer > 0) state.frenzyTimer = Math.max(0, state.frenzyTimer - dt);
        if (state.comboTimer > 0) {
            state.comboTimer -= dt;
            if (state.comboTimer <= 0) state.combo = 1;
        }
        // Jet fuel: hold Space drains, release refills
        if (state.mode === 'shark' && state.upgrades.thruster) {
            const holdingJet = player.jetHold && (keys['Space'] || touchState.dash);
            if (holdingJet && player.jetFuel > 0) {
                player.isDashing = true;
                player.dashTimer = 0.15;
                player.jetFuel = Math.max(0, player.jetFuel - 28 * dt);
                if (player.jetFuel <= 0) {
                    player.jetHold = false;
                    player.isDashing = false;
                }
            } else {
                player.jetHold = false;
                if (player.dashTimer <= 0) player.isDashing = false;
                player.jetFuel = Math.min(player.jetMax, player.jetFuel + 14 * dt);
            }
        }
        if (player.dashTimer > 0) {
            player.dashTimer -= dt;
            if (player.dashTimer <= 0 && !player.jetHold) player.isDashing = false;
        }
        if (player.laserCooldown > 0) player.laserCooldown -= dt;
        if (player.invulnTimer > 0) player.invulnTimer -= dt;

        if (state.upgrades.shield && !state.shieldActive) {
            state.shieldTimer -= dt;
            if (state.shieldTimer <= 0) state.shieldActive = true;
        }
        sharkShieldMesh.visible = state.mode === 'shark' && state.upgrades.shield && state.shieldActive;
        if (sharkShieldMesh.visible) sharkShieldMesh.rotation.y += dt * 1.2;

        if (state.mode === 'shark' && state.upgrades.electric) {
            sharkAuraMesh.visible = true;
            sharkAuraMesh.rotation.z += dt * 3;
            state.electricTimer -= dt;
            if (state.electricTimer <= 0) {
                state.electricTimer = 3.5;
                sfx.electric();
                spawnParticles(player.pos, 0xfacc15, 12, 16);
                for (let i = enemies.length - 1; i >= 0; i--) {
                    if (enemies[i].pos.distanceTo(player.pos) < 16) {
                        enemies[i].hp -= 35;
                        if (enemies[i].hp <= 0) destroyEnemy(i);
                    }
                }
            }
        } else {
            sharkAuraMesh.visible = false;
        }

        if (state.mode === 'shark' && state.upgrades.acid) {
            state.acidTimer -= dt;
            if (state.acidTimer <= 0 && Math.abs(player.speed) > 4) {
                state.acidTimer = 0.55;
                const cloud = new THREE.Mesh(
                    new THREE.SphereGeometry(2.2, 8, 8),
                    new THREE.MeshBasicMaterial({ color: 0x84cc16, transparent: true, opacity: 0.35 })
                );
                cloud.position.copy(player.pos);
                scene.add(cloud);
                acidClouds.push({ mesh: cloud, life: 3.5 });
            }
        }

        // Camera
        if (state.mode === 'human') {
            // First-person inside the ball turret — you ARE the gunner
            const turretOffset = new THREE.Vector3(0, -1.15, -1.05);
            if (subGroup) turretOffset.applyQuaternion(subGroup.quaternion);
            const desiredPos = player.pos.clone().add(turretOffset);
            camCurrentPos.lerp(desiredPos, Math.min(1, dt * 14));
            camera.position.copy(camCurrentPos);
            camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
            if (state.cameraShake > 0) {
                state.cameraShake -= dt * 2.5;
                camera.position.x += (Math.random() - 0.5) * state.cameraShake * 0.35;
                camera.position.y += (Math.random() - 0.5) * state.cameraShake * 0.35;
            }
            // Keep cockpit cage locked to the view
            if (ballTurretCockpit) {
                ballTurretCockpit.visible = true;
                ballTurretCockpit.position.copy(camera.position);
                ballTurretCockpit.rotation.copy(camera.rotation);
            }
            // Hide exterior dome from inside so glass ribs read cleanly
            if (subTurretDome) subTurretDome.visible = false;
            camCurrentLook.copy(camera.position).add(forward.clone().multiplyScalar(12));
        } else {
            if (subTurretDome) subTurretDome.visible = true;
            if (ballTurretCockpit) ballTurretCockpit.visible = false;
            const camDist = (player.isDashing || player.isAirborne ? 18 : 13) * (0.85 + player.scale * 0.25);
            const breachCamPitch = player.isAirborne ? Math.min(player.pitch, 0.15) : player.pitch;
            const camOffset = new THREE.Vector3(
                0,
                (player.isAirborne ? 6.5 : 3.8) * player.scale,
                camDist
            ).applyEuler(new THREE.Euler(breachCamPitch * 0.45, player.yaw, 0, 'YXZ'));
            const desiredPos = player.pos.clone().add(camOffset);
            if (player.isAirborne || aboveWater) {
                desiredPos.y = Math.max(SURFACE_Y + 2, desiredPos.y);
            } else {
                desiredPos.y = Math.max(FLOOR_Y + 1.5, Math.min(SURFACE_Y - 1, desiredPos.y));
            }

            let clippedDist = desiredPos.distanceTo(player.pos);
            if (voxelWorld && voxelWorld.raycastVoxel && clippedDist > 0.1) {
                const camDir = desiredPos.clone().sub(player.pos).normalize();
                const wallHit = voxelWorld.raycastVoxel(player.pos, camDir, clippedDist);
                if (wallHit) {
                    const safeDist = Math.max(4.6, wallHit.dist - 1.2);
                    desiredPos.copy(player.pos).addScaledVector(camDir, safeDist);
                    desiredPos.y += 1.2 * player.scale;
                    clippedDist = safeDist;
                }
                voxelWorld.resolveSphereCollision(desiredPos, 1.0);
            }
            if (camCurrentPos.distanceTo(player.pos) > clippedDist + 0.5) {
                camCurrentPos.copy(desiredPos);
            } else {
                camCurrentPos.lerp(desiredPos, Math.min(1, dt * (isTouchDevice ? 16 : 10)));
            }

            const lookTarget = player.pos.clone().add(forward.clone().multiplyScalar(8));
            camCurrentLook.lerp(lookTarget, Math.min(1, dt * (isTouchDevice ? 16 : 10)));

            camera.position.copy(camCurrentPos);
            if (state.cameraShake > 0) {
                state.cameraShake -= dt * 2.5;
                camera.position.x += (Math.random() - 0.5) * state.cameraShake;
                camera.position.y += (Math.random() - 0.5) * state.cameraShake;
            }
            camera.lookAt(camCurrentLook);
        }

        // BS-07 Aquarium Base Regen & Defense Turret
        const inAquarium = state.mode === 'shark' && player.pos.distanceTo(AQUARIUM_POS) < 12;
        const dockBanner = document.getElementById('dockBanner');
        let dockStatus = '';
        if (inAquarium) {
            // Docking bay: soft regen + jet refill; Bio-Regen Tank turbo-heals
            const healRate = state.upgrades.aquariumRegen ? 28 : 10;
            if (player.health < player.maxHealth) {
                player.health = Math.min(player.maxHealth, player.health + healRate * dt);
            }
            player.jetFuel = Math.min(player.jetMax, player.jetFuel + 35 * dt);
            const status = player.health < player.maxHealth ? 'Repairing HP' : 'HP full';
            dockStatus = `BS-07 Dock · ${status} · ${isTouchDevice ? 'Tap Lab' : 'U for Lab'}`;
        }
        dockBanner.classList.toggle('hidden', !dockStatus);
        if (dockStatus && dockStatus !== dockBanner.textContent) dockBanner.textContent = dockStatus;
        if (state.upgrades.aquariumTurret && enemies.length > 0) {
            state.turretTimer = (state.turretTimer || 0) - dt;
            if (state.turretTimer <= 0) {
                const near = enemies.find(e => e.pos.distanceTo(AQUARIUM_POS) < 42);
                if (near) {
                    state.turretTimer = 1.4;
                    const dir = near.pos.clone().sub(AQUARIUM_POS).normalize();
                    spawnProjectile(AQUARIUM_POS.clone().add(new THREE.Vector3(0, 5, 0)), dir, 55, 0x00e5ff, true, false, 35);
                }
            }
        }

        // Tutorial Step 1: Exit BS-07 Aquarium Bay
        if (tutorial.active && tutorial.step === 0 && player.pos.z < 2) {
            tutorial.step = 1;
            document.getElementById('tutText').textContent = 'Step 2: Swim into 2 fish to devour them and gather Biomass!';
            sfx.upgrade();
        }

        // Spawning
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
            state.spawnTimer = 1.1;
            spawnPrey();
            spawnEnemy();
        }

        if (!boss.active && state.score >= state.nextBossScore) {
            spawnBoss();
        }

        // Friendly Guard Sharks defending BS-07
        for (const f of friendlySharks) {
            if (f.biteCooldown > 0) f.biteCooldown -= dt;
            let targetIdx = -1;
            let bestDist = 55;
            for (let i = 0; i < enemies.length; i++) {
                const d = enemies[i].pos.distanceTo(AQUARIUM_POS);
                if (d < bestDist) { bestDist = d; targetIdx = i; }
            }
            if (targetIdx !== -1) {
                const targetPos = enemies[targetIdx].pos;
                const dir = targetPos.clone().sub(f.pos).normalize();
                f.pos.addScaledVector(dir, 14 * dt);
                f.mesh.lookAt(targetPos);
                if (f.pos.distanceTo(targetPos) < 3.2 && f.biteCooldown <= 0) {
                    f.biteCooldown = 0.7;
                    enemies[targetIdx].hp -= 35;
                    spawnParticles(targetPos, 0x00f5a0, 8, 8);
                    if (enemies[targetIdx].hp <= 0) destroyEnemy(targetIdx, 'Guard shark');
                }
            } else {
                f.angle += dt * 0.45;
                const patrolPos = new THREE.Vector3(
                    AQUARIUM_POS.x + Math.cos(f.angle) * 22,
                    AQUARIUM_POS.y + Math.sin(f.angle * 2) * 3,
                    AQUARIUM_POS.z + Math.sin(f.angle) * 22
                );
                const dir = patrolPos.clone().sub(f.pos).normalize();
                f.pos.addScaledVector(dir, 10 * dt);
                f.mesh.lookAt(patrolPos);
            }
        }

        // Update Preys — wildlife always slower than the shark (baseMaxSpeed ~24)
        const eatRadius = 3.1 * player.scale;
        for (let i = preys.length - 1; i >= 0; i--) {
            const p = preys[i];
            const distToShark = p.pos.distanceTo(player.pos);
            p.turnTimer -= dt;
            if (p.turnTimer <= 0) {
                p.turnTimer = 1.5 + Math.random() * 2;
                p.yaw += (Math.random() - 0.5) * 2.2;
            }
            // Panic flee when the shark closes in — still capped well below player speed
            let swimSpd = Math.min(p.type.speed, player.baseMaxSpeed * 0.42);
            if (distToShark < 22) {
                const away = Math.atan2(p.pos.x - player.pos.x, p.pos.z - player.pos.z);
                p.yaw += (away - p.yaw) * Math.min(1, dt * 3.5);
                swimSpd = Math.min(swimSpd * 1.35, player.baseMaxSpeed * 0.48);
            }
            p.pos.x += Math.sin(p.yaw) * swimSpd * dt;
            p.pos.z += Math.cos(p.yaw) * swimSpd * dt;
            // Bob gently in the water column
            p.pos.y += Math.sin(performance.now() * 0.002 + i) * 0.35 * dt;
            if (voxelWorld && voxelWorld.resolveSphereCollision(p.pos, p.type.size * 0.7)) {
                p.yaw += Math.PI * 0.75;
            }
            p.mesh.rotation.y = p.yaw + Math.PI;

            if (distToShark < eatRadius + p.type.size * 0.5) {
                state.combo = Math.min(5, state.combo + 1);
                state.comboTimer = 4.5;
                const coinGain = p.type.biomass * 2 * state.combo;
                const scoreGain = p.type.score * state.combo;
                const healAmt = 10 + p.type.biomass * 4;
                state.biomass += p.type.biomass;
                state.coins += coinGain;
                localStorage.setItem('battlesharks_coins', String(state.coins));
                state.score += scoreGain;
                const previousHealth = player.health;
                player.health = Math.min(player.maxHealth, player.health + healAmt);
                const healed = Math.round((player.health - previousHealth) * 10) / 10;
                showEvent('food', `Devoured ${p.type.name} · +${p.type.biomass} Biomass · +${scoreGain} score · +${coinGain} coins${healed ? ` · +${healed} HP` : ''}`);
                player.jawTimer = 0.25;
                gainXp(p.type.score * 1.4);
                sfx.chomp();
                spawnParticles(p.pos, p.type.color, 8, 8);

                // #3 Blood-in-the-Water Frenzy
                const nowMs = performance.now();
                player.recentEats.push(nowMs);
                player.recentEats = player.recentEats.filter(ts => nowMs - ts <= 5000);
                if (player.recentEats.length >= 3 && state.frenzyTimer <= 0) {
                    state.frenzyTimer = 8.0;
                    spawnFloatingText(player.pos, 'FEEDING FRENZY! +30%', '#ef4444');
                }

                scene.remove(p.mesh);
                preys.splice(i, 1);
                if (tutorial.active && tutorial.step === 1) {
                    tutorial.preyEaten++;
                    if (tutorial.preyEaten >= 2) {
                        tutorial.step = 2;
                        document.getElementById('tutText').textContent = isTouchDevice ? 'Step 3: Tap Laser to defeat a mine or diver.' : 'Step 3: Bite or Laser (Click/F) an enemy mine or diver!';
                        sfx.upgrade();
                    }
                }
            }
        }

        // Update Enemies
        for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            const dist = e.pos.distanceTo(player.pos);

            if (!e.type.isStatic) {
                const aggressive = dist < 70 || state.mode === 'human';
                if (e.type.shoots && aggressive) {
                    const dir = player.pos.clone().sub(e.pos).normalize();
                    const chaseSpd = e.type.speed * (dist < 30 ? 0.95 : 0.72) * (1 + state.difficulty * 0.08);
                    e.pos.addScaledVector(dir, chaseSpd * dt);
                    e.mesh.lookAt(player.pos);
                    e.shootTimer -= dt;
                    // Telegraph ring before shot
                    if (e.anim && e.anim.telegraph) {
                        const winding = e.shootTimer < 0.45;
                        e.anim.telegraph.material.opacity = winding ? 0.55 + Math.sin(performance.now() * 0.03) * 0.25 : 0;
                        e.anim.telegraph.scale.setScalar(winding ? 1.1 + (0.45 - e.shootTimer) : 1);
                    }
                    if (e.shootTimer <= 0) {
                        const fireCd = Math.max(0.85, 1.8 - state.difficulty * 0.15 - (e.type.elite ? 0.35 : 0));
                        e.shootTimer = fireCd;
                        const boltSpd = 32 + state.difficulty * 3;
                        spawnProjectile(e.pos.clone(), dir, boltSpd, 0xff4d6d, false, false, Math.round(e.type.damage * 1.1), false, e.type.name);
                        if (e.type.elite && Math.random() < 0.45) {
                            const side = dir.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
                            spawnProjectile(e.pos.clone(), dir.clone().addScaledVector(side, 0.25).normalize(), boltSpd * 0.9, 0xfb7185, false, false, e.type.damage, false, e.type.name);
                        }
                    }
                } else if (e.type.elite && dist < 50) {
                    // Elites hunt even without guns
                    const dir = player.pos.clone().sub(e.pos).normalize();
                    e.pos.addScaledVector(dir, e.type.speed * 0.8 * dt);
                    e.mesh.lookAt(player.pos);
                } else {
                    e.pos.x += Math.sin(e.yaw) * e.type.speed * dt;
                    e.pos.z += Math.cos(e.yaw) * e.type.speed * dt;
                }
                if (voxelWorld && voxelWorld.resolveSphereCollision(e.pos, e.type.size * 0.8)) {
                    e.yaw += Math.PI * 0.75;
                }
            }

            if (dist < eatRadius + e.type.size * 0.65) {
                player.jawTimer = 0.25;
                sfx.chomp();
                if (player.isDashing) {
                    destroyEnemy(i);
                } else {
                    // Bite enemy!
                    e.hp -= 45 + player.level * 10;
                    spawnParticles(e.pos, 0xff4d6d, 10, 10);
                    if (e.hp <= 0) {
                        destroyEnemy(i);
                    } else {
                        damagePlayer(e.type.damage * 0.5, { source: e.type.name });
                    }
                }
            }
        }

        // Update Boss
        if (boss.active && boss.mesh) {
            boss.angle += dt * 0.5;
            boss.pos.x = Math.sin(boss.angle) * 35;
            boss.pos.z = Math.cos(boss.angle) * 35;
            boss.mesh.position.copy(boss.pos);
            boss.mesh.lookAt(player.pos);

            boss.shootTimer -= dt;
            if (boss.shootTimer <= 0) {
                boss.shootTimer = 1.6;
                const dir = player.pos.clone().sub(boss.pos).normalize();
                spawnProjectile(boss.pos.clone(), dir, 34, 0xff0044, false, false, 28, false, boss.name);
            }

            if (boss.pos.distanceTo(player.pos) < 6.5 + eatRadius) {
                damagePlayer(35, { source: 'Boss collision' });
            }
        }

        // Update Laser Beams & Muzzle Light
        if (laserMuzzleLight.intensity > 0) {
            laserMuzzleLight.intensity = Math.max(0, laserMuzzleLight.intensity - dt * 28);
        }
        for (let i = laserBeams.length - 1; i >= 0; i--) {
            const lb = laserBeams[i];
            lb.age += dt;
            const k = 1 - lb.age / lb.maxAge;
            if (lb.isRing) {
                const s = 1 + (1 - k) * 3.8;
                lb.mesh.scale.setScalar(s);
                lb.coreMat.opacity = Math.max(0, 0.9 * k);
            } else {
                lb.coreMat.opacity = Math.max(0, 0.95 * k);
                if (lb.haloMat) lb.haloMat.opacity = Math.max(0, 0.55 * k);
            }
            if (lb.age >= lb.maxAge) {
                scene.remove(lb.mesh);
                laserBeams.splice(i, 1);
            }
        }

        // Update Projectiles
        for (let i = projectiles.length - 1; i >= 0; i--) {
            const pr = projectiles[i];
            pr.life -= dt;
            // Homing torpedoes gently steer toward nearest threat
            if (pr.homing && pr.isPlayer) {
                const target = findTorpedoTarget();
                if (target) {
                    const desired = target.clone().sub(pr.pos).normalize();
                    const speed = pr.vel.length();
                    const curDir = pr.vel.clone().normalize();
                    curDir.lerp(desired, Math.min(1, (pr.turnRate || 2.5) * dt)).normalize();
                    pr.vel.copy(curDir.multiplyScalar(speed));
                    pr.mesh.lookAt(pr.pos.clone().add(curDir));
                }
            }
            const prevPos = pr.pos.clone();
            pr.pos.addScaledVector(pr.vel, dt);
            pr.mesh.position.copy(pr.pos);

            const midPos = prevPos.lerp(pr.pos, 0.5);
            let hit = false;

            if (voxelWorld && (voxelWorld.isSolidAt(pr.pos.x, pr.pos.y, pr.pos.z) || voxelWorld.isSolidAt(midPos.x, midPos.y, midPos.z))) {
                const hitPoint = voxelWorld.isSolidAt(midPos.x, midPos.y, midPos.z) ? midPos : pr.pos;
                spawnLaserImpact(hitPoint, pr.color || 0x00e5ff);
                if (pr.isPlayer && voxelWorld.damageVoxelAt) {
                    const splash = player.level >= 4 || state.mode === 'human' ? 1 : 0;
                    const broken = voxelWorld.damageVoxelAt(hitPoint.x, hitPoint.y, hitPoint.z, pr.damage, splash);
                    if (broken.length > 0) {
                        sfx.blockBreak();
                        state.cameraShake = Math.max(state.cameraShake, 0.18);
                        let bonusDebris = 0;
                        let bonusCoins = 0;
                        for (const blk of broken) {
                            spawnVoxelDebris(blk.pos, blk.color, { blast: pr.isMissile ? 1.35 : 1 });
                            if (blk.matId >= 7) {
                                bonusCoins += 3;
                                bonusDebris += 1;
                            }
                        }
                        if (bonusDebris > 0 || bonusCoins > 0) {
                            state.debris += bonusDebris;
                            state.coins += bonusCoins;
                            localStorage.setItem('battlesharks_coins', String(state.coins));
                            state.score += bonusCoins * 2;
                            sfx.tone(600, 'sine', 0.12, 0.15);
                            showEvent('reward', `Ore mined · +${bonusDebris} Debris · +${bonusCoins} coins · +${bonusCoins * 2} score`);
                        }
                    } else {
                        spawnBlockChips(hitPoint, pr.color || 0x94a3b8);
                    }
                }
                hit = true;
            }

            if (!hit && pr.isPlayer) {
                for (let j = enemies.length - 1; j >= 0; j--) {
                    const hitRad = enemies[j].type.size + 1.4;
                    if (pr.pos.distanceTo(enemies[j].pos) < hitRad || midPos.distanceTo(enemies[j].pos) < hitRad) {
                        enemies[j].hp -= pr.damage;
                        spawnLaserImpact(pr.pos, pr.color || 0xff1e6e);
                        if (enemies[j].hp <= 0) destroyEnemy(j);
                        hit = true;
                        break;
                    }
                }
                if (!hit && boss.active && (pr.pos.distanceTo(boss.pos) < 6.8 || midPos.distanceTo(boss.pos) < 6.8)) {
                    boss.hp -= pr.damage;
                    hit = true;
                    spawnLaserImpact(pr.pos, pr.color || 0xff0055);
                    if (boss.hp <= 0) defeatBoss();
                }
            } else if (!hit) {
                if (pr.pos.distanceTo(player.pos) < 2.2 * player.scale) {
                    damagePlayer(pr.damage, { source: pr.source ? `${pr.source} projectile` : 'Enemy projectile' });
                    hit = true;
                }
            }

            if (hit || pr.life <= 0) {
                scene.remove(pr.mesh);
                projectiles.splice(i, 1);
            }
        }

        // Update Acid Clouds
        for (let i = acidClouds.length - 1; i >= 0; i--) {
            const c = acidClouds[i];
            c.life -= dt;
            for (let j = enemies.length - 1; j >= 0; j--) {
                if (enemies[j].pos.distanceTo(c.mesh.position) < 3.5) {
                    enemies[j].hp -= 25 * dt;
                    if (enemies[j].hp <= 0) destroyEnemy(j);
                }
            }
            if (c.life <= 0) {
                scene.remove(c.mesh);
                acidClouds.splice(i, 1);
            }
        }

        // Update Particles & Voxel Debris (fake physics)
        for (let i = particles.length - 1; i >= 0; i--) {
            const pt = particles[i];
            pt.life -= dt;
            if (pt.debris || pt.spin) {
                pt.vel.y -= (pt.dust ? 4 : 18) * dt;
                pt.vel.multiplyScalar(1 - Math.min(0.55, dt * 1.8));
                if (pt.angVel) {
                    pt.mesh.rotation.x += pt.angVel.x * dt;
                    pt.mesh.rotation.y += pt.angVel.y * dt;
                    pt.mesh.rotation.z += pt.angVel.z * dt;
                } else {
                    pt.mesh.rotation.x += dt * 7;
                    pt.mesh.rotation.y += dt * 5;
                }
                // Soft bounce off solid voxels
                if (pt.debris && voxelWorld && voxelWorld.isSolidAt) {
                    const next = pt.mesh.position.clone().addScaledVector(pt.vel, dt);
                    if (voxelWorld.isSolidAt(next.x, next.y, next.z)) {
                        pt.vel.y = Math.abs(pt.vel.y) * (pt.bounce || 0.3);
                        pt.vel.x *= 0.55;
                        pt.vel.z *= 0.55;
                        pt.life -= 0.15;
                    }
                }
            }
            pt.mesh.position.addScaledVector(pt.vel, dt);
            if (pt.dust && pt.mesh.material && pt.mesh.material.opacity !== undefined) {
                pt.mesh.material.opacity = Math.max(0, pt.life * 0.7);
            }
            const lifeScale = pt.debris ? Math.max(0.15, Math.min(1, pt.life / (pt.maxLife || 1.2))) : Math.max(0.01, pt.life * 1.5);
            pt.mesh.scale.setScalar(lifeScale);
            if (pt.life <= 0) {
                releaseParticle(pt);
                particles.splice(i, 1);
            }
        }

        // Animate articulated enemies / boss
        const tAnim = performance.now() * 0.001;
        if (window.BSCreatures) {
            for (const e of enemies) {
                if (e.anim && window.BSCreatures.animateEnemyParts) {
                    const stName = e.pos.distanceTo(player.pos) < 28 ? 'chase' : 'idle';
                    window.BSCreatures.animateEnemyParts(e.anim, dt, tAnim, stName, 0);
                }
            }
            if (boss.active && boss.anim && window.BSCreatures.animateBossParts) {
                window.BSCreatures.animateBossParts(boss.anim, dt, tAnim, boss.hp / boss.maxHp);
            }
        }

        // Companion Shark Plushie & Breakable Treasure Chests
        if (plushieCompanion) {
            plushieCompanion.visible = !!state.shopOwned.plushie;
            if (plushieCompanion.visible) {
                const targetP = player.pos.clone().add(new THREE.Vector3(3.2, 1.2, 2.5));
                plushieCompanion.position.lerp(targetP, Math.min(1, dt * 6));
                plushieCompanion.lookAt(player.pos);
            }
        }
        for (const ch of treasureChests) {
            if (!ch.opened && ch.pos.distanceTo(player.pos) < 4.5) {
                ch.opened = true;
                ch.mesh.visible = false;
                state.coins += 35;
                state.score += 100;
                showEvent('reward', 'Treasure found · +35 coins · +100 score');
                localStorage.setItem('battlesharks_coins', String(state.coins));
                sfx.upgrade();
                spawnParticles(ch.pos, 0xfacc15, 20, 14);
            }
        }

        if (!present) return;

        // Atmosphere: underwater biomes vs open sky when breaching / near surface
        const depthBelow = SURFACE_Y - player.pos.y;
        aboveWater = player.isAirborne || player.pos.y >= SURFACE_Y - 0.2;
        const nearSurface = depthBelow < 36;
        const surfaceBlend = aboveWater ? 1 : Math.max(0, 1 - depthBelow / 22);

        if (aboveWater) {
            // Snap to open-air look so the sky/land read immediately on breach
            scene.background.copy(SKY_COLOR);
            scene.fog.color.copy(SKY_FOG);
            scene.fog.density = 0.00035;
            if (skyDome) skyDome.visible = true;
            if (sunMesh) sunMesh.visible = true;
            if (waterSurface && waterSurface.material) {
                waterSurface.material.opacity = 0.82;
                waterSurface.material.color.setHex(0x0284c7);
                waterSurface.material.emissiveIntensity = 0.12;
            }
            const shim = waterSurface && waterSurface.userData.shimmer;
            if (shim) shim.material.opacity = 0.1;
        } else if (voxelWorld && voxelWorld.getBiomeAt) {
            const biome = voxelWorld.getBiomeAt(player.pos.x, player.pos.y, player.pos.z);
            // Near surface: open toward bright sky blue so the dome reads through translucent waves
            const targetCol = new THREE.Color(biome.color);
            targetCol.lerp(new THREE.Color(0x5ec8f0), surfaceBlend * 0.85);
            const fogCol = new THREE.Color(biome.color);
            fogCol.lerp(new THREE.Color(0x93c5fd), surfaceBlend * 0.75);
            const fogTarget = biome.fogDensity * (1 - surfaceBlend * 0.88) + 0.0014 * surfaceBlend;
            scene.background.lerp(targetCol, Math.min(1, dt * 3.2));
            scene.fog.color.lerp(fogCol, Math.min(1, dt * 3.2));
            scene.fog.density += (fogTarget - scene.fog.density) * Math.min(1, dt * 3.2);
            if (skyDome) skyDome.visible = nearSurface;
            if (sunMesh) sunMesh.visible = surfaceBlend > 0.45;
            if (waterSurface && waterSurface.material) {
                // More transparent near surface so sky + land silhouette through
                waterSurface.material.opacity = nearSurface ? 0.22 + (1 - surfaceBlend) * 0.18 : 0.42;
                waterSurface.material.color.setHex(nearSurface ? 0x7dd3fc : 0x0ea5e9);
                waterSurface.material.emissiveIntensity = 0.2 + surfaceBlend * 0.35;
            }
            const shim = waterSurface && waterSurface.userData.shimmer;
            if (shim) shim.material.opacity = nearSurface ? 0.12 + surfaceBlend * 0.2 : 0.05;
        } else {
            const depthNorm = Math.max(0, Math.min(1, depthBelow / (SURFACE_Y - FLOOR_Y)));
            const shallowCol = new THREE.Color(0x042f4b);
            const abyssCol = new THREE.Color(0x010712);
            const curCol = shallowCol.lerp(abyssCol, depthNorm);
            curCol.lerp(SKY_COLOR, surfaceBlend * 0.8);
            scene.background.copy(curCol);
            scene.fog.color.copy(curCol);
            scene.fog.density = (0.0085 + depthNorm * 0.0065) * (1 - surfaceBlend * 0.9);
        }
        if (landRing) landRing.visible = true;

        // Combo & Frenzy timers
        if (state.comboTimer > 0) {
            state.comboTimer -= dt;
            if (state.comboTimer <= 0) state.combo = 1;
        }
        if (state.frenzyTimer > 0) state.frenzyTimer -= dt;
        if (state.mode === 'human' && state.turretHeat > 0) {
            state.turretHeat = Math.max(0, state.turretHeat - 22 * dt);
            if (state.turretHeat < 25) state.turretOverheated = false;
        }

        // Dynamic Shark Rank
        const ranks = ['Cyber Pup', 'Reef Stalker', 'Trench Terror', 'Abyssal Apex', 'Omega Cyber-Shark'];
        document.getElementById('hudRank').textContent = state.mode === 'human' ? 'Sub Gunner' : ranks[Math.min(ranks.length - 1, Math.floor((player.level - 1) / 2))];

        // 3D Bubble Trail when swimming fast
        if (Math.abs(player.speed) > 14 && Math.random() < 0.35) {
            spawnParticles(player.pos, 0xbae6fd, 1, 2.5);
        }
        const t = performance.now() * 0.001;
        for (const k of kelpList) {
            k.rotation.z = Math.sin(t * 1.4 + k.userData.phase) * 0.12;
        }
        for (const s of swayProps) {
            if (!s.userData) continue;
            s.rotation.z = Math.sin(t * 1.8 + (s.userData.phase || 0)) * 0.18;
            s.rotation.x = Math.cos(t * 1.3 + (s.userData.phase || 0)) * 0.08;
        }

        // Dynamic vertex waves — big rolling swells + choppy whitecap noise
        const updateSurface = !isTouchDevice || (nearSurface && t - lastSurfaceUpdate >= 1 / 24);
        if (updateSurface) lastSurfaceUpdate = t;
        if (waterSurfaceGeo && updateSurface) {
            const posAttr = waterSurfaceGeo.attributes.position;
            const doNormals = t - lastSurfaceNormals >= 1 / (isTouchDevice ? 8 : 24);
            for (let i = 0; i < posAttr.count; i++) {
                const x = posAttr.getX(i);
                const z = posAttr.getZ(i);
                const wave =
                    Math.sin(x * 0.028 + t * 1.35) * 2.8 +
                    Math.cos(z * 0.024 - t * 1.05) * 2.4 +
                    Math.sin((x + z) * 0.045 + t * 1.85) * 1.55 +
                    Math.sin(x * 0.09 - z * 0.07 + t * 2.6) * 0.85 +
                    Math.cos(x * 0.015 + z * 0.02 + t * 0.55) * 1.6 +
                    Math.sin(x * 0.16 + z * 0.12 - t * 3.4) * 0.45;
                posAttr.setY(i, wave);
            }
            posAttr.needsUpdate = true;
            if (doNormals) {
                waterSurfaceGeo.computeVertexNormals();
                lastSurfaceNormals = t;
            }
            waterSurface.position.y = SURFACE_Y;
        }
        // Shimmer sheet tracks a faster, lower-amp chop
        const shimGeo = waterSurface && waterSurface.userData.shimmerGeo;
        if (shimGeo && updateSurface) {
            const sp = shimGeo.attributes.position;
            for (let i = 0; i < sp.count; i++) {
                const x = sp.getX(i);
                const z = sp.getZ(i);
                sp.setY(i,
                    Math.sin(x * 0.07 + t * 2.4) * 0.9 +
                    Math.cos(z * 0.06 - t * 2.1) * 0.75 +
                    Math.sin((x - z) * 0.1 + t * 3.1) * 0.4
                );
            }
            sp.needsUpdate = true;
            waterSurface.userData.shimmer.position.y = SURFACE_Y - 0.6 + Math.sin(t * 1.2) * 0.25;
        }

        // Bob boats / buoys / rafts with the waves
        for (const prop of surfaceProps) {
            const ud = prop.userData || {};
            const phase = ud.phase || 0;
            const amp = ud.amp || 0.55;
            prop.position.y = SURFACE_Y + 0.55 + Math.sin(t * 1.7 + phase) * amp + Math.cos(t * 0.9 + phase) * amp * 0.35;
            prop.rotation.z = Math.sin(t * 1.3 + phase) * 0.1;
            prop.rotation.x = Math.cos(t * 1.1 + phase * 0.7) * 0.08;
        }

        // Keep sky dome / sun locked to player so horizon always frames land
        if (skyDome) {
            skyDome.position.x = player.pos.x;
            skyDome.position.z = player.pos.z;
            skyDome.position.y = Math.max(SURFACE_Y + 20, player.pos.y + 10);
        }
        if (sunMesh) {
            sunMesh.position.x = player.pos.x + 140;
            sunMesh.position.z = player.pos.z - 200;
            sunMesh.position.y = SURFACE_Y + 180;
        }

        // Rising ambient bubbles near the surface
        if (bubblePoints) {
            const bp = bubblePoints.geometry.attributes.position;
            for (let i = 0; i < bp.count; i++) {
                let y = bp.getY(i) + dt * (1.5 + (i % 5) * 0.4);
                if (y > SURFACE_Y - 0.5) y = SURFACE_Y - 35 - Math.random() * 20;
                bp.setY(i, y);
            }
            bp.needsUpdate = true;
        }

        updateHUD();
        if (!isTouchDevice || t >= nextRadarUpdate) {
            drawRadar();
            nextRadarUpdate = t + 1 / 15;
        }
    }

    function destroyEnemy(index, attacker) {
        const e = enemies[index];
        state.debris += e.type.debris;
        state.coins += e.type.debris * 3;
        localStorage.setItem('battlesharks_coins', String(state.coins));
        state.score += e.type.debris * 15;
        const mutagen = Math.random() < 0.35;
        if (mutagen) state.mutagens += 1;
        showEvent('reward', `${e.type.name} defeated${attacker ? ` by ${attacker}` : ''} · +${e.type.debris * 15} score · +${e.type.debris} Debris · +${e.type.debris * 3} coins${mutagen ? ' · +1 Mutagen' : ''}`);
        gainXp(35);
        sfx.explosion();
        spawnParticles(e.pos, 0xff7b54, 16, 15);
        scene.remove(e.mesh);
        enemies.splice(index, 1);
        if (tutorial.active && tutorial.step === 2) {
            tutorial.active = false;
            localStorage.setItem('battlesharks_tut_done', 'true');
            state.score += 150;
            state.biomass += 10;
            state.debris += 5;
            sfx.upgrade();
            document.getElementById('tutText').textContent = '✅ BS-07 Tutorial Complete! (+150 Score, +10 Biomass, +5 Debris)';
            setTimeout(() => document.getElementById('tutorialBanner').classList.add('hidden'), 3200);
        }
    }

    function defeatBoss() {
        boss.active = false;
        state.bossActive = false;
        state.score += 1000;
        showEvent('reward', 'Boss defeated · +1000 score · +25 Debris · +4 Mutagens');
        state.debris += 25;
        state.mutagens += 4;
        state.nextBossScore = state.score + 1200;
        sfx.explosion();
        spawnParticles(boss.pos, 0xff0044, 40, 24);
        scene.remove(boss.mesh);
        boss.mesh = null;
        document.getElementById('bossHud').classList.add('hidden');
    }

    // ==================== HUD & RADAR ====================
    const eventTimers = new Map();
    function showEvent(kind, message) {
        const row = document.getElementById(`event-${kind}`);
        if (row.textContent !== message || row.classList.contains('hidden')) {
            row.textContent = message;
            row.classList.remove('hidden');
        }
        clearTimeout(eventTimers.get(kind));
        eventTimers.set(kind, setTimeout(() => {
            row.classList.add('hidden');
            eventTimers.delete(kind);
        }, 3200));
    }

    const radarCanvas = document.getElementById('radarCanvas');
    const rCtx = radarCanvas.getContext('2d');

    function drawRadar() {
        const w = radarCanvas.width;
        const h = radarCanvas.height;
        const cx = w / 2;
        const cy = h / 2;
        rCtx.clearRect(0, 0, w, h);

        rCtx.strokeStyle = 'rgba(0, 229, 255, 0.25)';
        rCtx.beginPath();
        rCtx.arc(cx, cy, cx * 0.5, 0, Math.PI * 2);
        rCtx.stroke();

        const scale = (cx - 6) / ARENA_RADIUS;
        const cosY = Math.cos(-player.yaw);
        const sinY = Math.sin(-player.yaw);

        const plot = (pos, color, r) => {
            const dx = pos.x - player.pos.x;
            const dz = pos.z - player.pos.z;
            const rx = (dx * cosY - dz * sinY) * scale;
            const rz = (dx * sinY + dz * cosY) * scale;
            rCtx.fillStyle = color;
            rCtx.beginPath();
            rCtx.arc(cx + rx, cy + rz, r, 0, Math.PI * 2);
            rCtx.fill();
        };

        for (const p of preys) plot(p.pos, '#38bdf8', 2);
        for (const e of enemies) plot(e.pos, '#ff4d6d', 3);
        if (boss.active) plot(boss.pos, '#facc15', 5);

        rCtx.fillStyle = '#00f5a0';
        rCtx.beginPath();
        rCtx.arc(cx, cy, 3.5, 0, Math.PI * 2);
        rCtx.fill();
    }

    function updateHUD() {
        const rankLabel = state.mode === 'human' ? 'SUB GUNNER' : getSharkRank(player.level);
        document.getElementById('hudLevel').textContent = `LVL ${player.level} · ${rankLabel}`;
        document.getElementById('healthBar').style.width = `${(player.health / player.maxHealth) * 100}%`;
        document.getElementById('healthText').textContent = `${Math.ceil(player.health)} / ${player.maxHealth} HP`;
        document.getElementById('xpBar').style.width = `${(player.xp / player.nextLevelXp) * 100}%`;
        document.getElementById('xpText').textContent = `XP ${Math.floor(player.xp)} / ${player.nextLevelXp}`;
        document.getElementById('hudScore').textContent = state.score;
        const comboEl = document.getElementById('hudCombo');
        comboEl.classList.toggle('hidden', state.combo <= 1 && state.frenzyTimer <= 0);
        comboEl.textContent = state.frenzyTimer > 0
            ? `FRENZY ${Math.ceil(state.frenzyTimer)}s${state.combo > 1 ? ` · x${state.combo}` : ''}`
            : `x${state.combo}`;
        if (state.mode === 'human') {
            document.getElementById('heatBar').style.width = `${state.turretHeat}%`;
            const cockpit = document.getElementById('cockpitFrame');
            const cracks = document.getElementById('cockpitCracks');
            if (cockpit) cockpit.classList.remove('hidden');
            if (cracks) {
                const dmgRatio = 1 - (player.health / player.maxHealth);
                cracks.classList.toggle('hidden', dmgRatio < 0.2);
                cracks.style.opacity = Math.min(0.9, dmgRatio * 1.1).toFixed(2);
            }
            const stageEl = document.getElementById('railStage');
            if (stageEl) {
                const st = window.BSOceanHunter && window.BSOceanHunter.STAGES[state.humanStage - 1];
                stageEl.textContent = st ? `STAGE ${st.stage}/7 · ${st.name}` : `STAGE ${state.humanStage}/7`;
            }
            const prog = document.getElementById('railProgress');
            if (prog) prog.style.width = `${Math.min(100, state.railT * 100)}%`;
            document.getElementById('pillDash')?.classList.add('hidden');
            document.getElementById('pillShield')?.classList.add('hidden');
            const weaponPill = document.getElementById('pillWeapon');
            if (weaponPill) {
                weaponPill.classList.remove('hidden');
                weaponPill.textContent = state.humanWeapon === 'sonic' ? '🔊 SONIC' : '🔱 HARPOON';
            }
        } else {
            const cockpit = document.getElementById('cockpitFrame');
            const cracks = document.getElementById('cockpitCracks');
            if (cockpit) cockpit.classList.add('hidden');
            if (cracks) cracks.classList.add('hidden');
            document.getElementById('pillWeapon')?.classList.add('hidden');
        }
        document.getElementById('hudCoins').textContent = state.coins;
        document.getElementById('hudBiomass').textContent = state.biomass;
        const depthM = Math.max(0, Math.round(SURFACE_Y - player.pos.y));
        document.getElementById('hudDepth').textContent = `${depthM}m`;
        const biomeName = voxelWorld && voxelWorld.getBiomeAt
            ? voxelWorld.getBiomeAt(player.pos.x, player.pos.y, player.pos.z).name
            : (depthM < 45 ? 'Safe Shallows' : depthM < 130 ? 'Jellyshroom Caverns' : depthM < 220 ? 'Lost River Brine' : 'Abyssal Lava Zone');
        document.getElementById('hudBiome').textContent = biomeName;
        document.getElementById('hudDebris').textContent = state.debris;
        document.getElementById('hudMutagens').textContent = state.mutagens;

        const shieldPill = document.getElementById('pillShield');
        if (state.upgrades.shield) {
            shieldPill.classList.remove('hidden');
            shieldPill.classList.toggle('cooldown', !state.shieldActive);
            shieldPill.textContent = state.shieldActive ? '🛡️ SHIELD READY' : `🛡️ ${Math.ceil(state.shieldTimer)}s`;
        }

        const dashPill = document.getElementById('pillDash');
        if (state.mode === 'shark' && state.upgrades.thruster) {
            dashPill.classList.remove('hidden');
            const pct = Math.round((player.jetFuel / player.jetMax) * 100);
            dashPill.classList.toggle('cooldown', player.jetFuel < 12);
            dashPill.textContent = player.isDashing ? `⚡ JET ${pct}%` : (pct >= 99 ? '⚡ JET READY' : `⚡ JET ${pct}%`);
        } else if (state.mode !== 'shark') {
            dashPill?.classList.add('hidden');
        }

        if (boss.active) {
            document.getElementById('bossHealthBar').style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
        }

        const canAffordAny = UPGRADE_DEFS.some(u => !state.upgrades[u.id] &&
            (!u.requires || state.upgrades[u.requires]) &&
            state.biomass >= u.cost.biomass && state.debris >= u.cost.debris && state.mutagens >= u.cost.mutagens);
        document.getElementById('labBadge').classList.toggle('hidden', !canAffordAny);

        const torpedoPill = document.getElementById('pillTorpedo');
        if (torpedoPill) {
            torpedoPill.classList.remove('hidden');
            const maxT = getTorpedoMax();
            const empty = state.torpedoAmmo <= 0;
            torpedoPill.classList.toggle('cooldown', empty);
            if (empty && state.torpedoRecharge > 0) {
                torpedoPill.textContent = `🚀 RELOAD ${Math.ceil(state.torpedoRecharge)}s`;
            } else {
                torpedoPill.textContent = `🚀 TORPEDOES ${state.torpedoAmmo}/${maxT}`;
            }
        }
    }

    // ==================== UPGRADE LAB ====================
    function renderLab() {
        document.getElementById('labBiomass').textContent = state.biomass;
        document.getElementById('labDebris').textContent = state.debris;
        document.getElementById('labMutagens').textContent = state.mutagens;

        const grid = document.getElementById('upgradesGrid');
        grid.innerHTML = '';
        for (const u of UPGRADE_DEFS) {
            const owned = state.upgrades[u.id];
            const reqMet = !u.requires || state.upgrades[u.requires];
            const canAfford = reqMet && state.biomass >= u.cost.biomass && state.debris >= u.cost.debris && state.mutagens >= u.cost.mutagens;

            const card = document.createElement('div');
            card.className = `upgrade-item ${owned ? 'owned' : ''}`;
            const lockedNote = !owned && !reqMet ? `<div class="upgrade-desc">Requires: ${u.requires}</div>` : '';
            card.innerHTML = `
                <div>
                    <div class="upgrade-title">${u.name}</div>
                    <div class="upgrade-desc">${u.desc}</div>
                    ${lockedNote}
                </div>
                <div class="upgrade-cost">🧬 ${u.cost.biomass} &nbsp; ⚙️ ${u.cost.debris} &nbsp; 🧪 ${u.cost.mutagens}</div>
                <button class="upgrade-btn" ${owned || !canAfford ? 'disabled' : ''}>
                    ${owned ? 'EQUIPPED' : (!reqMet ? 'LOCKED' : 'MUTATE')}
                </button>
            `;
            if (!owned && canAfford) {
                card.querySelector('button').addEventListener('click', () => {
                    state.biomass -= u.cost.biomass;
                    state.debris -= u.cost.debris;
                    state.mutagens -= u.cost.mutagens;
                    state.upgrades[u.id] = true;
                    if (u.id === 'shield') state.shieldActive = true;
                    if (u.id === 'lasers') sharkLaserGroup.visible = true;
                    if (u.id === 'thruster') sharkJetGroup.visible = true;
                    if (u.id === 'scales') sharkScalesGroup.visible = true;
                    if (u.id.startsWith('torpedoBay')) {
                        sharkMissileGroup.visible = true;
                        state.torpedoAmmo = getTorpedoMax();
                        state.torpedoRecharge = 0;
                    }
                    sfx.upgrade();
                    renderLab();
                    updateHUD();
                });
            }
            grid.appendChild(card);
        }
    }

    function toggleFlashlight() {
        flashlightOn = !flashlightOn;
        if (sharkFlashlight) {
            const mk2 = state.upgrades.flashlightMK2;
            sharkFlashlight.intensity = flashlightOn ? (mk2 ? 5.2 : 2.8) : 0;
            sharkFlashlight.distance = mk2 ? 140 : 75;
            sharkFlashlight.angle = mk2 ? Math.PI / 3.5 : Math.PI / 5;
        }
        sfx.tone(flashlightOn ? 720 : 420, 'sine', 0.08, 0.1);
        if (!document.getElementById('inventoryModal').classList.contains('hidden')) {
            renderInventory();
        }
    }

    function renderInventory() {
        const grid = document.getElementById('inventoryGrid');
        grid.innerHTML = '';

        // Flashlight item with ON/OFF toggle
        const flashCard = document.createElement('div');
        flashCard.className = 'upgrade-item owned';
        const mk2 = state.upgrades.flashlightMK2;
        flashCard.innerHTML = `
            <div>
                <div class="upgrade-title">🔦 Cyber-Flashlight ${mk2 ? 'MK-II' : 'MK-I'}</div>
                <div class="upgrade-desc">Illuminates deep caves &amp; abyssal trenches. Shortcut: <b>L</b></div>
            </div>
            <div class="upgrade-cost">Status: <b>${flashlightOn ? 'ON' : 'OFF'}</b></div>
            <button class="upgrade-btn">${flashlightOn ? 'TURN OFF' : 'TURN ON'}</button>
        `;
        flashCard.querySelector('button').addEventListener('click', toggleFlashlight);
        grid.appendChild(flashCard);

        // Equipped Upgrades
        for (const u of UPGRADE_DEFS) {
            if (!state.upgrades[u.id]) continue;
            const card = document.createElement('div');
            card.className = 'upgrade-item owned';
            card.innerHTML = `
                <div>
                    <div class="upgrade-title">${u.name}</div>
                    <div class="upgrade-desc">${u.desc}</div>
                </div>
                <div class="upgrade-cost">EQUIPPED</div>
            `;
            grid.appendChild(card);
        }
    }

    function renderShop() {
        document.getElementById('shopCoins').textContent = state.coins;
        const grid = document.getElementById('shopGrid');
        grid.innerHTML = '';
        for (const item of SHOP_ITEMS) {
            const owned = !!state.shopOwned[item.id];
            const canAfford = state.coins >= item.cost;
            const card = document.createElement('div');
            card.className = `upgrade-item ${owned ? 'owned' : ''}`;
            card.innerHTML = `
                <div>
                    <div class="upgrade-title">${item.name}</div>
                    <div class="upgrade-desc">${item.desc}</div>
                </div>
                <div class="upgrade-cost">🪙 ${item.cost} Coins</div>
                <button class="upgrade-btn" ${owned || !canAfford ? 'disabled' : ''}>
                    ${owned ? 'OWNED' : 'BUY'}
                </button>
            `;
            if (!owned && canAfford) {
                card.querySelector('button').addEventListener('click', () => {
                    state.coins -= item.cost;
                    state.shopOwned[item.id] = true;
                    localStorage.setItem('battlesharks_coins', String(state.coins));
                    localStorage.setItem('battlesharks_shop', JSON.stringify(state.shopOwned));
                    if (item.skin) applySharkSkin(item.skin);
                    sfx.upgrade();
                    renderShop();
                });
            }
            grid.appendChild(card);
        }
    }

    function toggleShop(force) {
        const modal = document.getElementById('shopModal');
        const open = force !== undefined ? force : modal.classList.contains('hidden');
        modal.classList.toggle('hidden', !open);
        state.paused = open;
        if (open) renderShop();
    }

    function toggleInventory(force) {
        const modal = document.getElementById('inventoryModal');
        const open = force !== undefined ? force : modal.classList.contains('hidden');
        modal.classList.toggle('hidden', !open);
        state.paused = open;
        if (open) renderInventory();
    }

    function toggleLab(force) {
        const modal = document.getElementById('labModal');
        const open = force !== undefined ? force : modal.classList.contains('hidden');
        modal.classList.toggle('hidden', !open);
        state.paused = open;
        if (open) renderLab();
    }

    function togglePause() {
        state.paused = !state.paused;
        document.getElementById('pauseModal').classList.toggle('hidden', !state.paused);
        if (state.paused) {
            exitGamePointerLock();
            mouseDownLeft = false;
        }
        const lockBanner = document.getElementById('pointerLockBanner');
        if (lockBanner) {
            lockBanner.classList.toggle('hidden', isTouchDevice || state.paused || !state.running || pointerLocked);
        }
    }

    // ==================== LIFECYCLE ====================
    function resetGame() {
        for (const p of preys) scene.remove(p.mesh);
        for (const e of enemies) scene.remove(e.mesh);
        for (const pr of projectiles) scene.remove(pr.mesh);
        for (const lb of laserBeams) scene.remove(lb.mesh);
        for (const pt of particles) releaseParticle(pt);
        for (const c of acidClouds) scene.remove(c.mesh);
        if (boss.mesh) scene.remove(boss.mesh);

        preys.length = 0;
        enemies.length = 0;
        projectiles.length = 0;
        laserBeams.length = 0;
        laserMuzzleLight.intensity = 0;
        mouseDownLeft = false;
        mouseDownRight = false;
        particles.length = 0;
        acidClouds.length = 0;
        boss.mesh = null;
        boss.active = false;

        Object.assign(state, {
            running: true, paused: false, score: 0, biomass: 0, debris: 0, mutagens: 0,
            upgrades: {
                lasers: true, laserRapid: false, laserHyper: false, laserPrism: false,
                thruster: true, shield: false, electric: false, acid: false, scales: false,
                torpedoBay2: false, torpedoBay4: false, torpedoBay6: false, torpedoBay8: false,
                aquariumRegen: false, aquariumTurret: false, flashlightMK2: false
            },
            shieldActive: false, shieldTimer: 0, electricTimer: 0, acidTimer: 0, missileTimer: 0,
            torpedoAmmo: 1, torpedoRecharge: 0,
            spawnTimer: 0, difficultyTimer: 0, difficulty: 1, bossActive: false, nextBossScore: 600,
            humanStage: 1, humanWeapon: 'harpoon', turretHeat: 0, turretOverheated: false,
            shotsFired: 0, shotsHit: 0, railT: 0, railSpeed: 0.012, railBoost: 0,
            railWaveTimer: 1.5, railComplete: false, humanCamFirstPerson: true, thermalVision: false
        });

        Object.assign(player, {
            yaw: 0, pitch: 0, speed: 0, health: 100, maxHealth: 100,
            level: 1, xp: 0, nextLevelXp: 120, scale: 1.0,
            dashCooldown: 0, dashTimer: 0, isDashing: false, laserCooldown: 0, jawTimer: 0, invulnTimer: 2.0,
            torpedoCooldown: 0, breachCooldown: 0, isAirborne: false, airVelY: 0,
            jetFuel: 100, jetMax: 100, jetHold: false
        });
        if (state.mode === 'human') {
            const start = sampleRailAt(0);
            player.pos.set(start.pos.x, start.pos.y, start.pos.z);
            // Face along initial rail tangent
            player.yaw = Math.atan2(-start.tangent.x, -start.tangent.z);
            player.pitch = 0;
        } else {
            player.pos.set(0, 6, 12);
        }
        mouseDownLeft = false;
        mouseDownRight = false;
        resetTouchControls();
        exitGamePointerLock();
        if (voxelWorld && voxelWorld.resetTerrain) voxelWorld.resetTerrain();
        tutorial.active = localStorage.getItem('battlesharks_tut_done') !== 'true';
        tutorial.step = 0;
        tutorial.preyEaten = 0;
        tutorial.enemiesKilled = 0;
        const tutEl = document.getElementById('tutorialBanner');
        for (const [kind, timer] of eventTimers) {
            clearTimeout(timer);
            document.getElementById(`event-${kind}`).classList.add('hidden');
        }
        eventTimers.clear();
        nextLavaSound = 0;
        if (tutorial.active) {
            tutEl.classList.remove('hidden');
            document.getElementById('tutText').textContent = isTouchDevice ? 'Step 1: Push the stick up to leave BS-07 Aquarium Bay.' : 'Step 1: Swim forward (W) out of BS-07 Aquarium Bay!';
        } else {
            tutEl.classList.add('hidden');
        }
        sharkGroup.scale.setScalar(1);
        sharkLaserGroup.visible = true;
        sharkJetGroup.visible = true;
        sharkShieldMesh.visible = false;
        sharkAuraMesh.visible = false;
        sharkScalesGroup.visible = false;
        sharkMissileGroup.visible = state.mode === 'shark';
        if (ballTurretCockpit) ballTurretCockpit.visible = state.mode === 'human';
        if (subGroup) subGroup.visible = state.mode === 'human';
        sharkGroup.visible = state.mode === 'shark';

        document.getElementById('bossHud').classList.add('hidden');
        document.getElementById('pillShield').classList.add('hidden');
        document.getElementById('pillDash').classList.add('hidden');
        const torpedoPill = document.getElementById('pillTorpedo');
        if (torpedoPill) {
            torpedoPill.classList.toggle('hidden', false);
        }
        const xpWrap = document.querySelector('.xp-wrap');
        if (xpWrap) xpWrap.classList.toggle('hidden', state.mode === 'human');
        const labBtn = document.getElementById('btnLab');
        if (labBtn) labBtn.classList.toggle('hidden', state.mode === 'human');
        applyModeControlsHint();

        for (let i = 0; i < (state.mode === 'human' ? 8 : 20); i++) spawnPrey();
        for (let i = 0; i < (state.mode === 'human' ? 4 : 5); i++) spawnEnemy();
        if (state.mode === 'shark') spawnFriendlySharks();
        if (state.mode === 'human') {
            state.railWaveTimer = 0.8;
            spawnRailWave();
        }
    }

    function applyModeControlsHint() {
        const hint = document.getElementById('controlsHint');
        if (!hint) return;
        if (state.mode === 'human') {
            hint.innerHTML = `
                <span><b>Click</b> Aim Turret</span>
                <span><b>Mouse</b> Sweep Ball Turret</span>
                <span><b>LMB / F</b> Twin Guns</span>
                <span><b>RMB</b> Torpedoes</span>
                <span><b>1 / 2</b> Harpoon / Sonic</span>
                <span><b>Space</b> Afterburner</span>
                <span><b>R</b> Cool Guns</span>
                <span><b>V</b> Visor</span>
            `;
        } else {
            hint.innerHTML = `
                <span><b>Click</b> Look</span>
                <span><b>WASD</b> Swim / Strafe</span>
                <span><b>Q/E</b> Pitch</span>
                <span><b>Space</b> Dash</span>
                <span><b>LMB / F</b> Lasers</span>
                <span><b>RMB / R</b> Torpedoes</span>
                <span><b>B</b> Bite</span>
            `;
        }
    }

    let subGroup = null;
    function buildSubmarineMesh() {
        subGroup = new THREE.Group();
        const hullMat = new THREE.MeshStandardMaterial({ color: 0xc4a035, metalness: 0.7, roughness: 0.32 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.28 });
        const accentMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
        const glassMat = new THREE.MeshStandardMaterial({
            color: 0x7dd3fc, transparent: true, opacity: 0.22, metalness: 0.15, roughness: 0.12
        });

        // Exterior hunter sub hull (seen in reflections / rare external glimpses)
        const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 5.2, 18), hullMat);
        hull.rotation.x = Math.PI / 2;
        const nose = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.2, 16), hullMat);
        nose.rotation.x = -Math.PI / 2;
        nose.position.z = -3.5;
        const sail = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.4, 2.2), darkMat);
        sail.position.set(0, 1.55, 0.2);
        const prop = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.4, 8), accentMat);
        prop.rotation.z = Math.PI / 2;
        prop.position.z = 2.7;
        // WWII-style ball turret dome under the bow
        subTurretDome = new THREE.Mesh(new THREE.SphereGeometry(1.15, 20, 16), glassMat);
        subTurretDome.position.set(0, -1.35, -1.1);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.06, 8, 28), darkMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.copy(subTurretDome.position);
        subGroup.add(hull, nose, sail, prop, subTurretDome, ring);
        subGroup.visible = false;
        scene.add(subGroup);

        // First-person ball-turret cockpit (parented to camera each frame)
        ballTurretCockpit = new THREE.Group();
        const ribMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.25 });
        const gunMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.3 });
        // Meridian ribs like a ball turret cage
        for (let i = 0; i < 6; i++) {
            const rib = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.035, 6, 40), ribMat);
            rib.rotation.y = (i / 6) * Math.PI;
            ballTurretCockpit.add(rib);
        }
        const equator = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.04, 6, 48), ribMat);
        equator.rotation.x = Math.PI / 2;
        ballTurretCockpit.add(equator);
        // Twin guns below sight line (ball-turret style)
        for (const side of [-1, 1]) {
            const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.8, 8), gunMat);
            barrel.rotation.x = Math.PI / 2;
            barrel.position.set(side * 0.22, -0.28, -1.15);
            const breech = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.35), darkMat);
            breech.position.set(side * 0.22, -0.28, -0.35);
            ballTurretCockpit.add(barrel, breech);
        }
        // Seat / floor plate under gunner
        const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.12, 12), accentMat);
        seat.position.set(0, -1.05, 0.15);
        ballTurretCockpit.add(seat);
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.45), darkMat);
        pad.position.set(0, -0.95, 0.2);
        ballTurretCockpit.add(pad);
        // Interior glass bubble (subtle reflections)
        const canopy = new THREE.Mesh(
            new THREE.SphereGeometry(1.62, 24, 18),
            new THREE.MeshStandardMaterial({
                color: 0x38bdf8, transparent: true, opacity: 0.06, metalness: 0.2, roughness: 0.05, side: THREE.BackSide
            })
        );
        ballTurretCockpit.add(canopy);
        // Instrument glow strip
        const dial = new THREE.Mesh(
            new THREE.BoxGeometry(0.7, 0.08, 0.2),
            new THREE.MeshBasicMaterial({ color: 0x22d3ee })
        );
        dial.position.set(0, -0.72, -0.55);
        ballTurretCockpit.add(dial);
        ballTurretCockpit.visible = false;
        scene.add(ballTurretCockpit);
    }

    function sampleRailAt(t) {
        if (window.BSOceanHunter && window.BSOceanHunter.sampleRail) {
            return window.BSOceanHunter.sampleRail(railPoints, t);
        }
        return { pos: { x: 0, y: 10, z: 0 }, tangent: { x: 0, y: 0, z: -1 }, stage: 1 };
    }

    function spawnRailWave() {
        if (!enemies || state.mode !== 'human') return;
        const sample = sampleRailAt(Math.min(0.98, state.railT + 0.04));
        const stages = (window.BSOceanHunter && window.BSOceanHunter.STAGES) || [];
        const st = stages[Math.max(0, state.humanStage - 1)] || stages[0];
        const bias = (st && st.enemyBias) || ['diver', 'sentinel'];
        const budget = (window.BSOceanHunter && window.BSOceanHunter.waveBudget)
            ? window.BSOceanHunter.waveBudget(state.humanStage, state.difficulty)
            : 3;
        for (let i = 0; i < budget; i++) {
            const type = ENEMY_TYPES.find(t => t.id === bias[i % bias.length]) || ENEMY_TYPES[2];
            const ang = (i / budget) * Math.PI * 2 + Math.random();
            const rad = 10 + Math.random() * 16;
            const pos = new THREE.Vector3(
                sample.pos.x + Math.cos(ang) * rad,
                sample.pos.y + (Math.random() - 0.5) * 10,
                sample.pos.z + Math.sin(ang) * rad
            );
            spawnEnemy(type);
            const e = enemies[enemies.length - 1];
            if (e) {
                e.pos.copy(pos);
                if (e.mesh) e.mesh.position.copy(pos);
                e.hp = type.hp * (1 + (state.difficulty - 1) * 0.2);
            }
        }
    }

    function updateBallTurretRail(dt) {
        // Advance along the rail — Space briefly boosts
        const boost = state.railBoost > 0 ? 1.85 : 1;
        if (state.railBoost > 0) state.railBoost -= dt;
        if (!state.railComplete) {
            state.railT = Math.min(1, state.railT + state.railSpeed * boost * dt);
            if (state.railT >= 1) {
                state.railComplete = true;
                spawnFloatingText(player.pos, 'RAIL COMPLETE — HOLD THE LINE!', '#38bdf8');
            }
        }
        const sample = sampleRailAt(state.railT);
        player.pos.set(sample.pos.x, sample.pos.y, sample.pos.z);
        player.speed = 22 * boost;

        // Stage progression from rail position
        if (sample.stage > state.humanStage) {
            state.humanStage = sample.stage;
            const st = window.BSOceanHunter && window.BSOceanHunter.STAGES[sample.stage - 1];
            if (st) {
                spawnFloatingText(player.pos, `STAGE ${st.stage}: ${st.name}`, '#38bdf8');
                const cap = document.getElementById('railCaption');
                if (cap) {
                    cap.textContent = st.caption;
                    cap.classList.remove('hidden');
                    clearTimeout(cap._hide);
                    cap._hide = setTimeout(() => cap.classList.add('hidden'), 4200);
                }
            }
        }

        // Exterior sub faces along rail; ball turret aim is player yaw/pitch (mouse)
        if (subGroup) {
            subGroup.visible = true;
            subGroup.position.copy(player.pos);
            const look = new THREE.Vector3(
                player.pos.x + sample.tangent.x,
                player.pos.y + sample.tangent.y,
                player.pos.z + sample.tangent.z
            );
            subGroup.lookAt(look);
        }
        sharkGroup.visible = false;
        if (ballTurretCockpit) ballTurretCockpit.visible = true;

        // Wave spawns ahead of the turret
        state.railWaveTimer -= dt;
        if (state.railWaveTimer <= 0) {
            state.railWaveTimer = Math.max(1.6, 4.2 - state.humanStage * 0.4);
            spawnRailWave();
        }
        // Ease camera FOV back after gun kick
        if (camera.fov > 65) {
            camera.fov += (65 - camera.fov) * Math.min(1, dt * 8);
            camera.updateProjectionMatrix();
        }
    }

    function startGame(mode = 'shark') {
        if (typeof mode !== 'string') mode = state.mode || 'shark';
        state.mode = mode;
        sfx.init();
        sfx.startMusic();
        resetGame();
        document.getElementById('startScreen').classList.add('hidden');
        document.getElementById('gameOverModal').classList.add('hidden');
        document.getElementById('pauseModal').classList.add('hidden');
        document.getElementById('hud').classList.remove('hidden');
        document.getElementById('crosshair').classList.remove('hidden');
        document.getElementById('cockpitOverlay').classList.toggle('hidden', mode !== 'human');
        document.getElementById('cockpitFrame')?.classList.toggle('hidden', mode !== 'human');
        document.body.classList.toggle('mode-human', mode === 'human');
        document.body.classList.toggle('mode-shark', mode !== 'human');
        applyModeControlsHint();
        const railHud = document.getElementById('railHud');
        if (railHud) railHud.classList.toggle('hidden', mode !== 'human');

        const isTouch = isTouchDevice;
        if (isTouch) {
            document.getElementById('touchControls').classList.remove('hidden');
        }
        const lockBanner = document.getElementById('pointerLockBanner');
        if (lockBanner) {
            lockBanner.classList.toggle('hidden', isTouch);
        }
        // Grab mouse look on the next canvas click (already wired in mousedown)
    }

    function gameOver() {
        state.running = false;
        exitGamePointerLock();
        mouseDownLeft = false;
        sfx.stopMusic();
        const modeKey = state.mode === 'human' ? 'battlesharks_highscore_human' : 'battlesharks_highscore_shark';
        const prevBest = parseInt(localStorage.getItem(modeKey) || localStorage.getItem('battlesharks_highscore') || '0', 10);
        const best = Math.max(prevBest, state.score);
        localStorage.setItem(modeKey, String(best));
        localStorage.setItem('battlesharks_highscore', String(Math.max(best, parseInt(localStorage.getItem('battlesharks_highscore') || '0', 10))));

        document.getElementById('finalScore').textContent = state.score;
        document.getElementById('finalHighScore').textContent = best;
        document.getElementById('finalLevel').textContent = player.level;
        const mutCount = Object.values(state.upgrades).filter(Boolean).length;
        document.getElementById('finalMutations').textContent = `${mutCount} / 7`;
        document.getElementById('gameOverModal').classList.remove('hidden');
        const lockBanner = document.getElementById('pointerLockBanner');
        if (lockBanner) lockBanner.classList.add('hidden');
    }

    function animate(now) {
        requestAnimationFrame(animate);
        const elapsed = state.lastTime ? (now - state.lastTime) / 1000 : 0.016;
        state.lastTime = now;
        // Catch up after a short mobile hitch without extending collision steps or redrawing the HUD.
        const dt = Math.min(isTouchDevice ? 0.1 : 0.05, elapsed);
        if (dt > 0.05) {
            update(dt / 2, false);
            update(dt / 2);
        } else {
            update(dt);
        }
        renderer.render(scene, camera);
    }

    // Debug / QA helpers for surface breach verification
    window.__bsSurface = {
        breach: () => {
            player.pos.y = SURFACE_Y - 1.0;
            return triggerSurfaceBreach(1.35);
        },
        status: () => ({
            y: player.pos.y,
            depth: SURFACE_Y - player.pos.y,
            airborne: player.isAirborne,
            speed: player.speed,
            pitch: player.pitch,
            sky: !!(skyDome && skyDome.visible),
            sun: !!(sunMesh && sunMesh.visible),
            land: !!(landRing && landRing.visible)
        })
    };
    window.__bsShark = {
        animStatus: () => ({
            tailSegs: sharkAnim.tailSegs?.length || 0,
            gills: sharkAnim.gills?.length || 0,
            eyes: sharkAnim.eyes?.length || 0,
            jets: sharkAnim.jetFlames?.length || 0,
            hasHead: !!sharkAnim.head,
            hasPecs: !!(sharkAnim.pecL && sharkAnim.pecR),
            jawOpen: sharkJaw ? sharkJaw.rotation.x : 0,
            tailY: sharkAnim.tailSegs?.[0]?.rotation.y || 0,
            speed: player.speed,
            phase: player.tailPhase
        }),
        bite: () => triggerBiteLunge()
    };

    // ==================== UI BINDINGS ====================
    document.getElementById('btnStart').addEventListener('click', () => startGame('shark'));
    document.getElementById('btnStartHuman').addEventListener('click', () => startGame('human'));
    document.getElementById('btnRestart').addEventListener('click', () => startGame(state.mode));
    document.getElementById('btnRestartPause').addEventListener('click', () => startGame(state.mode));
    document.getElementById('btnResume').addEventListener('click', togglePause);
    document.getElementById('btnPause').addEventListener('click', togglePause);
    document.getElementById('btnShop').addEventListener('click', () => toggleShop());
    document.getElementById('btnCloseShop').addEventListener('click', () => toggleShop(false));
    document.getElementById('btnInventory').addEventListener('click', () => toggleInventory());
    document.getElementById('btnCloseInv').addEventListener('click', () => toggleInventory(false));
    document.getElementById('btnLab').addEventListener('click', () => toggleLab());
    document.getElementById('btnCloseLab').addEventListener('click', () => toggleLab(false));
    document.getElementById('btnMute').addEventListener('click', (e) => {
        const m = sfx.toggleMute();
        e.target.textContent = m ? '🔇' : '🔊';
    });

    document.querySelectorAll('#skinSelector .skin-swatch').forEach((btn) => {
        if (btn.dataset.skin === currentSkin) {
            document.querySelectorAll('#skinSelector .skin-swatch').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        }
        btn.addEventListener('click', () => {
            document.querySelectorAll('#skinSelector .skin-swatch').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            applySharkSkin(btn.dataset.skin);
        });
    });

    document.getElementById('btnSkipTut').addEventListener('click', () => {
        tutorial.active = false;
        localStorage.setItem('battlesharks_tut_done', 'true');
        document.getElementById('tutorialBanner').classList.add('hidden');
    });
    const joyZone = document.getElementById('joystickZone');
    const joyKnob = document.getElementById('joystickKnob');
    function bindTouchControl(element, onPress, onRelease, onMove) {
        let activePointer = null;
        element.addEventListener('pointerdown', event => {
            if (event.pointerType !== 'touch' || activePointer !== null || !state.running || state.paused) return;
            event.preventDefault();
            activePointer = event.pointerId;
            element.setPointerCapture(activePointer);
            onPress(event);
        });
        if (onMove) element.addEventListener('pointermove', event => {
            if (event.pointerId === activePointer) onMove(event);
        });
        const release = event => {
            if (event.pointerId !== activePointer) return;
            activePointer = null;
            onRelease();
        };
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            element.addEventListener(type, release);
        }
    }

    function moveStick(event) {
        const rect = joyZone.getBoundingClientRect();
        const radius = rect.width * 0.35;
        const dx = event.clientX - (rect.left + rect.width / 2);
        const dy = event.clientY - (rect.top + rect.height / 2);
        const distance = Math.hypot(dx, dy);
        const scale = Math.min(1, radius / Math.max(1, distance));
        touchState.x = dx * scale / radius;
        touchState.y = dy * scale / radius;
        joyKnob.style.transform = `translate(calc(-50% + ${dx * scale}px), calc(-50% + ${dy * scale}px))`;
    }

    function resetStick() {
        joyKnob.style.transform = 'translate(-50%, -50%)';
        touchState.x = 0;
        touchState.y = 0;
    }

    function resetTouchControls() {
        resetStick();
        touchState.up = touchState.down = touchState.laser = touchState.dash = false;
    }

    bindTouchControl(joyZone, moveStick, resetStick, moveStick);
    for (const [id, action, press] of [
        ['touchDash', 'dash', triggerDash],
        ['touchLaser', 'laser', fireLasers],
        ['touchUp', 'up'],
        ['touchDown', 'down']
    ]) {
        bindTouchControl(document.getElementById(id), () => {
            touchState[action] = true;
            press?.();
        }, () => touchState[action] = false);
    }

    // Init
    const hs = localStorage.getItem('battlesharks_highscore') || '0';
    document.getElementById('startHighScore').textContent = hs;
    document.getElementById('hudHighScore').textContent = hs;
    document.getElementById('btnMute').textContent = sfx.muted ? '🔇' : '🔊';

    buildEnvironment();
    buildSharkMesh();
    buildSubmarineMesh();
    requestAnimationFrame(animate);

    if (window.frameElement?.id === "game-frame" && new URLSearchParams(location.search).get("ggTester") === "1") {
      window.parent.GGGTestCheats?.register(window, {
        coins: ["Add 500 shark coins", () => {
          state.coins += 500;
          updateHUD();
          renderLab();
        }],
        heal: ["Restore shark health", () => {
          player.health = player.maxHealth || 100;
          updateHUD();
        }],
      }, () => {
        if (player.health !== player.maxHealth) {
          player.health = player.maxHealth;
          updateHUD();
        }
      });
    }

})();
