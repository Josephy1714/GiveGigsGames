(function() {
    'use strict';

    // =========================================================================
    // 1. DATA STRUCTURES, CONFIGURATIONS & ENUMS
    // =========================================================================
    const GameData = window.GraveGainGameData || {};
    const Race = GameData.Race;
    const ClassType = GameData.ClassType;
    const DifficultyData = GameData.DifficultyData;
    const RaceData = GameData.RaceData;
    const ClassData = GameData.ClassData;
    const QuartersUpgrades = GameData.QuartersUpgrades;
    const BotanySeeds = GameData.BotanySeeds;
    const ArmoryUpgrades = GameData.ArmoryUpgrades;
    const RoguelikePerks = GameData.RoguelikePerks;

    // Pointer lock is optional (and commonly unavailable inside embedded game
    // players). Never let a rejected lock request break the rest of the game.
    function requestPointerLockSafely(element) {
        if (!element?.requestPointerLock || document.body.classList.contains('touch-enabled')) return;
        try {
            const request = element.requestPointerLock();
            if (request && typeof request.catch === 'function') request.catch(() => {});
        } catch (_) { /* Mouse-look simply remains unlocked. */ }
    }

    function exitPointerLockSafely() {
        if (!document.exitPointerLock || !document.pointerLockElement) return;
        try {
            const request = document.exitPointerLock();
            if (request && typeof request.catch === 'function') request.catch(() => {});
        } catch (_) { /* Already unlocked or unsupported by the host. */ }
    }

    // =========================================================================
    // 2. PROCEDURAL CANVAS TEXTURE GENERATOR
    // =========================================================================
    const ProceduralTextures = window.GraveGainProceduralTextures;

    // =========================================================================
    // 3. PROCEDURAL WEB AUDIO SYNTHESIZER
    // =========================================================================
    const SoundEngine = window.GraveGainSoundEngine;

    // =========================================================================
    // 4. FLOATING COMBAT TEXT & NOTIFICATIONS
    // =========================================================================
    const CombatTextManager = window.GraveGainCombatTextManager;

    // =========================================================================
    // 5. INPUT MANAGER & FULL MOBILE CONTROLS
    // =========================================================================
    const InputManager = window.GraveGainInputManager;

    // =========================================================================
    // 6. 3D FIRST-PERSON WEAPON BUILDER
    // =========================================================================
    const WeaponFactory = window.GraveGainWeaponFactory;

    // =========================================================================
    // 7. PROJECTILES & ENVIRONMENT PROPS
    // =========================================================================
    const Projectile = window.GraveGainProjectile;
    const DungeonProp = window.GraveGainDungeonProp;

    // =========================================================================
    // 8. ENTITIES: PLAYER, ENEMIES, LOOT
    // =========================================================================
    const PlayerEntity = window.GraveGainPlayerEntity;
    const EnemyEntity = window.GraveGainEnemyEntity;
    const LootItem = window.GraveGainLootItem;

    const ParticleSystem = window.GraveGainParticleSystem;

    // =========================================================================
    // 11. DUNGEON GENERATOR
    // =========================================================================
    const DungeonGenerator = window.GraveGainDungeonGenerator;

    // =========================================================================
    // 12. PHYSICS CONTROLLER
    // =========================================================================
    const PhysicsController = window.GraveGainPhysicsController;

    // =========================================================================
    // 13. CAMERA CONTROLLER
    // =========================================================================
    const CameraController = window.GraveGainCameraController;

    // =========================================================================
    // 14. SAVE SYSTEM
    // =========================================================================
    const SaveSystem = window.GraveGainSaveSystem;

    // =========================================================================
    // 15. MAIN GRAVEGAIN3D GAME ENGINE
    // =========================================================================
    class GraveGainGame {
        constructor() {
            this.canvas = document.getElementById('gameCanvas');
            this.container = document.getElementById('canvasContainer');

            this.renderer = new window.GraveGainBabylon.Renderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
            this.renderer.setSize(this.container.clientWidth || 1000, this.container.clientHeight || 600);
            this.renderer.toneMappingExposure = 1.12;
            this.performance = new window.GraveGainPerformanceManager(this.renderer);
            // Graphics preset (shared FourWeirdGraphics lib wins when present).
            // Shadows stay OFF until a high/ultra preset explicitly enables them.
            this.gfxPreset = GraveGainGame.resolveGraphicsPreset(
                (window.FourWeirdGraphics && (window.FourWeirdGraphics.preset || (typeof window.FourWeirdGraphics.getPreset === 'function' ? window.FourWeirdGraphics.getPreset() : null))) || null
            );
            this.renderer.shadowMap.enabled = !!this.gfxPreset.shadows;
            this.graphicsPoint = new THREE.Vector3();
            this.graphics = new window.GraveGainGraphicsBridge(
                document.getElementById('effectsCanvas'), this.container
            );

            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x04030a);
            this.scene.fog = new THREE.FogExp2(0x04030a, 0.0035);

            this.camera3d = new THREE.PerspectiveCamera(68, (this.container.clientWidth || 1000) / (this.container.clientHeight || 600), 2, 1200);

            // Concept-art lighting: cool slate fill + warm torch/lantern contrast.
            this.ambientLight = new THREE.AmbientLight(0x1a2430, 0.42);
            this.scene.add(this.ambientLight);
            // Cool overhead light picks out silhouettes and floor edges in dark rooms.
            this.hemiLight = new THREE.HemisphereLight(0x7aa0b8, 0x12181e, 0.48);
            this.scene.add(this.hemiLight);
            this.rimLight = new THREE.DirectionalLight(0x6a8aaa, 0.55);
            this.rimLight.position.set(120, 240, 80);
            this.scene.add(this.rimLight);

            // Player lantern with subtle warm dynamic aura
            this.playerLantern = new THREE.PointLight(0xffc078, 3.2, 230, 1.15);
            this.scene.add(this.playerLantern);

            // Tactical flashlight with smooth penumbra & specular reach
            this.flashlight = new THREE.SpotLight(0xffe8c8, 4.8, 380, Math.PI / 5.5, 0.7, 1.05);
            this.scene.add(this.flashlight);
            this.flashlightTarget = new THREE.Object3D();
            this.scene.add(this.flashlightTarget);
            this.flashlight.target = this.flashlightTarget;

            this.scene.add(this.camera3d);

            // Subsystems
            this.input = new InputManager();
            this.audio = new SoundEngine();
            this.cameraController = new CameraController();
            this.generator = new DungeonGenerator();
            this.physics = new PhysicsController();
            this.vfx = new ParticleSystem(this.scene);
            this.combatText = new CombatTextManager(document.getElementById('combatTextContainer'), this.camera3d);
            // Havok rigid bodies (debris/ragdolls). Async; inert until ready.
            this.havok = window.GraveGainHavok || null;
            try { if (this.havok && typeof this.havok.init === 'function') this.havok.init(); } catch (_) {}
            // Mobile haptics: touch-only rumble, never throws.
            try {
                this.buzz = (pattern) => {
                    try {
                        if (navigator.vibrate && document.body.classList.contains('touch-enabled')) {
                            navigator.vibrate(pattern);
                        }
                    } catch (_) {}
                };
            } catch (_) { this.buzz = () => {}; }
            this.hubController = window.GraveGainHubQuartersController ? new window.GraveGainHubQuartersController(this) : null;

            // Textures cache
            this.textures = {
                wall: ProceduralTextures.createStoneBrickTexture(),
                floor: ProceduralTextures.createFloorFlagstoneTexture(),
                ceiling: ProceduralTextures.createCeilingTexture()
            };

            // Persistent State
            this.gold = 0;
            this.killCredits = 0;
            this.uusd = 250;
            this.quartersLevel = 1;
            this.floorIndex = 1;
            this.difficulty = 'normal';
            this.kills = 0;
            this.armoryRanks = { health: 0, damage: 0, speed: 0, potions: 0, greed: 0 };

            this.botanyCrops = [
                { seedId: null, startTime: 0, growthTime: 0 },
                { seedId: null, startTime: 0, growthTime: 0 },
                { seedId: null, startTime: 0, growthTime: 0 },
                { seedId: null, startTime: 0, growthTime: 0 }
            ];

            // In-run Entities
            this.player = null;
            this.weaponGroup = null;
            this.weaponLoot = window.GraveGainWeaponLoot ? new window.GraveGainWeaponLoot.WeaponLootManager() : null;
            this.inventory = window.GraveGainInventory ? new window.GraveGainInventory.InventoryManager() : null;
            this.weaponSlots = [{ id: 'default', name: 'Class Default', rarityColor: '#94a3b8', dmgMult: 1, speedMult: 1, rangeMult: 1, critBonus: 0, lifesteal: 0 }, null, null];
            this.activeWeaponSlot = 0;

            window.addEventListener('keydown', (e) => {
                if (!this.player || this.player.isDead) return;
                if (e.code === 'KeyK' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) this.triggerLevelUp();
                else if (e.key === '1') this.switchWeaponSlot(0);
                else if (e.key === '2') this.switchWeaponSlot(1);
                else if (e.key === '3') this.switchWeaponSlot(2);
                else if (e.code === 'KeyZ' && !e.repeat) {
                    for (let offset = 1; offset < this.weaponSlots.length; offset++) {
                        const next = (this.activeWeaponSlot + offset) % this.weaponSlots.length;
                        if (!this.weaponSlots[next]) continue;
                        this.switchWeaponSlot(next);
                        break;
                    }
                } else if ((e.key === 'e' || e.key === 'E') && this.weaponLoot && this.weaponLoot.nearbyDrop) {
                    // Tap-E picks up weapons; holding E by a downed ally
                    // channels a revive instead, so don't eat the press.
                    let allyDownNearby = false;
                    try {
                        const al = window.SquadAllies && window.SquadAllies.allies[0];
                        allyDownNearby = !!(al && (al.downed || al.hp <= 0) &&
                            Math.hypot(al.x - this.player.x, al.y - this.player.y) < 75);
                    } catch (_) {}
                    if (!allyDownNearby) this.weaponLoot.pickupNearby(this);
                } else if (e.key === 'i' || e.key === 'I') {
                    this.inventory?.toggle();
                } else if (e.code === 'KeyH' && !e.repeat) {
                    this.inventory?.quickEatBest(this);
                } else if (e.key === 'v' || e.key === 'V') {
                    this.toggleAiSpectator();
                } else if (e.code === 'KeyM' && !e.repeat) {
                    if (window.GraveGainGame && typeof window.GraveGainGame.toggleDungeonMap === 'function') {
                        window.GraveGainGame.toggleDungeonMap();
                    }
                } else if ((e.code === 'ArrowUp' || e.code === 'ArrowDown') && !e.repeat) {
                    const gg = window.GraveGainGame;
                    if (gg && gg._storeNavActive && typeof gg._storeNavActive === 'function' && gg._storeNavActive()) {
                        const items = gg.killStoreItems();
                        gg._storeSel = ((typeof gg._storeSel === 'number' ? gg._storeSel : 0) + (e.code === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
                        gg.renderKillStore();
                        e.preventDefault();
                    }
                } else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
                    const gg = window.GraveGainGame;
                    if (gg && gg._storeNavActive && typeof gg._storeNavActive === 'function' && gg._storeNavActive()) {
                        gg.buyKillItem(typeof gg._storeSel === 'number' ? gg._storeSel : 0);
                        if (this.input && this.input.keys) this.input.keys['Space'] = false;
                        e.preventDefault();
                    }
                }
            });
            this.aiSpectator = false;
            this._injectSpectatorButton();
            this._injectUpgradeButton();
            this.enemies = [];
            this.props = [];
            this.loot = [];
            this.projectiles = [];
            this.mapMeshes = [];
            this.torches = [];
            this.dungeon = null;
            this.activeBoss = null;

            // Campaign / story-mission state. Null/neutral = endless mode.
            this.currentMission = null;
            this.selectedStoryMissionId = null;
            this.dungeonTheme = null;
            this._campaignDmgMult = 1;
            this._campaignReqAppliedFor = null;
            this._missionStartTime = 0;
            this._missionDeaths = 0;

            // Combat timers & animations
            this.swingTime = 0;
            this.comboStep = 0;
            this.comboResetTimer = 0;
            this.swingDuration = 0.26;
            this.swingCombo = 0;
            this.hitstop = 0;
            this.isPaused = false;
            this.lastFrameTime = performance.now();
            this.hordeTimer = 35.0;

            // Control Modes & Game Speed
            this.controlMode = 'realtime'; // 'realtime' | 'chrono' | 'turnbased'
            this.gameSpeed = 1.0;
            this.chronoScale = 1.0;
            this.turnCount = 1;
            this.isTurnProcessing = false;
            this.joyTurnDebounce = false;

            // Minimap setup
            this.minimapCanvas = document.getElementById('hudMinimap');
            this.minimapLabel = document.getElementById('hudMinimapLabel');
            this.minimapCtx = this.minimapCanvas ? this.minimapCanvas.getContext('2d') : null;

            this.setupUI();
            this.loadSave();
            this.setupWindowResize();
            // Shared-lib graphics wiring: `fourweird-graphics` event + preset.
            try {
                window.addEventListener('fourweird-graphics', (ev) => {
                    try { this.applyGraphicsPreset(ev && ev.detail ? ev.detail : null); } catch (_) {}
                });
            } catch (_) {}
            try { this.applyGraphicsPreset(this.gfxPreset, { initial: true }); } catch (_) {}
            this.startLoop();
        }

        // Preset table shared with the FourWeirdGraphics lib. Potato stays
        // fast: no shadows, tiny pixel ratio, few torch lights, no postFX.
        static GRAPHICS_PRESETS = null;

        static resolveGraphicsPreset(input) {
            const TABLE = {
                potato:   { name: 'potato',   particleMult: 0.35, pixelRatioMax: 0.75, lightCount: 2,  shadows: false, postFX: false },
                low:      { name: 'low',      particleMult: 0.6,  pixelRatioMax: 1.0,  lightCount: 4,  shadows: false, postFX: false },
                balanced: { name: 'balanced', particleMult: 1.0,  pixelRatioMax: 1.25, lightCount: 8,  shadows: false, postFX: true },
                medium:   { name: 'medium',   particleMult: 1.0,  pixelRatioMax: 1.25, lightCount: 8,  shadows: false, postFX: true },
                high:     { name: 'high',     particleMult: 1.5,  pixelRatioMax: 1.5,  lightCount: 12, shadows: true,  postFX: true },
                ultra:    { name: 'ultra',    particleMult: 2.0,  pixelRatioMax: 2.0,  lightCount: 16, shadows: true,  postFX: true }
            };
            let p = null;
            if (typeof input === 'string' && TABLE[input]) p = TABLE[input];
            else if (input && typeof input === 'object') {
                const key = typeof input.name === 'string' ? input.name.toLowerCase() : '';
                const base = TABLE[key] || TABLE.balanced;
                p = {
                    name: TABLE[key] ? key : (base.name || 'balanced'),
                    particleMult: isFinite(Number(input.particleMult)) ? Number(input.particleMult) : base.particleMult,
                    pixelRatioMax: isFinite(Number(input.pixelRatioMax || input.pixelRatio)) ? Number(input.pixelRatioMax || input.pixelRatio) : base.pixelRatioMax,
                    lightCount: isFinite(Number(input.lightCount)) ? Math.floor(Number(input.lightCount)) : base.lightCount,
                    shadows: typeof input.shadows === 'boolean' ? input.shadows : base.shadows,
                    postFX: typeof input.postFX === 'boolean' ? input.postFX : base.postFX
                };
            }
            return Object.assign({}, TABLE.balanced, p || TABLE.balanced);
        }

        // Apply a graphics preset to renderer / particles / lights / postFX.
        // Never renames element IDs; endless + campaign flows untouched.
        applyGraphicsPreset(input, opts = {}) {
            const preset = GraveGainGame.resolveGraphicsPreset(input || this.gfxPreset);
            this.gfxPreset = preset;
            try {
                if (this.vfx && typeof this.vfx.setParticleMult === 'function') {
                    this.vfx.setParticleMult(preset.particleMult);
                    if (typeof this.vfx.setBudget === 'function') {
                        this.vfx.setBudget(Math.floor(450 * preset.particleMult) + 250);
                    }
                }
            } catch (_) {}
            try {
                if (this.performance) {
                    this.performance.maxPixelRatio = preset.pixelRatioMax;
                    const pr = Math.min(window.devicePixelRatio || 1, preset.pixelRatioMax);
                    this.performance.pixelRatio = pr;
                    const w = this.container.clientWidth || 1000;
                    const h = this.container.clientHeight || 600;
                    if (this.canvas.style.width !== w + 'px' || this.canvas.style.height !== h + 'px') {
                        this.renderer.setSize(w, h);
                    }
                    if (this.renderer.getPixelRatio() !== pr) this.renderer.setPixelRatio(pr);
                }
            } catch (_) {}
            try {
                // Shadows ONLY on high/ultra; toggling at runtime is safe.
                this.renderer.shadowMap.enabled = !!preset.shadows;
                if (this.flashlight) this.flashlight.castShadow = !!preset.shadows;
            } catch (_) {}
            try {
                // Cap live torch PointLights to the preset budget (sprites stay).
                if (Array.isArray(this.torches) && this.torches.length) {
                    this.torches.forEach((t, i) => {
                        const lit = i < preset.lightCount;
                        if (t.light) t.light.visible = lit;
                    });
                }
                // PostFX toggle: worker overlay + film grain overlay.
                if (this.graphics && typeof this.graphics.setActive === 'function') {
                    this.graphics.setActive(preset.postFX && !document.hidden);
                }
                const grain = document.getElementById('aaaGrain');
                if (grain) grain.style.display = preset.postFX ? '' : 'none';
            } catch (_) {}
            return preset;
        }

        fitRendererToContainer() {
            try {
                const w = (this.container && this.container.clientWidth) || 1000;
                const h = (this.container && this.container.clientHeight) || 600;
                if (this.camera3d) {
                    this.camera3d.aspect = w / h;
                    if (typeof this.camera3d.updateProjectionMatrix === 'function') this.camera3d.updateProjectionMatrix();
                }
                if (this.renderer && typeof this.renderer.setSize === 'function') this.renderer.setSize(w, h);
                if (this.graphics && typeof this.graphics.resize === 'function') this.graphics.resize();
            } catch (_) { /* pre-init resize must not throw */ }
        }

        setupWindowResize() {
            const onResize = () => this.fitRendererToContainer();
            window.addEventListener('resize', onResize);
            document.addEventListener('fullscreenchange', onResize);
            document.addEventListener('visibilitychange', () => {
                this.graphics.setActive(this.gfxPreset.postFX && !document.hidden);
            });
        }

        loadSave() {
            const data = SaveSystem.load();
            if (data) {
                this.gold = data.gold || 0;
                this.uusd = data.uusd !== undefined ? data.uusd : 250;
                this.quartersLevel = data.quartersLevel || 1;
                if (data.armoryRanks) this.armoryRanks = data.armoryRanks;
                if (data.botanyCrops) this.botanyCrops = data.botanyCrops;
                if (DifficultyData[data.difficulty]) this.difficulty = data.difficulty;
            }
            const difficultySelect = document.getElementById('settingsDifficulty');
            if (difficultySelect) difficultySelect.value = this.difficulty;
            this.updateHubQuartersUI();
            this.renderArmory();
        }

        saveSave() {
            SaveSystem.save(this);
        }

        startLoop() {
            const frame = (t) => {
                const frameMs = t - this.lastFrameTime;
                const dt = Math.min(frameMs / 1000, 0.1);
                this.lastFrameTime = t;
                this.performance.sample(frameMs);

                if (!this.isPaused) {
                    this.update(dt);
                    if (window.GraveGainEnemyVoxels && typeof window.GraveGainEnemyVoxels.update === 'function') window.GraveGainEnemyVoxels.update(this.scene, dt);
                    this.render();
                }

                requestAnimationFrame(frame);
            };
            requestAnimationFrame(frame);
        }

        initRun(race, classType) {
            this.gigglesHelpUsed = false;
            this.player = new PlayerEntity(race, classType, this.armoryRanks);
            if (!this._gigglesHelpKeyBound) {
                this._gigglesHelpKeyBound = true;
            }
            this.floorIndex = 1;
            this.kills = 0;
            this.turnCount = 1;
            this.isTurnProcessing = false;
            this.chronoScale = 1.0;
            this._campaignDmgMult = 1;
            this._campaignReqAppliedFor = null;
            this._missionStartTime = 0;
            this._missionDeaths = 0;
            this.setControlMode(this.controlMode || 'realtime');

        // Size the renderer to the now-visible container (construction
        // measured a hidden menu, leaving a stale 1000x600 default).
        try { this.fitRendererToContainer(); } catch (_) {}

        // Mobile boots into AI spectator mode with the corner badge
        // (tap it to take control). Desktop starts manual as before.
        try {
            if (document.body.classList.contains('touch-enabled')) {
                this.aiSpectator = false;
                this.toggleAiSpectator(true);
            } else {
                this._syncAiBadge();
            }
            this._syncSpectatorButtonVisibility();
        } catch (_) {}

            // Attach 3D First-Person Weapon
            if (this.weaponGroup) {
                this.camera3d.remove(this.weaponGroup);
            }
            this.weaponSlots = [{ id: 'default', name: `${classType.toUpperCase()} Default`, rarityColor: '#94a3b8', dmgMult: 1, speedMult: 1, rangeMult: 1, critBonus: 0, lifesteal: 0 }, null, null];
            this.activeWeaponSlot = 0;
            this.inventory?.reset();
            this.weaponGroup = WeaponFactory.buildWeapon(classType);
            this.attachViewmodel(this.weaponGroup);
            this.updateWeaponSlotsHUD();

            this.audio.startAmbientMusic();

            // Clone the selected story mission BEFORE deploying the dungeon so
            // the run can start at mission depth with requisition buffs live.
            // A missing/unresolvable mission falls through to endless mode.
            let mission = null;
            if (this.selectedStoryMissionId && window.GraveGainStoryMissions) {
                try {
                    const def = window.GraveGainStoryEngine.getMission(this.selectedStoryMissionId);
                    if (def) mission = JSON.parse(JSON.stringify(def)); // Clone mission
                } catch (_) { mission = null; }
            }
            if (mission) {
                // Carry the campaign extra (requisition/briefing/boss/lore) on
                // the clone whether the boot layer attached it or not.
                try {
                    if (!mission._campaign && window.GraveGainCampaign &&
                        typeof window.GraveGainCampaign.getExtra === 'function') {
                        const extra = window.GraveGainCampaign.getExtra(mission.id);
                        if (extra) mission._campaign = extra;
                    }
                } catch (_) { /* extra lookup is optional */ }
                this.currentMission = mission;
                // Start at mission depth.
                try {
                    const depth = Math.floor(Number(mission.minFloor));
                    if (isFinite(depth) && depth >= 1) this.floorIndex = depth;
                } catch (_) { /* keep floor 1 */ }
                // Remember the mission theme on the instance for FX/renderers.
                try {
                    this.dungeonTheme = mission.dungeonTheme ||
                        (mission._campaign && mission._campaign.dungeonTheme) || null;
                } catch (_) { this.dungeonTheme = mission.dungeonTheme || null; }
                this._missionStartTime = Date.now();
                this._missionDeaths = 0;
            } else {
                // Endless mode: no mission state may leak in from a past run.
                this.currentMission = null;
                this.dungeonTheme = null;
            }

            this.buildDungeonLayer();

            if (this.currentMission) {
                const m = this.currentMission;
                const extra = (m._campaign && typeof m._campaign === 'object') ? m._campaign : {};
                // Requisition: bonus HP (cap +300) + damage multiplier.
                try {
                    const req = (extra && extra.requisition) || {};
                    let bonusHp = Math.floor(Number(req.bonusHp)) || 0;
                    if (bonusHp > 300) bonusHp = 300;
                    if (bonusHp < 0) bonusHp = 0;
                    let dmgMult = Number(req.dmgMult);
                    if (!isFinite(dmgMult) || dmgMult <= 0) dmgMult = 1;
                    this._campaignDmgMult = dmgMult;
                    this._campaignReqAppliedFor = m.id;
                    if (bonusHp > 0 && this.player) {
                        this.player.maxHp = (Number(this.player.maxHp) || 0) + bonusHp;
                        this.player.hp = (Number(this.player.hp) || 0) + bonusHp;
                    }
                } catch (_) { /* buffs are garnish */ }
                // Intro titlecard override when the campaign pack provides one.
                try {
                    const titlecard = extra.introTitlecard || m.introTitlecard;
                    if (titlecard) this.combatText.showBanner(String(titlecard));
                    else this.combatText.showBanner(`STORY: ${m.title}`);
                } catch (_) { /* ignore */ }
                // Briefing in the HUD notification (queued after the title).
                try {
                    const briefing = extra.briefing || m.briefing;
                    if (briefing) {
                        setTimeout(() => {
                            try { this.combatText.showBanner(String(briefing), 4500); } catch (_) {}
                        }, 2600);
                    }
                } catch (_) { /* ignore */ }
                try {
                    const goal = (m.objectives && m.objectives[0]) ? m.objectives[0].desc : '';
                    this.playDialogueSequence(m.dialogueBefore, () => {
                        try { this.audio.speak(`Mission Goal: ${goal}`); } catch (_) {}
                    });
                } catch (_) { /* ignore */ }
            } else {
                this.currentMission = null;
                this.combatText.showBanner(`LAYER 1 - DEPLOYED`);
            }
            this.audio.playSfx('spell', 1.0);
        }

        clearDungeon() {
            window.LevelDecor.clearFloor(this.scene, this.mapMeshes);
            this.mapMeshes = [];
            this.exitPortal = null;
            this.exitStairs = null;
            this.stairsSeal = null;
            this.lockedExitMarker = null;

            this.animatedRoomProps = [];
            this.torches.forEach(t => {
                if (t.light) this.scene.remove(t.light);
                if (t.sprite) this.scene.remove(t.sprite);
            });
            this.torches = [];

            this.enemies.forEach(e => e.destroy());
            if (window.SquadAllies && typeof window.SquadAllies.clear === 'function') {
                window.SquadAllies.clear(this.scene);
            }
            if (window.GraveGainEnemyVoxels && typeof window.GraveGainEnemyVoxels.clear === 'function') window.GraveGainEnemyVoxels.clear(this.scene);
            this.enemies = [];

            this.props.forEach(p => p.destroy());
            this.props = [];

            this.loot.forEach(l => l.destroy());
            this.loot = [];

            this.projectiles.forEach(p => { this.scene.remove(p.mesh); p.dispose(); });
            this.projectiles = [];

            this.vfx.clear();
            this.activeBoss = null;
            if (this.navBeacon) {
                try { this.scene.remove(this.navBeacon); } catch (_) {}
                this.navBeacon.visible = false;
            }
            this.navPath = [];
            this.navTarget = null;

            const bossBar = document.getElementById('bossBarContainer');
            if (bossBar) bossBar.classList.add('hidden');
        }

        buildDungeonLayer() {
            this.clearDungeon();
            // Stale weapon drops must not carry across floors/runs.
            try { if (this.weaponLoot) this.weaponLoot.clear(this.scene); } catch (_) {}
            // Fresh Havok world per floor: clear bodies, lay terrace slabs.
            try {
                if (window.GraveGainHavok && typeof window.GraveGainHavok.clear === 'function') {
                    window.GraveGainHavok.clear();
                }
            } catch (_) {}
            // Turn-based camera eases toward the player; snap it on floor
            // rebuilds so it never flies across the whole new map.
            this._snapCamera = true;
            // Theme hook: resolve the active story mission's dungeonTheme
            // (shared missions carry it; currentMission is set after the
            // first build, so read the selected id first). generate() falls
            // back to stone_crypt when no theme resolves (backward compat).
            var missionTheme = null;
            this.dungeonBossType = null;
            try {
                var mid = this.selectedStoryMissionId || (this.currentMission && this.currentMission.id);
                if (mid && window.GraveGainStoryEngine) {
                    var m = window.GraveGainStoryEngine.getMission(mid);
                    if (m) { missionTheme = m.dungeonTheme || null; this.dungeonBossType = m.bossType || null; }
                } else if (this.currentMission && this.currentMission.dungeonTheme) {
                    missionTheme = this.currentMission.dungeonTheme;
                    this.dungeonBossType = this.currentMission.bossType || null;
                }
            } catch (_) { /* offline/file:// without shared missions: classic crypt */ }
            this.dungeon = this.generator.generate(this.floorIndex, missionTheme);
            this.dungeonTheme = this.dungeon.theme;
            this.currentBiome = this.dungeon.theme;
            this.currentBiomeLabel = (DungeonGenerator.getThemeConfig ? DungeonGenerator.getThemeConfig(this.currentBiome).label : this.currentBiome);
            // Havok terrace slabs for this floor's heights.
            try {
                if (window.GraveGainHavok && typeof window.GraveGainHavok.buildLevel === 'function') {
                    window.GraveGainHavok.buildLevel(this.dungeon);
                }
            } catch (_) {}
            // Objective navigator: fog-of-war + BFS route to nearest enemy/exit.
            this.dungeon.visited = new Uint8Array(this.dungeon.gridSize * this.dungeon.gridSize);
            this.navPath = [];
            this.navTarget = null;
            this.navTimer = 0;
            this.autoNav = !!this.autoNav;
            if (this.navBeacon) {
                try { this.scene.remove(this.navBeacon); } catch (_) {}
                try { this.navBeacon.geometry.dispose(); } catch (_) {}
            }
            this.navBeacon = new THREE.Mesh(
                new THREE.ConeGeometry(6, 18, 4),
                new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, depthWrite: false })
            );
            this.navBeacon.rotation.x = Math.PI;
            this.navBeacon.visible = false;
            this.scene.add(this.navBeacon);
            // Atmosphere hook: fog + background + ambient follow the theme.
            try {
                var atm = this.dungeon.atmosphere;
                if (atm) {
                    if (this.scene.fog) { this.scene.fog.color.setHex(atm.fogColor); this.scene.fog.density = atm.fogDensity; }
                    this.scene.background = new THREE.Color(atm.fogColor);
                    if (this.ambientLight) this.ambientLight.color.setHex(atm.ambientColor);
                    if (this.rimLight && atm.accentColor !== undefined) {
                        try {
                            this.rimLight.color.setHex(0x6a8aaa).lerp(new THREE.Color(atm.accentColor), 0.35);
                        } catch (_) {}
                    }
                }
            } catch (_) {}

            // Spawn player in spawn room, facing the exit (or the most
            // open direction) so the first frame never stares at a wall.
            this.player.x = this.dungeon.spawnRoom.cx * 48 + 24;
            this.player.y = this.dungeon.spawnRoom.cy * 48 + 24;
            this.player.vx = 0;
            this.player.vy = 0;
            try {
                const PC = window.GraveGainPhysicsController;
                this.player.gy = (PC && PC.supportHeightAt)
                    ? PC.supportHeightAt(this.dungeon, this.player.x, this.player.y, this.player.radius)
                    : ((PC && PC.groundHeightAt) ? PC.groundHeightAt(this.dungeon, this.player.x, this.player.y) : 0);
                this.player.yElevation = this.player.gy || 0;
                this.player.grounded = true;
                this.player.platVy = 0;
                let fx = 0, fz = -1;
                if (PC && PC.stepReachable) {
                    let best = -1, ba = 0;
                    for (let k = 0; k < 8; k++) {
                        const a = k * Math.PI / 4;
                        let n = 0;
                        for (let s = 1; s <= 4; s++) {
                            if (PC.stepReachable(this.dungeon, this.player.x, this.player.y, this.player.x + Math.cos(a) * 48 * s, this.player.y + Math.sin(a) * 48 * s)) n = s;
                            else break;
                        }
                        if (n > best) { best = n; ba = a; }
                    }
                    fx = Math.cos(ba); fz = Math.sin(ba);
                }
                // Prefer facing the exit when the way there is walkable.
                try {
                    const exitRoom = (this.dungeon.rooms || []).find(r => r.type === 'safespace' || r.type === 'boss');
                    if (exitRoom && this.physics && this.player.radius) {
                        const dx = exitRoom.cx * 48 + 24 - this.player.x;
                        const dy = exitRoom.cy * 48 + 24 - this.player.y;
                        const dl = Math.hypot(dx, dy);
                        if (dl > 1) {
                            let clear = true;
                            for (let s = 1; s <= 3 && clear; s++) {
                                const cx = this.player.x + dx / dl * 48 * s;
                                const cy = this.player.y + dy / dl * 48 * s;
                                if (this.physics.isColliding(cx, cy, this.player.radius, this.dungeon)) clear = false;
                            }
                            if (clear) { fx = dx / dl; fz = dy / dl; }
                        }
                    }
                } catch (_) {}
                const fl = Math.hypot(fx, fz) || 1;
                this.player.yaw = Math.atan2(-fx / fl, -fz / fl);
            } catch (_) {}

            const stepH = (this.dungeon && this.dungeon.stepH) || 24;
            const defaultCeil = (this.dungeon && this.dungeon.defaultCeiling) || 144;
            const gs = this.dungeon.gridSize;
            const biomes = (this.dungeon.biomes && this.dungeon.biomes.length)
                ? this.dungeon.biomes
                : [this.dungeon.theme || 'stone_crypt'];
            const biomeCount = biomes.length;
            const biomeMap = this.dungeon.biomeMap;
            const tileBiomeIdx = (x, y) => {
                if (!biomeMap || x < 0 || y < 0 || x >= gs || y >= gs) return 0;
                return Math.min(biomeCount - 1, biomeMap[y * gs + x] || 0);
            };
            const tileH = (x, y) => {
                if (x < 0 || y < 0 || x >= gs || y >= gs) return 0;
                return (this.dungeon.heights ? (this.dungeon.heights[y * gs + x] || 0) : 0) * stepH;
            };
            const tileCeil = (x, y) => {
                if (x < 0 || y < 0 || x >= gs || y >= gs) return defaultCeil;
                if (this.dungeon.ceilings) {
                    const c = this.dungeon.ceilings[y * gs + x];
                    if (c > 0) return c;
                }
                return tileH(x, y) + defaultCeil;
            };
            const wallBaseAt = (x, y) => {
                // Walls span from lowest adjacent open floor (-8) to highest adjacent open ceiling (+8)
                // across all 8 neighbors so diagonal corners and tall vaulted rooms seal cleanly.
                let lo = Infinity, hiCeil = -Infinity;
                const nb = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
                for (const [dx, dy] of nb) {
                    const nx = x + dx, ny = y + dy;
                    if (nx < 0 || ny < 0 || nx >= gs || ny >= gs) continue;
                    if (this.dungeon.grid[nx][ny] === 1) continue;
                    const h = tileH(nx, ny);
                    const c = tileCeil(nx, ny);
                    if (h < lo) lo = h;
                    if (c > hiCeil) hiCeil = c;
                }
                if (lo === Infinity) return null;
                return { base: lo - 8, top: Math.max(lo + defaultCeil, hiCeil) + 8 };
            };

            const wallGeo = new THREE.BoxGeometry(48, 1, 48);
            // Thick flagstone slabs so terraced courtyards read solid.
            const FLOOR_THICK = 6;
            const floorGeo = new THREE.BoxGeometry(48, FLOOR_THICK, 48);
            const overlayGeo = new THREE.PlaneGeometry(48, 48);
            const ceilGeo = new THREE.PlaneGeometry(48, 48);
            const riserGeo = new THREE.BoxGeometry(48, 1, 5);

            const waterMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.75, roughness: 0.1 });
            const poisonMat = new THREE.MeshStandardMaterial({ color: 0x15803d, transparent: true, opacity: 0.7, roughness: 0.2 });
            this.animWaterMats = [
                { mat: waterMat, base: 0.75, amp: 0.08, speed: 2.2, phase: 0 },
                { mat: poisonMat, base: 0.7, amp: 0.12, speed: 1.1, phase: 2.1 }
            ];

            const biomeMats = biomes.map((bName) => {
                const tex = (ProceduralTextures.texturesForBiome)
                    ? ProceduralTextures.texturesForBiome(bName, this.textures)
                    : { wall: this.textures.wall, floor: this.textures.floor, ceiling: this.textures.ceiling, tint: ProceduralTextures.themeTint?.(bName) };
                const wallMat = new THREE.MeshStandardMaterial({ map: tex.wall, roughness: 0.88, metalness: 0.05 });
                const floorMat = new THREE.MeshStandardMaterial({ map: tex.floor, roughness: 0.92, metalness: 0.04 });
                const ceilMat = new THREE.MeshStandardMaterial({ map: tex.ceiling, roughness: 0.95, metalness: 0.03 });
                if (tex.tint) {
                    wallMat.color.setHex(tex.tint.wall);
                    floorMat.color.setHex(tex.tint.floor);
                }
                return { wallMat, floorMat, ceilMat };
            });

            // Count per-biome instances + exposed walls + soffits + hazards
            const wallCounts = Array(biomeCount).fill(0);
            const openCounts = Array(biomeCount).fill(0);
            const soffitCounts = Array(biomeCount).fill(0);
            const wallSpans = new Array(gs * gs);
            let totalOpen = 0, waterCount = 0, poisonCount = 0;
            const hazardCodes = {};
            const dirs4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            for (let x = 0; x < gs; x++) {
                for (let y = 0; y < gs; y++) {
                    const tile = this.dungeon.grid[x][y];
                    const bi = tileBiomeIdx(x, y);
                    if (tile === 1) {
                        const span = wallBaseAt(x, y);
                        if (span) {
                            wallSpans[y * gs + x] = span;
                            wallCounts[bi]++;
                        }
                    } else {
                        totalOpen++;
                        openCounts[bi]++;
                        const myCeil = tileCeil(x, y);
                        for (let d = 0; d < 4; d++) {
                            const nx = x + dirs4[d][0], ny = y + dirs4[d][1];
                            if (nx < 0 || ny < 0 || nx >= gs || ny >= gs) continue;
                            if (this.dungeon.grid[nx][ny] !== 1 && tileCeil(nx, ny) > myCeil) {
                                soffitCounts[bi]++;
                            }
                        }
                        if (tile === 2) waterCount++;
                        else if (tile === 3) poisonCount++;
                        else if (tile >= 4) hazardCodes[tile] = (hazardCodes[tile] || 0) + 1;
                    }
                }
            }

            const wallInsts = wallCounts.map((cnt, bi) => {
                if (cnt <= 0) return null;
                const inst = new THREE.InstancedMesh(wallGeo, biomeMats[bi].wallMat, cnt);
                inst.frustumCulled = false;
                return inst;
            });
            const floorInsts = openCounts.map((cnt, bi) => {
                if (cnt <= 0) return null;
                const inst = new THREE.InstancedMesh(floorGeo, biomeMats[bi].floorMat, cnt);
                inst.frustumCulled = false;
                return inst;
            });
            const ceilInsts = openCounts.map((cnt, bi) => {
                if (cnt <= 0) return null;
                const inst = new THREE.InstancedMesh(ceilGeo, biomeMats[bi].ceilMat, cnt);
                inst.frustumCulled = false;
                return inst;
            });
            const soffitInsts = soffitCounts.map((cnt, bi) => {
                if (cnt <= 0) return null;
                const inst = new THREE.InstancedMesh(riserGeo, biomeMats[bi].wallMat, cnt);
                inst.frustumCulled = false;
                return inst;
            });

            const riserMat = new THREE.MeshStandardMaterial({
                map: this.textures.wall, color: 0x3a4550, roughness: 0.92, metalness: 0.05
            });
            const riserInst = totalOpen > 0 ? new THREE.InstancedMesh(riserGeo, riserMat, totalOpen * 4) : null;
            if (riserInst) {
                riserInst.frustumCulled = false;
                riserInst.count = 0;
                this.scene.add(riserInst);
                this.mapMeshes.push(riserInst);
            }
            const totalWallFaces = wallCounts.reduce((a, b) => a + b, 0);
            const baseGeo = new THREE.BoxGeometry(48, 7, 2);
            const baseMat = new THREE.MeshStandardMaterial({ color: 0x3a332c, metalness: 0.35, roughness: 0.6 });
            const baseInst = totalWallFaces > 0 ? new THREE.InstancedMesh(baseGeo, baseMat, totalWallFaces * 4) : null;
            if (baseInst) {
                baseInst.frustumCulled = false;
                baseInst.count = 0;
                this.scene.add(baseInst);
                this.mapMeshes.push(baseInst);
            }
            const waterInst = waterCount > 0 ? new THREE.InstancedMesh(overlayGeo, waterMat, waterCount) : null;
            const poisonInst = poisonCount > 0 ? new THREE.InstancedMesh(overlayGeo, poisonMat, poisonCount) : null;
            const hazardLegend = this.dungeon.hazardLegend || {};
            const hazardInsts = [];
            this.animOverlayMats = [];
            Object.keys(hazardCodes).forEach((codeStr) => {
                const code = parseInt(codeStr, 10);
                const entry = hazardLegend[code] || { color: 0xffffff };
                const hMat = new THREE.MeshStandardMaterial({
                    color: entry.color, roughness: 0.4,
                    emissive: entry.emissive ? entry.color : 0x000000,
                    emissiveIntensity: entry.emissive ? 0.7 : 0,
                    transparent: true, opacity: 0.85
                });
                if (entry.emissive) {
                    this.animOverlayMats.push({ mat: hMat, base: 0.7, amp: 0.3, speed: 1.4 + Math.random() * 0.9, phase: Math.random() * 6.28 });
                }
                const inst = new THREE.InstancedMesh(overlayGeo, hMat, hazardCodes[code]);
                inst.frustumCulled = false;
                hazardInsts.push({ code, inst, i: 0 });
            });
            [waterInst, poisonInst].forEach(inst => {
                if (inst) inst.frustumCulled = false;
            });

            const dummy = new THREE.Object3D();
            const wi = Array(biomeCount).fill(0);
            const oi = Array(biomeCount).fill(0);
            const si = Array(biomeCount).fill(0);
            let wai = 0, poi = 0, rii = 0, bii = 0;
            const riserDirs = [[1, 0, Math.PI / 2], [-1, 0, Math.PI / 2], [0, 1, 0], [0, -1, 0]];
            for (let x = 0; x < gs; x++) {
                for (let y = 0; y < gs; y++) {
                    const tile = this.dungeon.grid[x][y];
                    const bi = tileBiomeIdx(x, y);
                    const tx = x * 48 + 24;
                    const ty = y * 48 + 24;
                    const gh = tileH(x, y);

                    if (tile === 1) {
                        const span = wallSpans[y * gs + x];
                        if (!span || !wallInsts[bi]) continue;
                        const spanH = Math.max(1, span.top - span.base);
                        dummy.position.set(tx, span.base + spanH / 2, ty);
                        dummy.scale.set(1, spanH, 1);
                        dummy.rotation.set(0, 0, 0);
                        dummy.updateMatrix();
                        dummy.scale.set(1, 1, 1);
                        wallInsts[bi].setMatrixAt(wi[bi]++, dummy.matrix);
                        if (baseInst) {
                            const bDirs = [[1, 0, Math.PI / 2], [-1, 0, Math.PI / 2], [0, 1, 0], [0, -1, 0]];
                            for (let bd = 0; bd < 4 && bii < totalWallFaces * 4; bd++) {
                                const nx = x + bDirs[bd][0];
                                const ny = y + bDirs[bd][1];
                                if (nx < 0 || ny < 0 || nx >= gs || ny >= gs) continue;
                                if (this.dungeon.grid[nx][ny] === 1) continue;
                                dummy.position.set(tx + bDirs[bd][0] * 23, tileH(nx, ny) + 3.5, ty + bDirs[bd][1] * 23);
                                dummy.rotation.set(0, bDirs[bd][2], 0);
                                dummy.scale.set(1, 1, 1);
                                dummy.updateMatrix();
                                baseInst.setMatrixAt(bii++, dummy.matrix);
                            }
                        }
                    } else {
                        // Floor slab: top face sits on terrace height.
                        dummy.position.set(tx, gh - FLOOR_THICK / 2, ty);
                        dummy.rotation.set(0, 0, 0);
                        dummy.scale.set(1, 1, 1);
                        dummy.updateMatrix();
                        if (floorInsts[bi]) floorInsts[bi].setMatrixAt(oi[bi], dummy.matrix);

                        // Per-tile tall/varied Ceiling
                        const ch = tileCeil(x, y);
                        dummy.position.set(tx, ch, ty);
                        dummy.rotation.set(Math.PI / 2, 0, 0);
                        dummy.scale.set(1, 1, 1);
                        dummy.updateMatrix();
                        if (ceilInsts[bi]) ceilInsts[bi].setMatrixAt(oi[bi], dummy.matrix);
                        oi[bi]++;

                        // Stair risers on EVERY upward height change + soffit bulkheads on ceiling jumps
                        for (let rd = 0; rd < 4; rd++) {
                            const nx = x + riserDirs[rd][0];
                            const ny = y + riserDirs[rd][1];
                            if (nx < 0 || ny < 0 || nx >= gs || ny >= gs) continue;
                            if (this.dungeon.grid[nx][ny] === 1) continue;
                            const nh = tileH(nx, ny);
                            if (riserInst && nh > gh && rii < totalOpen * 4) {
                                const dh = nh - gh;
                                dummy.position.set(tx + riserDirs[rd][0] * 22.5, gh + dh / 2, ty + riserDirs[rd][1] * 22.5);
                                dummy.rotation.set(0, riserDirs[rd][2], 0);
                                dummy.scale.set(1, dh + 2, 1);
                                dummy.updateMatrix();
                                dummy.scale.set(1, 1, 1);
                                riserInst.setMatrixAt(rii++, dummy.matrix);
                            }
                            const nCeil = tileCeil(nx, ny);
                            if (soffitInsts[bi] && nCeil > ch && si[bi] < soffitCounts[bi]) {
                                const dCeil = nCeil - ch;
                                dummy.position.set(tx + riserDirs[rd][0] * 22.5, ch + dCeil / 2, ty + riserDirs[rd][1] * 22.5);
                                dummy.rotation.set(0, riserDirs[rd][2], 0);
                                dummy.scale.set(1, dCeil + 2, 1);
                                dummy.updateMatrix();
                                dummy.scale.set(1, 1, 1);
                                soffitInsts[bi].setMatrixAt(si[bi]++, dummy.matrix);
                            }
                        }

                        if (tile === 2 && waterInst) {
                            dummy.position.set(tx, gh + 0.4, ty);
                            dummy.rotation.set(-Math.PI / 2, 0, 0);
                            dummy.scale.set(1, 1, 1);
                            dummy.updateMatrix();
                            waterInst.setMatrixAt(wai++, dummy.matrix);
                        } else if (tile === 3 && poisonInst) {
                            dummy.position.set(tx, gh + 0.4, ty);
                            dummy.rotation.set(-Math.PI / 2, 0, 0);
                            dummy.scale.set(1, 1, 1);
                            dummy.updateMatrix();
                            poisonInst.setMatrixAt(poi++, dummy.matrix);
                        } else if (tile >= 4) {
                            for (let hi = 0; hi < hazardInsts.length; hi++) {
                                if (hazardInsts[hi].code === tile) {
                                    dummy.position.set(tx, gh + 0.4, ty);
                                    dummy.rotation.set(-Math.PI / 2, 0, 0);
                                    dummy.scale.set(1, 1, 1);
                                    dummy.updateMatrix();
                                    hazardInsts[hi].inst.setMatrixAt(hazardInsts[hi].i++, dummy.matrix);
                                    break;
                                }
                            }
                        }
                    }
                }
            }
            if (riserInst) {
                riserInst.count = rii;
                riserInst.userData.babylonStaticTiles = true;
                riserInst.instanceMatrix.needsUpdate = true;
            }
            if (baseInst) {
                baseInst.count = bii;
                baseInst.userData.babylonStaticTiles = true;
                baseInst.instanceMatrix.needsUpdate = true;
                this.scene.add(baseInst);
                this.mapMeshes.push(baseInst);
            }
            const addInst = (inst) => {
                if (!inst) return;
                inst.userData.babylonStaticTiles = !inst.material.transparent;
                inst.instanceMatrix.needsUpdate = true;
                this.scene.add(inst);
                this.mapMeshes.push(inst);
            };
            wallInsts.forEach(addInst);
            floorInsts.forEach(addInst);
            ceilInsts.forEach(addInst);
            soffitInsts.forEach(addInst);
            [waterInst, poisonInst].forEach(addInst);
            hazardInsts.forEach(h => {
                h.inst.instanceMatrix.needsUpdate = true;
                this.scene.add(h.inst);
                this.mapMeshes.push(h.inst);
            });

            // Ground-plane grid + ceiling vignette (skipped on potato).
            try {
                const presetName = (this.gfxPreset && this.gfxPreset.name) || 'balanced';
                if (presetName !== 'potato' && presetName !== 'low') {
                    biomeMats.forEach(bm => { try { bm.ceilMat.color.setHex(0x242833); } catch (_) {} });
                }
            } catch (_) { /* garnish only */ }

            // Ruined temple / bioluminescent crypt decor (pillars, totems, statues,
            // charge plants, urns, floor sigils & accent lights).
            try {
                if (window.LevelDecor && typeof window.LevelDecor.build === 'function') {
                    window.LevelDecor.build({
                        scene: this.scene,
                        dungeon: this.dungeon,
                        mapMeshes: this.mapMeshes,
                        gfxPreset: this.gfxPreset,
                        lightBudget: Math.max(4, Math.floor(((this.gfxPreset && this.gfxPreset.lightCount) || 8) * 0.7))
                    });
                }
                // Use the shared GraveGain prop models in each generated floor.
                // Keep them near room edges so the central routes remain clear.
                const modelCatalog = Array.isArray(window.GGG_MODEL_CATALOG) ? window.GGG_MODEL_CATALOG : [];
                const propModels = modelCatalog.filter((entry) => entry && typeof entry.build === 'function' &&
                    entry.id !== 'gg-prop-safespace-portal' &&
                    ['prop', 'props'].includes(String(entry.category || '').toLowerCase()));
                const propRooms = (this.dungeon.rooms || []).filter((room) => room && room.type !== 'spawn' && room.type !== 'boss');
                if (propModels.length && propRooms.length) {
                    propRooms.forEach((room, index) => {
                        const roomBiome = room.biome || this.dungeon.theme;
                        const entry = window.LevelDecor?.roomProp(propModels, room, roomBiome, index)
                            || propModels[index % propModels.length];
                        try {
                            const model = entry.build(THREE);
                            if (!model) return;
                            const tx = Math.min(this.dungeon.gridSize - 1, room.x + 2 + (index % 2));
                            const ty = Math.min(this.dungeon.gridSize - 1, room.y + 2 + (Math.floor(index / 2) % 2));
                            if (this.dungeon.grid[tx]?.[ty] === 1) return;
                            model.position.set(tx * 48 + 24, 0, ty * 48 + 24);
                            model.scale.setScalar(10);
                            this.scene.add(model);
                            this.mapMeshes.push(model);
                            if (typeof model.userData.animate === 'function') {
                                const animations = model.userData.animations || [];
                                const animation = animations.find(name => name === 'closed' || name === 'sealed') || animations[0];
                                this.animatedRoomProps.push({ model, animation });
                            }
                        } catch (_) { /* individual catalog props are optional */ }
                    });
                }
                // Lift decor onto terraced floors (post-pass: shift every decor
                // mesh added above by its tile height so rooms, stairs and
                // corridor arches all sit on the ground, not in it).
                {
                    const gridSize = this.dungeon.gridSize;
                    const step = this.dungeon.stepH || 24;
                    const heights = this.dungeon.heights;
                    for (const m of this.mapMeshes) {
                        try {
                            if (!m || !m.position || m.userData.lifted) continue;
                            // Tile layers already bake height into every instance.
                            if (m.isInstancedMesh || m.isGridHelper || m.isLineSegments) continue;
                            const tx = Math.floor(m.position.x / 48), ty = Math.floor(m.position.z / 48);
                            let h = 0;
                            if (heights && tx >= 0 && ty >= 0 && tx < gridSize && ty < gridSize) {
                                h = (heights[ty * gridSize + tx] || 0) * step;
                            }
                            if (h) { m.position.y += h; m.userData.lifted = true; }
                        } catch (_) {}
                    }
                }
            } catch (_) { /* decor is optional */ }

            // Spawn 3 AI squadmates (Sir Gareth, Lyra, Watcher Vance)
            try {
                if (window.SquadAllies && typeof window.SquadAllies.init === 'function') {
                    window.SquadAllies.init(this.scene, this.player, this.mapMeshes);
                }
                if (window.FPCombatFeel && typeof window.FPCombatFeel.init === 'function' && this.camera3d) {
                    window.FPCombatFeel.init(this.camera3d);
                }
                if (window.DevDocMechanics && typeof window.DevDocMechanics.init === 'function' && this.camera3d) {
                    window.DevDocMechanics.init(this.camera3d);
                }
            } catch (_) { /* optional */ }

            // Spawn Torches, Props & Enemies in rooms
            // Campaign curve is folded in here (endless = x1, untouched).
            // Soft cap: past depth 30 the curve plateaus so endless stays hard but finite.
            const timeScale = (window.DevDocMechanics && typeof window.DevDocMechanics.getDifficultyScale === 'function')
                ? window.DevDocMechanics.getDifficultyScale()
                : 1.0;
            const diffScale = (1.0 + (Math.min(this.floorIndex, 30) * 0.18)) * this.getMissionScaleMult() * timeScale;
            const difficulty = DifficultyData[this.difficulty] || DifficultyData.normal;

            this.dungeon.rooms.forEach((room, roomIdx) => {
                // Spawn torch on room wall. PointLights are capped by the
                // graphics preset (lightCount); every room still gets its
                // flame sprite so potato keeps the look without the cost.
                const torchX = room.cx * 48 + 24;
                const torchZ = room.y * 48 + 4;
                const torchY = 36 + (room.level || 0) * stepH;
                // Per-room biome torchlight: each biome wing gets its own fire.
                const roomBiome = room.biome || this.dungeon.theme;
                const torchPalette = {
                    metallic_ship: 0xbcd7ff, elven_grove: 0xd9f99d, dwarven_vault: 0xffb84d,
                    orc_wastes: 0xff5a2b, toxic_catacombs: 0x9dff57, stone_crypt: 0xffa050,
                    citadel_darkness: 0xd4a574, sunken_chapel: 0x5eead4
                };
                const torchColor = torchPalette[roomBiome] || 0xff9922;
                const lightBudget = (this.gfxPreset && this.gfxPreset.lightCount) || 8;
                let torchLight = null;
                if (roomIdx < lightBudget) {
                    torchLight = new THREE.PointLight(torchColor, 1.8, 120, 1.6);
                    torchLight.position.set(torchX, torchY, torchZ + 12);
                    this.scene.add(torchLight);
                }

                const torchSprite = ProceduralTextures.createTorchFlameSprite();
                torchSprite.position.set(torchX, torchY, torchZ + 12);
                this.scene.add(torchSprite);

                // Warm pool of light on the floor beneath each torch.
                try {
                    const poolGeo = new THREE.CircleGeometry(26, 20);
                    const poolMat = new THREE.MeshBasicMaterial({
                        color: torchColor, transparent: true, opacity: 0.16,
                        blending: THREE.AdditiveBlending, depthWrite: false
                    });
                    const pool = new THREE.Mesh(poolGeo, poolMat);
                    pool.rotation.x = -Math.PI / 2;
                    const gy = (typeof window.GraveGainPhysicsController !== 'undefined' && window.GraveGainPhysicsController.groundHeightAt)
                        ? window.GraveGainPhysicsController.groundHeightAt(this.dungeon, torchX, torchZ + 12) : ((room.level || 0) * stepH);
                    pool.position.set(torchX, gy + 0.5, torchZ + 12);
                    this.scene.add(pool);
                    this.mapMeshes.push(pool);
                } catch (_) { /* pools are garnish */ }

                this.torches.push({ light: torchLight, sprite: torchSprite, baseIntensity: 1.8, seed: Math.random() * 10 });

                if (room.type === 'spawn') return;

                if (room.type === 'boss') {
                    // Mission boss override: shared-mission bossType plus the
                    // campaign pack's bossHpMult / bossDisplay. The AAA boss FX
                    // (aaa/40-fx-boss.js) exposes no public API - it polls
                    // game.activeBoss on tick - so setting the boss plus the
                    // boss bar here IS the integration; its letterbox intro,
                    // name slam and slow-mo slay fire automatically.
                    let bossName = 'ANCIENT BONE GOLIATH';
                    let bossBanner = null;
                    let bossHpMult = 1;
                    try {
                        const m = this.currentMission || null;
                        let extra = (m && m._campaign && typeof m._campaign === 'object') ? m._campaign : null;
                        if (!extra && m && window.GraveGainCampaign &&
                            typeof window.GraveGainCampaign.getExtra === 'function') {
                            extra = window.GraveGainCampaign.getExtra(m.id) || null;
                        }
                        if (m && m.bossType) bossName = String(m.bossType).toUpperCase();
                        if (extra) {
                            if (extra.bossDisplay && extra.bossDisplay.name) {
                                bossName = String(extra.bossDisplay.name).toUpperCase();
                            }
                            const hm = Number(extra.bossHpMult);
                            if (isFinite(hm) && hm > 0) bossHpMult = hm;
                            if (extra.bossDisplay && extra.bossDisplay.banner) {
                                bossBanner = String(extra.bossDisplay.banner);
                            }
                        }
                    } catch (_) { /* defaults stand; endless keeps Goliath */ }
                    // Spawn Floor Boss via the enemy factory: mission bossType
                    // selects per-boss stats + visual variant (wings, tanks,
                    // rotor...). Unknown names fall back to the Goliath.
                    let boss = null;
                    if (EnemyEntity.spawnForBoss) {
                        boss = EnemyEntity.spawnForBoss(bossName, room.cx * 48 + 24, room.cy * 48 + 24, diffScale, difficulty);
                        if (bossHpMult !== 1) { boss.maxHp *= bossHpMult; boss.hp = boss.maxHp; }
                    } else {
                        boss = new EnemyEntity({
                            name: bossName,
                            hp: (450 + this.floorIndex * 150) * bossHpMult,
                            dmg: 35,
                            speed: 75,
                            scale: 2.5,
                            isBoss: true,
                            attackInterval: 1.4,
                            hpMultiplier: difficulty.hpMultiplier,
                            damageMultiplier: difficulty.damageMultiplier
                        }, room.cx * 48 + 24, room.cy * 48 + 24, diffScale);
                    }
                    try {
                        const PC = window.GraveGainPhysicsController;
                        boss.gy = (PC && PC.groundHeightAt) ? PC.groundHeightAt(this.dungeon, boss.x, boss.y) : 0;
                    } catch (_) { boss.gy = 0; }
                    this.scene.add(boss.group3d);
                    this.enemies.push(boss);
                    this.activeBoss = boss;
                    // Boss presence: emissive eye/glow garnish (skipped on
                    // potato). Traversal is guarded; unknown rigs keep their
                    // stock materials. A glow sprite + aura ring sell the
                    // encounter at range.
                    try {
                        const presetName = (this.gfxPreset && this.gfxPreset.name) || 'balanced';
                        if (presetName !== 'potato' && boss.group3d) {
                            boss.group3d.traverse((o) => {
                                try {
                                    if (o && o.isMesh && o.material && o.material.emissive) {
                                        if (o.material.emissiveIntensity !== undefined && o.material.emissiveIntensity < 0.35) {
                                            o.material.emissiveIntensity = 0.35;
                                        }
                                    }
                                } catch (_) {}
                            });
                            if (ProceduralTextures.createGlowSprite) {
                                const aura = ProceduralTextures.createGlowSprite('#a855f7');
                                aura.position.set(0, 44, 0);
                                boss.group3d.add(aura);
                            }
                            if (this.vfx && typeof this.vfx.spawnBossAuraRing === 'function') {
                                this.vfx.spawnBossAuraRing(room.cx * 48 + 24, room.cy * 48 + 24, 0x8b5cf6, 200);
                            }
                        }
                    } catch (_) { /* boss still fights without garnish */ }
                    try { boss._campaignBossApplied = true; } catch (_) {}

                    const bossBar = document.getElementById('bossBarContainer');
                    if (bossBar) bossBar.classList.remove('hidden');
                    try {
                        const bossNameEl = document.getElementById('bossName');
                        if (bossNameEl) bossNameEl.textContent = bossName;
                    } catch (_) { /* DOM may be missing */ }
                    this.audio.playSfx('boss_roar');
                    this.combatText.showBanner(bossBanner || `⚠️ BOSS ENCOUNTER: ${bossName} ⚠️`);
                    return;
                }

                // Spawn props: breakable dressing keyed to room type.
                // Crates everywhere, urns in crypts/graveyards, volatile
                // barrels near forges/labs/armories, weapon racks in
                // armories, rubble piles to smash for spare gold.
                const spawnProp = (type, ox, oz) => {
                    const px = Math.max(24, Math.min(room.x * 48 + 24 + ox, (room.x + room.w) * 48 - 24));
                    const pz = Math.max(24, Math.min(room.y * 48 + 24 + oz, (room.y + room.h) * 48 - 24));
                    const ptx = Math.floor(px / 48), ptz = Math.floor(pz / 48);
                    if (this.dungeon.grid[ptx]?.[ptz] === 1) return;
                    const PC = window.GraveGainPhysicsController;
                    const propY = (PC && PC.groundHeightAt) ? PC.groundHeightAt(this.dungeon, px, pz) : ((room.level || 0) * stepH);
                    const prop = new DungeonProp(px, pz, type);
                    prop.group3d.position.y = propY;
                    this.scene.add(prop.group3d);
                    this.props.push(prop);
                    // Barrels roll on real rigid bodies (pushable, explosive).
                    // Adopted lazily in the per-frame push loop below too,
                    // in case WASM is still loading at floor build.
                    if (type === 'barrel') {
                        try {
                            if (window.GraveGainHavok && typeof window.GraveGainHavok.adoptProp === 'function') {
                                window.GraveGainHavok.adoptProp(this.scene, prop, 'cylinder', { r: 14, y0: 0, y1: 30 });
                            }
                        } catch (_) {}
                    }
                };
                const roomArea = room.w * room.h;
                if (Math.random() < 0.6 || room.type === 'armory' || room.type === 'forge') {
                    spawnProp('crate', 48, 48);
                    if (roomArea >= 64 && Math.random() < 0.6) spawnProp('crate', room.w * 48 - 96, room.h * 48 - 96);
                }
                if (room.type === 'graveyard' || (room.type === 'treasury' && Math.random() < 0.7)) {
                    spawnProp('urn', room.w * 48 - 96, 72);
                    if (Math.random() < 0.5) spawnProp('urn', 72, room.h * 48 - 96);
                }
                if (room.type === 'lab' || room.type === 'forge' || room.type === 'armory') {
                    spawnProp('barrel', room.w * 48 / 2, room.h * 48 - 72);
                    if (Math.random() < 0.45) spawnProp('barrel', room.w * 48 / 2 + 40, room.h * 48 - 72);
                }
                if (room.type === 'armory') {
                    spawnProp('rack', room.w * 48 / 2, 72);
                }
                if (Math.random() < 0.4 && room.type !== 'spawn') {
                    spawnProp('rubble', room.w * 48 - 120, room.h * 48 / 2);
                }

                if (room.type === 'treasury') {
                    const cx = room.cx * 48 + 24;
                    const cz = room.cy * 48 + 24;
                    const PC = window.GraveGainPhysicsController;
                    const chestY = (PC && PC.groundHeightAt) ? PC.groundHeightAt(this.dungeon, cx, cz) : ((room.level || 0) * stepH);
                    const chest = new DungeonProp(cx, cz, 'chest');
                    chest.group3d.position.y = chestY;
                    this.scene.add(chest.group3d);
                    this.props.push(chest);
                }

                // Spawn enemies: per-biome mob pool so each wing feels distinct.
                const mobCount = room.type === 'graveyard' ? 4 : 2;
                const spawnPoints = window.LevelDecor.enemySpawnPoints(this.dungeon, room, mobCount, this.props);
                const roster = window.LevelDecor.roomEnemyRoster(EnemyEntity.mobsForTheme?.(roomBiome), spawnPoints.length);
                for (const [index, { x: ex, y: ey }] of spawnPoints.entries()) {
                    this.spawnMobAt(ex, ey, diffScale, difficulty, roster[index]);
                }
            });

            // 3D Descending Stairwell (objective: find the stairs downwards)
            const stairsRoom = this.dungeon.stairsRoom || this.dungeon.rooms.find(r => r.hasStairsDown || r.type === 'safespace' || r.type === 'boss');
            if (stairsRoom) {
                const sx = (this.dungeon.stairsPos ? this.dungeon.stairsPos.x : (stairsRoom.cx * 48 + 24));
                const sy = (this.dungeon.stairsPos ? this.dungeon.stairsPos.y : (stairsRoom.cy * 48 + 24));
                const PC = window.GraveGainPhysicsController;
                const elevation = (PC && PC.groundHeightAt) ? PC.groundHeightAt(this.dungeon, sx, sy) : ((stairsRoom.level || 0) * stepH);
                const stairsGroup = this.buildDownwardStairs(sx, elevation, sy, stairsRoom, Boolean(this.activeBoss?.hp > 0));
                if (stairsGroup) {
                    this.scene.add(stairsGroup);
                    this.mapMeshes.push(stairsGroup);
                }
            }

            this.updateHUD();
        }

        buildDownwardStairs(sx, elevation, sy, stairsRoom, locked) {
            const group = new THREE.Group();
            group.position.set(sx, elevation, sy);
            const spawn = this.dungeon?.rooms?.[0];
            if (spawn) {
                group.rotation.y = Math.atan2(spawn.cx * 48 + 24 - sx, spawn.cy * 48 + 24 - sy);
            }

            const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, metalness: 0.15 });
            const darkMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.95 });
            const trimMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.65 });
            const runeMat = new THREE.MeshStandardMaterial({
                color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.15, roughness: 0.3
            });

            // Curb balustrade walls on 3 sides (approach side +Z faces spawn)
            const backWall = new THREE.Mesh(new THREE.BoxGeometry(44, 14, 5), stoneMat);
            backWall.position.set(0, 7, -20);
            group.add(backWall);
            [-20, 20].forEach((sideX) => {
                const sideWall = new THREE.Mesh(new THREE.BoxGeometry(5, 14, 44), stoneMat);
                sideWall.position.set(sideX, 7, 0);
                group.add(sideWall);
                // Entrance pillars flanking the mouth of the stairwell
                const pillar = new THREE.Mesh(new THREE.BoxGeometry(7, 46, 7), stoneMat);
                pillar.position.set(sideX, 23, 20);
                group.add(pillar);
                const cap = new THREE.Mesh(new THREE.BoxGeometry(9, 4, 9), trimMat);
                cap.position.set(sideX, 47, 20);
                group.add(cap);
                const brazier = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 0), runeMat);
                brazier.position.set(sideX, 53, 20);
                group.add(brazier);
            });

            // Dark sunken stairwell pit & 7 descending stone steps
            const pit = new THREE.Mesh(new THREE.BoxGeometry(35, 2, 36), darkMat);
            pit.position.set(0, -1, 0);
            group.add(pit);
            for (let i = 0; i < 7; i++) {
                const step = new THREE.Mesh(new THREE.BoxGeometry(34, 3.2, 5.2), i % 2 ? stoneMat : trimMat);
                step.position.set(0, 0.2 - i * 3.6, 15 - i * 5.0);
                group.add(step);
            }

            // Downward light shaft rising toward the tall ceiling so stairs read across the room
            const shaftH = Math.max(72, ((stairsRoom && stairsRoom.ceilingHeight) || 144) - 24);
            const shaft = new THREE.Mesh(
                new THREE.CylinderGeometry(10, 18, shaftH, 12, 1, true),
                new THREE.MeshBasicMaterial({
                    color: 0x38bdf8, transparent: true, opacity: 0.10,
                    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
                })
            );
            shaft.position.set(0, shaftH / 2 + 2, 0);
            group.add(shaft);

            // Seal bars across the stair mouth when locked by a floor boss
            const sealGroup = new THREE.Group();
            const barMat = new THREE.MeshStandardMaterial({
                color: 0xf97316, emissive: 0xdc2626, emissiveIntensity: 0.9, metalness: 0.7, roughness: 0.35
            });
            for (let bx = -12; bx <= 12; bx += 6) {
                const bar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 34, 6), barMat);
                bar.position.set(bx, 17, 20);
                sealGroup.add(bar);
            }
            const crossBar = new THREE.Mesh(new THREE.BoxGeometry(36, 2.5, 2.5), barMat);
            crossBar.position.set(0, 20, 20);
            sealGroup.add(crossBar);
            sealGroup.visible = !!locked;
            group.add(sealGroup);
            this.stairsSeal = sealGroup;

            // Floating downward marker sprite (kept on exitPortal for RainbowSafeSpace & LevelDecor compatibility)
            const stairsMarker = ProceduralTextures.createEmojiSprite('⬇️', 128);
            stairsMarker.position.set(sx, elevation + 44, sy);
            stairsMarker.visible = !locked;
            this.scene.add(stairsMarker);
            this.mapMeshes.push(stairsMarker);
            this.exitPortal = stairsMarker;
            this.exitStairs = stairsMarker;

            this.lockedExitMarker = ProceduralTextures.createEmojiSprite('🔒', 128);
            this.lockedExitMarker.position.set(sx, elevation + 44, sy);
            this.lockedExitMarker.visible = !!locked;
            this.scene.add(this.lockedExitMarker);
            this.mapMeshes.push(this.lockedExitMarker);

            return group;
        }

        spawnMobAt(ex, ey, diffScale, difficulty, template) {
            // Single-mob factory shared by room population and the horde
            // director: per-theme pool, difficulty mults, ground snap, spawn
            // sparks. Returns the enemy or null.
            let eData = template ? { ...template } : null;
            try {
                const mobPool = (typeof EnemyEntity !== 'undefined' && EnemyEntity.mobsForTheme && this.dungeon.theme)
                    ? EnemyEntity.mobsForTheme(this.dungeon.theme) : null;
                if (!eData && mobPool && mobPool.length) {
                    eData = Object.assign({}, mobPool[Math.floor(Math.random() * mobPool.length)]);
                }
            } catch (_) { /* use the supplied template or legacy fallback */ }
            if (!eData) {
                const rand = Math.random();
                eData = { name: 'Goblin Skeleton', hp: 25, dmg: 8, speed: 120, scale: 0.8, type: 'skeleton' };
                if (rand < 0.3) {
                    eData = { name: 'Flying Fire Skull', hp: 16, dmg: 28, speed: 155, scale: 0.9, type: 'skull' };
                } else if (rand < 0.6) {
                    eData = { name: 'Armored Skeleton', hp: 65, dmg: 14, speed: 85, scale: 1.1, armored: true, type: 'skeleton' };
                } else if (rand < 0.85) {
                    eData = { name: 'Skeleton Necromancer', hp: 45, dmg: 18, speed: 70, scale: 1.0, type: 'mage' };
                }
            }
            try {
                eData.hpMultiplier = difficulty.hpMultiplier;
                eData.damageMultiplier = difficulty.damageMultiplier;
                const enemy = new EnemyEntity(eData, ex, ey, diffScale);
                const PC = window.GraveGainPhysicsController;
                enemy.gy = (PC && PC.groundHeightAt) ? PC.groundHeightAt(this.dungeon, ex, ey) : 0;
                this.scene.add(enemy.group3d);
                this.enemies.push(enemy);
                this.vfx.spawnSparks(ex, ey, 0xa855f7, 10);
                return enemy;
            } catch (_) { return null; }
        }

        findRingSpot(minR, maxR) {
            // Open, reachable ring position around the player (or null).
            if (!this.player || this.player.isDead || !this.dungeon) return null;
            const PC = window.GraveGainPhysicsController;
            for (let t = 0; t < 12; t++) {
                const a = Math.random() * Math.PI * 2;
                const r = minR + Math.random() * (maxR - minR);
                const cx = this.player.x + Math.cos(a) * r;
                const cy = this.player.y + Math.sin(a) * r;
                try {
                    if (PC && PC.groundHeightAt && PC.stepReachable &&
                        PC.groundHeightAt(this.dungeon, cx, cy) !== null &&
                        PC.stepReachable(this.dungeon, this.player.x, this.player.y, cx, cy)) {
                        return { x: cx, y: cy };
                    }
                } catch (_) {}
            }
            return null;
        }

        directHorde(count) {
            // Horde director wave: drop `count` mobs in a ring around the
            // player on reachable ground, with banner + war-drum rumble.
            // Skipped when the field is already crowded.
            if (!this.player || this.player.isDead || !this.dungeon) return 0;
            let alive = 0;
            this.enemies.forEach(e => { if (e.hp > 0) alive++; });
            if (alive >= 12) return 0;
            let spawned = 0;
            for (let i = 0; i < count; i++) {
                const spot = this.findRingSpot(300, 450);
                if (!spot) continue;
                const sx = spot.x, sy = spot.y;
                const ds = 1.0 + Math.min(this.floorIndex, 30) * 0.18;
                const diff = { hpMultiplier: 1, damageMultiplier: 1 };
                try {
                    const DifficultyData = window.GraveGainGameData && window.GraveGainGameData.DifficultyData;
                    const d = (DifficultyData && DifficultyData[this.difficulty]) || null;
                    if (d) { diff.hpMultiplier = d.hpMultiplier; diff.damageMultiplier = d.damageMultiplier; }
                } catch (_) {}
                if (this.spawnMobAt(sx, sy, ds, diff)) spawned++;
            }
            if (spawned > 0) {
                this.combatText.showBanner('⚔️ THE HORDE COMES ⚔️');
                this.audio.playSfx('explode', 0.6);
            }
            return spawned;
        }

        spawnProjectile(x, y, z, vx, vy, vz, dmg, isPlayer, color, type) {
            const p = new Projectile(x, y, z, vx, vy, vz, dmg, isPlayer, color, type);
            // Player bolts arc and glance off walls; enemy magic flies flat.
            p.grav = isPlayer ? 60 : 0;
            p.bounces = 0;
            this.scene.add(p.mesh);
            this.projectiles.push(p);
        }

        triggerMeleeAttack(opts) {
            if (this.swingTime > 0 || !this.player) return;
            const heavy = !!(opts && opts.heavy);
            // Swing momentum: lunging and turning into the swing hits harder.
            let yawDelta = Math.abs(this.player.yaw - (this.lastSwingYaw ?? this.player.yaw));
            if (yawDelta > Math.PI) yawDelta = Math.PI * 2 - yawDelta;
            this.lastSwingYaw = this.player.yaw;
            const swingSpeed = Math.hypot(this.player.vx || 0, this.player.vy || 0);
            this.swingMomentum = Math.max(0.85, Math.min(1.35, 0.85 + swingSpeed * 0.0009 + yawDelta * 0.3));
            this.heavySwing = heavy;
            if (heavy) this.player.stamina = Math.max(0, this.player.stamina - 12);

            const cData = ClassData[this.player.classType];
            this.swingDuration = heavy ? cData.attackSpeed * 1.25 : cData.attackSpeed;
            this.swingTime = this.swingDuration;
            this.activeComboStep = this.comboStep || 0;
            this.comboStep = (this.activeComboStep + 1) % 3;
            this.comboResetTimer = 1.15;
            this.swingCombo = (this.swingCombo + 1) % 3;

            this.cameraController.applyPunch(heavy ? 0.09 : 0.04, heavy ? -0.05 : -0.02);
            if (window.FPCombatFeel && typeof window.FPCombatFeel.triggerSwing === 'function') {
                window.FPCombatFeel.triggerSwing(heavy, this.player.stamina < 25, heavy ? 'overhead' : null);
            }

            const forward = new THREE.Vector3();
            this.camera3d.getWorldDirection(forward);

            const activeWpn = this.getActiveWeapon();
            if (this.activeWeaponSlot > 0 && activeWpn && window.GraveGainWeaponLoot?.getAttackProfile) {
                const prof = window.GraveGainWeaponLoot.getAttackProfile(activeWpn.archetype);
                this.audio.playSfx(prof.sfx || 'swing');
                if (prof.kind === 'ranged') {
                    // Charged shot: slower, heavier bolt.
                    const hw = this.heavySwing ? 2.0 : 1;
                    const count = prof.projCount || 1;
                    const baseAngle = Math.atan2(forward.z, forward.x);
                    for (let i = 0; i < count; i++) {
                        const offset = count > 1 ? (i - (count - 1) / 2) * (prof.spread || 0.14) : 0;
                        const ang = baseAngle + offset;
                        const vx = Math.cos(ang) * prof.projSpeed;
                        const vz = Math.sin(ang) * prof.projSpeed;
                        this.spawnProjectile(
                            this.player.x,
                            this.player.yElevation + 26,
                            this.player.y,
                            vx,
                            forward.y * prof.projSpeed,
                            vz,
                            cData.baseDmg * hw,
                            true,
                            prof.projColor || 0xa855f7,
                            'magic'
                        );
                    }
                    this.heavySwing = false;
                    return;
                } else {
                    const hw = this.heavySwing ? 2.1 : 1;
                    if (prof.lunge) {
                        const lungeDist = prof.lunge * (this.heavySwing ? 1.6 : 1);
                        if (this.physics && this.dungeon) {
                            this.physics.moveEntityWithCollision(this.player, forward.x * lungeDist, forward.z * lungeDist, this.dungeon, [], 42);
                        } else {
                            this.player.x += forward.x * lungeDist;
                            this.player.y += forward.z * lungeDist;
                        }
                    }
                    const reach = prof.reach || 60;
                    const arcCos = prof.arcCos ?? 0.35;
                    const hits = prof.hits || 1;
                    this.enemies.forEach(e => {
                        if (!e || e.hp <= 0) return;
                        const dx = e.x - this.player.x;
                        const dz = e.y - this.player.y;
                        const dist = Math.hypot(dx, dz);
                        if (dist <= reach) {
                            const dot = (dx * forward.x + dz * forward.z) / Math.max(1, dist);
                            if (dot >= arcCos) {
                                for (let h = 0; h < hits; h++) {
                                    this.applyHitToEnemy(e, (cData.baseDmg / hits) * (this.swingMomentum || 1) * hw, forward);
                                }
                            }
                        }
                    });
                    this.heavySwing = false;
                    return;
                }
            }

            if (this.player.classType === ClassType.MAGE) {
                // Cast projectile (charged cast hits twice as hard)
                const hw = this.heavySwing ? 2.0 : 1;
                this.heavySwing = false;
                this.audio.playSfx('spell');
                const speed = 400;
                this.spawnProjectile(
                    this.player.x,
                    this.player.yElevation + 26,
                    this.player.y,
                    forward.x * speed,
                    forward.y * speed,
                    forward.z * speed,
                    cData.baseDmg * hw,
                    true,
                    0xa855f7,
                    'magic'
                );
            } else if (this.player.classType === ClassType.SUPPORT) {
                // Rapid bio-needle (charged needle hits twice as hard)
                const hw = this.heavySwing ? 2.0 : 1;
                this.heavySwing = false;
                this.audio.playSfx('spell', 1.6);
                const speed = 480;
                this.spawnProjectile(
                    this.player.x,
                    this.player.yElevation + 26,
                    this.player.y,
                    forward.x * speed,
                    forward.y * speed,
                    forward.z * speed,
                    cData.baseDmg * hw,
                    true,
                    0x22c55e,
                    'chem'
                );
            } else {
                // Melee slash or hammer slam
                this.audio.playSfx('swing');
                const sweepRange = cData.range;
                const hw = this.heavySwing ? 2.1 : 1;
                if (this.heavySwing) {
                    if (this.physics && this.dungeon) {
                        this.physics.moveEntityWithCollision(this.player, forward.x * 14, forward.z * 14, this.dungeon, [], 42);
                    } else {
                        this.player.x += forward.x * 14;
                        this.player.y += forward.z * 14;
                    }
                }

                // Check enemies
                this.enemies.forEach(e => {
                    const dx = e.x - this.player.x;
                    const dy = e.y - this.player.y;
                    const dist = Math.hypot(dx, dy);

                    if (dist <= sweepRange) {
                        const toEnemy = new THREE.Vector3(dx, 0, dy).normalize();
                        const dot = forward.x * toEnemy.x + forward.z * toEnemy.z;

                        if (dot > 0.45) { // 70-degree cone
                            this.applyHitToEnemy(e, cData.baseDmg * (this.swingMomentum || 1) * hw, forward);
                        }
                    }
                });
                this.heavySwing = false;

                // Check breakable props
                this.props.forEach(prop => {
                    if (prop.broken) return;
                    const dist = Math.hypot(prop.x - this.player.x, prop.z - this.player.y);
                    if (dist <= sweepRange) {
                        this.breakProp(prop);
                    }
                });
            }
        }

        _injectSpectatorButton() {
            if (document.getElementById('btnAiSpectator')) return;
            const btn = document.createElement('button');
            btn.id = 'btnAiSpectator';
            btn.type = 'button';
            btn.textContent = '🤖 AI Spectator [V]';
            // z-index above the first-run coach (9030) so Take Over stays clickable.
            // Hidden until a run is live — otherwise it floats over race/class menus.
            btn.style.cssText = 'position:fixed;bottom:68px;right:16px;z-index:9040;padding:8px 14px;border-radius:8px;border:1px solid rgba(56,189,248,0.45);background:rgba(12,10,24,0.88);color:#e0f2fe;font-family:Orbitron,sans-serif;font-size:0.74rem;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,0.5);display:none;';
            btn.addEventListener('click', () => this.toggleAiSpectator());
            document.body.appendChild(btn);
        }

        _syncSpectatorButtonVisibility() {
            const btn = document.getElementById('btnAiSpectator');
            if (!btn) return;
            const main = document.getElementById('gameMain');
            const over = document.getElementById('gameOverScreen');
            const live = !!(main && !main.classList.contains('hidden') &&
                (!over || over.classList.contains('hidden')) &&
                this.player && !this.player.isDead);
            btn.style.display = live ? 'block' : 'none';
        }

        toggleAiSpectator(force) {
            this.aiSpectator = typeof force === 'boolean' ? force : !this.aiSpectator;
            const btn = document.getElementById('btnAiSpectator');
            if (btn) {
                btn.textContent = this.aiSpectator ? '🤖 AI ON [V]' : '🤖 AI Spectator [V]';
                btn.style.borderColor = this.aiSpectator ? '#22c55e' : 'rgba(56,189,248,0.45)';
                btn.style.background = this.aiSpectator ? 'rgba(20,83,45,0.92)' : 'rgba(12,10,24,0.88)';
            }
            this._syncAiBadge();
            try { this._syncSpectatorButtonVisibility(); } catch (_) {}
            // Clear the first-run coach immediately when the AI takes the wheel
            // so Step 1 cannot sit on the viewport for the whole spectator run.
            if (this.aiSpectator) {
                try {
                    const coach = document.getElementById('gg3da-ux-coach');
                    const ring = document.getElementById('gg3da-ux-coachring');
                    if (coach) coach.className = '';
                    if (ring) ring.className = '';
                    try { localStorage.setItem('gg3da-ux-coach-v1', 'done'); } catch (_) {}
                    if (window.GG3DAUx && typeof window.GG3DAUx.dismissCoach === 'function') {
                        window.GG3DAUx.dismissCoach();
                    }
                } catch (_) {}
            }
            if (this.combatText && this.player) {
                this.combatText.spawnText(this.player.x, 24, this.player.y, this.aiSpectator ? 'AI SPECTATOR ON' : 'MANUAL CONTROL', 'heal');
            }
        }

        _syncAiBadge() {
            // Mobile corner indicator: always visible over the touch HUD
            // during a run; tap toggles the AI pilot. Hidden on desktop
            // (V key + bottom button cover it) and when no run is live.
            try {
                let badge = document.getElementById('aiPilotBadge');
                if (!badge) {
                    badge = document.createElement('button');
                    badge.id = 'aiPilotBadge';
                    badge.type = 'button';
                    badge.style.cssText = 'position:fixed;top:calc(108px + env(safe-area-inset-top, 0px));right:10px;z-index:9998;display:none;max-width:46vw;padding:8px 12px;border-radius:10px;border:2px solid #22c55e;background:rgba(20,83,45,0.95);color:#f0fdf4;font-family:Orbitron,sans-serif;font-size:0.62rem;font-weight:800;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,0.6);pointer-events:auto;white-space:normal;line-height:1.3;';
                    badge.addEventListener('click', () => { if (window.GraveGainGame) window.GraveGainGame.toggleAiSpectator(); });
                    document.body.appendChild(badge);
                }
                const touch = document.body.classList.contains('touch-enabled');
                const main = document.getElementById('gameMain');
                const ps = document.getElementById('pauseScreen');
                const mapOv = document.getElementById('dungeonMapOverlay');
                const over = document.getElementById('gameOverScreen');
                const clear = (!ps || ps.classList.contains('hidden')) &&
                    (!mapOv || mapOv.classList.contains('hidden')) &&
                    (!over || over.classList.contains('hidden'));
                const live = !!(touch && clear && this.player && !this.player.isDead && main && !main.classList.contains('hidden'));
                badge.style.display = live ? 'block' : 'none';
                if (live) {
                    badge.textContent = this.aiSpectator ? '🤖 AI ON · TAP TO TAKE OVER' : '🤖 AI OFF · TAP FOR AUTO';
                    badge.style.borderColor = this.aiSpectator ? '#22c55e' : 'rgba(56,189,248,0.6)';
                    badge.style.background = this.aiSpectator ? 'rgba(20,83,45,0.95)' : 'rgba(12,10,24,0.9)';
                }
            } catch (_) {}
        }

        updateAiSpectator(dt) {
            if (!this.aiSpectator || !this.player || this.player.isDead || this.player.downed) {
                if (this.input && this.input.keys) {
                    this.input.keys['ShiftLeft'] = false;
                    this.input.keys['Space'] = false;
                }
                return;
            }
            const p = this.player;
            const ai = (this._aiTactics = this._aiTactics || { retargetT: 0, strafeDir: 1, strafeT: 0, dodgeT: 0, heavyN: 0, stuckX: p.x, stuckY: p.y, stuckT: 0 });

            // Sustain: potion when hurt, food when peckish.
            if (p.hp < p.maxHp * 0.35 && (p.potions || 0) > 0) this.usePotion();
            else if (p.hp < p.maxHp * 0.55) this.inventory?.quickEatBest(this);

            // Pick up nearby weapon if a slot is free
            if (this.weaponLoot?.nearbyDrop && (!this.weaponSlots[1] || !this.weaponSlots[2])) {
                this.weaponLoot.pickupNearby(this);
            }

            // Threat scan: engage nearby threats (< 260) or boss; otherwise follow path to stairs down.
            ai.retargetT -= dt;
            if (ai.retargetT <= 0 || !ai.target || ai.target.hp <= 0) {
                ai.retargetT = 0.4;
                let best = null, bestScore = Infinity;
                for (const e of (this.enemies || [])) {
                    if (!e || e.hp <= 0) continue;
                    const d = Math.hypot(e.x - p.x, e.y - p.y);
                    if (!e.isBoss && d > 260) continue;
                    const score = d - (e.type === 'mage' ? 90 : 0) - (e.isBoss ? 220 : 0);
                    if (score < bestScore) { bestScore = score; best = e; }
                }
                ai.target = best;
            }
            const target = (ai.target && ai.target.hp > 0) ? ai.target : null;
            let targetVisible = Boolean(target);
            if (target && this.physics && this.dungeon) {
                const dx = target.x - p.x, dy = target.y - p.y;
                const samples = Math.ceil(Math.hypot(dx, dy) / 8);
                for (let i = 1; i <= samples; i++) {
                    if (this.physics.isColliding(p.x + dx * i / samples, p.y + dy * i / samples, 2, this.dungeon)) {
                        targetVisible = false;
                        break;
                    }
                }
            }
            const foesNear = [];
            for (const e of (this.enemies || [])) {
                if (e && e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 130) foesNear.push(e);
            }

            // Dodge trigger: an enemy mid-swing nearby.
            ai.dodgeT -= dt;
            if (ai.dodgeT <= -0.6) {
                for (const e of foesNear) {
                    if (e.strikeT > 0.12) { ai.dodgeT = 0.32; ai.strafeDir *= -1; break; }
                }
            }
            const dodging = ai.dodgeT > 0;

            // Kite when flesh is weak: back off, potion, re-engage.
            const hpFrac = p.hp / Math.max(1, p.maxHp);
            const kiting = hpFrac < 0.35 && foesNear.length > 0;
            if (kiting && (p.potions || 0) > 0 && p.hp < p.maxHp * 0.3) this.usePotion();

            // Destination: kite away, strafe mid-range, close in otherwise.
            let mvx = 0, mvz = 0, wantYaw = p.yaw;
            if (kiting && target) {
                const d = Math.max(1, Math.hypot(target.x - p.x, target.y - p.y));
                mvx = -(target.x - p.x) / d;
                mvz = -(target.y - p.y) / d;
                wantYaw = Math.atan2(-(target.x - p.x), -(target.y - p.y));
            } else if (target) {
                const dx = target.x - p.x, dy = target.y - p.y;
                const d = Math.max(1, Math.hypot(dx, dy));
                wantYaw = Math.atan2(-dx, -dy);
                ai.strafeT -= dt;
                if (ai.strafeT <= 0) { ai.strafeT = 2 + Math.random() * 2; if (Math.random() < 0.4) ai.strafeDir *= -1; }
                if (dodging || (d > 70 && d < 240)) {
                    // Circle-strafe: mostly lateral, still drifting in.
                    const px = -dy / d * ai.strafeDir, pz = dx / d * ai.strafeDir;
                    const fwd = dodging ? 0 : 0.45;
                    mvx = dx / d * fwd + px * 0.9;
                    mvz = dy / d * fwd + pz * 0.9;
                } else if (d > 40) {
                    mvx = dx / d; mvz = dy / d;
                }
            } else {
                // No hostiles: loot-seek, then head for the exit.
                let goal = null, gd = 260;
                for (const l of (this.loot || [])) {
                    if (l.picked) continue;
                    const d = Math.hypot(l.x - p.x, l.y - p.y);
                    if (d < gd) { gd = d; goal = l; }
                }
                if (!goal && this.dungeon?.rooms) {
                    const ss = this.dungeon.stairsRoom || this.dungeon.rooms.find(r => r.hasStairsDown || r.type === 'safespace' || r.type === 'boss');
                    if (ss) goal = { x: ss.cx * 48 + 24, y: ss.cy * 48 + 24 };
                }
                if (goal) {
                    const dx = goal.x - p.x, dy = goal.y - p.y;
                    const d = Math.max(1, Math.hypot(dx, dy));
                    if (d > 20) { mvx = dx / d; mvz = dy / d; wantYaw = Math.atan2(-dx, -dy); }
                }
            }

            // Follow the same walkable-tile route shown by the NAV beacon.
            // Direct pursuit cuts through walls and is the main reason the
            // spectator gets pinned against room corners.
            const routeStep = this.navPath && this.navPath.length > 1 ? this.navPath[1] : null;
            let waypointDistance = 0;
            if (routeStep && !dodging && (!targetVisible || (!kiting && Math.hypot(target.x - p.x, target.y - p.y) > 155))) {
                const wx = routeStep.x * 48 + 24;
                const wz = routeStep.y * 48 + 24;
                const dx = wx - p.x, dz = wz - p.y;
                const d = Math.hypot(dx, dz);
                if (d > 7) {
                    waypointDistance = d;
                    mvx = dx / d;
                    mvz = dz / d;
                    wantYaw = Math.atan2(-mvx, -mvz);
                }
            }
            const spectatorButton = document.getElementById('btnAiSpectator');
            const goal = waypointDistance ? this.navTarget?.name : targetVisible ? target.name : null;
            const label = goal ? `🤖 AI → ${goal} · Take Over [V]` : '🤖 AI ON · Take Over [V]';
            if (spectatorButton && spectatorButton.textContent !== label) spectatorButton.textContent = label;

            // Wall-follow: when nose-blocked, steer to the open side and
            // look where we're going instead of staring into the wall.
            try {
                const mll = Math.hypot(mvx, mvz);
                if (!waypointDistance && mll > 0.1 && this.physics && this.dungeon) {
                    const ux = mvx / Math.max(1, mll), uz = mvz / Math.max(1, mll);
                    const rad = p.radius || 14;
                    if (this.physics.isColliding(p.x + ux * 44, p.y + uz * 44, rad, this.dungeon)) {
                        const lOpen = !this.physics.isColliding(p.x + -uz * 44, p.y + ux * 44, rad, this.dungeon);
                        const rOpen = !this.physics.isColliding(p.x + uz * 44, p.y + -ux * 44, rad, this.dungeon);
                        const s = lOpen && !rOpen ? 1 : (!lOpen && rOpen ? -1 : ai.strafeDir);
                        const ca = Math.cos(1.05 * s), sa = Math.sin(1.05 * s);
                        const nx = ux * ca - uz * sa, nz = ux * sa + uz * ca;
                        mvx = nx * mll; mvz = nz * mll;
                        wantYaw = Math.atan2(-nx, -nz);
                    }
                }
            } catch (_) {}

            // Human-like turning: ease toward facing, don't snap.
            let dyaw = wantYaw - p.yaw;
            while (dyaw > Math.PI) dyaw -= Math.PI * 2;
            while (dyaw < -Math.PI) dyaw += Math.PI * 2;
            p.yaw += dyaw * Math.min(1, dt * 10);
            if (this.camera3d) this.camera3d.rotation.y = p.yaw;

            // Sprint like a player: hold Shift on long runs and retreats
            // (player.update burns the stamina itself, so it stays honest).
            const ml = Math.hypot(mvx, mvz);
            const farFoe = target ? Math.hypot(target.x - p.x, target.y - p.y) > 220 : false;
            const sprinting = (p.stamina || 0) > 25 && (kiting || farFoe || (!target && ml > 0.1));
            if (this.input && this.input.keys) this.input.keys['ShiftLeft'] = sprinting;
            const sprintMult = sprinting ? 1.4 : 1;

            // Jump hazards and stuck spots like a player would (dwarves
            // spend their double jump; everyone else hops once).
            let wantJump = false;
            if (ml > 0.1) {
                ai.stuckT += dt;
                if (ai.stuckT > 0.5) {
                    ai.stuckT = 0;
                    const moved = Math.hypot(p.x - ai.stuckX, p.y - ai.stuckY);
                    ai.stuckX = p.x;
                    ai.stuckY = p.y;
                    if (moved < 8) wantJump = true;
                }
                const ahead = 40;
                const mx = mvx / Math.max(1, ml), mz = mvz / Math.max(1, ml);
                try {
                    const t = this.dungeon, gs = t.gridSize;
                    const tx = Math.floor((p.x + mx * ahead) / 48), ty = Math.floor((p.y + mz * ahead) / 48);
                    const cell = (t.grid && t.grid[tx]) ? t.grid[tx][ty] : 0;
                    if (cell === 4 || (cell === 3 && String(p.race || '').toLowerCase() !== 'dwarf')) wantJump = true;
                } catch (_) {}
            } else {
                ai.stuckT = 0;
                ai.stuckX = p.x;
                ai.stuckY = p.y;
            }
            if (wantJump && this.input && this.input.keys) {
                const dwarfHop = String(p.race || '').toLowerCase() === 'dwarf' && (p.doubleJumpsLeft || 0) > 0;
                if (p.grounded || dwarfHop) this.input.keys['Space'] = true;
            }

            // Collision-respecting movement (no more wall-phasing).
            if (ml > 0.01 && this.physics && this.dungeon) {
                const speed = (p.speed || 150) * sprintMult * dt;
                const spd = waypointDistance ? Math.min(speed, waypointDistance) : speed;
                this.physics.moveEntityWithCollision(p, (mvx / Math.max(1, ml)) * spd, (mvz / Math.max(1, ml)) * spd, this.dungeon);
            }

            // Attack: lights, heavies on big targets, ranged sweet spot.
            const activeWpn = this.getActiveWeapon();
            if (targetVisible && !waypointDistance) {
                const d = Math.hypot(target.x - p.x, target.y - p.y);
                if (d <= 58 && this.swingTime <= 0) {
                    const bigGame = (target.hp > 120 || target.isBoss || target.elite) && (p.stamina || 0) > 30;
                    ai.heavyN++;
                    if (bigGame && ai.heavyN % 4 === 0) this.triggerMeleeAttack({ heavy: true });
                    else this.triggerMeleeAttack();
                } else if (d > 58 && activeWpn && activeWpn.kind === 'ranged') {
                    if (d < 120) {
                        // Back up to the sweet spot while shooting.
                        if (this.physics && this.dungeon) {
                            const dx = p.x - target.x, dy = p.y - target.y, dd = Math.max(1, Math.hypot(dx, dy));
                            this.physics.moveEntityWithCollision(p, dx / dd * (p.speed || 150) * dt * 0.7, dy / dd * (p.speed || 150) * dt * 0.7, this.dungeon);
                        }
                    }
                    if (d < 240 && typeof this.triggerProjectileAttack === 'function') this.triggerProjectileAttack();
                }
            }
        }

        getActiveWeapon() {
            return (this.weaponSlots && this.weaponSlots[this.activeWeaponSlot]) || this.weaponSlots?.[0] || { dmgMult: 1, speedMult: 1, rangeMult: 1, critBonus: 0, lifesteal: 0 };
        }

        equipLootedWeapon(weaponData) {
            if (!weaponData) return null;
            let targetSlot = 1;
            let replaced = null;
            if (!this.weaponSlots[1]) {
                targetSlot = 1;
            } else if (!this.weaponSlots[2]) {
                targetSlot = 2;
            } else {
                targetSlot = (this.activeWeaponSlot === 1 || this.activeWeaponSlot === 2) ? this.activeWeaponSlot : 1;
                replaced = this.weaponSlots[targetSlot];
            }
            this.weaponSlots[targetSlot] = weaponData;
            this.switchWeaponSlot(targetSlot);
            this.audio?.playSfx('pickup');
            if (this.combatText && this.player) {
                this.combatText.spawnText(this.player.x, 22, this.player.y, `EQUIPPED ${weaponData.name.toUpperCase()}!`, 'heal');
            }
            return replaced;
        }

        switchWeaponSlot(idx) {
            if (idx < 0 || idx > 2 || !this.weaponSlots[idx]) return;
            this.activeWeaponSlot = idx;
            const wpn = this.weaponSlots[idx];
            if (this.weaponGroup && this.camera3d) {
                this.camera3d.remove(this.weaponGroup);
            }
            if (idx === 0) {
                this.weaponGroup = WeaponFactory.buildWeapon(this.player.classType);
            } else {
                this.weaponGroup = WeaponFactory.buildLootWeapon(wpn);
            }
            this.attachViewmodel(this.weaponGroup);
            this.updateWeaponSlotsHUD();
        }

        // Single-viewmodel rule: exactly one weapon rig lives on the camera.
        // The factory rig is scaled to view space and handed to FPCombatFeel,
        // which animates (never builds) it — no more doubled weapons.
        attachViewmodel(group) {
            if (this.weaponGroup && this.camera3d) {
                try { this.camera3d.remove(this.weaponGroup); } catch (_) {}
            }
            this.weaponGroup = group || null;
            if (this.camera3d && this.weaponGroup) {
                this.weaponGroup.userData = this.weaponGroup.userData || {};
                this.weaponGroup.userData.isViewmodel = true;
                // FPS framing: factory rigs are built at world scale, so
                // shrink to a hand-held read and park bottom-right of view.
                this.weaponGroup.scale.setScalar(0.2);
                this.weaponGroup.position.set(0.75, -0.85, -1.8);
                this.camera3d.add(this.weaponGroup);
                if (window.FPCombatFeel && typeof window.FPCombatFeel.adoptViewmodel === 'function') {
                    window.FPCombatFeel.adoptViewmodel(this.camera3d);
                }
            }
        }

        updateWeaponSlotsHUD() {
            let bar = document.getElementById('hudWeaponSlots');
            if (!bar) {
                bar = document.createElement('div');
                bar.id = 'hudWeaponSlots';
                bar.style.cssText = 'position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:85;display:flex;gap:8px;pointer-events:auto;';
                document.body.appendChild(bar);
            }
            bar.innerHTML = [0, 1, 2].map((i) => {
                const w = this.weaponSlots[i];
                const active = this.activeWeaponSlot === i;
                const border = active ? (w?.rarityColor || '#fbbf24') : 'rgba(255,255,255,0.2)';
                const bg = active ? 'rgba(20,16,38,0.95)' : 'rgba(10,8,20,0.78)';
                const label = w ? w.name : 'Empty Slot';
                const sub = i === 0 ? 'DEFAULT' : (w ? `${(w.rarityName || 'common').toUpperCase()} · x${w.dmgMult}` : 'LOOT DROP');
                return `<button type="button" data-slot="${i}" style="min-width:118px;padding:6px 10px;border-radius:8px;border:2px solid ${border};background:${bg};color:#f8fafc;font-family:Orbitron,sans-serif;font-size:0.68rem;text-align:left;cursor:pointer;opacity:${w ? 1 : 0.55};">
                    <div style="display:flex;justify-content:space-between;align-items:center;"><span style="color:${w?.rarityColor || '#94a3b8'};font-weight:800;">[${i + 1}] ${label}</span></div>
                    <div style="font-size:0.58rem;opacity:0.75;margin-top:2px;">${sub}</div>
                </button>`;
            }).join('');
            bar.querySelectorAll('button[data-slot]').forEach((btn) => {
                btn.addEventListener('click', () => this.switchWeaponSlot(Number(btn.dataset.slot)));
            });
        }

        performMeleeAttack() {
            return this.triggerMeleeAttack();
        }

        applyHitToEnemy(enemy, baseDmg, dir, impact) {
            const activeWpn = this.getActiveWeapon();
            let prof = null;
            try {
                if (activeWpn && activeWpn.archetype && window.GraveGainWeaponLoot && window.GraveGainWeaponLoot.getAttackProfile) {
                    prof = window.GraveGainWeaponLoot.getAttackProfile(activeWpn.archetype);
                }
            } catch (_) { prof = null; }
            // Heavier weapons shove harder: knockback scales with weapon mass.
            // Charged heavies nearly double it.
            let mass = (prof && prof.mass) || 1.0;
            if (this.heavySwing) mass *= 1.8;
            let dmg = baseDmg * (activeWpn.dmgMult || 1.0);
            const dmgBonus = this.armoryRanks.damage ? (1.0 + this.armoryRanks.damage * 0.15) : 1.0;
            dmg *= dmgBonus;

            if (this.player.hasPerk('goldrush')) {
                dmg *= (1.0 + (this.gold / 20) * 0.01);
            }
            if (window.DevDocMechanics && typeof window.DevDocMechanics.getDamageMult === 'function') {
                dmg *= window.DevDocMechanics.getDamageMult(this.player.classType);
            }
            if (this.player.adrenalineTimer > 0) dmg *= 1.5;
            if (enemy.tagged) dmg *= 1.15;

            let isCrit = Math.random() < (ClassData[this.player.classType].critChance + (activeWpn.critBonus || 0) + (this.player.hasPerk('critfury') ? 0.20 : 0));
            if (isCrit) {
                dmg *= ClassData[this.player.classType].critMult;
            }

            if (activeWpn.lifesteal > 0 && this.player) {
                const lsHeal = Math.max(1, dmg * activeWpn.lifesteal);
                this.player.hp = Math.min(this.player.maxHp, this.player.hp + lsHeal);
            }

            enemy.hp -= dmg;
            enemy.hitPop = 1;
            // Knockback scales with attack strength: final damage x weapon
            // mass. Bosses and elites shrug most of it off. Direction uses
            // the XZ plane so look-pitch never weakens the shove.
            const power = dmg * mass;
            const kbResist = enemy.isBoss ? 0.12 : (enemy.elite ? 0.45 : 1);
            if ((isCrit || power > 30) && enemy.type !== 'skull' && enemy.type !== 'flyer') {
                enemy.vy = Math.max(enemy.vy || 0, Math.min(220, dmg * 2.0 * mass));
            }
            if (window.GraveGainEnemyVoxels && typeof window.GraveGainEnemyVoxels.fracture === 'function') window.GraveGainEnemyVoxels.fracture(enemy, this.scene, dmg, dir, impact ? 'shot' : 'cut', impact);
            const kLen = Math.hypot(dir.x, dir.z) || 1;
            const kbSpeed = Math.min(700, Math.max(80, (120 + dmg * 7) * mass)) * kbResist;
            enemy.kx = (dir.x / kLen) * kbSpeed;
            enemy.ky = (dir.z / kLen) * kbSpeed;

            // Trigger hitstop & audio (heavies land like crits).
            const bigHit = isCrit || !!this.heavySwing;
            this.hitstop = bigHit ? 0.09 : 0.04;
            if (window.FPCombatFeel && typeof window.FPCombatFeel.triggerHitStop === 'function') {
                window.FPCombatFeel.triggerHitStop(bigHit ? 0.09 : 0.04);
            }
            if (window.FPCombatFeel && typeof window.FPCombatFeel.triggerRecoil === 'function') {
                window.FPCombatFeel.triggerRecoil();
            }
            if (typeof enemy.applyStatus === 'function') {
                if (!impact) {
                    // Strength-scaled crowd control: light taps interrupt,
                    // heavy blows stun. Bosses can only ever be staggered.
                    const ccDur = Math.min(1.4, Math.max(0.25, 0.22 + dmg * 0.011 * mass));
                    const stunAt = enemy.isBoss ? Infinity : (enemy.elite ? 110 : 60);
                    if (power >= stunAt) {
                        enemy.applyStatus('stunned', 0.9);
                        this.combatText.spawnText(enemy.x, 26, enemy.y, 'STUNNED!', 'crit');
                    } else {
                        enemy.applyStatus('staggered', enemy.isBoss ? Math.min(ccDur, 0.5) : ccDur);
                    }
                } else if (power >= 40 && !enemy.isBoss) {
                    // Heavy projectiles interrupt, but never stun.
                    enemy.applyStatus('staggered', 0.4);
                }
                if (this.player.hasPerk('pyromancy') || activeWpn.tag === 'Fire') enemy.applyStatus('flaming', 3.5);
                if (isCrit) enemy.applyStatus('bleeding', 4.0);
            }
            if (enemy.hp <= 0 && !impact && typeof this.player.addTempHp === 'function') {
                this.player.addTempHp(this.player.classType === 'tank' ? 9 : 6);
            }
            this.vfx.spawnBlood(enemy.x, enemy.y, enemy.bloodColor);
            this.emitGraphicsBurst(enemy.x, enemy.y, isCrit ? '#fbbf24' : '#ef4444', isCrit ? 1.5 : 0.8);
            this.audio.playSfx(isCrit ? 'crit' : 'hit');

            // Crosshair hit indicator
            const crosshair = document.getElementById('hudCrosshair');
            if (crosshair) {
                crosshair.classList.add('hit');
                setTimeout(() => crosshair.classList.remove('hit'), 120);
            }

            this.combatText.spawnText(enemy.x, 20, enemy.y, `${isCrit ? 'CRIT! ' : ''}${Math.round(dmg)}`, isCrit ? 'crit' : 'damage');

            // Perks triggers
            if (this.player.hasPerk('vampiric')) {
                const leech = Math.max(1, dmg * 0.15);
                this.player.hp = Math.min(this.player.maxHp, this.player.hp + leech);
            }

            if (this.player.hasPerk('lightning')) {
                this.triggerChainLightning(enemy, 18);
            }

            if (this.player.hasPerk('executioner') && !enemy.isBoss && (enemy.hp / enemy.maxHp < 0.25)) {
                enemy.hp = 0;
                this.combatText.spawnText(enemy.x, 25, enemy.y, 'EXECUTED!', 'crit');
            }
        }

        triggerChainLightning(sourceEnemy, dmg) {
            let hits = 0;
            this.enemies.forEach(target => {
                if (target !== sourceEnemy && hits < 2) {
                    const dist = Math.hypot(target.x - sourceEnemy.x, target.y - sourceEnemy.y);
                    if (dist < 200) {
                        target.hp -= dmg;
                        target.hitPop = 1;
                        if (target.type !== 'skull' && target.type !== 'flyer') target.vy = Math.max(target.vy || 0, 60);
                        if (window.GraveGainEnemyVoxels && typeof window.GraveGainEnemyVoxels.fracture === 'function') window.GraveGainEnemyVoxels.fracture(target, this.scene, dmg);
                        this.vfx.spawnSparks(target.x, target.y, 0x38bdf8, 15);
                        this.combatText.spawnText(target.x, 20, target.y, `⚡${dmg}`, 'block');
                        hits++;
                    }
                }
            });
            if (hits > 0) this.audio.playSfx('spell', 1.8);
        }

        breakProp(prop, chainDepth = 0) {
            if (prop.broken) return;
            prop.broken = true;
            const propGy = (prop.group3d && prop.group3d.position.y) || 0;
            // Detach any Havok body first (rolling barrels keep their mesh).
            try {
                if (window.GraveGainHavok && typeof window.GraveGainHavok.releaseMesh === 'function') {
                    window.GraveGainHavok.releaseMesh(prop.group3d);
                }
            } catch (_) {}
            this.scene.remove(prop.group3d);
            // Havok debris matches the prop palette and bounces for real.
            try {
                if (window.GraveGainHavok && typeof window.GraveGainHavok.burstProp === 'function') {
                    window.GraveGainHavok.burstProp(this.scene, prop.type, prop.x, propGy, prop.z, null);
                }
            } catch (_) {}

            if (prop.type === 'barrel') {
                // Volatile powder keg: hurts everything nearby, chains to
                // other barrels, and thumps the camera.
                const dmg = Math.round((55 + this.floorIndex * 6) * (this.getMissionScaleMult ? this.getMissionScaleMult() : 1));
                this.vfx.spawnSparks(prop.x, prop.z, 0xef4444, 40);
                this.vfx.spawnSparks(prop.x, prop.z, 0xfbbf24, 25);
                if (typeof this.vfx.spawnBossAuraRing === 'function') {
                    this.vfx.spawnBossAuraRing(prop.x, prop.z, 0xf97316, 120);
                }
                this.audio.playSfx('explode', 1.0);
                if (this.cameraController && typeof this.cameraController.applyShake === 'function') {
                    this.cameraController.applyShake(7);
                }
                this.combatText.spawnText(prop.x, 24, prop.z, 'BARREL!', 'crit');
                this.dealAoEDamage(prop.x, prop.z, 170, dmg, 'fire');
                this.player.takeDamage(Math.round(dmg * 0.35), 'fire');
                if (chainDepth < 3) {
                    for (const other of (this.props || [])) {
                        if (!other || other.broken || other.type !== 'barrel') continue;
                        if (Math.hypot(other.x - prop.x, other.z - prop.z) < 150) {
                            this.breakProp(other, chainDepth + 1);
                        }
                    }
                }
                return;
            }

            this.vfx.spawnSparks(prop.x, prop.z, prop.type === 'urn' ? 0x3b82f6 : 0xb45309, 20);
            this.audio.playSfx('hit', 1.2);

            if (prop.type === 'rack') {
                this.combatText.spawnText(prop.x, 24, prop.z, 'RACK SMASHED!', 'crit');
                const foe = { x: prop.x, y: prop.z, isBoss: false, isElite: true, maxHp: 150 };
                if (this.weaponLoot) this.weaponLoot.maybeDropFromEnemy(this.scene, foe, this.floor);
                if (this.inventory) this.inventory.maybeDropFoodFromEnemy(foe, this);
                return;
            }

            if (prop.type === 'chest') {
                this.audio.playSfx('loot');
                for (let i = 0; i < 4; i++) {
                    const ox = prop.x + (Math.random() * 20 - 10);
                    const oz = prop.z + (Math.random() * 20 - 10);
                    const item = new LootItem(ox, oz, 'gold', 35);
                    this.scene.add(item.group3d);
                    this.loot.push(item);
                }
                if (Math.random() < 0.5) {
                    const pot = new LootItem(prop.x, prop.z, 'potion', 1);
                    this.scene.add(pot.group3d);
                    this.loot.push(pot);
                }
            } else if (prop.type === 'urn') {
                const roll = Math.random();
                if (roll < 0.2) {
                    const pot = new LootItem(prop.x, prop.z, 'potion', 1);
                    this.scene.add(pot.group3d);
                    this.loot.push(pot);
                } else if (roll < 0.85) {
                    const item = new LootItem(prop.x, prop.z, 'gold', 20);
                    this.scene.add(item.group3d);
                    this.loot.push(item);
                }
            } else if (prop.type === 'rubble') {
                const item = new LootItem(prop.x, prop.z, 'gold', 5 + Math.floor(Math.random() * 6));
                this.scene.add(item.group3d);
                this.loot.push(item);
            } else {
                if (Math.random() < 0.5) {
                    const item = new LootItem(prop.x, prop.z, 'gold', 15);
                    this.scene.add(item.group3d);
                    this.loot.push(item);
                }
            }
            // Campaign: cracked caches count toward collect_ore objectives
            // (chests hold power crystals; crates may hide raw ore).
            try {
                if (this.currentMission && this.currentMission.objectives) {
                    let oreHit = false;
                    this.currentMission.objectives.forEach(o => {
                        if (!o || o.id !== 'collect_ore') return;
                        if ((Number(o.current) || 0) >= (Number(o.count) || 0)) return;
                        if (prop.type === 'chest' || (prop.type === 'crate' && Math.random() < 0.5)) {
                            o.current = (Number(o.current) || 0) + 1;
                            oreHit = true;
                            try {
                                this.combatText.spawnText(this.player.x, 25, this.player.y,
                                    `Ore: ${o.current}/${o.count}`, 'xp');
                            } catch (_) { /* ignore */ }
                        }
                    });
                    if (oreHit) this.checkMissionComplete();
                }
            } catch (_) { /* never break prop loot */ }
        }

        beginEnemyDeath(e) {
            // Voxel ragdoll prelude: knock a wound-burst of voxels loose now,
            // let the body topple for ~0.45s (enemy.update drives it), then
            // destroy() fires the full burst and removes the mesh.
            try {
                if (window.GraveGainEnemyVoxels && typeof window.GraveGainEnemyVoxels.fracture === 'function') {
                    window.GraveGainEnemyVoxels.fracture(e, this.scene, Math.max(1, e.maxHp * 0.3), null, 'cut');
                }
            } catch (_) {}
            // Havok corpse chunks: torso, head and limbs as free rigid
            // bodies with a matched burst. Plays under the voxel burst.
            try {
                if (window.GraveGainHavok && typeof window.GraveGainHavok.spawnRagdoll === 'function') {
                    window.GraveGainHavok.spawnRagdoll(this.scene, e.x, (typeof e.gy === 'number' ? e.gy : 0), e.y, null, 0x6b5d4f);
                }
            } catch (_) {}
            if (typeof this.buzz === 'function') this.buzz(25);
            e.dying = 0.45;
        }

        dealAoEDamage(x, y, radius, dmg, type) {
            this.enemies.forEach(e => {
                const dist = Math.hypot(e.x - x, e.y - y);
                if (dist <= radius) {
                    e.hp -= dmg;
                    e.hitPop = 1;
                    if (e.type !== 'skull' && e.type !== 'flyer') e.vy = Math.max(e.vy || 0, 130);
                    if (window.GraveGainEnemyVoxels && typeof window.GraveGainEnemyVoxels.fracture === 'function') window.GraveGainEnemyVoxels.fracture(e, this.scene, dmg, null, 'blast', { x, y: 12, z: y });
                    e.kx = (e.x - x) * 1.5;
                    e.ky = (e.y - y) * 1.5;
                    if (typeof e.applyStatus === 'function') {
                        e.applyStatus('staggered', e.isBoss ? 0.3 : 0.5);
                    }
                    this.combatText.spawnText(e.x, 20, e.y, `${Math.round(dmg)}`, 'crit');
                    this.vfx.spawnSparks(e.x, e.y, type === 'nature' ? 0x4cff7f : 0xff4c4c, 15);
                }
            });
        }

        usePotion() {
            if (!this.player || this.player.isDead) return;
            if (this.player.potions > 0 && this.player.hp < this.player.maxHp) {
                this.player.potions--;
                const healAmt = Math.round(this.player.maxHp * 0.5);
                this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmt);
                this.audio.playSfx('potion');
                this.vfx.spawnSparks(this.player.x, this.player.y, 0x4ade80, 20);
                this.combatText.spawnText(this.player.x, 20, this.player.y, `+${healAmt} HP`, 'heal');
                this.updateHUD();
            }
        }

        _injectUpgradeButton() {
            if (document.getElementById('btnRunUpgrade')) return;
            const btn = document.createElement('button');
            btn.id = 'btnRunUpgrade';
            btn.type = 'button';
            btn.setAttribute('aria-keyshortcuts', 'K');
            btn.title = 'Open upgrades (K)';
            btn.textContent = '⬆ Upgrade';
            btn.style.cssText = 'position:fixed;top:16px;right:16px;z-index:90;padding:9px 14px;border-radius:8px;border:1px solid #d4af37;background:rgba(12,10,24,.92);color:#fff1b8;font:700 .78rem Orbitron,sans-serif;cursor:pointer;display:none;';
            btn.addEventListener('click', () => this.triggerLevelUp());
            document.getElementById('gameMain').appendChild(btn);
            this.updateUpgradeButton();
        }

        updateUpgradeButton() {
            const btn = document.getElementById('btnRunUpgrade');
            if (!btn) return;
            const pending = this.player?.pendingLevelUps || 0;
            btn.style.display = this.player && !this.player.isDead ? 'block' : 'none';
            btn.disabled = pending <= 0;
            btn.style.opacity = pending > 0 ? '1' : '.58';
            btn.textContent = pending > 0 ? `⬆ Upgrade (${pending}) [K]` : '⬆ Upgrade';
        }

        triggerLevelUp() {
            if (!this.player || this.player.isDead || this.player.downed || this.isPaused ||
                document.getElementById('gameMain').classList.contains('hidden') ||
                (this.player.pendingLevelUps || 0) <= 0) return;
            const screen = document.getElementById('levelUpScreen');
            const grid = document.getElementById('perkCardsGrid');
            if (!screen || !grid) return;
            this.isPaused = true;
            this.audio.playSfx('levelup');
            const resume = () => {
                screen.classList.add('hidden');
                this.isPaused = false;
                this.updateUpgradeButton();
                requestPointerLockSafely(this.container);
            };
            const dismiss = screen.querySelector('#btnDeferUpgrade');
            dismiss.onclick = resume;

            // Pick 3 random distinct perks (guard: exhausted pool must not softlock)
            const selected = window.LevelDecor.runUpgradeOffers(this.player, RoguelikePerks);
            if (selected.length === 0) {
                this.player.pendingLevelUps = 0;
                screen.classList.add('hidden');
                this.isPaused = false;
                this.updateUpgradeButton();
                return;
            }

            grid.innerHTML = selected.map(perk => `
                <div class="perk-card" data-perk="${perk.id}">
                    <span class="perk-rarity perk-rarity-${perk.rarity}">${perk.rarity}</span>
                    <span class="perk-icon">${perk.icon}</span>
                    <div class="perk-name">${perk.name}</div>
                    <div class="perk-desc">${perk.desc}</div>
                    <button class="btn-game btn-primary" style="font-size:0.8rem; padding:8px 16px; margin-top:auto;">Select Boon</button>
                </div>
            `).join('');

            const cards = grid.querySelectorAll('.perk-card');
            cards.forEach(card => {
                card.addEventListener('click', () => {
                    const perkId = card.dataset.perk;
                    const chosen = RoguelikePerks.find(p => p.id === perkId);
                    if (chosen) {
                        this.player.perks.push(chosen);
                        this.player.runUpgradeOffers = [];
                        this.player.pendingLevelUps = Math.max(0, this.player.pendingLevelUps - 1);
                        this.combatText.showBanner(`BOON ACQUIRED: ${chosen.name}`);
                    }
                    resume();
                    if ((this.player.pendingLevelUps || 0) > 0) this.combatText.showBanner('ANOTHER UPGRADE IS READY');
                });
            });

            screen.classList.remove('hidden');
            exitPointerLockSafely();
            window.LevelDecor.focusUpgradeDialog(screen, dismiss);
        }

        setControlMode(mode) {
            this.controlMode = mode;

            // Update Mode Buttons in HUD
            document.querySelectorAll('.btn-mode').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.mode === mode);
            });

            // Update Mode Cards in Char Select
            document.querySelectorAll('.char-mode-card').forEach(card => {
                card.classList.toggle('selected', card.dataset.mode === mode);
            });

            // Update Mobile Mode Panel buttons
            document.querySelectorAll('.mmp-mode-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.mode === mode);
            });

            const speedGroup = document.getElementById('speedSelectorGroup');
            const turnGroup = document.getElementById('turnDisplayGroup');
            const chronoGroup = document.getElementById('chronoDisplayGroup');
            const mobileWait = document.getElementById('mobileWaitBtn');
            const controlsHint = document.getElementById('controlsHint');
            const mmpSpeeds = document.getElementById('mmpSpeeds');
            const mmhModeBadge = document.getElementById('mmhModeBadge');
            const mobileStatusBar = document.getElementById('mobileStatusBar');
            const mobileStatusText = document.getElementById('mobileStatusText');

            if (mode === 'realtime') {
                if (speedGroup) speedGroup.classList.remove('hidden');
                if (turnGroup) turnGroup.classList.add('hidden');
                if (chronoGroup) chronoGroup.classList.add('hidden');
                if (mobileWait) mobileWait.classList.add('hidden');
                if (mmpSpeeds) mmpSpeeds.style.display = 'flex';
                if (mmhModeBadge) mmhModeBadge.textContent = '⚡ RT';
                if (mobileStatusBar) mobileStatusBar.classList.add('hidden');
                if (controlsHint) controlsHint.textContent = 'Controls: WASD Move | Mouse Look | Left-Click Attack | Right-Click Block | F Ability | Space Jump | Q Potion | T Talk · Y/N Answer';
            } else if (mode === 'chrono') {
                if (speedGroup) speedGroup.classList.add('hidden');
                if (turnGroup) turnGroup.classList.add('hidden');
                if (chronoGroup) chronoGroup.classList.remove('hidden');
                if (mobileWait) mobileWait.classList.add('hidden');
                if (mmpSpeeds) mmpSpeeds.style.display = 'none';
                if (mmhModeBadge) mmhModeBadge.textContent = '⏳ CHR';
                if (mobileStatusBar) {
                    mobileStatusBar.classList.remove('hidden');
                    if (mobileStatusText) mobileStatusText.textContent = 'TIME FROZEN';
                }
                if (controlsHint) controlsHint.textContent = 'Chrono-Lock: Time moves ONLY when you move, look, or attack! Freeze still to dodge.';
            } else if (mode === 'turnbased') {
                if (speedGroup) speedGroup.classList.add('hidden');
                if (turnGroup) turnGroup.classList.remove('hidden');
                if (chronoGroup) chronoGroup.classList.add('hidden');
                if (mobileWait) mobileWait.classList.remove('hidden');
                if (mmpSpeeds) mmpSpeeds.style.display = 'none';
                if (mmhModeBadge) mmhModeBadge.textContent = '🎲 TB';
                if (mobileStatusBar) {
                    mobileStatusBar.classList.remove('hidden');
                    if (mobileStatusText) mobileStatusText.textContent = 'YOUR TURN';
                }
                if (controlsHint) controlsHint.textContent = 'Turn-Based: WASD Step (1 tile) | Left-Click Attack | ⏳ Wait Turn (Space / Button) | Q Potion | J Jump | T Talk · Y/N Answer';
                this._snapCamera = true;
                this.turnCount = 1;
                const turnCounter = document.getElementById('hudTurnCounter');
                if (turnCounter) turnCounter.textContent = `Turn ${this.turnCount}`;
                const turnPhase = document.getElementById('hudTurnPhase');
                if (turnPhase) {
                    turnPhase.textContent = 'YOUR TURN';
                    turnPhase.className = 'turn-phase-badge player-phase';
                }
            }
        }

        setGameSpeed(speed) {
            this.gameSpeed = parseFloat(speed) || 1.0;
            document.querySelectorAll('.btn-speed').forEach(btn => {
                btn.classList.toggle('active', parseFloat(btn.dataset.speed) === this.gameSpeed);
            });
        }

        executeTurnAction(action) {
            if (this.controlMode !== 'turnbased' || this.isTurnProcessing || !this.player || this.player.isDead) return;

            this.isTurnProcessing = true;
            const phaseBadge = document.getElementById('hudTurnPhase');
            if (phaseBadge) {
                phaseBadge.textContent = 'PLAYER ACTION';
                phaseBadge.className = 'turn-phase-badge player-phase';
            }

            // 1. Execute Player Action
            if (action === 'step_forward' || action === 'step_backward' || action === 'step_left' || action === 'step_right') {
                const stepDist = 48;
                let nx = 0, nz = 0;
                if (action === 'step_forward') nz = -1;
                else if (action === 'step_backward') nz = 1;
                else if (action === 'step_left') nx = -1;
                else if (action === 'step_right') nx = 1;

                const cosYaw = Math.cos(this.player.yaw);
                const sinYaw = Math.sin(this.player.yaw);
                const dx = (nx * cosYaw + nz * sinYaw) * stepDist;
                const dy = (-nx * sinYaw + nz * cosYaw) * stepDist;

                this.physics.moveEntityWithCollision(this.player, dx, dy, this.dungeon);
                this.audio.playSfx('swing', 2.0);
            } else if (action === 'attack') {
                this.triggerMeleeAttack();
            } else if (action === 'ability') {
                this.player.triggerAbility();
            } else if (action === 'wait') {
                // Recover stamina & defensive posture
                this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 35);
                if (this.player.race === Race.HUMAN) {
                    this.player.shieldBubble = Math.min(25, this.player.shieldBubble + 8);
                }
                this.combatText.spawnText(this.player.x, 20, this.player.y, 'DEFENDING / WAITING', 'block');
                this.audio.playSfx('block', 0.9);
            } else if (action === 'jump') {
                // Turn-based jump/leap: hop one tile forward with a visible
                // arc (humans burn the jetpack for two tiles). Mid-air for
                // the turn, so floor hazards are skipped on landing checks.
                const cosYaw = Math.cos(this.player.yaw);
                const sinYaw = Math.sin(this.player.yaw);
                const jdx = -sinYaw * 48;
                const jdy = -cosYaw * 48;
                // Racial leaps: human jets 2 tiles, elf glides 3, dwarf and
                // orc hop 1 tile with a heavy landing (quake vs stomp).
                const strides = this.player.race === Race.HUMAN ? 2 : (this.player.race === Race.ELF ? 3 : 1);
                for (let s = 0; s < strides; s++) {
                    this.physics.moveEntityWithCollision(this.player, jdx, jdy, this.dungeon);
                }
                let peak = 44, dur = 0.5, label = 'LEAP!', sfx = 'swing', pitch = 1.4;
                if (this.player.race === Race.HUMAN) { peak = 56; dur = 0.55; label = 'JETPACK LEAP!'; sfx = 'spell'; pitch = 0.9; }
                else if (this.player.race === Race.DWARF) { peak = 60; dur = 0.55; label = 'BOULDER LEAP!'; sfx = 'hit'; pitch = 1.1; }
                else if (this.player.race === Race.ELF) { peak = 40; dur = 0.65; label = 'GLIDE!'; pitch = 1.7; }
                else if (this.player.race === Race.ORC) { label = 'ORC STOMP!'; sfx = 'hit'; pitch = 0.7; }
                this.player.turnJump = { t: 0, dur, peak };
                this.combatText.spawnText(this.player.x, 20, this.player.y, label, 'crit');
                this.audio.playSfx(sfx, pitch);
                if (this.player.race === Race.HUMAN && this.vfx && typeof this.vfx.spawnSparks === 'function') {
                    this.vfx.spawnSparks(this.player.x, this.player.y, 0xffaa33, 18);
                }
                if (this.player.race === Race.ORC) {
                    this.dealAoEDamage(this.player.x, this.player.y, 130, 28, 'stomp');
                    if (this.cameraController && typeof this.cameraController.applyShake === 'function') {
                        this.cameraController.applyShake(6);
                    }
                } else if (this.player.race === Race.DWARF) {
                    this.dealAoEDamage(this.player.x, this.player.y, 90, 12, 'stomp');
                    if (this.cameraController && typeof this.cameraController.applyShake === 'function') {
                        this.cameraController.applyShake(4);
                    }
                }
            } else if (action === 'potion') {
                this.usePotion();
            }

            // Check loot pickups
            const pickupRange = 55;
            this.loot.forEach(l => {
                const dist = Math.hypot(this.player.x - l.x, this.player.y - l.y);
                if (dist < this.player.radius + l.radius + pickupRange && l.canReach(this.player, true)) {
                    if (l.type === 'potion') {
                        this.player.potions = Math.min(5, this.player.potions + 1);
                        this.audio.playSfx('potion');
                        this.combatText.spawnText(this.player.x, 20, this.player.y, '+1 POTION', 'heal');
                    } else {
                        this.gold += l.value;
                        this.audio.playSfx('loot');
                        this.combatText.spawnText(this.player.x, 20, this.player.y, `+${l.value} Gold`, 'crit');
                    }
                    l.picked = true;
                    l.destroy();
                }
            });
            this.loot = this.loot.filter(l => !l.picked);

            // Hazard checks on current tile (skipped mid-jump: airborne).
            const tx = Math.floor(this.player.x / 48);
            const ty = Math.floor(this.player.y / 48);
            if (!this.player.turnJump && this.dungeon && this.dungeon.grid && this.dungeon.grid[tx]) {
                const cell = this.dungeon.grid[tx][ty];
                if (cell === 3 && this.player.race !== Race.DWARF) {
                    this.player.takeDamage(12, 'poison');
                } else if (cell === 4) {
                    this.player.takeDamage(16, 'fire');
                }
            }

            // Stairs Downwards Descent check (turn-based)
            const stairsRoom = this.dungeon.stairsRoom || this.dungeon.rooms.find(r => r.hasStairsDown || r.type === 'safespace' || r.type === 'boss');
            if (stairsRoom && (!this.activeBoss || this.activeBoss.hp <= 0)) {
                const sx = this.dungeon.stairsPos ? this.dungeon.stairsPos.x : (stairsRoom.cx * 48 + 24);
                const sy = this.dungeon.stairsPos ? this.dungeon.stairsPos.y : (stairsRoom.cy * 48 + 24);
                if (Math.hypot(this.player.x - sx, this.player.y - sy) < 46) {
                    this.floorIndex++;
                    this.buildDungeonLayer();
                    this.combatText.showBanner(`⬇ DESCENDED STAIRS TO LAYER ${this.floorIndex}`);
                    this.audio.playSfx('spell', 1.3);
                    this.isTurnProcessing = false;
                    return;
                }
            }

            // 2. Enemy Phase
            if (phaseBadge) {
                phaseBadge.textContent = 'ENEMY TURN';
                phaseBadge.className = 'turn-phase-badge enemy-phase';
            }
            const mobileStatusText2 = document.getElementById('mobileStatusText');
            if (mobileStatusText2) mobileStatusText2.textContent = 'ENEMY TURN ⚔️';

            setTimeout(() => {
                if (!this.player || this.player.isDead) {
                    this.isTurnProcessing = false;
                    return;
                }

                // Advance projectiles: one turn equals 0.35s of realtime
                // flight, stepped through the same update() the realtime
                // loop uses so gravity, wall collision, and lifetime expiry
                // behave identically in both modes.
                // Turn-phase Havok: one 0.35s world step, same as projectiles.
                try {
                    if (window.GraveGainHavok && typeof window.GraveGainHavok.step === 'function') {
                        window.GraveGainHavok.step(0.35);
                    }
                } catch (_) {}
                this.projectiles.forEach(p => {
                    p.update(0.35, this.dungeon);
                    if (p.isPlayer) {
                        this.enemies.forEach(e => {
                            const dist = Math.hypot(e.x - p.x, e.y - p.z);
                            if (dist < e.radius + p.radius) {
                                p.dead = true;
                                this.applyHitToEnemy(e, p.dmg, new THREE.Vector3(p.vx, 0, p.vz).normalize(), { x: p.x, y: p.y, z: p.z });
                            }
                        });
                    } else {
                        const dist = Math.hypot(this.player.x - p.x, this.player.y - p.z);
                        if (dist < this.player.radius + p.radius) {
                            p.dead = true;
                            this.player.takeDamage(p.dmg);
                        }
                    }
                });
                this.projectiles.filter(p => p.dead).forEach(p => { this.scene.remove(p.mesh); p.dispose(); });
                this.projectiles = this.projectiles.filter(p => !p.dead);

                // Enemies take turn
                this.enemies.forEach(e => {
                    if (e.hp <= 0) return;
                    const dist = Math.hypot(this.player.x - e.x, this.player.y - e.y);

                    if (dist < 450 && e.state === 'idle') {
                        e.state = 'chase';
                        // Pack alert: nearby idle packmates join the hunt.
                        this.enemies.forEach(o => {
                            if (o !== e && o.hp > 0 && o.state === 'idle' &&
                                Math.hypot(o.x - e.x, o.y - e.y) < 220) {
                                o.state = 'chase';
                            }
                        });
                    }

                    if (e.state === 'chase') {
                        e.angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);

                        if (dist < e.radius + this.player.radius + 18) {
                            // In melee range -> attack player
                            this.player.takeDamage(e.dmg);
                            this.audio.playSfx('hit', 0.9);
                            this.combatText.spawnText(this.player.x, 20, this.player.y, `-${Math.round(e.dmg)}`, 'damage');
                            if (e.type === 'skull') {
                                this.vfx.spawnSparks(e.x, e.y, 0xff4422, 25);
                                this.audio.playSfx('explode');
                                e.hp = 0;
                            }
                        } else if (e.type === 'mage' && dist < 320 && Math.random() < 0.65) {
                            // Spell projectile
                            const forwardX = Math.cos(e.angle);
                            const forwardY = Math.sin(e.angle);
                            this.spawnProjectile(e.x, 18, e.y, forwardX * 220, 0, forwardY * 220, e.dmg, false, 0x9333ea, 'magic');
                            this.audio.playSfx('spell', 0.8);
                        } else {
                            // Step toward player
                            const stepSize = Math.min(38, dist - (e.radius + this.player.radius));
                            if (stepSize > 0) {
                                const evx = Math.cos(e.angle) * stepSize;
                                const evy = Math.sin(e.angle) * stepSize;
                                this.physics.moveEntityWithCollision(e, evx, evy, this.dungeon);
                            }
                        }
                        // One turn of status decay (physics is paused, so the
                        // per-frame tick in enemy.update never runs here).
                        if (e.statuses) {
                            for (const sk in e.statuses) {
                                if (e.statuses[sk] > 0) e.statuses[sk] = Math.max(0, e.statuses[sk] - 1);
                            }
                            if (e.statuses.flaming > 0) e.hp -= 8;
                            if (e.statuses.bleeding > 0) e.hp -= 6;
                        }
                        // Residual knockback slides over the next turns
                        // (kx/ky decay is also frozen while paused).
                        if (Math.abs(e.kx) > 1 || Math.abs(e.ky) > 1) {
                            this.physics.moveEntityWithCollision(e, e.kx * 0.35, e.ky * 0.35, this.dungeon);
                            e.kx *= 0.4;
                            e.ky *= 0.4;
                        }
                        // Mesh position eases toward logic in the per-frame
                        // turn-based glide pass (never snap: it kills the glide
                        // and drops terrace enemies to y=0). Face instantly.
                        e.group3d.rotation.y = -e.angle + Math.PI / 2;
                    }
                });

                // Downed bleed-out advances one turn at a time (realtime
                // ticks it per second; physics is paused here).
                if (this.player && this.player.downed && !this.player.isDead) {
                    this.player.downTimer = Math.max(0, (this.player.downTimer || 30) - 5);
                    this.combatText.spawnText(this.player.x, 26, this.player.y, 'HOLD ON!', 'player-dmg');
                    if (this.player.downTimer <= 0) {
                        this.player.downed = false;
                        this.player.isDead = true;
                        this.gameOver(false);
                        this.isTurnProcessing = false;
                        return;
                    }
                }

                // Companion turn: the ally moves/attacks now so its kills
                // resolve in the cleanup below, same phase.
                try {
                    if (window.SquadAllies && typeof window.SquadAllies.takeTurn === 'function') {
                        window.SquadAllies.takeTurn(this);
                    }
                } catch (_) {}

                // Late-turn reinforcements: a thin field draws scouts every
                // third turn past turn 6. (Realtime gets full horde waves;
                // turn mode trickles so tactics stay readable.)
                if (this.turnCount >= 6 && this.turnCount % 3 === 0 && this.player && !this.player.isDead) {
                    let aliveN = 0;
                    this.enemies.forEach(e => { if (e.hp > 0) aliveN++; });
                    if (aliveN < 3) {
                        const ds = 1.0 + Math.min(this.floorIndex, 30) * 0.18;
                        let added = 0;
                        for (let ri = 0; ri < 2; ri++) {
                            const spot = this.findRingSpot(280, 420);
                            if (spot && this.spawnMobAt(spot.x, spot.y, ds, { hpMultiplier: 1, damageMultiplier: 1 })) added++;
                        }
                        if (added > 0) {
                            this.combatText.spawnText(this.player.x, 26, this.player.y, 'ENEMY REINFORCEMENTS', 'damage');
                        }
                    }
                }

                // Clean dead enemies & drop loot
                this.enemies.forEach(e => {
                    if (e.hp <= 0 && !e.dying && !e.gone) {
                        const greedMult = this.armoryRanks.greed ? (1.0 + this.armoryRanks.greed * 0.25) : 1.0;
                        const difficulty = DifficultyData[this.difficulty] || DifficultyData.normal;
                        const goldGain = Math.round((e.isBoss ? 150 : 15) * greedMult * difficulty.lootMultiplier);
                        const xpGain = Math.round((e.isBoss ? 120 : 25) * difficulty.xpMultiplier * this.getMissionScaleMult());

                        this.gold += goldGain;
                        this.killCredits = (this.killCredits || 0) + (e.isBoss ? 25 : (e.elite ? 5 : 2));
                        this.kills++;
                        this.player.addXp(xpGain);
                        if (window.DevDocMechanics && typeof window.DevDocMechanics.onEnemyKilled === 'function') {
                            window.DevDocMechanics.onEnemyKilled(e, this);
                        }
                        this.vfx.spawnBlood(e.x, e.y, e.bloodColor);
                        if (e.isBoss && this.vfx.spawnDeathBurst) this.vfx.spawnDeathBurst(e.x, e.y, e.name, 30);
                        if (this.weaponLoot) this.weaponLoot.maybeDropFromEnemy(this.scene, e, this.floor);
                        if (this.inventory) this.inventory.maybeDropFoodFromEnemy(e, this);

                        // Check Story Mission objectives
                        if (this.currentMission) {
                            this.checkStoryObjectives(e);
                        }

                        const loot = new LootItem(e.x, e.y, (Math.random() < 0.25 ? 'potion' : 'gold'), goldGain);
                        this.scene.add(loot.group3d);
                        this.loot.push(loot);

                        if (e.isBoss) {
                            this.activeBoss = null;
                            this.audio.playSfx('levelup');
                            this.combatText.showBanner('🔓 BOSS DEFEATED! THE STAIRS DOWN ARE UNSEALED!');
                            const bossBar = document.getElementById('bossBarContainer');
                            if (bossBar) bossBar.classList.add('hidden');
                        }
                        this.beginEnemyDeath(e);
                    }
                });
                this.enemies = this.enemies.filter(e => e.hp > 0 || (e.dying > 0 && !e.gone));

                // End of turn
                this.turnCount++;
                const turnCounter = document.getElementById('hudTurnCounter');
                if (turnCounter) turnCounter.textContent = `Turn ${this.turnCount}`;
                if (phaseBadge) {
                    phaseBadge.textContent = 'YOUR TURN';
                    phaseBadge.className = 'turn-phase-badge player-phase';
                }
                const mobileStatusTextEnd = document.getElementById('mobileStatusText');
                if (mobileStatusTextEnd) mobileStatusTextEnd.textContent = `YOUR TURN (T${this.turnCount})`;
                this.isTurnProcessing = false;
                this.updateHUD();
                this.drawMinimap();
            }, 400);
        }

        update(dt) {
            if (!this.player) return;
            if (this.hitstop > 0) {
                this.hitstop -= dt;
                return;
            }

            const isShake = document.getElementById('settingsCameraShake').checked;

            // 1. Determine effectiveDt based on controlMode
            let effectiveDt = dt;
            if (this.controlMode === 'realtime') {
                effectiveDt = dt * this.gameSpeed;
            } else if (this.controlMode === 'chrono') {
                // Chrono-Lock (SUPERHOT style): Time moves ONLY when you move, look, or attack
                const isMovingKeys = !!(this.input.keys['KeyW'] || this.input.keys['KeyS'] || 
                                        this.input.keys['KeyA'] || this.input.keys['KeyD'] ||
                                        this.input.keys['ArrowUp'] || this.input.keys['ArrowDown'] ||
                                        this.input.keys['ArrowLeft'] || this.input.keys['ArrowRight'] ||
                                        this.input.keys['Space']);
                const isJoyMoving = this.input.joystick.active && Math.hypot(this.input.joystick.x, this.input.joystick.y) > 0.08;
                const isLooking = (this.input.lastLookDelta || 0) > 0.8;
                const isAttacking = this.swingTime > 0 || this.input.mouse.click || this.input.mouse.isBlocking || this.input.mouse.down;
                const isAbilOrPot = !!(this.input.keys['KeyF'] || this.input.keys['KeyQ']);

                const hasActivity = isMovingKeys || isJoyMoving || isLooking || isAttacking || isAbilOrPot;
                const targetScale = hasActivity ? 1.0 : 0.035;
                this.chronoScale = THREE.MathUtils.lerp(this.chronoScale, targetScale, 0.22);
                effectiveDt = dt * this.chronoScale;

                if (this.input.lastLookDelta) {
                    this.input.lastLookDelta *= 0.65;
                }

                const badge = document.getElementById('chronoStatusBadge');
                const mobileSt = document.getElementById('mobileStatusText');
                if (badge) {
                    if (this.chronoScale > 0.25) {
                        badge.textContent = `TIME FLOWING (${Math.round(this.chronoScale * 100)}%)`;
                        badge.className = 'chrono-badge flowing';
                        if (mobileSt) mobileSt.textContent = `⏩ ${Math.round(this.chronoScale * 100)}%`;
                    } else {
                        badge.textContent = 'TIME FROZEN';
                        badge.className = 'chrono-badge frozen';
                        if (mobileSt) mobileSt.textContent = '❄️ FROZEN';
                    }
                }
            } else if (this.controlMode === 'turnbased') {
                // Turn-based mode: continuous physics paused, discrete actions drive turns
                effectiveDt = 0;

                if (!this.isTurnProcessing) {
                    if (this.input.keys['KeyW'] || this.input.keys['ArrowUp']) {
                        this.input.keys['KeyW'] = false;
                        this.input.keys['ArrowUp'] = false;
                        this.executeTurnAction('step_forward');
                    } else if (this.input.keys['KeyS'] || this.input.keys['ArrowDown']) {
                        this.input.keys['KeyS'] = false;
                        this.input.keys['ArrowDown'] = false;
                        this.executeTurnAction('step_backward');
                    } else if (this.input.keys['KeyA'] || this.input.keys['ArrowLeft']) {
                        this.input.keys['KeyA'] = false;
                        this.input.keys['ArrowLeft'] = false;
                        this.executeTurnAction('step_left');
                    } else if (this.input.keys['KeyD'] || this.input.keys['ArrowRight']) {
                        this.input.keys['KeyD'] = false;
                        this.input.keys['ArrowRight'] = false;
                        this.executeTurnAction('step_right');
                    } else if (this.input.keys['Space']) {
                        this.input.keys['Space'] = false;
                        this.executeTurnAction('wait');
                    } else if (this.input.mouse.click) {
                        this.input.mouse.click = false;
                        this.executeTurnAction('attack');
                    } else if (this.input.keys['KeyF']) {
                        this.input.keys['KeyF'] = false;
                        this.executeTurnAction('ability');
                    } else if (this.input.keys['KeyJ']) {
                        this.input.keys['KeyJ'] = false;
                        this.executeTurnAction('jump');
                    } else if (this.input.joystick.active && Math.hypot(this.input.joystick.x, this.input.joystick.y) > 0.6) {
                        if (!this.joyTurnDebounce) {
                            this.joyTurnDebounce = true;
                            const jx = this.input.joystick.x;
                            const jy = this.input.joystick.y;
                            if (Math.abs(jy) > Math.abs(jx)) {
                                this.executeTurnAction(jy < 0 ? 'step_forward' : 'step_backward');
                            } else {
                                this.executeTurnAction(jx < 0 ? 'step_left' : 'step_right');
                            }
                            setTimeout(() => { this.joyTurnDebounce = false; }, 260);
                        }
                    }
                }
            }

            // 2. Realtime/Chrono updates
            if (this.controlMode !== 'turnbased') {
                this.player.isBlocking = this.input.mouse.isBlocking;
                if (window.FPCombatFeel && typeof window.FPCombatFeel.setBlocking === 'function') {
                    window.FPCombatFeel.setBlocking(this.player.isBlocking);
                }

                // Hold-to-charge heavies: tap = light attack on release,
                // hold 0.22s+ = charged wind-up, release = heavy overhead.
                const mDown = !!this.input.mouse.down;
                const wasDown = !!this._atkWasDown;
                this._atkWasDown = mDown;
                if (mDown && !wasDown && !this.player.isBlocking) {
                    this._attackPressT = performance.now() / 1000;
                    this._charging = false;
                }
                if (!mDown && wasDown) {
                    if (this._charging) this.triggerMeleeAttack({ heavy: true });
                    else if (!this.player.isBlocking) this.triggerMeleeAttack();
                    this._charging = false;
                    this.player.isCharging = false;
                    if (window.FPCombatFeel && typeof window.FPCombatFeel.setCharging === 'function') window.FPCombatFeel.setCharging(false);
                } else if (mDown && wasDown && !this._charging && !this.player.isBlocking && this.swingTime <= 0 && this.player.stamina > 0) {
                    if (performance.now() / 1000 - (this._attackPressT || 0) >= 0.22) {
                        this._charging = true;
                        this.player.isCharging = true;
                    }
                }
                if (this._charging) {
                    if (this.player.isBlocking || this.player.stamina <= 0 || this.player.isDead) {
                        // Blocking or an empty tank cancels the charge quietly.
                        this._charging = false;
                        this._atkWasDown = false;
                        this.player.isCharging = false;
                        if (window.FPCombatFeel && typeof window.FPCombatFeel.setCharging === 'function') window.FPCombatFeel.setCharging(false);
                    } else {
                        const held = Math.max(0, performance.now() / 1000 - (this._attackPressT || 0) - 0.22);
                        if (window.FPCombatFeel && typeof window.FPCombatFeel.setCharging === 'function') window.FPCombatFeel.setCharging(Math.min(1, held / 0.8));
                    }
                }
                this.input.mouse.click = false;

                // Handle ability
                if (this.input.keys['KeyF']) {
                    this.player.triggerAbility();
                    this.input.keys['KeyF'] = false;
                }

                if (this.aiSpectator && this.input) {
                    for (const key of ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space']) this.input.keys[key] = false;
                    if (this.input.joystick) this.input.joystick.active = false;
                    if (this.input.mouse) { this.input.mouse.click = false; this.input.mouse.fireDown = false; this.input.mouse.aiming = false; }
                }
                this.player.update(effectiveDt, this.input, this.physics, this.dungeon);

                // Revive channel: hold E by a downed ally (3s). Costs
                // stamina via the blocking it forces; hits can interrupt.
                try {
                    const ral = window.SquadAllies && window.SquadAllies.allies[0];
                    const allyDown = ral && (ral.downed || ral.hp <= 0);
                    const p = this.player;
                    if (ral && allyDown && p && !p.downed && !p.isDead) {
                        const ad = Math.hypot(ral.x - p.x, ral.y - p.y);
                        if (ad < 75 && this.input.keys['KeyE'] && p.stamina > 0) {
                            p.reviving = true;
                            ral.reviveChan = (ral.reviveChan || 0) + effectiveDt;
                            if (Math.floor(ral.reviveChan * 2) !== ral._lastRevMsg) {
                                ral._lastRevMsg = Math.floor(ral.reviveChan * 2);
                                this.combatText.spawnText(ral.x, 22, ral.y, `REVIVING ${Math.min(99, Math.round(ral.reviveChan / 3 * 100))}%`, 'heal');
                            }
                            if (ral.reviveChan >= 3) {
                                ral.downed = false;
                                ral.hp = Math.round(ral.maxHp * 0.5);
                                ral.reviveChan = 0;
                                p.reviving = false;
                                if (ral.mesh) ral.mesh.rotation.x = 0;
                                this.combatText.showBanner(`✅ ${ral.name} IS BACK UP!`);
                                this.audio.playSfx('levelup', 0.8);
                            }
                        } else {
                            p.reviving = false;
                            if (ral.reviveChan > 0) ral.reviveChan = Math.max(0, ral.reviveChan - effectiveDt);
                            // Standing discoverability hint while in range.
                            this._reviveHintCd = Math.max(0, (this._reviveHintCd || 0) - effectiveDt);
                            if (ad < 75 && this._reviveHintCd <= 0) {
                                this._reviveHintCd = 2.5;
                                this.combatText.spawnText(ral.x, 22, ral.y, 'HOLD [E] TO REVIVE', 'heal');
                            }
                        }
                    } else if (p && p.reviving) {
                        p.reviving = false;
                    }
                } catch (_) { /* revive is optional garnish */ }

                // Horde director: escalating waves while the field is thin.
                // Realtime only — turn mode keeps its deliberate pacing.
                if (!this.player.isDead && (this.gameState || 'playing') === 'playing') {
                    this.hordeTimer -= effectiveDt;
                    if (this.hordeTimer <= 0) {
                        this.hordeTimer = 75 + Math.random() * 35;
                        this.directHorde(Math.min(4 + (this.floorIndex || 0), 9));
                    }
                }

                if (window.SquadAllies && typeof window.SquadAllies.update === 'function') {
                    window.SquadAllies.update(effectiveDt, this.player, this.enemies);
                }
                if (window.FPCombatFeel && typeof window.FPCombatFeel.update === 'function' && this.camera3d) {
                    const isMoving = this.player && (Math.abs(this.player.vx) > 2 || Math.abs(this.player.vy) > 2);
                    const lowStamina = this.player && this.player.stamina < 25;
                    window.FPCombatFeel.update(effectiveDt, this.camera3d, isMoving, lowStamina);
                }
                if (window.DevDocMechanics && typeof window.DevDocMechanics.update === 'function') {
                    window.DevDocMechanics.update(effectiveDt, this);
                    if (this.exitPortal && typeof window.DevDocMechanics.applyRainbowSafeSpace === 'function') {
                        window.DevDocMechanics.applyRainbowSafeSpace(this.exitPortal, effectiveDt);
                    }
                }

                // Update enemies
                this.enemies.forEach(e => e.update(effectiveDt, this.player, this.physics, this.dungeon, this));

                if (!this.gigglesHelpUsed && this.floorIndex > 0 && this.player.hp / this.player.maxHp < 0.3) {
                    this.gigglesHelpUsed = true;
                    const restored = Math.min(12, this.player.maxHp - this.player.hp);
                    this.player.hp += restored;
                    this.combatText.showBanner('▰ GG · Giggles’ emergency field kit restores ' + Math.round(restored) + ' health. Keep going only if you want to.');
                }

                // Clean dead enemies & drop loot
                this.enemies.forEach(e => {
                    if (e.hp <= 0 && !e.dying && !e.gone) {
                        const greedMult = this.armoryRanks.greed ? (1.0 + this.armoryRanks.greed * 0.25) : 1.0;
                        const difficulty = DifficultyData[this.difficulty] || DifficultyData.normal;
                        const goldGain = Math.round((e.isBoss ? 150 : 15) * greedMult * difficulty.lootMultiplier);
                        const xpGain = Math.round((e.isBoss ? 120 : 25) * difficulty.xpMultiplier * this.getMissionScaleMult());

                        this.gold += goldGain;
                        this.kills++;
                        this.killCredits = (this.killCredits || 0) + (e.isBoss ? 25 : (e.elite ? 5 : 2));
                        this.player.addXp(xpGain);
                        if (window.DevDocMechanics && typeof window.DevDocMechanics.onEnemyKilled === 'function') {
                            window.DevDocMechanics.onEnemyKilled(e, this);
                        }
                        this.vfx.spawnBlood(e.x, e.y, e.bloodColor);
                        if (e.isBoss && this.vfx.spawnDeathBurst) this.vfx.spawnDeathBurst(e.x, e.y, e.name, 30);
                        if (this.weaponLoot) this.weaponLoot.maybeDropFromEnemy(this.scene, e, this.floor);
                        if (this.inventory) this.inventory.maybeDropFoodFromEnemy(e, this);

                        // Check Story Mission objectives (all modes, not just turn-based)
                        if (this.currentMission) {
                            this.checkStoryObjectives(e);
                        }

                        // Drop loot
                        const loot = new LootItem(e.x, e.y, (Math.random() < 0.25 ? 'potion' : 'gold'), goldGain);
                        this.scene.add(loot.group3d);
                        this.loot.push(loot);

                        if (e.isBoss) {
                            this.activeBoss = null;
                            this.audio.playSfx('levelup');
                            this.combatText.showBanner('🔓 BOSS DEFEATED! THE STAIRS DOWN ARE UNSEALED!');
                            const bossBar = document.getElementById('bossBarContainer');
                            if (bossBar) bossBar.classList.add('hidden');
                        }

                        this.beginEnemyDeath(e);
                    }
                });
                this.enemies = this.enemies.filter(e => e.hp > 0 || (e.dying > 0 && !e.gone));

                // Update Boss health bar
                if (this.activeBoss) {
                    const percent = Math.max(0, (this.activeBoss.hp / this.activeBoss.maxHp) * 100);
                    document.getElementById('bossHpBar').style.width = `${percent}%`;
                    document.getElementById('bossHpText').textContent = `${Math.round(this.activeBoss.hp)} / ${Math.round(this.activeBoss.maxHp)}`;
                }

                // Update Projectiles
                this.projectiles.forEach(p => {
                    p.update(effectiveDt, this.dungeon);
                    if (p.isPlayer) {
                        this.enemies.forEach(e => {
                            const dist = Math.hypot(e.x - p.x, e.y - p.z);
                            if (dist < e.radius + p.radius) {
                                p.dead = true;
                                this.applyHitToEnemy(e, p.dmg, new THREE.Vector3(p.vx, 0, p.vz).normalize(), { x: p.x, y: p.y, z: p.z });
                            }
                        });
                    } else {
                        const dist = Math.hypot(this.player.x - p.x, this.player.y - p.z);
                        if (dist < this.player.radius + p.radius) {
                            p.dead = true;
                            this.player.takeDamage(p.dmg);
                        }
                    }
                });
                this.projectiles.filter(p => p.dead).forEach(p => { this.scene.remove(p.mesh); p.dispose(); });
                this.projectiles = this.projectiles.filter(p => !p.dead);

                // Update Loot Pickups
                const pickupRange = parseFloat(document.getElementById('settingsPickupRange').value) * 24 || 120;
                this.loot.forEach(l => {
                    l.update(effectiveDt, this.player, pickupRange);
                    const dist = Math.hypot(this.player.x - l.x, this.player.y - l.y);
                    if (dist < this.player.radius + l.radius && l.canReach(this.player)) {
                        if (l.type === 'potion') {
                            this.player.potions = Math.min(5, this.player.potions + 1);
                            this.audio.playSfx('potion');
                            this.combatText.spawnText(this.player.x, 20, this.player.y, '+1 POTION', 'heal');
                        } else {
                            this.gold += l.value;
                            this.audio.playSfx('loot');
                            this.combatText.spawnText(this.player.x, 20, this.player.y, `+${l.value} Gold`, 'crit');
                        }
                        l.picked = true;
                        l.destroy();
                    }
                });
                this.loot = this.loot.filter(l => !l.picked);

                // Stairs Downwards Descent check (realtime)
                const stairsRoom = this.dungeon.stairsRoom || this.dungeon.rooms.find(r => r.hasStairsDown || r.type === 'safespace' || r.type === 'boss');
                if (stairsRoom && (!this.activeBoss || this.activeBoss.hp <= 0)) {
                    const sx = this.dungeon.stairsPos ? this.dungeon.stairsPos.x : (stairsRoom.cx * 48 + 24);
                    const sy = this.dungeon.stairsPos ? this.dungeon.stairsPos.y : (stairsRoom.cy * 48 + 24);
                    if (Math.hypot(this.player.x - sx, this.player.y - sy) < 46) {
                        this.floorIndex++;
                        this.buildDungeonLayer();
                        this.combatText.showBanner(`⬇ DESCENDED STAIRS TO LAYER ${this.floorIndex}`);
                        this.audio.playSfx('spell', 1.3);
                    }
                }
            }

            // Turn-based per-frame follow: the realtime block above is
            // skipped in turn mode, so drive its time-based follow-ups here
            // with real dt (runs in every mode, gates inside).
            if (this.controlMode === 'turnbased' && this.player) {
                // Camera height follows stairs instead of sticking; clamp upward immediately so we never dip below a raised floor.
                if (typeof this.player.gy === 'number') {
                    if (this.player.yElevation < this.player.gy) {
                        this.player.yElevation = this.player.gy;
                    } else if (this.player.yElevation > this.player.gy) {
                        const fk = Math.min(1, dt * 8);
                        this.player.yElevation += (this.player.gy - this.player.yElevation) * fk;
                        if (Math.abs(this.player.yElevation - this.player.gy) < 0.5) this.player.yElevation = this.player.gy;
                    }
                }
                // Jump arc clock.
                const tj = this.player.turnJump;
                if (tj) {
                    tj.t += dt;
                    if (tj.t >= tj.dur) this.player.turnJump = null;
                }
                this._turnJumpArc = tj ? Math.sin(Math.PI * Math.min(1, tj.t / tj.dur)) * tj.peak : 0;
                // Enemy mesh easing: logic moves in discrete steps, so glide
                // each mesh toward its logic position (heights included, so
                // terrace enemies stop dropping to y=0).
                const ek = Math.min(1, dt * 7);
                this.enemies.forEach(e => {
                    if (!e.group3d || e.gone) return;
                    if (e.dying > 0) {
                        e.dying -= dt;
                        const dp = Math.min(1, 1 - Math.max(0, e.dying) / 0.45);
                        e.group3d.rotation.x = -(dp * dp) * (Math.PI / 2) * 0.92;
                        if (e.dying <= 0) {
                            e.gone = true;
                            try { e.destroy(); } catch (_) {}
                        }
                        return;
                    }
                    if (e.hp <= 0) return;
                    const g = e.group3d.position;
                    const mx = e.x - g.x;
                    const mz = e.y - g.z;
                    const moved = Math.hypot(mx, mz);
                    g.x += mx * ek;
                    g.z += mz * ek;
                    const egy = (typeof e.gy === 'number' ? e.gy : 0) + Math.max(0, e.altY || 0);
                    g.y += (egy - g.y) * ek;
                    if (e.spawnT < 1) e.spawnT = Math.min(1, e.spawnT + dt * 3.5);
                    if (e.hitPop > 0) e.hitPop = Math.max(0, e.hitPop - dt * 6);
                    if (e.strikeT > 0) e.strikeT = Math.max(0, e.strikeT - dt);
                    if (e.squashT > 0) e.squashT = Math.max(0, e.squashT - dt);
                    if (moved > 0.5) {
                        e.walkPhase = ((e.walkPhase || 0) + moved / 9) % (Math.PI * 2);
                        const sw = Math.sin(e.walkPhase) * 0.55;
                        if (e.leftLeg && e.rightLeg) {
                            e.leftLeg.rotation.x = sw * 0.65;
                            e.rightLeg.rotation.x = -sw * 0.65;
                        }
                    }
                });
                // Companion mesh easing: takeTurn moves ally logic discretely.
                if (window.SquadAllies && window.SquadAllies.allies) {
                    window.SquadAllies.allies.forEach(al => {
                        if (!al.mesh || al.gone) return;
                        if (al.strikeT > 0) al.strikeT = Math.max(0, al.strikeT - dt);
                        const am = al.mesh.position;
                        am.x += (al.x - am.x) * ek;
                        am.z += (al.y - am.z) * ek;
                        const aagy = (typeof al.gy === 'number' ? al.gy : 0) + Math.abs(Math.sin(al.bobT || 0)) * 1.0;
                        am.y += (aagy - am.y) * ek;
                    });
                }
                // Turn-mode Havok mesh sync every frame (bodies only move
                // on the once-per-turn step in the enemy phase below).
                try {
                    if (window.GraveGainHavok && typeof window.GraveGainHavok.sync === 'function') {
                        window.GraveGainHavok.sync();
                    }
                } catch (_) {}
                // Swing / recoil / trail animation runs on real time so turn
                // attacks read the same as realtime ones.
                if (window.FPCombatFeel && typeof window.FPCombatFeel.update === 'function' && this.camera3d) {
                    const lowStamina = this.player && this.player.stamina < 25;
                    window.FPCombatFeel.update(dt, this.camera3d, false, lowStamina);
                }
            } else {
                this._turnJumpArc = 0;
            }

            // Update weapon viewmodel animation (Vermintide 2 style 3-hit combo + smooth guard)
            if (this.weaponGroup) {
                const animDt = effectiveDt > 0 ? effectiveDt : dt * 1.5;
                this.weaponBobPhase = ((this.weaponBobPhase || 0) + animDt * 3) % (Math.PI * 20);
                if (this.comboResetTimer > 0) {
                    this.comboResetTimer -= animDt;
                    if (this.comboResetTimer <= 0) this.comboStep = 0;
                }

                const mh = this.weaponGroup.mainHand;
                const wasSwinging = this.swingTime > 0;
                this.swingTime = Math.max(0, this.swingTime - animDt);
                if (wasSwinging && mh) {
                    const p = Math.min(1, Math.max(0, (this.swingDuration - this.swingTime) / this.swingDuration));
                    // Snappy ease-out swing curve
                    const snap = p < 0.25 ? (p / 0.25) : 1 - Math.pow((p - 0.25) / 0.75, 2);
                    const step = this.activeComboStep || 0;
                    const activeWpn = this.getActiveWeapon();
                    const style = (this.activeWeaponSlot > 0 && activeWpn && window.GraveGainWeaponLoot?.getAttackProfile)
                        ? window.GraveGainWeaponLoot.getAttackProfile(activeWpn.archetype).animStyle
                        : 'slash';

                    if (style === 'thrust') {
                        // Crisp forward lunge-stab
                        mh.position.set(2.4 - snap * 1.4, -2.5 + snap * 0.6, -6.5 - snap * 4.5);
                        mh.rotation.set(-Math.PI / 2.2, snap * 0.4, -Math.PI / 10);
                    } else if (style === 'spin') {
                        // 360-degree whirl / chakram throw
                        mh.position.set(2.8 - snap * 2.2, -2.5 + Math.sin(p * Math.PI) * 1.2, -6.5 - snap * 2.0);
                        mh.rotation.set(-Math.PI / 4, p * Math.PI * 2, -Math.PI / 7 - snap * 0.8);
                    } else if (style === 'smash') {
                        // High windup + heavy downward ground-slam
                        const raise = p < 0.35 ? (p / 0.35) : 1;
                        const slam = p >= 0.35 ? Math.min(1, (p - 0.35) / 0.3) : 0;
                        mh.position.set(2.8 - raise * 1.6, -2.8 + raise * 2.4 - slam * 3.8, -6.5 - slam * 2.0);
                        mh.rotation.set(-Math.PI / 4 + raise * 0.75 - slam * 1.75, 0, -Math.PI / 7);
                    } else if (style === 'cast') {
                        // Arcane raise & forward pulse
                        mh.position.set(2.4 - snap * 1.0, -2.4 + snap * 1.6, -6.5 - snap * 2.2);
                        mh.rotation.set(-Math.PI / 5 - snap * 0.45, 0, -Math.PI / 9);
                    } else if (style === 'recoil') {
                        // Crisp kickback recoil & muzzle rise
                        mh.position.set(2.6, -2.6 + snap * 0.5, -6.5 + snap * 2.4);
                        mh.rotation.set(-Math.PI / 4 + snap * 0.45, 0, -Math.PI / 7);
                    } else if (style === 'flurry') {
                        // Ultra-fast dual cross-slash
                        const dir = step % 2 === 0 ? 1 : -1;
                        mh.position.set(2.8 - dir * snap * 4.5, -2.6 + Math.sin(p * Math.PI * 2) * 0.9, -6.5 - snap * 1.8);
                        mh.rotation.set(-Math.PI / 4 - snap * 0.5, dir * snap * 0.8, -Math.PI / 7 - dir * snap * 1.8);
                    } else if (step === 0) {
                        // Right-to-left diagonal cleave
                        mh.position.set(3.4 - snap * 6.4, -2.2 + Math.sin(p * Math.PI) * 1.1 - snap * 0.9, -6.5 - snap * 1.2);
                        mh.rotation.set(-Math.PI / 4 - snap * 0.65, snap * 0.55, -Math.PI / 7 - snap * 1.65);
                    } else if (step === 1) {
                        // Left-to-right backhand slash
                        mh.position.set(-3.0 + snap * 6.4, -3.1 + Math.sin(p * Math.PI) * 1.2, -6.5 - snap * 1.2);
                        mh.rotation.set(-Math.PI / 4 - snap * 0.45, -0.5 + snap * 1.0, 1.15 - snap * 1.85);
                    } else {
                        // Heavy overhead finisher
                        const raise = p < 0.3 ? (p / 0.3) : 1;
                        const slam = p >= 0.3 ? Math.min(1, (p - 0.3) / 0.35) : 0;
                        mh.position.set(2.8 - raise * 2.0, -2.8 + raise * 1.8 - slam * 3.2, -6.5 - slam * 1.8);
                        mh.rotation.set(-Math.PI / 4 + raise * 0.6 - slam * 1.55, 0, -Math.PI / 7 + raise * 0.25);
                    }
                    // Ease into the strike and return to the ready pose before chaining.
                    const blend = Math.min(1, p / 0.12, (1 - p) / 0.3);
                    mh.position.set(2.8 + (mh.position.x - 2.8) * blend,
                        -2.8 + (mh.position.y + 2.8) * blend, -6.5 + (mh.position.z + 6.5) * blend);
                    mh.rotation.set(-Math.PI / 4 + (mh.rotation.x + Math.PI / 4) * blend,
                        style === 'spin' && p < 1 ? mh.rotation.y : mh.rotation.y * blend,
                        -Math.PI / 7 + (mh.rotation.z + Math.PI / 7) * blend);
                } else if (mh) {
                    // Idle breathing + figure-8 walk bobbing
                    const idleBlend = 1 - Math.exp(-14 * animDt);
                    const t = this.weaponBobPhase;
                    const isMoving = this.player && (Math.abs(this.player.vx || 0) > 10 || Math.abs(this.player.vy || 0) > 10);
                    const bobX = isMoving ? Math.cos(t * 2.2) * 0.28 : 0;
                    const bobY = isMoving ? Math.abs(Math.sin(t * 2.2)) * 0.32 : Math.sin(t) * 0.14;
                    mh.position.x += (2.8 + bobX - mh.position.x) * idleBlend;
                    mh.position.y += (-2.8 + bobY - mh.position.y) * idleBlend;
                    mh.position.z += (-6.5 - mh.position.z) * idleBlend;
                    mh.rotation.x += (-Math.PI / 4 - mh.rotation.x) * idleBlend;
                    mh.rotation.y += (0 - mh.rotation.y) * idleBlend;
                    mh.rotation.z += (-Math.PI / 7 - mh.rotation.z) * idleBlend;
                }

                if (this.weaponGroup.offHand) {
                    const oh = this.weaponGroup.offHand;
                    const lerpAmt = 1 - Math.exp(-16 * animDt);
                    if (this.player.isBlocking) {
                        oh.position.x += (-1.0 - oh.position.x) * lerpAmt;
                        oh.position.y += (-1.8 - oh.position.y) * lerpAmt;
                        oh.position.z += (-4.5 - oh.position.z) * lerpAmt;
                        oh.rotation.x += (0 - oh.rotation.x) * lerpAmt;
                        oh.rotation.y += (0 - oh.rotation.y) * lerpAmt;
                        oh.rotation.z += (0 - oh.rotation.z) * lerpAmt;
                    } else {
                        oh.position.x += (-4.4 - oh.position.x) * lerpAmt;
                        oh.position.y += (-4.6 - oh.position.y) * lerpAmt;
                        oh.position.z += (-6.5 - oh.position.z) * lerpAmt;
                        oh.rotation.x += (0.25 - oh.rotation.x) * lerpAmt;
                        oh.rotation.y += (Math.PI / 4 - oh.rotation.y) * lerpAmt;
                        oh.rotation.z += (0.15 - oh.rotation.z) * lerpAmt;
                    }
                }
            }

            // Torches gentle flicker (only lit torches; unlit rooms keep sprites).
            // Occasional ember particles on non-potato presets.
            const dynamicLights = document.getElementById('settingsDynamicLights').checked;
            const gfxName = (this.gfxPreset && this.gfxPreset.name) || 'balanced';
            this.torchPhase = ((this.torchPhase || 0) + dt * 8) % (Math.PI * 2);
            this.torches.forEach(t => {
                if (!t.light) return;
                const f = Math.sin(this.torchPhase + t.seed);
                t.light.intensity = dynamicLights ? t.baseIntensity + f * 0.4 : t.baseIntensity;
            });
            try {
                if (gfxName !== 'potato' && this.vfx && typeof this.vfx.spawnTorchEmber === 'function' && this.torches.length) {
                    const t = this.torches[(Math.random() * this.torches.length) | 0];
                    if (t && t.sprite) {
                        this.vfx.spawnTorchEmber(t.sprite.position.x, t.sprite.position.y, t.sprite.position.z, 1);
                    }
                }
            } catch (_) { /* embers are garnish */ }

            // Camera orientation & follow
            this.cameraController.update(dt);
            this.camera3d.rotation.order = 'YXZ';
            this.camera3d.rotation.y = this.player.yaw + this.cameraController.punchX;
            this.camera3d.rotation.x = this.player.pitch + this.cameraController.punchY;

            let shakeOffset = new THREE.Vector3(0, 0, 0);
            if (isShake && this.cameraController.shake > 0) {
                const s = this.cameraController.shake * 0.15;
                shakeOffset.set((Math.random() * 2 - 1) * s, (Math.random() * 2 - 1) * s, (Math.random() * 2 - 1) * s);
            }

            // Turn-based camera: ease toward the player (steps/jumps read as
            // motion, not cuts). Snap on floor rebuilds / mode switches.
            const jumpArc = this._turnJumpArc || 0;
            if (this.controlMode === 'turnbased' && !this._snapCamera) {
                const ck = Math.min(1, dt * 10);
                const cp = this.camera3d.position;
                cp.x += (this.player.x - cp.x) * ck;
                cp.z += (this.player.y - cp.z) * ck;
                cp.y += ((this.player.yElevation + 28 + jumpArc) - cp.y) * ck;
                cp.add(shakeOffset);
            } else {
                this.camera3d.position.set(this.player.x, this.player.yElevation + 28 + jumpArc, this.player.y).add(shakeOffset);
                this._snapCamera = false;
            }

            // Synchronize player lantern and flashlight
            this.playerLantern.position.copy(this.camera3d.position);
            this.flashlight.position.copy(this.camera3d.position);

            const forward = new THREE.Vector3();
            this.camera3d.getWorldDirection(forward);
            this.flashlightTarget.position.copy(this.camera3d.position).add(forward.multiplyScalar(100));

            this.vfx.update(effectiveDt > 0 ? effectiveDt : dt * 0.1);
            // Havok rigid bodies step + sync (skips itself while paused).
            try {
                if (window.GraveGainHavok && typeof window.GraveGainHavok.step === 'function') {
                    // The player shoulders rolling barrels out of the way.
                    // Adoption is lazy here too (WASM can still be loading
                    // at floor build); adoptProp dedupes by mesh.
                    if (effectiveDt > 0 && this.controlMode !== 'turnbased' && this.player && !this.player.isDead) {
                        for (const prop of (this.props || [])) {
                            if (!prop || prop.broken || prop.type !== 'barrel') continue;
                            try {
                                window.GraveGainHavok.adoptProp(this.scene, prop, 'cylinder', { r: 14, y0: 0, y1: 30 });
                            } catch (_) {}
                            const dx = prop.x - this.player.x, dz = prop.z - this.player.y;
                            const d = Math.hypot(dx, dz);
                            if (d > 0.01 && d < 34) {
                                window.GraveGainHavok.shoveMesh(prop.group3d, dx / d * 170, dz / d * 170, 150, 14);
                            }
                        }
                    }
                    window.GraveGainHavok.step(effectiveDt);
                    window.GraveGainHavok.sync();
                }
            } catch (_) {}
            if (window.LevelDecor && typeof window.LevelDecor.tick === 'function') {
                const locked = this.activeBoss?.hp > 0;
                if (this.exitPortal) this.exitPortal.visible = !locked;
                if (this.stairsSeal) this.stairsSeal.visible = locked;
                if (this.lockedExitMarker) this.lockedExitMarker.visible = locked;
                try { window.LevelDecor.tick(effectiveDt > 0 ? effectiveDt : dt * 0.1, locked, this.animatedRoomProps); } catch (_) {}
            }
            // Live multi-biome atmosphere transition as player moves between biome wings
            try {
                if (this.dungeon && this.dungeon.biomeMap && this.dungeon.biomes && this.player) {
                    const gs = this.dungeon.gridSize;
                    const ptx = Math.max(0, Math.min(gs - 1, Math.floor(this.player.x / 48)));
                    const pty = Math.max(0, Math.min(gs - 1, Math.floor(this.player.y / 48)));
                    const bIdx = this.dungeon.biomeMap[pty * gs + ptx] || 0;
                    const biomeKey = this.dungeon.biomes[bIdx] || this.dungeon.theme;
                    const bCfg = DungeonGenerator.getThemeConfig ? DungeonGenerator.getThemeConfig(biomeKey) : null;
                    if (biomeKey && biomeKey !== this.currentBiome) {
                        this.currentBiome = biomeKey;
                        this.currentBiomeLabel = (bCfg && bCfg.label) || biomeKey;
                        if (this.combatText && this.player) {
                            this.combatText.spawnText(this.player.x, 30, this.player.y, `BIOME: ${this.currentBiomeLabel.toUpperCase()}`, 'block');
                        }
                    }
                    if (bCfg && bCfg.atmosphere) {
                        const lerpK = Math.min(1, dt * 2.5);
                        if (this.scene.fog) {
                            this._targetFogColor = this._targetFogColor || new THREE.Color();
                            this._targetFogColor.setHex(bCfg.atmosphere.fogColor);
                            this.scene.fog.color.lerp(this._targetFogColor, lerpK);
                            this.scene.fog.density += (bCfg.atmosphere.fogDensity - this.scene.fog.density) * lerpK;
                            if (this.scene.background && this.scene.background.lerp) {
                                this.scene.background.lerp(this._targetFogColor, lerpK);
                            }
                        }
                        if (this.ambientLight) {
                            this._targetAmbColor = this._targetAmbColor || new THREE.Color();
                            this._targetAmbColor.setHex(bCfg.atmosphere.ambientColor);
                            this.ambientLight.color.lerp(this._targetAmbColor, lerpK);
                        }
                    }
                }
            } catch (_) {}
            // Hazard overlays breathe: lava/crystal/sparkite glow pulses.
            const tNow = (typeof performance !== 'undefined' ? performance.now() : 0) / 1000;
            if (this.animOverlayMats && this.animOverlayMats.length) {
                for (let ai = 0; ai < this.animOverlayMats.length; ai++) {
                    const a = this.animOverlayMats[ai];
                    try { a.mat.emissiveIntensity = Math.max(0.05, a.base + Math.sin(tNow * a.speed + a.phase) * a.amp); } catch (_) {}
                }
            }
            if (this.animWaterMats && this.animWaterMats.length) {
                for (let ai = 0; ai < this.animWaterMats.length; ai++) {
                    const a = this.animWaterMats[ai];
                    try { a.mat.opacity = Math.max(0.4, a.base + Math.sin(tNow * a.speed + a.phase) * a.amp); } catch (_) {}
                }
            }
            if (this.weaponLoot) this.weaponLoot.update(dt, this.player, this.scene);
            this.updateNav(effectiveDt);
            if (this.aiSpectator) this.updateAiSpectator(effectiveDt);
            this.updateHUD();
            this.drawMinimap();
        }

        navTileWalkable(tx, ty) {
            const g = this.dungeon && this.dungeon.grid;
            if (!g || tx < 0 || ty < 0 || tx >= this.dungeon.gridSize || ty >= this.dungeon.gridSize) return false;
            const cell = g[tx][ty];
            return cell !== 1;
        }

        // BFS from the player over walkable tiles. Stops at the first tile
        // matching isTarget (nearest by navigable distance). Returns
        // { path: [{x, y}...], found: {x, y} | null }.
        bfsRoute(isTarget, maxIter, avoidHazards = true) {
            const size = this.dungeon.gridSize;
            const sx = Math.floor(this.player.x / 48);
            const sy = Math.floor(this.player.y / 48);
            if (sx < 0 || sy < 0 || sx >= size || sy >= size) return { path: [], found: null };
            const seen = new Uint8Array(size * size);
            const parent = new Int32Array(size * size).fill(-1);
            const queue = [sy * size + sx];
            seen[sy * size + sx] = 1;
            let head = 0;
            let found = -1;
            const budget = maxIter || 4900;
            const physics = window.GraveGainPhysicsController;
            const dwarf = String(this.player.race || '').toLowerCase() === 'dwarf';
            let iter = 0;
            while (head < queue.length && iter++ < budget) {
                const cur = queue[head++];
                const cx = cur % size;
                const cy = (cur / size) | 0;
                if ((cx !== sx || cy !== sy) && isTarget(cx, cy)) {
                    found = cur;
                    break;
                }
                const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
                for (let i = 0; i < 4; i++) {
                    const nx = cx + nb[i][0];
                    const ny = cy + nb[i][1];
                    if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
                    const ni = ny * size + nx;
                    if (seen[ni] || !this.navTileWalkable(nx, ny)) continue;
                    const tile = this.dungeon.grid[nx][ny];
                    if (avoidHazards && (tile === 4 || (tile === 3 && !dwarf))) continue;
                    if (!physics.stepReachable(this.dungeon, cx * 48 + 24, cy * 48 + 24,
                        nx * 48 + 24, ny * 48 + 24)) continue;
                    seen[ni] = 1;
                    parent[ni] = cur;
                    queue.push(ni);
                }
            }
            if (found < 0) return avoidHazards ? this.bfsRoute(isTarget, maxIter, false) : { path: [], found: null };
            const path = [];
            let cur = found;
            while (cur >= 0 && path.length < 400) {
                path.push({ x: cur % size, y: (cur / size) | 0 });
                cur = parent[cur];
            }
            path.reverse();
            return { path, found: { x: found % size, y: (found / size) | 0 } };
        }

        computeNavTarget() {
            if (!this.dungeon || !this.player || this.player.isDead) {
                this.navPath = [];
                this.navTarget = null;
                return;
            }
            const boss = this.activeBoss && this.activeBoss.hp > 0 ? this.activeBoss : null;
            if (boss) {
                const bx = Math.floor(boss.x / 48);
                const by = Math.floor(boss.y / 48);
                const r = this.bfsRoute((x, y) => x === bx && y === by);
                this.navPath = r.path;
                this.navTarget = { kind: 'boss', name: `${boss.name || 'WARDEN'} · UNSEAL STAIRS`, x: boss.x, y: boss.y, tile: r.found };
                return;
            }
            const exitRoom = this.dungeon.stairsRoom || this.dungeon.rooms.find(room => room.hasStairsDown || room.type === 'safespace' || room.type === 'boss');
            if (exitRoom) {
                const ex = this.dungeon.stairsPos ? this.dungeon.stairsPos.x : (exitRoom.cx * 48 + 24);
                const ey = this.dungeon.stairsPos ? this.dungeon.stairsPos.y : (exitRoom.cy * 48 + 24);
                const tx = this.dungeon.stairsPos ? this.dungeon.stairsPos.tx : exitRoom.cx;
                const ty = this.dungeon.stairsPos ? this.dungeon.stairsPos.ty : exitRoom.cy;
                const r = this.bfsRoute((x, y) => x === tx && y === ty);
                this.navPath = r.path;
                this.navTarget = { kind: 'stairs', name: 'STAIRS DOWN', x: ex, y: ey, tile: r.found || { x: tx, y: ty } };
                return;
            }
            this.navPath = [];
            this.navTarget = null;
        }

        markVisitedAroundPlayer() {
            const g = this.dungeon;
            if (!g || !g.visited) return;
            const size = g.gridSize;
            const px = Math.floor(this.player.x / 48);
            const py = Math.floor(this.player.y / 48);
            for (let x = px - 6; x <= px + 6; x++) {
                for (let y = py - 6; y <= py + 6; y++) {
                    if (x >= 0 && y >= 0 && x < size && y < size) g.visited[y * size + x] = 1;
                }
            }
        }

        updateNav(dt) {
            if (!this.dungeon || !this.player || this.player.isDead) {
                if (this.navBeacon) this.navBeacon.visible = false;
                return;
            }
            // Advance as soon as the player reaches a waypoint so the pilot,
            // beacon, and auto-walk all use the next leg between searches.
            while (this.navPath?.length > 1) {
                const next = this.navPath[1];
                const distance = Math.hypot(next.x * 48 + 24 - this.player.x, next.y * 48 + 24 - this.player.y);
                if (distance > 7) break;
                this.navPath.shift();
            }
            this.navTimer = (this.navTimer || 0) - dt;
            if (this.navTimer <= 0) {
                this.navTimer = 0.4;
                this.markVisitedAroundPlayer();
                this.computeNavTarget();
            }
            // Waypoint beacon: next step along the route.
            const beacon = this.navBeacon;
            if (beacon) {
                const step = (this.navPath && this.navPath.length > 1) ? this.navPath[1] : null;
                if (step && this.navTarget) {
                    beacon.visible = true;
                    let bgY = 30;
                    try {
                        const PC = window.GraveGainPhysicsController;
                        if (PC && PC.groundHeightAt) bgY += PC.groundHeightAt(this.dungeon, step.x * 48 + 24, step.y * 48 + 24);
                    } catch (_) {}
                    beacon.position.set(step.x * 48 + 24, bgY + Math.sin(performance.now() / 280) * 4, step.y * 48 + 24);
                    beacon.rotation.y += dt * 2.4;
                } else {
                    beacon.visible = false;
                }
            }
            // Auto-walk (realtime only, never overrides the player's own input).
            if (this.autoNav && !this.aiSpectator && this.navTarget && this.controlMode === 'realtime') {
                const keys = this.input.keys || {};
                const manual = keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD ||
                    keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || keys.Space;
                if (!manual && !(this.swingTime > 0)) {
                    const step = (this.navPath && this.navPath.length > 1)
                        ? { x: this.navPath[1].x * 48 + 24, y: this.navPath[1].y * 48 + 24 }
                        : { x: this.navTarget.x, y: this.navTarget.y };
                    const dx = step.x - this.player.x;
                    const dy = step.y - this.player.y;
                    const dist = Math.hypot(dx, dy);
                    const arrive = this.navTarget.kind === 'enemy' || this.navTarget.kind === 'boss' ? 46 : 40;
                    const tDist = Math.hypot(this.navTarget.x - this.player.x, this.navTarget.y - this.player.y);
                    if (tDist > arrive && dist > 4) {
                        const sp = (this.player.speed || 150) * 0.8 * dt;
                        this.physics.moveEntityWithCollision(this.player, (dx / dist) * sp, (dy / dist) * sp, this.dungeon);
                    }
                }
            }
        }

        drawMinimap() {
            if (!this.minimapCtx || !this.dungeon || !this.player) return;
            const ctx = this.minimapCtx;
            const w = this.minimapCanvas.width;
            const h = this.minimapCanvas.height;

            ctx.clearRect(0, 0, w, h);

            // Centered on player
            const scale = 0.45;
            const cx = w / 2;
            const cy = h / 2;

            ctx.save();
            ctx.translate(cx, cy);

            // Draw rooms & corridors (fog-of-war: unvisited stays dark;
            // brighter quads sit on higher terraces).
            const seen = this.dungeon.visited;
            const size = this.dungeon.gridSize;
            const tilePixels = 48 * scale;
            const minX = Math.max(0, Math.floor((this.player.x - cx / scale) / 48));
            const minY = Math.max(0, Math.floor((this.player.y - cy / scale) / 48));
            const maxX = Math.min(size - 1, Math.floor((this.player.x + cx / scale) / 48));
            const maxY = Math.min(size - 1, Math.floor((this.player.y + cy / scale) / 48));
            const bMap = this.dungeon.biomeMap;
            const biomes = this.dungeon.biomes;
            for (let x = minX; x <= maxX; x++) {
                for (let y = minY; y <= maxY; y++) {
                    const index = y * size + x;
                    const tile = this.dungeon.grid[x][y];
                    if (tile === 1 || !seen?.[index]) continue;
                    const tileBiome = (bMap && biomes) ? biomes[bMap[index] || 0] : null;
                    ctx.fillStyle = window.LevelDecor.mapTileColor(tile, this.dungeon.heights?.[index] || 0, tileBiome);
                    const mx = (x * 48 - this.player.x) * scale;
                    const my = (y * 48 - this.player.y) * scale;
                    ctx.fillRect(mx + 0.5, my + 0.5, tilePixels - 1, tilePixels - 1);
                }
            }

            if ((this.autoNav || this.aiSpectator) && this.navPath?.length > 1) {
                ctx.beginPath();
                ctx.moveTo(0, 0);
                for (let i = 1; i < Math.min(this.navPath.length, 9); i++) {
                    const tile = this.navPath[i];
                    if (!seen?.[tile.y * size + tile.x]) break;
                    ctx.lineTo((tile.x * 48 + 24 - this.player.x) * scale,
                        (tile.y * 48 + 24 - this.player.y) * scale);
                }
                ctx.strokeStyle = '#fbbf24';
                ctx.lineWidth = 2;
                ctx.setLineDash([4, 3]);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            // Draw enemies
            ctx.fillStyle = '#ef4444';
            this.enemies.forEach(e => {
                if (e.hp <= 0) return;
                const ex = (e.x - this.player.x) * scale;
                const ey = (e.y - this.player.y) * scale;
                if (Math.abs(ex) > cx + 6 || Math.abs(ey) > cy + 6) return;
                ctx.beginPath();
                ctx.arc(ex, ey, e.isBoss ? 6 : 3, 0, Math.PI * 2);
                ctx.fill();
            });

            const boss = this.activeBoss && this.activeBoss.hp > 0 ? this.activeBoss : null;
            const exitRoom = this.dungeon.stairsRoom || this.dungeon.rooms.find(room => room.hasStairsDown || room.type === 'safespace' || room.type === 'boss');
            const objective = boss || (exitRoom && { x: exitRoom.cx * 48 + 24, y: exitRoom.cy * 48 + 24 });
            const stairsIdx = exitRoom ? (exitRoom.cy * size + exitRoom.cx) : -1;
            const stairsSeen = !!(stairsIdx >= 0 && seen && seen[stairsIdx]);
            const label = boss ? 'BOSS · STAIRS SEALED' : stairsSeen ? 'STAIRS DOWN FOUND' : 'FIND STAIRS DOWN';
            if (this.minimapLabel && this.minimapLabel.textContent !== label) this.minimapLabel.textContent = label;

            if (objective) {
                const x = (objective.x - this.player.x) * scale;
                const y = (objective.y - this.player.y) * scale;
                const clampToMap = Math.max(1, Math.abs(x) / (cx - 11), Math.abs(y) / (cy - 22));
                const mx = x / clampToMap;
                const my = y / clampToMap;
                ctx.fillStyle = boss ? '#fb923c' : '#38bdf8';
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(mx, my, 8, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#0f172a';
                ctx.font = 'bold 12px system-ui';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(boss ? '!' : '↓', mx, my);
            }

            // Draw player arrow in center
            ctx.restore();
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(-this.player.yaw + Math.PI / 2);

            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.moveTo(0, -7);
            ctx.lineTo(5, 5);
            ctx.lineTo(0, 2);
            ctx.lineTo(-5, 5);
            ctx.closePath();
            ctx.fill();

            ctx.restore();
        }

        flashDamage(critical) {
            try {
                const el = document.getElementById('damageFlash');
                if (!el) return;
                el.classList.toggle('critical', !!critical);
                el.classList.remove('hit');
                void el.offsetWidth;
                el.classList.add('hit');
                clearTimeout(this._flashT);
                this._flashT = setTimeout(() => el.classList.remove('hit'), 110);
            } catch (_) {}
        }

        updateHUD() {
            this.updateUpgradeButton();
            try { this._syncSpectatorButtonVisibility(); } catch (_) {}
            if (!this.player) return;

            document.getElementById('hudHpBar').style.width = `${Math.max(0, (this.player.hp / this.player.maxHp) * 100)}%`;
            document.getElementById('hudHpText').textContent = `${Math.round(this.player.hp)}/${this.player.maxHp}`;

            document.getElementById('hudStaminaBar').style.width = `${(this.player.stamina / this.player.maxStamina) * 100}%`;
            document.getElementById('hudStaminaText').textContent = `${Math.round(this.player.stamina)}/${this.player.maxStamina}`;

            document.getElementById('hudXpBar').style.width = `${Math.min(100, (this.player.xp / this.player.xpNext) * 100)}%`;
            document.getElementById('hudXpText').textContent = `${this.player.xp}/${this.player.xpNext}`;
            document.getElementById('hudLevelBadge').textContent = `LV ${this.player.level}`;

            document.getElementById('hudPotionCount').textContent = this.player.potions;
            const mobPot = document.getElementById('mobilePotionCount');
            if (mobPot) mobPot.textContent = this.player.potions;

            // Mobile ability cooldown badge (Crypt-stick cluster): show
            // remaining seconds and dim the button while on cooldown.
            const mobAbilityCd = document.getElementById('mobileAbilityCd');
            if (mobAbilityCd) mobAbilityCd.textContent = this.player.abilityCooldown > 0 ? Math.ceil(this.player.abilityCooldown) : '';
            const mobAbilityBtn = document.getElementById('mobileAbilityBtn');
            if (mobAbilityBtn) mobAbilityBtn.style.opacity = this.player.abilityCooldown > 0 ? '0.45' : '1';

            const resBar = document.getElementById('hudResourceBar');
            const resLabel = document.getElementById('hudResourceLabel');
            const resText = document.getElementById('hudResourceText');

            if (this.player.race === Race.ELF) {
                resLabel.textContent = '🔮 Mana';
                resBar.style.width = `${(this.player.mana / this.player.maxMana) * 100}%`;
                resText.textContent = `${Math.round(this.player.mana)}/100`;
            } else if (this.player.race === Race.ORC) {
                resLabel.textContent = '🔥 Rage';
                resBar.style.width = `${this.player.rage}%`;
                resText.textContent = `${Math.round(this.player.rage)}/100`;
            } else if (this.player.race === Race.HUMAN) {
                resLabel.textContent = '🛡️ Shield';
                resBar.style.width = `${(this.player.shieldBubble / 25) * 100}%`;
                resText.textContent = `${Math.round(this.player.shieldBubble)}/25`;
            } else {
                resLabel.textContent = '💎 Stone';
                resBar.style.width = this.player.stoneForm ? '100%' : '0%';
                resText.textContent = this.player.stoneForm ? 'IMMUNE' : 'READY';
            }

            document.getElementById('hudGoldText').textContent = this.gold;
            document.getElementById('hudUusdText').textContent = this.uusd;
            document.getElementById('hudFloorText').textContent = `Layer ${this.floorIndex}`;

            // === Mobile Mini-HUD Updates ===
            const hpPct = Math.max(0, (this.player.hp / this.player.maxHp) * 100);
            const staPct = (this.player.stamina / this.player.maxStamina) * 100;
            const mmhHp = document.getElementById('mmhHpBar');
            const mmhSta = document.getElementById('mmhStaBar');
            const mmhHpTxt = document.getElementById('mmhHpText');
            const mmhStaTxt = document.getElementById('mmhStaText');
            const mmhGold = document.getElementById('mmhGold');
            const mmhFloor = document.getElementById('mmhFloor');

            if (mmhHp) mmhHp.style.width = `${hpPct}%`;
            if (mmhSta) mmhSta.style.width = `${staPct}%`;
            if (mmhHpTxt) mmhHpTxt.textContent = Math.round(this.player.hp);
            if (mmhStaTxt) mmhStaTxt.textContent = Math.round(this.player.stamina);
            if (mmhGold) mmhGold.textContent = this.gold;
            if (mmhFloor) mmhFloor.textContent = `L${this.floorIndex}`;
        }

        render() {
            this.renderer.render(this.scene, this.camera3d);
        }

        emitGraphicsBurst(worldX, worldZ, color = '#ffcc4c', strength = 1) {
            if (!this.graphics.enabled) return;
            const point = this.graphicsPoint.set(worldX, 16, worldZ).project(this.camera3d);
            if (point.z < -1 || point.z > 1) return;
            this.graphics.burst(
                (point.x * 0.5 + 0.5) * this.graphics.width,
                (-point.y * 0.5 + 0.5) * this.graphics.height,
                color,
                strength
            );
        }

        togglePause() {
            if (this.isPaused) {
                document.getElementById('pauseScreen').classList.add('hidden');
                this.container.classList.remove('paused');
                this.isPaused = false;
                try { this._syncAiBadge(); } catch (_) {}
                // Only request pointer lock on desktop (not touch devices)
                if (!document.body.classList.contains('touch-enabled')) {
                    requestPointerLockSafely(this.container);
                }
            } else {
                this.isPaused = true;
                this.container.classList.add('paused');
                document.getElementById('pauseScreen').classList.remove('hidden');
                exitPointerLockSafely();
                try { this._syncAiBadge(); } catch (_) {}
            }
        }

        switchPauseTab(name) {
            try {
                document.querySelectorAll('#pauseTabs .tac-tab').forEach(b => {
                    b.classList.toggle('active', b.dataset.ptab === name);
                });
                ['main', 'map', 'inventory', 'graphics', 'audio', 'store'].forEach(t => {
                    const p = document.getElementById('pausePanel' + t[0].toUpperCase() + t.slice(1));
                    if (p) p.classList.toggle('hidden', t !== name);
                });
                if (name === 'inventory') this.renderPauseBag();
                if (name === 'store') this.renderKillStore();
                if (name === 'graphics' || name === 'audio') this._syncPauseControls();
            } catch (_) {}
        }

        toggleDungeonMap(force) {
            try {
                const ov = document.getElementById('dungeonMapOverlay');
                if (!ov) return;
                const open = typeof force === 'boolean' ? force : ov.classList.contains('hidden');
                if (open) this.openDungeonMap();
                else this.closeDungeonMap();
            } catch (_) {}
        }

        openDungeonMap() {
            try {
                const ov = document.getElementById('dungeonMapOverlay');
                if (!ov || !this.dungeon || !this.player) return;
                this._mapFromPause = !document.getElementById('pauseScreen').classList.contains('hidden');
                document.getElementById('pauseScreen').classList.add('hidden');
                this._mapWasPaused = this.isPaused;
                this.isPaused = true;
                exitPointerLockSafely();
                this.drawDungeonMap();
                ov.classList.remove('hidden');
                try { this._syncAiBadge(); } catch (_) {}
            } catch (_) {}
        }

        closeDungeonMap() {
            try {
                const ov = document.getElementById('dungeonMapOverlay');
                if (ov) ov.classList.add('hidden');
                if (this._mapFromPause) {
                    document.getElementById('pauseScreen').classList.remove('hidden');
                    this.isPaused = true;
                } else if (!this._mapWasPaused) {
                    this.isPaused = false;
                    if (!document.body.classList.contains('touch-enabled')) {
                        requestPointerLockSafely(this.container);
                    }
                }
                this._mapFromPause = false;
                try { this._syncAiBadge(); } catch (_) {}
            } catch (_) {}
        }

        drawDungeonMap() {
            try {
                const cv = document.getElementById('dungeonMapCanvas');
                if (!cv || !this.dungeon || !this.player) return;
                const ctx = cv.getContext('2d');
                const gs = this.dungeon.gridSize;
                const s = 640 / (gs * 48);
                ctx.clearRect(0, 0, 640, 640);
                ctx.fillStyle = 'rgba(0,0,0,0.6)';
                ctx.fillRect(0, 0, 640, 640);
                const seen = this.dungeon.visited;
                const bMap = this.dungeon.biomeMap;
                const biomes = this.dungeon.biomes;
                for (let x = 0; x < gs; x++) {
                    for (let y = 0; y < gs; y++) {
                        if (this.dungeon.grid[x][y] === 1) continue;
                        const idx = y * gs + x;
                        const lv = this.dungeon.heights ? (this.dungeon.heights[idx] || 0) : 0;
                        const lit = seen && seen[idx];
                        const tileBiome = (bMap && biomes) ? biomes[bMap[idx] || 0] : null;
                        ctx.fillStyle = lit ? window.LevelDecor.mapTileColor(this.dungeon.grid[x][y], lv, tileBiome) : '#0b0f16';
                        const px = x * 48 * s, py = y * 48 * s, w = 48 * s;
                        ctx.fillRect(px + 0.5, py + 0.5, Math.max(1, w - 1), Math.max(1, w - 1));
                    }
                }
                const dot = (wx, wy, r, color, glow) => {
                    if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 12; }
                    ctx.fillStyle = color;
                    ctx.beginPath();
                    ctx.arc(wx * s, wy * s, r, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.shadowBlur = 0;
                };
                // Route first (under markers)
                if (this.navPath && this.navPath.length > 1) {
                    ctx.strokeStyle = '#fbbf24';
                    ctx.lineWidth = 3;
                    ctx.setLineDash([8, 5]);
                    ctx.beginPath();
                    this.navPath.forEach((n, i) => {
                        const mx = (n.x * 48 + 24) * s, my = (n.y * 48 + 24) * s;
                        if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
                    });
                    ctx.stroke();
                    ctx.setLineDash([]);
                }
                // Stairs Downwards marker
                const exitRoom = this.dungeon.stairsRoom || this.dungeon.rooms.find(r => r.hasStairsDown || r.type === 'safespace' || r.type === 'boss');
                const exitLocked = this.activeBoss?.hp > 0;
                const exitKey = document.getElementById('dungeonMapExitKey');
                if (exitKey) exitKey.textContent = exitLocked ? '🔒 Stairs Sealed (Defeat Boss)' : '⬇ Stairs Down';
                if (exitRoom) {
                    const ex = (exitRoom.cx * 48 + 24) * s, ey = (exitRoom.cy * 48 + 24) * s;
                    const exitColor = exitLocked ? '#f97373' : '#22d3ee';
                    ctx.fillStyle = exitColor;
                    ctx.shadowColor = exitColor;
                    ctx.shadowBlur = 14;
                    ctx.fillRect(ex - 7, ey - 7, 14, 14);
                    ctx.shadowBlur = 0;
                    ctx.fillStyle = '#0f172a';
                    for (let step = 0; step < 3; step++) {
                        ctx.fillRect(ex - 5 + step * 3, ey - 4 + step * 3, 10 - step * 3, 2);
                    }
                }
                // Loot
                this.loot.forEach(l => {
                    if (l.picked) return;
                    dot(l.x, l.y, 3.5, l.type === 'potion' ? '#38bdf8' : '#fbbf24');
                });
                // Enemies
                this.enemies.forEach(e => {
                    if (e.hp <= 0) return;
                    dot(e.x, e.y, e.isBoss ? 7 : 4, e.isBoss ? '#fb923c' : '#ef4444');
                });
                // Ally
                try {
                    const al = window.SquadAllies && window.SquadAllies.allies[0];
                    if (al && al.mesh) dot(al.x, al.y, 4, '#4ade80');
                } catch (_) {}
                // Player arrow
                const px = this.player.x * s, py = this.player.y * s;
                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(-this.player.yaw + Math.PI / 2);
                ctx.fillStyle = '#4ade80';
                ctx.shadowColor = '#4ade80';
                ctx.shadowBlur = 10;
                ctx.beginPath();
                ctx.moveTo(0, -9);
                ctx.lineTo(6, 6);
                ctx.lineTo(0, 2.5);
                ctx.lineTo(-6, 6);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
                ctx.shadowBlur = 0;
                const fl = document.getElementById('dungeonMapFloor');
                if (fl) fl.textContent = '· Layer ' + this.floorIndex;
            } catch (_) {}
        }

        _storeNavActive() {
            // Keyboard store nav only while the pause store tab is up.
            try {
                if (!this.player || this.player.isDead) return false;
                const ps = document.getElementById('pauseScreen');
                const store = document.getElementById('pausePanelStore');
                const mapOv = document.getElementById('dungeonMapOverlay');
                return !!(ps && !ps.classList.contains('hidden') &&
                    store && !store.classList.contains('hidden') &&
                    (!mapOv || mapOv.classList.contains('hidden')));
            } catch (_) { return false; }
        }

        toggleAutoNav() {
            try {
                this.autoNav = !this.autoNav;
                const label = this.autoNav ? '🧭 NAV: ON' : '🧭 NAV: OFF';
                const b1 = document.getElementById('btnMapNavToggle');
                if (b1) b1.textContent = label;
                const b2 = document.getElementById('minimapNavBtn');
                if (b2) {
                    b2.textContent = this.autoNav ? 'NAV ON' : 'NAV';
                    b2.classList.toggle('active', !!this.autoNav);
                }
                if (!this.autoNav) { this.navPath = []; this.navTarget = null; }
            } catch (_) {}
        }

        renderPauseBag() {
            try {
                const body = document.getElementById('pauseInventoryBody');
                if (!body) return;
                const inv = this.inventory;
                const foods = inv && inv.foods ? Object.entries(inv.foods) : [];
                const weapons = inv && inv.weapons ? inv.weapons : [];
                const digest = inv && inv.digesting ? inv.digesting : [];
                let html = '<div style="font-size:0.85rem;line-height:1.8;">';
                html += `<div>🧪 Potions: <strong>${this.player ? this.player.potions : 0}</strong></div>`;
                html += `<div>🍖 Food: ${foods.length ? foods.map(([id, n]) => `${id}×${n}`).join(', ') : 'none'}</div>`;
                html += `<div>🎒 Spare weapons: <strong>${weapons.length}</strong></div>`;
                html += `<div>⏳ Digesting: ${digest.length ? digest.map(d => d.name).join(', ') : '—'}</div>`;
                html += '</div>';
                body.innerHTML = html;
            } catch (_) {}
        }

        _syncPauseControls() {
            try {
                const get = (id) => document.getElementById(id);
                const set = (id, v) => {
                    const el = get(id);
                    if (!el) return;
                    if (el.type === 'checkbox') el.checked = !!v; else el.value = v;
                };
                set('pauseGraphicsPreset', (this.gfxPreset && this.gfxPreset.name) || 'balanced');
                const cs = get('settingsCameraShake');
                if (cs) set('pauseCameraShake', cs.checked);
                const dl = get('settingsDynamicLights');
                if (dl) set('pauseDynamicLights', dl.checked);
                set('pauseWeaponTrails', this._trailsOn !== false);
                const mv = get('settingsMasterVol');
                set('pauseMasterVol', mv ? mv.value : 80);
                const pvv = get('pauseVolVal');
                if (pvv) pvv.textContent = get('pauseMasterVol') ? get('pauseMasterVol').value : 80;
                set('pauseMusicVol', Math.round((this.audio && this.audio.musicVolume !== undefined ? this.audio.musicVolume : 0.5) * 100));
                const pmv = get('pauseMusicVal');
                if (pmv) pmv.textContent = get('pauseMusicVol') ? get('pauseMusicVol').value : 50;
                set('pauseMute', !!(this.audio && this.audio.muted));
            } catch (_) {}
        }

        killStoreItems() {
            return [
                { id: 'potion', short: 'Field Potion', name: '🧪 Field Potion (+1)', cost: 30, desc: '+1 potion (max 5)' },
                { id: 'rations', short: 'Iron Rations', name: '🍖 Iron Rations (+40 temp HP)', cost: 60, desc: '+40 temporary HP now' },
                { id: 'heal', short: 'Full Heal', name: '💚 Full Heal', cost: 80, desc: 'restore HP to full' },
                { id: 'vitality', short: 'Vitality Tonic', name: '❤️ Vitality Tonic (+10 max HP)', cost: 150, desc: '+10 max HP, heal 10' }
            ];
        }

        openKillStore() {
            // Humans-only mid-run vendor. Pause already released the mouse.
            if (!this.player || this.player.isDead) return false;
            if (String(this.player.race || '').toLowerCase() !== 'human') {
                this.combatText.showBanner('💀 KILL CREDITS: HUMANS ONLY');
                this.audio.playSfx('block', 0.7);
                return false;
            }
            this._storeSel = 0;
            this.switchPauseTab('store');
            return true;
        }

        renderKillStore() {
            try {
                const body = document.getElementById('pauseStoreBody');
                if (!body) return;
                const credits = this.killCredits || 0;
                const items = this.killStoreItems();
                if (typeof this._storeSel !== 'number') this._storeSel = 0;
                this._storeSel = Math.max(0, Math.min(items.length - 1, this._storeSel));
                let html = `<div style="font-size:0.85rem;margin-bottom:8px;">💀 Kill Credits: <strong style="color:#fbbf24;">${credits}</strong> <span style="color:#9aa3b2;">(+2/kill · +5 elite · +25 boss)</span></div>`;
                html += '<div style="display:flex;flex-direction:column;gap:6px;">';
                items.forEach((it, i) => {
                    const sel = i === this._storeSel;
                    html += `<button type="button" data-store-idx="${i}" style="text-align:left;padding:8px 10px;border-radius:8px;border:1px solid ${sel ? '#fbbf24' : '#4a3f31'};background:${sel ? 'rgba(251,191,36,0.12)' : 'rgba(0,0,0,0.4)'};color:#e5dfd3;font-family:Georgia,serif;cursor:pointer;">${sel ? '▶ ' : ''}${it.name} — <strong style="color:#fbbf24;">${it.cost}cr</strong><br><span style="font-size:0.75rem;color:#9aa3b2;">${it.desc}</span></button>`;
                });
                html += '</div><p style="font-size:0.75rem;color:#9aa3b2;margin-top:8px;">Click to buy · ↑/↓ + Enter to buy · humans only</p>';
                body.innerHTML = html;
                body.querySelectorAll('[data-store-idx]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        this._storeSel = parseInt(btn.dataset.storeIdx, 10) || 0;
                        this.buyKillItem(this._storeSel);
                    });
                });
            } catch (_) {}
        }

        buyKillItem(i) {
            try {
                const items = this.killStoreItems();
                const it = items[i];
                if (!it || !this.player || this.player.isDead) return false;
                if (String(this.player.race || '').toLowerCase() !== 'human') return false;
                const credits = this.killCredits || 0;
                if (credits < it.cost) {
                    this.combatText.spawnText(this.player.x, 22, this.player.y, 'NOT ENOUGH CREDITS', 'damage');
                    this.audio.playSfx('block', 0.7);
                    return false;
                }
                let ok = false;
                if (it.id === 'potion') {
                    if ((this.player.potions || 0) >= 5) {
                        this.combatText.spawnText(this.player.x, 22, this.player.y, 'POTIONS FULL', 'damage');
                        return false;
                    }
                    this.player.potions = (this.player.potions || 0) + 1;
                    ok = true;
                } else if (it.id === 'rations') {
                    if (typeof this.player.addTempHp === 'function') this.player.addTempHp(40);
                    ok = true;
                } else if (it.id === 'heal') {
                    this.player.hp = this.player.maxHp;
                    ok = true;
                } else if (it.id === 'vitality') {
                    this.player.maxHp = (this.player.maxHp || 100) + 10;
                    this.player.hp = Math.min(this.player.maxHp, (this.player.hp || 0) + 10);
                    ok = true;
                }
                if (ok) {
                    this.killCredits = credits - it.cost;
                    if (typeof this.buzz === 'function') this.buzz(20);
                    this.audio.playSfx('loot', 1.2);
                    this.combatText.spawnText(this.player.x, 22, this.player.y, `BOUGHT ${it.short}`, 'heal');
                    this.updateHUD();
                    this.renderKillStore();
                }
                return ok;
            } catch (_) { return false; }
        }

        _wirePauseMenu() {
            try {
                document.querySelectorAll('#pauseTabs .tac-tab').forEach(btn => {
                    btn.addEventListener('click', () => this.switchPauseTab(btn.dataset.ptab));
                });
                const on = (id, fn) => {
                    const el = document.getElementById(id);
                    if (el) el.addEventListener('click', fn);
                };
                on('btnPauseMap', () => this.openDungeonMap());
                on('btnPauseMapOpen', () => this.openDungeonMap());
                on('btnMapClose', () => this.closeDungeonMap());
                on('btnMapNavToggle', () => this.toggleAutoNav());
                on('minimapNavBtn', () => this.toggleAutoNav());
                // Radar tap = fullscreen map (mobile M key).
                try {
                    const mm = document.getElementById('minimapContainer');
                    if (mm && !mm.dataset.mapTap) {
                        mm.dataset.mapTap = '1';
                        mm.style.cursor = 'pointer';
                        // The HUD parent disables pointer events so the 3D
                        // canvas keeps receiving touches; opt back in.
                        mm.style.pointerEvents = 'auto';
                        mm.addEventListener('pointerdown', (e) => {
                            try {
                                if (e && e.target && e.target.closest && e.target.closest('#minimapNavBtn')) return;
                            } catch (_) {}
                            if (window.GraveGainGame && typeof window.GraveGainGame.toggleDungeonMap === 'function') {
                                window.GraveGainGame.toggleDungeonMap();
                            }
                        });
                    }
                } catch (_) {}
                on('btnPauseStore', () => this.openKillStore());
                on('btnPauseInventoryOpen', () => {
                    try {
                        document.getElementById('pauseScreen').classList.add('hidden');
                        this.isPaused = false;
                        if (this.inventory && typeof this.inventory.toggle === 'function') {
                            this.inventory.toggle(true);
                        }
                    } catch (_) {}
                });
                const chg = (id, fn) => {
                    const el = document.getElementById(id);
                    if (el) el.addEventListener('change', () => fn(el));
                };
                chg('pauseGraphicsPreset', (el) => {
                    const main = document.getElementById('settingsGraphicsPreset');
                    if (main) main.value = el.value;
                    try { this.applyGraphicsPreset(el.value); } catch (_) {}
                    try { if (typeof this.saveSave === 'function') this.saveSave(); } catch (_) {}
                });
                chg('pauseCameraShake', (el) => {
                    const main = document.getElementById('settingsCameraShake');
                    if (main) main.checked = el.checked;
                });
                chg('pauseDynamicLights', (el) => {
                    const main = document.getElementById('settingsDynamicLights');
                    if (main) main.checked = el.checked;
                });
                chg('pauseWeaponTrails', (el) => { this._trailsOn = el.checked; });
                chg('pauseMasterVol', (el) => {
                    const main = document.getElementById('settingsMasterVol');
                    if (main) main.value = el.value;
                    if (this.audio) this.audio.masterVolume = (parseFloat(el.value) || 80) / 100;
                    const lbl = document.getElementById('pauseVolVal');
                    if (lbl) lbl.textContent = el.value;
                    try { if (typeof this.saveSave === 'function') this.saveSave(); } catch (_) {}
                });
                chg('pauseMusicVol', (el) => {
                    if (this.audio) this.audio.musicVolume = (parseFloat(el.value) || 50) / 100;
                    const lbl = document.getElementById('pauseMusicVal');
                    if (lbl) lbl.textContent = el.value;
                });
                chg('pauseMute', (el) => {
                    if (this.audio && typeof this.audio.setMuted === 'function') this.audio.setMuted(el.checked);
                    else if (this.audio) this.audio.muted = !!el.checked;
                });
            } catch (_) {}
        }

        gameOver(victory = false) {
            // Campaign death tracking feeds the 1-3 star rating. Endless
            // (no currentMission) is untouched.
            try {
                if (!victory && this.currentMission && !this.currentMission.completed) {
                    this._missionDeaths = (Number(this._missionDeaths) || 0) + 1;
                }
            } catch (_) { /* ignore */ }
            this.isPaused = true;
            document.getElementById('gameMain').classList.add('hidden');
            document.getElementById('gameOverScreen').classList.remove('hidden');
            // Stand the AI pilot down and hide its badge with the run.
            try {
                this.aiSpectator = false;
                const btn = document.getElementById('btnAiSpectator');
                if (btn) {
                    btn.textContent = '🤖 AI Spectator [V]';
                    btn.style.borderColor = 'rgba(56,189,248,0.45)';
                    btn.style.background = 'rgba(12,10,24,0.88)';
                }
                this._syncAiBadge();
                this._syncSpectatorButtonVisibility();
            } catch (_) {}

            document.getElementById('gameOverTitle').textContent = victory ? 'RUN COMPLETED' : 'RUN TERMINATED';
            document.getElementById('gameOverSub').textContent = victory ? 'Extraction beacon established' : 'Vitals flatlined';

            document.getElementById('goRaceClass').textContent = `${this.player.race.toUpperCase()} ${this.player.classType.toUpperCase()}`;
            document.getElementById('goFloor').textContent = `Layer ${this.floorIndex}`;
            document.getElementById('goKills').textContent = this.kills;
            document.getElementById('goGold').textContent = this.gold;
            document.getElementById('goXp').textContent = this.player.xp;

            this.audio.speak(victory ? 'Run Completed. Returning to Starship.' : 'Game Over. Run Terminated.');
            this.audio.stopAmbientMusic();
            this.clearDungeon();
            this.saveSave();
        }

        // =========================================================================
        // 16. UI SETUP & LUCKYSTARSHIP HUB INTEGRATION
        // =========================================================================
        setupUI() {
            // Main menu buttons
            const btnStoryMode = document.getElementById('btnStoryMode');
            if (btnStoryMode) {
                btnStoryMode.addEventListener('click', () => {
                    document.getElementById('mainMenuScreen').classList.add('hidden');
                    document.getElementById('storyMissionScreen').classList.remove('hidden');
                    this.renderStoryMissionsList();
                });
            }

            const btnStoryBack = document.getElementById('btnStoryBack');
            if (btnStoryBack) {
                btnStoryBack.addEventListener('click', () => {
                    document.getElementById('storyMissionScreen').classList.add('hidden');
                    document.getElementById('mainMenuScreen').classList.remove('hidden');
                });
            }

            const btnStartStoryMission = document.getElementById('btnStartStoryMission');
            if (btnStartStoryMission) {
                btnStartStoryMission.addEventListener('click', () => {
                    if (!this.selectedStoryMissionId) return;
                    document.getElementById('storyMissionScreen').classList.add('hidden');
                    document.getElementById('charSelectScreen').classList.remove('hidden');
                    this.renderCharSelect();
                });
            }

            document.getElementById('btnPlay').addEventListener('click', () => {
                this.selectedStoryMissionId = null; // Standard Endless Run
                document.getElementById('mainMenuScreen').classList.add('hidden');
                document.getElementById('charSelectScreen').classList.remove('hidden');
                this.renderCharSelect();
            });

            document.getElementById('btnEnterHub').addEventListener('click', () => {
                document.getElementById('mainMenuScreen').classList.add('hidden');
                document.getElementById('hubScreen').classList.remove('hidden');
                this.renderBotany();
                this.renderArmory();
                this.generateRepairMiniGame();
            });

            document.getElementById('btnOpenSettings').addEventListener('click', () => {
                document.getElementById('settingsScreen').classList.remove('hidden');
            });

            document.getElementById('btnSaveSettings').addEventListener('click', () => {
                this.audio.masterVolume = document.getElementById('settingsMasterVol').value / 100;
                const requestedDifficulty = document.getElementById('settingsDifficulty').value;
                this.difficulty = DifficultyData[requestedDifficulty] ? requestedDifficulty : 'normal';
                this.input.lookSensitivity = (parseFloat(document.getElementById('settingsMouseSens').value) || 3.5) * 0.00065;
                this.input.invertY = document.getElementById('settingsInvertY').checked;

                const touchMode = document.getElementById('settingsTouchMode').value;
                if (touchMode === 'always') {
                    document.body.classList.add('touch-enabled');
                } else if (touchMode === 'never') {
                    document.body.classList.remove('touch-enabled');
                } else {
                    const shouldUseTouchUi = ('ontouchstart' in window) ||
                        navigator.maxTouchPoints > 0 ||
                        window.innerWidth <= 900 ||
                        (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
                    if (shouldUseTouchUi) {
                        document.body.classList.add('touch-enabled');
                    } else {
                        document.body.classList.remove('touch-enabled');
                    }
                }

                document.getElementById('settingsScreen').classList.add('hidden');
                this.saveSave();
            });

            const showCharacterStep = (step) => {
                document.querySelectorAll('.character-step').forEach(panel => panel.classList.toggle('hidden', panel.id !== step));
                const labels = { raceStep: 'STEP 1 OF 3 · CHOOSE YOUR RACE', classStep: 'STEP 2 OF 3 · CHOOSE YOUR CLASS', modeStep: 'STEP 3 OF 3 · SET YOUR SIMULATION' };
                document.querySelector('.character-flow-progress').textContent = labels[step];
            };
            const rememberBuild = (field, value) => {
                try { const build = JSON.parse(sessionStorage.getItem('gravegain3d-build') || '{}'); build[field] = value; sessionStorage.setItem('gravegain3d-build', JSON.stringify(build)); } catch (_) {}
            };
            document.getElementById('btnRaceBack').addEventListener('click', () => {
                document.getElementById('charSelectScreen').classList.add('hidden');
                document.getElementById('mainMenuScreen').classList.remove('hidden');
            });
            document.getElementById('btnRaceNext').addEventListener('click', () => {
                const race = document.querySelector('.char-card.selected')?.dataset.race || 'human';
                const raceData = GameData.RaceData[race];
                rememberBuild('race', race);
                document.getElementById('selectedRaceSummary').textContent = `${raceData.emoji} ${raceData.name} selected · Now choose your combat role.`;
                showCharacterStep('classStep');
            });
            document.getElementById('btnClassBack').addEventListener('click', () => showCharacterStep('raceStep'));
            document.getElementById('btnClassNext').addEventListener('click', () => {
                const race = document.querySelector('.char-card.selected')?.dataset.race || 'human';
                const cls = document.querySelector('.class-btn.selected')?.dataset.class || 'warrior';
                rememberBuild('classType', cls);
                document.getElementById('selectedBuildSummary').textContent = `${GameData.RaceData[race].emoji} ${GameData.RaceData[race].name} ${GameData.ClassData[cls].title} · Choose how time behaves in your run.`;
                showCharacterStep('modeStep');
            });
            document.getElementById('btnModeBack').addEventListener('click', () => showCharacterStep('classStep'));

            document.getElementById('btnCharSelectStart').addEventListener('click', () => {
                const selRace = document.querySelector('.char-card.selected')?.dataset.race || 'human';
                const selClass = document.querySelector('.class-btn.selected')?.dataset.class || 'warrior';
                const selMode = document.querySelector('.char-mode-card.selected')?.dataset.mode || this.controlMode || 'realtime';
                rememberBuild('mode', selMode);
                this.setControlMode(selMode);
                document.getElementById('charSelectScreen').classList.add('hidden');
                document.getElementById('gameMain').classList.remove('hidden');
                this.initRun(selRace, selClass);
            });

            // Control Mode Buttons
            document.querySelectorAll('.btn-mode').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const mode = e.currentTarget.dataset.mode;
                    this.setControlMode(mode);
                });
            });

            // Variable Speed Buttons
            document.querySelectorAll('.btn-speed').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const speed = e.currentTarget.dataset.speed;
                    this.setGameSpeed(speed);
                });
            });

            // Turn-Based Wait Button
            const waitBtn = document.getElementById('btnWaitTurn');
            if (waitBtn) {
                waitBtn.addEventListener('click', () => {
                    this.executeTurnAction('wait');
                });
            }

            // Character Select Mode Cards
            document.querySelectorAll('.char-mode-card').forEach(card => {
                card.addEventListener('click', (e) => {
                    const mode = e.currentTarget.dataset.mode;
                    this.setControlMode(mode);
                });
            });

            // === MOBILE PANEL UI WIRING ===
            const mobileModePanel = document.getElementById('mobileModePanel');
            const mmhSettingsBtn = document.getElementById('mmhSettingsBtn');
            const mmpCloseBtn = document.getElementById('mmpCloseBtn');
            const mobilePauseBtn = document.getElementById('mobilePauseBtn');

            if (mmhSettingsBtn && mobileModePanel) {
                mmhSettingsBtn.addEventListener('click', () => {
                    mobileModePanel.classList.toggle('hidden');
                });
                mmhSettingsBtn.addEventListener('touchstart', (e) => {
                    e.preventDefault();
                    mobileModePanel.classList.toggle('hidden');
                });
            }

            if (mmpCloseBtn && mobileModePanel) {
                mmpCloseBtn.addEventListener('click', () => {
                    mobileModePanel.classList.add('hidden');
                });
                mmpCloseBtn.addEventListener('touchstart', (e) => {
                    e.preventDefault();
                    mobileModePanel.classList.add('hidden');
                });
            }

            // Mobile mode buttons
            document.querySelectorAll('.mmp-mode-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const mode = e.currentTarget.dataset.mode;
                    this.setControlMode(mode);
                    if (mobileModePanel) mobileModePanel.classList.add('hidden');
                });
                btn.addEventListener('touchstart', (e) => {
                    e.preventDefault();
                    const mode = e.currentTarget.dataset.mode;
                    this.setControlMode(mode);
                    if (mobileModePanel) mobileModePanel.classList.add('hidden');
                });
            });

            // Mobile speed buttons
            document.querySelectorAll('.mmp-speed-btn').forEach(btn => {
                const applySpeed = (e) => {
                    e.preventDefault();
                    const speed = e.currentTarget.dataset.speed;
                    this.setGameSpeed(speed);
                    // sync mmp-speed-btn active states
                    document.querySelectorAll('.mmp-speed-btn').forEach(b => {
                        b.classList.toggle('active', parseFloat(b.dataset.speed) === this.gameSpeed);
                    });
                };
                btn.addEventListener('click', applySpeed);
                btn.addEventListener('touchstart', applySpeed);
            });

            // Mobile pause button
            if (mobilePauseBtn) {
                mobilePauseBtn.addEventListener('click', () => this.togglePause());
                mobilePauseBtn.addEventListener('touchstart', (e) => {
                    e.preventDefault();
                    this.togglePause();
                });
            }

            document.getElementById('btnLeaveHub').addEventListener('click', () => {
                document.getElementById('hubScreen').classList.add('hidden');
                document.getElementById('mainMenuScreen').classList.remove('hidden');
                this.saveSave();
            });

            // Hub Navigation Tabs
            const tabBtns = document.querySelectorAll('.hub-tab-btn');
            tabBtns.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    tabBtns.forEach(b => b.classList.remove('active'));
                    e.target.classList.add('active');

                    const targetTab = e.target.dataset.tab;
                    document.querySelectorAll('.hub-pane').forEach(p => p.classList.remove('active'));
                    const activePane = document.getElementById(`tab-${targetTab}`);
                    if (activePane) activePane.classList.add('active');

                    if (targetTab === 'exchange') {
                        document.getElementById('exchangeGoldBalance').textContent = `${this.gold} Gold`;
                        document.getElementById('exchangeUusdBalance').textContent = `${this.uusd} $UUSD`;
                    } else if (targetTab === 'lore') {
                        this.renderLoreList();
                    } else if (targetTab === 'armory') {
                        this.renderArmory();
                    }
                });
            });

            // Exchange Buttons
            document.getElementById('btnBuyUusd').addEventListener('click', () => {
                if (this.gold >= 10) {
                    this.gold -= 10;
                    this.uusd += 100;
                    this.audio.playSfx('loot');
                    document.getElementById('exchangeGoldBalance').textContent = `${this.gold} Gold`;
                    document.getElementById('exchangeUusdBalance').textContent = `${this.uusd} $UUSD`;
                }
            });

            document.getElementById('btnBuyGold').addEventListener('click', () => {
                if (this.uusd >= 100) {
                    this.uusd -= 100;
                    this.gold += 10;
                    this.audio.playSfx('loot');
                    document.getElementById('exchangeGoldBalance').textContent = `${this.gold} Gold`;
                    document.getElementById('exchangeUusdBalance').textContent = `${this.uusd} $UUSD`;
                }
            });

            // Quarters Upgrade
            document.getElementById('btnUpgradeQuarters').addEventListener('click', () => {
                if (this.quartersLevel < 6) {
                    // The displayed next-level cost belongs to the next entry,
                    // not the current level's historical purchase price.
                    const cost = QuartersUpgrades[this.quartersLevel].cost;
                    if (this.uusd >= cost) {
                        this.uusd -= cost;
                        this.quartersLevel++;
                        this.audio.playSfx('levelup');
                        this.updateHubQuartersUI();
                        this.saveSave();
                    }
                }
            });

            document.getElementById('btnGenerateCircuit').addEventListener('click', () => {
                this.generateRepairMiniGame();
            });

            // Potion Drink Buttons
            const potBtn = document.getElementById('btnUsePotion');
            if (potBtn) potBtn.addEventListener('click', () => this.usePotion());

            // Pause & Return Buttons
            document.getElementById('btnPause').addEventListener('click', () => this.togglePause());
            document.getElementById('btnResume').addEventListener('click', () => this.togglePause());

            // Pause-menu tabs, fullscreen map, store/inventory panels, mirrors.
            this._wirePauseMenu();
            document.getElementById('btnAbandon').addEventListener('click', () => {
                this.isPaused = false;
                this.clearDungeon();
                this.audio.stopAmbientMusic();
                document.getElementById('pauseScreen').classList.add('hidden');
                document.getElementById('gameMain').classList.add('hidden');
                document.getElementById('mainMenuScreen').classList.remove('hidden');
                exitPointerLockSafely();
                this.saveSave();
            });

            document.getElementById('btnReturnToHub').addEventListener('click', () => {
                this.isPaused = false;
                this.clearDungeon();
                this.audio.stopAmbientMusic();
                document.getElementById('gameMain').classList.add('hidden');
                document.getElementById('mainMenuScreen').classList.remove('hidden');
                exitPointerLockSafely();
                this.saveSave();
            });

            document.getElementById('btnGoToMenu').addEventListener('click', () => {
                document.getElementById('gameOverScreen').classList.add('hidden');
                document.getElementById('mainMenuScreen').classList.remove('hidden');
            });
        }

        renderCharSelect() {
            if (this.hubController) return this.hubController.renderCharSelect();
        }

        updateHubQuartersUI() {
            if (this.hubController) return this.hubController.updateHubQuartersUI();
        }

        renderArmory() {
            if (this.hubController) return this.hubController.renderArmory();
        }

        buyArmoryUpgrade(upgradeId) {
            if (this.hubController) return this.hubController.buyArmoryUpgrade(upgradeId);
        }

        renderBotany() {
            if (this.hubController) return this.hubController.renderBotany();
        }

        plantSeed(slotIndex, seedId) {
            if (this.hubController) return this.hubController.plantSeed(slotIndex, seedId);
        }

        harvestCrop(slotIndex) {
            if (this.hubController) return this.hubController.harvestCrop(slotIndex);
        }

        generateRepairMiniGame() {
            if (this.hubController) return this.hubController.generateRepairMiniGame();
        }

        renderLoreList() {
            if (this.hubController) return this.hubController.renderLoreList();
        }

        renderStoryMissionsList() {
            if (this.hubController) return this.hubController.renderStoryMissionsList();
        }

        // Campaign difficulty curve: +15% enemy power per mission id.
        // Endless mode (no currentMission) always returns 1 - untouched.
        getMissionScaleMult() {
            try {
                const m = this.currentMission;
                if (!m) return 1;
                const id = Math.floor(Number(m.id));
                if (!isFinite(id) || id < 1) return 1;
                return 1 + (id - 1) * 0.15;
            } catch (_) {
                return 1;
            }
        }

        // Star rating 1-3 from clear time vs parSeconds plus deaths.
        computeMissionStars() {
            try {
                let stars = 3;
                const m = this.currentMission;
                const extra = (m && m._campaign && typeof m._campaign === 'object') ? m._campaign :
                    ((window.GraveGainCampaign && typeof window.GraveGainCampaign.getExtra === 'function')
                        ? (window.GraveGainCampaign.getExtra(m && m.id) || {}) : {});
                const par = Number(extra && extra.parSeconds);
                if (isFinite(par) && par > 0 && (Number(this._missionStartTime) || 0) > 0) {
                    const elapsed = (Date.now() - this._missionStartTime) / 1000;
                    if (elapsed > par * 2) stars -= 2;
                    else if (elapsed > par) stars -= 1;
                }
                const deaths = Number(this._missionDeaths) || 0;
                if (deaths > 0) stars -= Math.min(deaths, 2);
                if (stars < 1) stars = 1;
                if (stars > 3) stars = 3;
                return stars;
            } catch (_) {
                return 3;
            }
        }

        checkStoryObjectives(enemyKilled) {
            if (!this.currentMission || !this.currentMission.objectives) return;
            if (!enemyKilled) return;
            try {
                this.currentMission.objectives.forEach(obj => {
                    if (!obj || (Number(obj.current) || 0) >= (Number(obj.count) || 0)) return;
                    const id = obj.id;
                    let hit = false;
                    if (id === 'slay_boss') hit = !!enemyKilled.isBoss;
                    else if (id === 'slay_skulls') hit = enemyKilled.type === 'skull';
                    else if (id === 'slay_elites') hit = (Number(enemyKilled.scale) || 0) >= 1.1;
                    else if (id === 'collect_ore') {
                        // Sparkite pried from armored remains and wardens
                        // (prop caches also feed this - see breakProp).
                        hit = !!(enemyKilled.isBoss || (Number(enemyKilled.scale) || 0) >= 1.1);
                    }
                    else hit = true; // slay_all, slay_minions, survive_waves + generic secondaryObjective
                    if (hit) {
                        obj.current = (Number(obj.current) || 0) + 1;
                        try {
                            this.combatText.spawnText(this.player.x, 25, this.player.y,
                                `Goal: ${obj.current}/${obj.count}`, 'xp');
                        } catch (_) { /* ignore */ }
                    }
                });
            } catch (_) { /* never break the kill loop */ }
            this.checkMissionComplete();
        }

        // Shared completion gate: called after kill progress AND ore progress.
        // No-ops in endless mode (no currentMission) and when already done.
        checkMissionComplete() {
            const m = this.currentMission;
            if (!m || !m.objectives || m.completed) return;
            let allComplete = true;
            try {
                allComplete = m.objectives.every(o => !o ||
                    (Number(o.current) || 0) >= (Number(o.count) || 0));
            } catch (_) { return; }
            if (!allComplete) return;
            m.completed = true;
            // Rewards (guarded numbers so a bad def can't NaN the economy).
            try {
                const gold = Math.floor(Number(m.rewardGold)) || 0;
                const uusd = Math.floor(Number(m.rewardUusd)) || 0;
                if (gold > 0) this.gold += gold;
                if (uusd > 0) this.uusd += uusd;
            } catch (_) { /* ignore */ }
            const stars = this.computeMissionStars();
            try {
                if (window.GraveGainStoryEngine &&
                    typeof window.GraveGainStoryEngine.completeMission === 'function') {
                    window.GraveGainStoryEngine.completeMission(m.id, stars);
                }
            } catch (_) { /* ignore */ }
            // Lore unlock persistence (same store the codex layer reads), so
            // unlocks land even if the AAA bus / campaign scripts are absent.
            try {
                const extra = (m._campaign && typeof m._campaign === 'object') ? m._campaign :
                    ((window.GraveGainCampaign && typeof window.GraveGainCampaign.getExtra === 'function')
                        ? (window.GraveGainCampaign.getExtra(m.id) || {}) : {});
                const unlocks = (extra && Array.isArray(extra.loreUnlocks)) ? extra.loreUnlocks : [];
                if (unlocks.length && window.localStorage) {
                    const key = 'gravegain_campaign_codex_v1';
                    let have = [];
                    try {
                        const raw = window.localStorage.getItem(key);
                        if (raw) have = (JSON.parse(raw) || {}).unlocked || [];
                        if (!Array.isArray(have)) have = [];
                    } catch (_) { have = []; }
                    const set = new Set(have.map(String));
                    let changed = false;
                    unlocks.forEach(id => {
                        const lid = String(id);
                        if (!set.has(lid)) { set.add(lid); changed = true; }
                    });
                    if (changed) {
                        try { window.localStorage.setItem(key, JSON.stringify({ unlocked: [...set] })); } catch (_) {}
                    }
                }
            } catch (_) { /* ignore */ }
            // Notify campaign UI layers (codex toasts, MISSION COMPLETE card).
            try {
                if (window.GraveGainAAA && typeof window.GraveGainAAA.emit === 'function') {
                    window.GraveGainAAA.emit('missionComplete', { id: m.id, stars });
                }
            } catch (_) { /* ignore */ }
            try { this.saveSave(); } catch (_) { /* ignore */ }
            try { this.combatText.showBanner(`🏆 MISSION COMPLETED! 🏆 ★${stars}`); } catch (_) { /* ignore */ }
            // dialogueAfter, then the game-over screen - where the campaign UI
            // injects the return-to-hub / next-mission prompt (20-campaign-ui).
            try {
                this.playDialogueSequence(m.dialogueAfter, () => {
                    try { this.gameOver(true); } catch (_) {}
                });
            } catch (_) {
                try { this.gameOver(true); } catch (_) {}
            }
        }

        selectStoryMission(missionId) {
            if (this.hubController) return this.hubController.selectStoryMission(missionId);
        }

        playDialogueSequence(dialogueList, onComplete) {
            if (this.hubController) return this.hubController.playDialogueSequence(dialogueList, onComplete);
            if (onComplete) onComplete();
        }

        viewLoreEntry(id) {
            if (this.hubController) return this.hubController.viewLoreEntry(id);
        }
    }

    window.addEventListener('DOMContentLoaded', () => {
        if (!window.THREE || !window.GraveGainBabylon) {
            const msg = document.createElement('div');
            msg.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#04030a;color:#f5e6c8;font-family:sans-serif;font-size:1rem;text-align:center;padding:2rem;z-index:9999;';
            msg.textContent = 'GraveGain3D could not load its 3D libraries. Reload the game to try again.';
            document.body.appendChild(msg);
            return;
        }
        try {
            window.GraveGainGame = new GraveGainGame();
        } catch (err) {
            const msg = document.createElement('div');
            msg.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#04030a;color:#f5e6c8;font-family:sans-serif;font-size:1rem;text-align:center;padding:2rem;z-index:9999;';
            msg.textContent = 'GraveGain3D failed to start WebGL (' + (err && err.message ? err.message : err) + '). Try a browser with hardware acceleration enabled.';
            document.body.appendChild(msg);
            throw err;
        }
    });

    // Universal VibeCodeWorker & Game Runner integration bindings
    Object.defineProperty(window, 'game', {
        configurable: true,
        get: () => {
            const gg = window.GraveGainGame;
            if (!gg) return null;
            return {
                instance: gg,
                get score() { return gg.gold || 0; },
                get isGameOver() {
                    const goScreen = document.getElementById('gameOverScreen');
                    return (goScreen && !goScreen.classList.contains('hidden')) || (gg.player ? gg.player.isDead : false);
                },
                get player() {
                    if (!gg.player) return null;
                    return {
                        x: gg.player.x,
                        y: gg.player.y,
                        hp: gg.player.hp,
                        maxHp: gg.player.maxHp,
                        stamina: gg.player.stamina,
                        level: gg.player.level,
                        xp: gg.player.xp,
                        race: gg.player.race,
                        classType: gg.player.classType
                    };
                },
                get floor() { return gg.floorIndex || 1; },
                get kills() { return gg.kills || 0; },
                get inDungeon() {
                    const gameMain = document.getElementById('gameMain');
                    return gameMain && !gameMain.classList.contains('hidden') && !gg.isPaused;
                },
                startQuickRun: (race = 'human', classType = 'warrior', mode = 'realtime') => {
                    const mainMenu = document.getElementById('mainMenuScreen');
                    const charSelect = document.getElementById('charSelectScreen');
                    const gameMain = document.getElementById('gameMain');
                    if (mainMenu) mainMenu.classList.add('hidden');
                    if (charSelect) charSelect.classList.add('hidden');
                    if (gameMain) gameMain.classList.remove('hidden');
                    gg.setControlMode(mode);
                    gg.initRun(race, classType);
                    return true;
                },
                attack: () => {
                    if (gg.player && !gg.isPaused) {
                        if (typeof gg.triggerMeleeAttack === 'function') {
                            gg.triggerMeleeAttack();
                        } else if (typeof gg.performMeleeAttack === 'function') {
                            gg.performMeleeAttack();
                        }
                        return true;
                    }
                    return false;
                },
                // ---- Virtual bot-mouse API (routed via GraveGainBotInput) ----
                look: (dx = 0, dy = 0) => {
                    if (window.GraveGainBotInput) return window.GraveGainBotInput.look(dx, dy);
                    return false;
                },
                attackAt: (nx = 500, ny = 500) => {
                    // Aim the view at a normalized screen point, then attack.
                    if (window.GraveGainBotInput) return window.GraveGainBotInput.click(nx, ny, 'attack');
                    return false;
                },
                setBotControl: (on) => {
                    if (window.GraveGainBotInput) window.GraveGainBotInput.setBotControl(on);
                    if (window.GraveGainBotCursor) window.GraveGainBotCursor.setBotControl(on);
                    return true;
                },
                ability: () => {
                    if (gg.player && !gg.isPaused) {
                        gg.player.triggerAbility();
                        return true;
                    }
                    return false;
                },
                usePotion: () => {
                    if (gg.usePotion) {
                        gg.usePotion();
                        return true;
                    }
                    return false;
                }
            };
        }
    });

    Object.defineProperty(window, 'gameState', {
        configurable: true,
        get: () => {
            const gg = window.GraveGainGame;
            return {
                title: document.title,
                url: window.location.href,
                canvas: !!document.querySelector('#gameCanvas'),
                score: gg ? gg.gold : 0,
                isGameOver: window.game ? window.game.isGameOver : false,
                playerState: window.game ? window.game.player : null,
                floor: gg ? gg.floorIndex : 1,
                enemiesCount: gg && gg.enemies ? gg.enemies.length : 0,
                activeMode: gg ? gg.controlMode : 'realtime'
            };
        }
    });

    window.gameDebug = {
        name: "GraveGain3D (Complete FPS Edition)",
        getScore: () => window.GraveGainGame ? window.GraveGainGame.gold : 0,
        setScore: (g) => { if (window.GraveGainGame) window.GraveGainGame.gold = g; },
        getHealth: () => window.GraveGainGame && window.GraveGainGame.player ? window.GraveGainGame.player.hp : 0,
        setHealth: (h) => { if (window.GraveGainGame && window.GraveGainGame.player) window.GraveGainGame.player.hp = h; },
        addXp: (x) => { if (window.GraveGainGame && window.GraveGainGame.player) window.GraveGainGame.player.addXp(x); },
        win: () => { if (window.GraveGainGame) window.GraveGainGame.gameOver(true); },
        lose: () => { if (window.GraveGainGame) window.GraveGainGame.gameOver(false); },
        godMode: false,
        toggleGodMode: function() {
            this.godMode = !this.godMode;
            return this.godMode;
        }
    };
})();
