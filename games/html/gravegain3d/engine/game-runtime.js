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

            this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
            this.renderer.setSize(this.container.clientWidth || 1000, this.container.clientHeight || 600);
            // ACES-ish tone mapping when the build supports it (r128 does).
            // Guarded: unknown builds keep the legacy linear pipeline.
            try {
                if ('toneMapping' in this.renderer && THREE.ACESFilmicToneMapping !== undefined) {
                    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
                    this.renderer.toneMappingExposure = 1.12;
                }
                if (this.renderer.outputEncoding !== undefined && THREE.sRGBEncoding !== undefined) {
                    this.renderer.outputEncoding = THREE.sRGBEncoding;
                }
            } catch (_) { /* legacy pipeline stays */ }
            this.performance = new window.GraveGainPerformanceManager(this.renderer);
            // Graphics preset (shared FourWeirdGraphics lib wins when present).
            // Shadows stay OFF until a high/ultra preset explicitly enables them.
            this.gfxPreset = GraveGainGame.resolveGraphicsPreset(
                (window.FourWeirdGraphics && (window.FourWeirdGraphics.preset || (typeof window.FourWeirdGraphics.getPreset === 'function' ? window.FourWeirdGraphics.getPreset() : null))) || null
            );
            this.renderer.shadowMap.enabled = !!this.gfxPreset.shadows;
            try {
                if (this.renderer.shadowMap) {
                    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap || this.renderer.shadowMap.type;
                }
            } catch (_) {}
            this.graphicsPoint = new THREE.Vector3();
            this.graphics = new window.GraveGainGraphicsBridge(
                document.getElementById('effectsCanvas'), this.container
            );

            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x04030a);
            this.scene.fog = new THREE.FogExp2(0x04030a, 0.0035);

            this.camera3d = new THREE.PerspectiveCamera(68, (this.container.clientWidth || 1000) / (this.container.clientHeight || 600), 2, 900);

            // Enhanced 3D Atmospheric Lighting
            this.ambientLight = new THREE.AmbientLight(0x2d1f4d, 0.65);
            this.scene.add(this.ambientLight);
            // Cool overhead light picks out silhouettes and floor edges in dark rooms.
            this.scene.add(new THREE.HemisphereLight(0xa2caff, 0x392448, 0.52));

            // Player lantern with subtle warm dynamic aura
            this.playerLantern = new THREE.PointLight(0xffecd2, 2.4, 210, 1.2);
            this.scene.add(this.playerLantern);

            // Tactical flashlight with smooth penumbra & specular reach
            this.flashlight = new THREE.SpotLight(0xfff7e6, 4.2, 360, Math.PI / 5.5, 0.75, 1.1);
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
            this.secondaryObjectives = new window.GraveGainSecondaryObjectives(this);
            this.hubController = window.GraveGainHubQuartersController ? new window.GraveGainHubQuartersController(this) : null;

            // Textures cache
            this.textures = {
                wall: ProceduralTextures.createStoneBrickTexture(),
                floor: ProceduralTextures.createFloorFlagstoneTexture(),
                ceiling: ProceduralTextures.createCeilingTexture()
            };

            // Persistent State
            this.gold = 0;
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
            this.swingDuration = 0.26;
            this.swingCombo = 0;
            this.lastSwingAt = -Infinity;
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

        setupWindowResize() {
            const onResize = () => {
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
            };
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
                this.repairCalibrated = data.repairCalibrated === true;
                if (DifficultyData[data.difficulty]) this.difficulty = data.difficulty;
            }
            const difficultySelect = document.getElementById('settingsDifficulty');
            if (difficultySelect) difficultySelect.value = this.difficulty;
            const settings = SaveSystem.loadSettings() || {};
            if (Number.isFinite(data?.settings?.masterVolume)) {
                document.getElementById('settingsMasterVol').value = data.settings.masterVolume * 100;
            }
            for (const [id, property] of Object.entries(this.settingsFields())) {
                const field = document.getElementById(id);
                if (typeof settings[id] === typeof field[property]) field[property] = settings[id];
            }
            this.applyPlayerSettings();
            this.updateHubQuartersUI();
            this.renderArmory();
        }

        settingsFields() {
            return {
                settingsMasterVol: 'value', settingsMouseSens: 'value', settingsPickupRange: 'value',
                settingsCameraShake: 'checked', settingsDynamicLights: 'checked',
                settingsInvertY: 'checked', settingsTouchMode: 'value'
            };
        }

        applyPlayerSettings() {
            this.audio.masterVolume = document.getElementById('settingsMasterVol').value / 100;
            this.input.lookSensitivity = Number(document.getElementById('settingsMouseSens').value) * 0.00065;
            this.input.invertY = document.getElementById('settingsInvertY').checked;
            this.input.syncTouchMode();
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

                if (this.canPlay()) {
                    this.update(dt);
                    window.GraveGainEnemyVoxels.update(this.scene, dt);
                    this.render();
                }

                requestAnimationFrame(frame);
            };
            requestAnimationFrame(frame);
        }

        initRun(race, classType) {
            this.clearRunOverlays();
            this.input.clearGameplayInput();
            this.isPaused = false;
            this.container.classList.remove('paused');
            this.swingTime = 0;
            this.swingCombo = 0;
            this.lastSwingAt = -Infinity;
            this.hitstop = 0;
            this.pendingBoons = 0;
            this.gigglesHelpUsed = false;
            this.orbitAngle = 0;
            for (const id of ['campVictoryCard', 'campNextBtn', 'campReplayBtn']) {
                document.getElementById(id)?.remove();
            }
            this.player = new PlayerEntity(race, classType, this.armoryRanks);
            clearTimeout(this.helpTimer);
            this.helpTimer = setTimeout(() => {
                if (this.canPlay()) this.openGigglesHelp(true);
            }, 0);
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

            // Attach 3D First-Person Weapon
            if (this.weaponGroup) {
                this.clearWeapon();
            }
            this.weaponGroup = WeaponFactory.buildWeapon(classType);
            this.camera3d.add(this.weaponGroup);

            this.audio.startAmbientMusic();

            // Clone the selected story mission BEFORE deploying the dungeon so
            // the run can start at mission depth with requisition buffs live.
            // A missing/unresolvable mission falls through to endless mode.
            let mission = null;
            if (this.selectedStoryMissionId && this.isStoryMissionUnlocked(this.selectedStoryMissionId)) {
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
                const secondary = mission._campaign?.secondaryObjective || mission.secondaryObjective;
                if (secondary) mission.secondaryObjective = { ...secondary, current: 0 };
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
                this.gigglesHelpUses = 3;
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
                        this.briefingTimer = setTimeout(() => {
                            if (this.isRunVisible()) this.combatText.showBanner(String(briefing), 4500);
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

        clearWeapon() {
            if (!this.weaponGroup) return;
            this.camera3d.remove(this.weaponGroup);
            this.weaponGroup.traverse(child => {
                child.geometry?.dispose();
                child.material?.dispose();
            });
            this.weaponGroup = null;
        }

        clearDungeon() {
            clearTimeout(this.turnTimer);
            this.turnTimer = null;
            this.isTurnProcessing = false;
            this.dungeon = null;
            this.meteorImpacts = [];
            this._bossPhaseFor = null;
            if (this.perkOrb) {
                this.scene.remove(this.perkOrb);
                this.perkOrb.geometry.dispose();
                this.perkOrb.material.dispose();
                this.perkOrb = null;
            }
            this.mapMeshes.forEach(m => {
                this.scene.remove(m);
                if (m.isInstancedMesh) m.dispose();
                if (m.isSprite) m.material.map?.dispose();
                if (m.geometry && !m.isSprite) m.geometry.dispose();
                if (m.material) {
                    if (Array.isArray(m.material)) m.material.forEach(mat => mat.dispose());
                    else m.material.dispose();
                }
            });
            this.mapMeshes = [];

            this.torches.forEach(t => {
                if (t.light) this.scene.remove(t.light);
                if (t.sprite) {
                    this.scene.remove(t.sprite);
                    t.sprite.material.map.dispose();
                    t.sprite.material.dispose();
                }
            });
            this.torches = [];

            this.enemies.forEach(e => e.destroy());
            window.GraveGainEnemyVoxels.clear(this.scene);
            this.enemies = [];

            this.props.forEach(p => p.destroy());
            this.props = [];

            this.loot.forEach(l => l.destroy());
            this.loot = [];

            this.projectiles.forEach(p => { this.scene.remove(p.mesh); p.dispose(); });
            this.projectiles = [];

            this.vfx.clear();
            this.secondaryObjectives.clear();
            this.activeBoss = null;

            const bossBar = document.getElementById('bossBarContainer');
            if (bossBar) bossBar.classList.add('hidden');
        }

        buildDungeonLayer() {
            this.clearDungeon();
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
            const needsBoss = this.currentMission?.objectives.some(objective =>
                objective.id === 'slay_boss' && objective.current < objective.count);
            this.dungeon = this.generator.generate(this.floorIndex, missionTheme, this.currentMission ? needsBoss : undefined);
            this.dungeonTheme = this.dungeon.theme;
            // Atmosphere hook: fog + background + ambient follow the theme.
            try {
                var atm = this.dungeon.atmosphere;
                if (atm) {
                    if (this.scene.fog) { this.scene.fog.color.setHex(atm.fogColor); this.scene.fog.density = atm.fogDensity; }
                    this.scene.background = new THREE.Color(atm.fogColor);
                    if (this.ambientLight) this.ambientLight.color.setHex(atm.ambientColor);
                }
            } catch (_) {}

            // Spawn player in spawn room
            this.player.x = this.dungeon.spawnRoom.cx * 48 + 24;
            this.player.y = this.dungeon.spawnRoom.cy * 48 + 24;
            this.player.yElevation = 0;
            this.player.platVy = 0;
            this.player.grounded = true;
            this.player.vx = 0;
            this.player.vy = 0;

            const wallGeo = new THREE.BoxGeometry(48, 72, 48);
            const wallMat = new THREE.MeshStandardMaterial({ map: this.textures.wall, roughness: 0.85 });

            const floorGeo = new THREE.PlaneGeometry(48, 48);
            const floorMat = new THREE.MeshStandardMaterial({ map: this.textures.floor, roughness: 0.9 });

            const ceilGeo = new THREE.PlaneGeometry(48, 48);
            const ceilMat = new THREE.MeshStandardMaterial({ map: this.textures.ceiling, roughness: 0.95 });

            const waterMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.75, roughness: 0.1 });
            const poisonMat = new THREE.MeshStandardMaterial({ color: 0x15803d, transparent: true, opacity: 0.7, roughness: 0.2 });

            // Per-theme floor/wall tint (multiplied over the base stone maps).
            try {
                if (ProceduralTextures.themeTint && this.dungeon.theme) {
                    const tint = ProceduralTextures.themeTint(this.dungeon.theme);
                    if (tint) { wallMat.color.setHex(tint.wall); floorMat.color.setHex(tint.floor); }
                }
            } catch (_) {}

            // Instanced tile layer: one draw call per material instead of one
            // Mesh per tile (a 70x70 grid created thousands of meshes before).
            // frustumCulled is off because a single instanced mesh spans the
            // whole dungeon and r128 cannot compute its bounds reliably.
            let wallCount = 0, openCount = 0, waterCount = 0, poisonCount = 0;
            const hazardCodes = {};
            for (let x = 0; x < this.dungeon.gridSize; x++) {
                for (let y = 0; y < this.dungeon.gridSize; y++) {
                    const tile = this.dungeon.grid[x][y];
                    if (tile === 1) wallCount++;
                    else {
                        openCount++;
                        if (tile === 2) waterCount++;
                        else if (tile === 3) poisonCount++;
                        else if (tile >= 4) hazardCodes[tile] = (hazardCodes[tile] || 0) + 1;
                    }
                }
            }

            const wallInst = wallCount > 0 ? new THREE.InstancedMesh(wallGeo, wallMat, wallCount) : null;
            const floorInst = openCount > 0 ? new THREE.InstancedMesh(floorGeo, floorMat, openCount) : null;
            const ceilInst = openCount > 0 ? new THREE.InstancedMesh(ceilGeo, ceilMat, openCount) : null;
            const waterInst = waterCount > 0 ? new THREE.InstancedMesh(floorGeo, waterMat, waterCount) : null;
            const poisonInst = poisonCount > 0 ? new THREE.InstancedMesh(floorGeo, poisonMat, poisonCount) : null;
            // Extended theme hazard overlays (tiles 4-9), colored from the
            // generator's hazardLegend export; emissive for lava/crystal/sparkite.
            const hazardLegend = this.dungeon.hazardLegend || {};
            const hazardInsts = [];
            Object.keys(hazardCodes).forEach((codeStr) => {
                const code = parseInt(codeStr, 10);
                const entry = hazardLegend[code] || { color: 0xffffff };
                const hMat = new THREE.MeshStandardMaterial({
                    color: entry.color, roughness: 0.4,
                    emissive: entry.emissive ? entry.color : 0x000000,
                    emissiveIntensity: entry.emissive ? 0.7 : 0,
                    transparent: true, opacity: 0.85
                });
                const inst = new THREE.InstancedMesh(floorGeo, hMat, hazardCodes[code]);
                inst.frustumCulled = false;
                hazardInsts.push({ code, inst, i: 0 });
            });
            [wallInst, floorInst, ceilInst, waterInst, poisonInst].forEach(inst => {
                if (inst) inst.frustumCulled = false;
            });

            const dummy = new THREE.Object3D();
            let wi = 0, oi = 0, wai = 0, poi = 0;
            for (let x = 0; x < this.dungeon.gridSize; x++) {
                for (let y = 0; y < this.dungeon.gridSize; y++) {
                    const tile = this.dungeon.grid[x][y];
                    const tx = x * 48 + 24;
                    const ty = y * 48 + 24;

                    if (tile === 1) {
                        dummy.position.set(tx, 36, ty);
                        dummy.rotation.set(0, 0, 0);
                        dummy.updateMatrix();
                        wallInst.setMatrixAt(wi++, dummy.matrix);
                    } else {
                        // Floor
                        dummy.position.set(tx, 0, ty);
                        dummy.rotation.set(-Math.PI / 2, 0, 0);
                        dummy.updateMatrix();
                        floorInst.setMatrixAt(oi, dummy.matrix);

                        // Ceiling
                        dummy.position.set(tx, 72, ty);
                        dummy.rotation.set(Math.PI / 2, 0, 0);
                        dummy.updateMatrix();
                        ceilInst.setMatrixAt(oi++, dummy.matrix);

                        if (tile === 2) {
                            dummy.position.set(tx, 0.4, ty);
                            dummy.rotation.set(-Math.PI / 2, 0, 0);
                            dummy.updateMatrix();
                            waterInst.setMatrixAt(wai++, dummy.matrix);
                        } else if (tile === 3) {
                            dummy.position.set(tx, 0.4, ty);
                            dummy.rotation.set(-Math.PI / 2, 0, 0);
                            dummy.updateMatrix();
                            poisonInst.setMatrixAt(poi++, dummy.matrix);
                        } else if (tile >= 4) {
                            for (let hi = 0; hi < hazardInsts.length; hi++) {
                                if (hazardInsts[hi].code === tile) {
                                    dummy.position.set(tx, 0.4, ty);
                                    dummy.rotation.set(-Math.PI / 2, 0, 0);
                                    dummy.updateMatrix();
                                    hazardInsts[hi].inst.setMatrixAt(hazardInsts[hi].i++, dummy.matrix);
                                    break;
                                }
                            }
                        }
                    }
                }
            }
            [wallInst, floorInst, ceilInst, waterInst, poisonInst].forEach(inst => {
                if (!inst) return;
                inst.instanceMatrix.needsUpdate = true;
                this.scene.add(inst);
                this.mapMeshes.push(inst);
            });
            hazardInsts.forEach(h => {
                h.inst.instanceMatrix.needsUpdate = true;
                this.scene.add(h.inst);
                this.mapMeshes.push(h.inst);
            });

            // Ground-plane grid + ceiling vignette (skipped on potato).
            // GridHelper is one draw call; it gives the flagstones scale at
            // distance. The ceiling gets a dark multiply so corridors fall
            // off overhead even where fog is thin.
            try {
                const presetName = (this.gfxPreset && this.gfxPreset.name) || 'balanced';
                if (presetName !== 'potato' && presetName !== 'low') {
                    const span = this.dungeon.gridSize * 48;
                    const grid = new THREE.GridHelper(span, this.dungeon.gridSize * 2, 0x334155, 0x1e293b);
                    grid.position.set(span / 2, 0.6, span / 2);
                    grid.material.transparent = true;
                    grid.material.opacity = 0.18;
                    this.scene.add(grid);
                    this.mapMeshes.push(grid);
                    try { ceilMat.color.setHex(0x9a9ab0); } catch (_) {}
                }
            } catch (_) { /* garnish only */ }

            // Spawn Torches, Props & Enemies in rooms
            // Campaign curve is folded in here (endless = x1, untouched).
            // Soft cap: past depth 30 the curve plateaus so endless stays hard but finite.
            const diffScale = (1.0 + (Math.min(this.floorIndex, 30) * 0.18)) * this.getMissionScaleMult();
            const difficulty = DifficultyData[this.difficulty] || DifficultyData.normal;
            const campaign = this.currentMission?._campaign;
            const density = campaign?.enemyDensityMult ?? 1;

            this.dungeon.rooms.forEach((room, roomIdx) => {
                // Spawn torch on room wall. PointLights are capped by the
                // graphics preset (lightCount); every room still gets its
                // flame sprite so potato keeps the look without the cost.
                const torchX = room.cx * 48 + 24;
                const torchZ = room.y * 48 + 4;
                const lightBudget = (this.gfxPreset && this.gfxPreset.lightCount) || 8;
                let torchLight = null;
                if (roomIdx < lightBudget) {
                    torchLight = new THREE.PointLight(0xff9922, 1.8, 120, 1.6);
                    torchLight.position.set(torchX, 36, torchZ + 12);
                    this.scene.add(torchLight);
                }

                const torchSprite = ProceduralTextures.createTorchFlameSprite();
                torchSprite.position.set(torchX, 36, torchZ + 12);
                this.scene.add(torchSprite);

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

                // Spawn props
                if (Math.random() < 0.6) {
                    const px = (room.x + 1) * 48 + 24;
                    const pz = (room.y + 1) * 48 + 24;
                    const prop = new DungeonProp(px, pz, 'crate');
                    this.scene.add(prop.group3d);
                    this.props.push(prop);
                }

                if (room.type === 'treasury') {
                    const cx = room.cx * 48 + 24;
                    const cz = room.cy * 48 + 24;
                    const chest = new DungeonProp(cx, cz, 'chest');
                    this.scene.add(chest.group3d);
                    this.props.push(chest);
                }

                // Spawn enemies: per-theme mob pool (names route through the
                // enemy variant visuals); legacy random table as fallback.
                const expectedMobs = (room.type === 'graveyard' ? 4 : 2) * density;
                const wholeMobs = Math.floor(expectedMobs);
                const mobCount = Math.max(1, wholeMobs + (Math.random() < expectedMobs - wholeMobs ? 1 : 0));
                const mobPool = (EnemyEntity.mobsForTheme && this.dungeon.theme)
                    ? EnemyEntity.mobsForTheme(this.dungeon.theme) : null;
                const regularMobs = mobPool?.filter(mob => !mob.elite);
                const eliteMobs = mobPool?.filter(mob => mob.elite);
                for (let i = 0; i < mobCount; i++) {
                    const ex = (room.x + Math.floor(Math.random() * room.w)) * 48 + 24;
                    const ey = (room.y + Math.floor(Math.random() * room.h)) * 48 + 24;

                    let eData;
                    if (mobPool && mobPool.length) {
                        let candidates = mobPool;
                        if (campaign && regularMobs.length && eliteMobs.length) {
                            candidates = Math.random() < campaign.eliteChance ? eliteMobs : regularMobs;
                        }
                        eData = { ...candidates[Math.floor(Math.random() * candidates.length)] };
                    } else {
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

                    eData.hpMultiplier = difficulty.hpMultiplier;
                    eData.damageMultiplier = difficulty.damageMultiplier;

                    const enemy = new EnemyEntity(eData, ex, ey, diffScale);
                    this.scene.add(enemy.group3d);
                    this.enemies.push(enemy);
                }
            });

            this.secondaryObjectives.build();

            // Safespace exit portal
            const safespace = this.dungeon.rooms.find(r => r.type === 'safespace' || r.type === 'boss');
            if (safespace) {
                const sx = safespace.cx * 48 + 24;
                const sy = safespace.cy * 48 + 24;
                const portal = ProceduralTextures.createEmojiSprite('🌀', 128);
                portal.position.set(sx, 20, sy);
                this.scene.add(portal);
                this.mapMeshes.push(portal);
            }

            this.updateHUD();
        }

        spawnProjectile(x, y, z, vx, vy, vz, dmg, isPlayer, color, type) {
            const p = new Projectile(x, y, z, vx, vy, vz, dmg, isPlayer, color, type);
            this.scene.add(p.mesh);
            this.projectiles.push(p);
        }

        updateProjectiles(dt) {
            // Small steps keep turn-based shots from jumping over walls or targets.
            for (const p of this.projectiles) {
                if (p.isPlayer && p.type === 'magic') this.steerArcaneBolt(p, dt);
                const speed = Math.hypot(p.vx, p.vy, p.vz);
                const steps = Math.max(1, Math.ceil(dt * speed / 8));
                for (let step = 0; step < steps && !p.dead; step++) {
                    p.update(dt / steps, this.dungeon);
                    if (!p.dead) this.checkProjectileImpact(p);
                    if (this.player.isDead) return;
                }
                if (p.dead) {
                    this.scene.remove(p.mesh);
                    p.dispose();
                }
            }
            this.projectiles = this.projectiles.filter(p => !p.dead);
        }

        steerArcaneBolt(shot, dt) {
            const speed = Math.hypot(shot.vx, shot.vz);
            if (speed < 1 || Math.abs(shot.vy) > speed * 0.5) return;
            const forwardX = shot.vx / speed;
            const forwardZ = shot.vz / speed;
            const aimedAtProp = this.props.some(prop => {
                if (prop.broken || prop.breakable === false) return false;
                const x = prop.x - shot.x;
                const z = prop.z - shot.z;
                const ahead = x * forwardX + z * forwardZ;
                return ahead > 0 && ahead < 190 && Math.abs(x * forwardZ - z * forwardX) < prop.radius + shot.radius;
            });
            if (aimedAtProp) return;

            let target = null;
            let nearest = 200;
            for (const enemy of this.enemies) {
                if (enemy.hp <= 0 || enemy.campaignShield) continue;
                const x = enemy.x - shot.x;
                const z = enemy.y - shot.z;
                const distance = Math.hypot(x, z);
                if (distance <= 1 || distance >= nearest || x * forwardX + z * forwardZ < distance * 0.88) continue;
                let visible = true;
                for (let travel = 16; travel < distance; travel += 16) {
                    if (this.physics.isColliding(shot.x + x * travel / distance, shot.z + z * travel / distance, 0, this.dungeon)) {
                        visible = false;
                        break;
                    }
                }
                if (visible) {
                    nearest = distance;
                    target = enemy;
                }
            }
            if (!target) return;
            const angle = Math.atan2(shot.vz, shot.vx);
            const desired = Math.atan2(target.y - shot.z, target.x - shot.x);
            const delta = Math.atan2(Math.sin(desired - angle), Math.cos(desired - angle));
            const limit = Math.min(0.35, dt * 5);
            const heading = angle + Math.max(-limit, Math.min(limit, delta));
            shot.vx = Math.cos(heading) * speed;
            shot.vz = Math.sin(heading) * speed;
        }

        checkProjectileImpact(p) {
            if (!p.isPlayer) {
                if (Math.hypot(this.player.x - p.x, this.player.y - p.z) < this.player.radius + p.radius &&
                    Math.abs(this.player.yElevation + 18 - p.y) <= 18 + p.radius) {
                    p.dead = true;
                    this.player.takeDamage(p.dmg);
                }
                return;
            }

            const prop = this.props.find(target => !target.broken && target.breakable !== false &&
                p.y >= 0 && p.y <= (target.type === 'chest' ? 16 : 20) + p.radius &&
                Math.hypot(target.x - p.x, target.z - p.z) < target.radius + p.radius);
            if (prop) {
                p.dead = true;
                prop.hp -= p.dmg * this.campaignDamageMultiplier();
                if (prop.hp <= 0) this.breakProp(prop);
                return;
            }

            const enemy = this.enemies.find(target => target.hp > 0 &&
                p.y >= -p.radius && p.y <= (target.isBoss ? 64 : 38) + p.radius &&
                Math.hypot(target.x - p.x, target.y - p.z) < target.radius + p.radius);
            if (enemy) {
                p.dead = true;
                if (this.player.hasPerk('cleave')) {
                    const length = Math.hypot(p.vx, p.vz) || 1;
                    for (const target of this.enemies) {
                        const dx = target.x - p.x;
                        const dz = target.y - p.z;
                        if (target !== enemy && dx * p.vx + dz * p.vz >= 0 && Math.hypot(dx, dz) <= 80) {
                            this.applyPerkDamage(target, p.dmg * 0.5);
                        }
                    }
                    this.vfx.spawnSparks(p.x, p.z, 0xfbbf24, 12);
                }
                this.applyHitToEnemy(enemy, p.dmg, new THREE.Vector3(p.vx, 0, p.vz).normalize(),
                    { x: p.x, y: p.y, z: p.z });
            }
        }

        triggerMeleeAttack() {
            if (this.swingTime > 0 || !this.player) return;

            const cData = ClassData[this.player.classType];
            this.swingDuration = cData.attackSpeed / (this.player.overclockTime > 0 ? 1.4 : 1);
            this.swingTime = this.swingDuration;
            const now = performance.now();
            this.swingCombo = now - this.lastSwingAt <= 1250 ? (this.swingCombo + 1) % 3 : 1;
            this.lastSwingAt = now;

            this.cameraController.applyPunch(0.04, -0.02);

            const forward = new THREE.Vector3();
            this.camera3d.getWorldDirection(forward);

            if (this.player.classType === ClassType.MAGE) {
                // Cast projectile
                this.audio.playSfx('spell');
                const speed = 400;
                this.spawnProjectile(
                    this.player.x,
                    this.player.yElevation + 18,
                    this.player.y,
                    forward.x * speed,
                    forward.y * speed,
                    forward.z * speed,
                    cData.baseDmg,
                    true,
                    0xa855f7,
                    'magic'
                );
            } else if (this.player.classType === ClassType.SUPPORT) {
                // Rapid bio-needle
                this.audio.playSfx('spell', 1.6);
                const speed = 480;
                this.spawnProjectile(
                    this.player.x,
                    this.player.yElevation + 18,
                    this.player.y,
                    forward.x * speed,
                    forward.y * speed,
                    forward.z * speed,
                    cData.baseDmg,
                    true,
                    0x22c55e,
                    'chem'
                );
            } else {
                // Melee slash or hammer slam
                this.audio.playSfx('swing');
                const cleave = this.player.hasPerk('cleave');
                const finisher = this.player.classType === ClassType.WARRIOR && this.swingCombo === 0;
                const sweepRange = cData.range * (cleave ? 1.35 : 1);
                if (cleave) this.vfx.spawnSparks(this.player.x + forward.x * 35, this.player.y + forward.z * 35, 0xfbbf24, 12);

                // Check enemies
                this.enemies.forEach(e => {
                    const dx = e.x - this.player.x;
                    const dy = e.y - this.player.y;
                    const dist = Math.hypot(dx, dy);

                    if (dist <= sweepRange) {
                        const toEnemy = new THREE.Vector3(dx, 0, dy).normalize();
                        const dot = forward.x * toEnemy.x + forward.z * toEnemy.z;

                        if (dot > (cleave ? 0.1 : 0.45)) {
                            this.applyHitToEnemy(e, cData.baseDmg * (finisher ? 1.5 : 1), forward);
                        }
                    }
                });

                // Check breakable props
                this.props.forEach(prop => {
                    if (prop.broken || prop.breakable === false) return;
                    const dist = Math.hypot(prop.x - this.player.x, prop.z - this.player.y);
                    if (dist <= sweepRange) {
                        this.breakProp(prop);
                    }
                });
            }
        }

        performMeleeAttack() {
            return this.triggerMeleeAttack();
        }

        applyHitToEnemy(enemy, baseDmg, dir, impact) {
            if (enemy.hp <= 0 || enemy.campaignShield) return;
            let dmg = baseDmg * this.campaignDamageMultiplier();
            const dmgBonus = this.armoryRanks.damage ? (1.0 + this.armoryRanks.damage * 0.15) : 1.0;
            dmg *= dmgBonus;

            if (this.player.hasPerk('goldrush')) {
                dmg *= (1.0 + (this.gold / 20) * 0.01);
            }

            const isCrit = Math.random() < (ClassData[this.player.classType].critChance + (this.player.hasPerk('critfury') ? 0.20 : 0));
            if (isCrit) {
                dmg *= ClassData[this.player.classType].critMult * (this.player.hasPerk('critfury') ? 1.5 : 1);
            }

            const dealt = Math.min(dmg, enemy.hp);
            enemy.hp -= dmg;
            window.GraveGainEnemyVoxels.fracture(enemy, this.scene, dmg, dir, impact ? 'shot' : 'cut', impact);
            enemy.kx = dir.x * 160;
            enemy.ky = dir.z * 160;

            // Trigger hitstop & audio
            this.hitstop = 0.04;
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
            this.leechDamage(dealt);
            if (enemy.hp > 0 && this.player.hasPerk('pyromancy')) enemy.burnTime = 3;
            if (enemy.hp > 0 && this.player.hasPerk('frostbite')) enemy.chillTime = 3;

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
                if (target !== sourceEnemy && target.hp > 0 && hits < 2) {
                    const dist = Math.hypot(target.x - sourceEnemy.x, target.y - sourceEnemy.y);
                    if (dist < 200) {
                        this.applyPerkDamage(target, dmg);
                        window.GraveGainEnemyVoxels.fracture(target, this.scene, dmg);
                        this.vfx.spawnSparks(target.x, target.y, 0x38bdf8, 15);
                        this.combatText.spawnText(target.x, 20, target.y, `⚡${dmg}`, 'block');
                        hits++;
                    }
                }
            });
            if (hits > 0) this.audio.playSfx('spell', 1.8);
        }

        breakProp(prop) {
            if (prop.broken) return;
            prop.broken = true;
            prop.destroy();
            if (prop.objectiveId) {
                this.secondaryObjectives.advance(prop.objectiveId);
                this.audio.playSfx('loot');
                return;
            }
            this.vfx.spawnSparks(prop.x, prop.z, 0xb45309, 20);
            this.audio.playSfx('hit', 1.2);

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

        triggerClassAbility(secondary = false) {
            const player = this.player;
            const abilities = {
                warrior: { name: 'Whirlwind', radius: 115, damage: 45, color: 0xfbbf24 },
                mage: { name: 'Meteor Storm', radius: 150, damage: 35, color: 0xf97316 },
                support: { name: 'Nanite Swarm', radius: 135, damage: 36, color: 0x22c55e, poison: 3 },
                tank: { name: 'Ground Stomp', radius: 110, damage: 50, color: 0xfbbf24, stun: 1.1 }
            };
            const secondaryAbilities = {
                mage: { name: 'Frost Nova', radius: 105, damage: 18, color: 0x7dd3fc, stun: 1.5 },
                support: { name: 'Mist Flask', radius: 90, damage: 16, color: 0x86efac, poison: 3, heal: 20 }
            };
            const ability = (secondary ? secondaryAbilities : abilities)[player.classType];
            const cooldown = secondary ? 'secondaryCooldown' : 'classCooldown';
            const cost = secondary ? 18 : 30;
            if (!ability || player[cooldown] > 0 || player.stamina < cost) return false;
            player[cooldown] = secondary ? 5 : 8;
            player.stamina -= cost;
            const ranged = !secondary && player.classType === ClassType.MAGE;
            const x = player.x - (ranged ? Math.sin(player.yaw) * 100 : 0);
            const y = player.y - (ranged ? Math.cos(player.yaw) * 100 : 0);
            this.dealAoEDamage(x, y, ability.radius, ability.damage, 'class');
            if (ranged) {
                this.meteorImpacts.push(
                    { x: x - 25, y, time: 0.22 },
                    { x: x + 25, y, time: 0.44 }
                );
            }
            for (const enemy of this.enemies) {
                if (enemy.hp <= 0 || Math.hypot(enemy.x - x, enemy.y - y) > ability.radius) continue;
                if (ability.stun) enemy.stunTime = Math.max(enemy.stunTime || 0, ability.stun);
                if (ability.poison) enemy.poisonTime = ability.poison;
            }
            if (ability.heal) player.hp = Math.min(player.maxHp, player.hp + ability.heal);
            this.audio.playSfx(ability.stun ? 'explode' : 'spell');
            this.vfx.spawnSparks(x, y, ability.color, 36);
            this.combatText.spawnText(x, 28, y, ability.name.toUpperCase(), 'crit');
            return true;
        }

        collectDefeatedEnemies() {
            const defeated = this.enemies.filter(enemy => enemy.hp <= 0);
            if (!defeated.length) return;
            this.enemies = this.enemies.filter(enemy => enemy.hp > 0);
            const greed = 1 + (this.armoryRanks.greed || 0) * 0.25;
            const magnet = this.player.hasPerk('magnet') ? 1.4 : 1;
            const difficulty = DifficultyData[this.difficulty] || DifficultyData.normal;
            for (const enemy of defeated) {
                const gold = Math.round((enemy.isBoss ? 150 : 15) * greed * magnet * difficulty.lootMultiplier);
                const xp = Math.round((enemy.isBoss ? 120 : 25) * magnet * difficulty.xpMultiplier * this.getMissionScaleMult());
                this.gold += gold;
                this.kills++;
                this.player.addXp(xp);
                this.vfx.spawnBlood(enemy.x, enemy.y, enemy.bloodColor);
                if (this.player.hasPerk('overclock')) this.player.overclockTime = 4;
                if (this.player.hasPerk('alchemical')) {
                    this.vfx.spawnSparks(enemy.x, enemy.y, 0x84cc16, 20);
                    for (const target of this.enemies) {
                        if (Math.hypot(target.x - enemy.x, target.y - enemy.y) <= 90) target.poisonTime = 3;
                    }
                }
                const loot = new LootItem(enemy.x, enemy.y, Math.random() < 0.25 ? 'potion' : 'gold', gold);
                this.scene.add(loot.group3d);
                this.loot.push(loot);
                if (enemy.isBoss) {
                    this.activeBoss = null;
                    window.GraveGainAAA?.emit('bossDefeated', { boss: enemy });
                    this.combatText.showBanner('🏆 BOSS DEFEATED! 🏆');
                    document.getElementById('bossBarContainer')?.classList.add('hidden');
                    this.vfx.spawnDeathBurst?.(enemy.x, enemy.y, enemy.name, 30);
                }
                enemy.destroy();
            }
            for (const enemy of defeated) this.checkStoryObjectives(enemy);
        }

        updateCombatEffects(dt) {
            for (const meteor of this.meteorImpacts) {
                meteor.time -= dt;
                if (meteor.time > 0) continue;
                this.dealAoEDamage(meteor.x, meteor.y, 135, 15, 'fire');
                this.vfx.spawnSparks(meteor.x, meteor.y, 0xf97316, 30);
            }
            this.meteorImpacts = this.meteorImpacts.filter(meteor => meteor.time > 0);
            const player = this.player;
            player.overclockTime = Math.max(0, (player.overclockTime || 0) - dt);
            player.classCooldown = Math.max(0, (player.classCooldown || 0) - dt);
            player.secondaryCooldown = Math.max(0, (player.secondaryCooldown || 0) - dt);
            if (player.hasPerk('orb_havoc')) {
                if (!this.perkOrb) {
                    this.perkOrb = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 8),
                        new THREE.MeshBasicMaterial({ color: 0xb87dff }));
                    this.scene.add(this.perkOrb);
                }
                this.orbitAngle = (this.orbitAngle || 0) + 3.5 * dt;
                this.perkOrb.position.set(player.x + 45 * Math.cos(this.orbitAngle), player.yElevation + 17,
                    player.y + 45 * Math.sin(this.orbitAngle));
            }
            for (const enemy of this.enemies) {
                if (enemy.hp <= 0) continue;
                for (const [timer, rate] of [['burnTime', 8], ['poisonTime', 6]]) {
                    if (enemy[timer] > 0) {
                        this.applyPerkDamage(enemy, rate * Math.min(enemy[timer], dt));
                        enemy[timer] = Math.max(0, enemy[timer] - dt);
                    }
                }
                for (const timer of ['chillTime', 'stunTime', 'orbHitTime']) {
                    enemy[timer] = Math.max(0, (enemy[timer] || 0) - dt);
                }
                if (this.perkOrb && this.perkOrb.position.y < 42 && !enemy.orbHitTime &&
                    Math.hypot(enemy.x - this.perkOrb.position.x, enemy.y - this.perkOrb.position.z) < enemy.radius + 6) {
                    enemy.orbHitTime = 1;
                    this.applyPerkDamage(enemy, 25);
                }
            }
        }

        applyPerkDamage(enemy, damage) {
            if (enemy.hp <= 0 || enemy.campaignShield) return;
            damage *= this.campaignDamageMultiplier();
            this.leechDamage(Math.min(damage, enemy.hp));
            enemy.hp -= damage;
        }

        leechDamage(damage) {
            if (this.player.hasPerk('vampiric')) {
                this.player.hp = Math.min(this.player.maxHp, this.player.hp + damage * 0.15);
            }
        }

        pickupRange() {
            const range = Number(document.getElementById('settingsPickupRange').value) * 24;
            return range * (this.player.hasPerk('magnet') ? 2 : 1);
        }

        campaignDamageMultiplier() {
            const multiplier = Number(this._campaignDmgMult);
            return this.currentMission && Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;
        }

        dealAoEDamage(x, y, radius, dmg, type) {
            dmg *= this.campaignDamageMultiplier();
            this.enemies.forEach(e => {
                const dist = Math.hypot(e.x - x, e.y - y);
                if (e.hp > 0 && !e.campaignShield && dist <= radius) {
                    this.leechDamage(Math.min(dmg, e.hp));
                    e.hp -= dmg;
                    window.GraveGainEnemyVoxels.fracture(e, this.scene, dmg, null, 'blast', { x, y: 12, z: y });
                    e.kx = (e.x - x) * 1.5;
                    e.ky = (e.y - y) * 1.5;
                    this.combatText.spawnText(e.x, 20, e.y, `${Math.round(dmg)}`, 'crit');
                    this.vfx.spawnSparks(e.x, e.y, type === 'nature' ? 0x4cff7f : 0xff4c4c, 15);
                }
            });
        }

        usePotion() {
            if (!this.canPlay() || this.player.isDead) return;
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

        triggerLevelUp() {
            const screen = document.getElementById('levelUpScreen');
            const grid = document.getElementById('perkCardsGrid');
            if (!screen || !grid) return;
            if (!screen.classList.contains('hidden')) {
                this.pendingBoons++;
                return;
            }

            // Pick 3 random distinct perks (guard: exhausted pool must not softlock)
            const pool = RoguelikePerks.filter(p => !this.player.hasPerk(p.id));
            if (pool.length === 0) {
                this.pendingBoons = 0;
                return;
            }
            this.isPaused = true;
            this.input.clearGameplayInput();
            this.audio.playSfx('levelup');
            const shuffled = [...pool].sort(() => 0.5 - Math.random());
            const selected = shuffled.slice(0, 3);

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
                    if (screen.classList.contains('hidden')) return;
                    const perkId = card.dataset.perk;
                    const chosen = RoguelikePerks.find(p => p.id === perkId);
                    if (chosen) {
                        this.player.perks.push(chosen);
                        if (chosen.id === 'titan') {
                            this.player.maxHp += 50;
                            this.player.hp = this.player.maxHp;
                        }
                        this.combatText.showBanner(`BOON ACQUIRED: ${chosen.name}`);
                    }
                    screen.classList.add('hidden');
                    if (this.pendingBoons > 0) {
                        this.pendingBoons--;
                        this.triggerLevelUp();
                        if (!screen.classList.contains('hidden')) return;
                    }
                    this.isPaused = false;
                    requestPointerLockSafely(this.container);
                });
            });

            screen.classList.remove('hidden');
            exitPointerLockSafely();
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
                if (controlsHint) controlsHint.textContent = 'Controls: WASD Move | Mouse Look | Left-Click Attack | Right-Click Block/Secondary | F Race Ability | R Class Ability | Space Jump | Q Potion';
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
                if (controlsHint) controlsHint.textContent = 'Turn-Based: WASD Step (1 tile) | Left-Click Attack | ⏳ Wait Turn (Space / Button) | Q Potion';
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
            if (this.controlMode !== 'turnbased' || this.isTurnProcessing || !this.canPlay() || this.player.isDead) return;

            this.isTurnProcessing = true;
            const phaseBadge = document.getElementById('hudTurnPhase');
            if (phaseBadge) {
                phaseBadge.textContent = 'PLAYER ACTION';
                phaseBadge.className = 'turn-phase-badge player-phase';
            }

            // 1. Execute Player Action
            if (action === 'step_forward' || action === 'step_backward' || action === 'step_left' || action === 'step_right') {
                const stepDist = 48 * (this.player.hasPerk('swift') ? 1.25 : 1) * (this.player.overclockTime > 0 ? 1.3 : 1);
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
            } else if (action === 'secondary' &&
                (this.player.classType === ClassType.WARRIOR || this.player.classType === ClassType.TANK)) {
                this.player.isBlocking = true;
            } else if (action === 'classAbility' || action === 'secondary') {
                this.triggerClassAbility(action === 'secondary');
            } else if (action === 'wait') {
                // Recover stamina & defensive posture
                this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 35);
                if (this.player.race === Race.HUMAN) {
                    this.player.shieldBubble = Math.min(25, this.player.shieldBubble + 8);
                }
                this.combatText.spawnText(this.player.x, 20, this.player.y, 'DEFENDING / WAITING', 'block');
                this.audio.playSfx('block', 0.9);
            } else if (action === 'potion') {
                this.usePotion();
            }

            // Check loot pickups
            const pickupRange = this.pickupRange();
            this.loot.forEach(l => {
                const dist = Math.hypot(this.player.x - l.x, this.player.y - l.y);
                if (dist < this.player.radius + l.radius + pickupRange) {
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

            // Hazard checks on current tile
            const tx = Math.floor(this.player.x / 48);
            const ty = Math.floor(this.player.y / 48);
            if (this.dungeon && this.dungeon.grid && this.dungeon.grid[tx]) {
                const cell = this.dungeon.grid[tx][ty];
                if (cell === 3 && this.player.race !== Race.DWARF) {
                    this.player.takeDamage(12, 'poison');
                } else if (cell === 4) {
                    this.player.takeDamage(16, 'fire');
                }
            }

            // Portal Descent check
            const safespace = this.dungeon.rooms.find(r => r.type === 'safespace' || r.type === 'boss');
            if (safespace && (!this.activeBoss || this.activeBoss.hp <= 0)) {
                const sx = safespace.cx * 48 + 24;
                const sy = safespace.cy * 48 + 24;
                if (Math.hypot(this.player.x - sx, this.player.y - sy) < 45) {
                    this.floorIndex++;
                    this.buildDungeonLayer();
                    this.combatText.showBanner(`DESCENDED TO LAYER ${this.floorIndex}`);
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

            this.turnTimer = setTimeout(() => {
                this.turnTimer = null;
                if (!this.player || this.player.isDead) {
                    this.isTurnProcessing = false;
                    return;
                }

                // Advance projectiles: one turn equals 0.35s of realtime
                // flight, stepped through the same update() the realtime
                // loop uses so gravity, wall collision, and lifetime expiry
                // behave identically in both modes.
                this.player.tickAbilityTimers(0.35);
                this.updateCombatEffects(0.35);
                this.updateProjectiles(0.35);
                if (!this.isRunVisible()) return;

                // Enemies take turn
                this.enemies.forEach(e => {
                    if (e.hp <= 0 || e.campaignShield || this.player.isDead || e.stunTime > 0) return;
                    const pace = e.chillTime > 0 ? 0.65 : 1;
                    const dist = Math.hypot(this.player.x - e.x, this.player.y - e.y);

                    if (dist < 450 && e.state === 'idle') {
                        e.state = 'chase';
                    }

                    if (e.state === 'chase') {
                        e.angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);

                        if (dist < e.radius + this.player.radius + 18) {
                            // In melee range -> attack player
                            e.attackTimer = Math.max(0, e.attackTimer - 0.35 * pace);
                            if (e.attackTimer > 0) return;
                            e.attackTimer = 0.35;
                            this.player.takeDamage(e.dmg);
                            if (!this.isRunVisible()) return;
                            this.audio.playSfx('hit', 0.9);
                            this.combatText.spawnText(this.player.x, 20, this.player.y, `-${Math.round(e.dmg)}`, 'damage');
                            if (e.type === 'skull') {
                                this.vfx.spawnSparks(e.x, e.y, 0xff4422, 25);
                                this.audio.playSfx('explode');
                                e.detonated = true;
                                e.hp = 0;
                            }
                        } else if (e.type === 'mage' && dist < 320 && Math.random() < 0.65 * pace) {
                            // Spell projectile
                            const forwardX = Math.cos(e.angle);
                            const forwardY = Math.sin(e.angle);
                            this.spawnProjectile(e.x, 18, e.y, forwardX * 220, 0, forwardY * 220, e.dmg, false, 0x9333ea, 'magic');
                            this.audio.playSfx('spell', 0.8);
                        } else {
                            // Step toward player
                            const stepSize = Math.min(38 * pace, dist - (e.radius + this.player.radius));
                            if (stepSize > 0) {
                                const evx = Math.cos(e.angle) * stepSize;
                                const evy = Math.sin(e.angle) * stepSize;
                                this.physics.moveEntityWithCollision(e, evx, evy, this.dungeon);
                            }
                        }
                        e.group3d.position.set(e.x, 0, e.y);
                        e.group3d.rotation.y = -e.angle + Math.PI / 2;
                    }
                });

                if (!this.isRunVisible()) return;
                this.collectDefeatedEnemies();

                // End of turn
                this.player.isBlocking = false;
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
            }, 130);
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
                const isAttacking = this.swingTime > 0 || this.input.mouse.click || this.input.mouse.isBlocking;
                const isAbilOrPot = !!(this.input.keys.KeyF || this.input.keys.KeyQ || this.input.keys.KeyR || this.input.mouse.rightClick);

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
                    } else if (this.input.keys.KeyR || this.input.mouse.rightClick) {
                        const secondary = this.input.mouse.rightClick;
                        this.input.keys.KeyR = this.input.mouse.rightClick = false;
                        this.executeTurnAction(secondary ? 'secondary' : 'classAbility');
                    } else if (this.input.keys['KeyF']) {
                        this.input.keys['KeyF'] = false;
                        this.executeTurnAction('ability');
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

            this.secondaryObjectives.update();

            // 2. Realtime/Chrono updates
            if (this.controlMode !== 'turnbased') {
                this.player.isBlocking = this.input.mouse.isBlocking &&
                    (this.player.classType === ClassType.WARRIOR || this.player.classType === ClassType.TANK);

                // Handle primary attack
                if (this.input.mouse.click) {
                    this.triggerMeleeAttack();
                    this.input.mouse.click = false;
                }

                if (this.input.keys.KeyR || this.input.mouse.rightClick) {
                    this.triggerClassAbility(this.input.mouse.rightClick);
                    this.input.keys.KeyR = this.input.mouse.rightClick = false;
                }

                // Handle ability
                if (this.input.keys['KeyF']) {
                    this.player.triggerAbility();
                    this.input.keys['KeyF'] = false;
                }

                this.player.update(effectiveDt, this.input, this.physics, this.dungeon);
                if (!this.isRunVisible()) return;
                this.updateCombatEffects(effectiveDt);

                // Update enemies
                for (const enemy of this.enemies) {
                    if (enemy.hp > 0) enemy.update(effectiveDt, this.player, this.physics, this.dungeon, this);
                    if (!this.isRunVisible()) return;
                }

                if (!this.gigglesHelpUsed && this.floorIndex > 0 && this.player.hp / this.player.maxHp < 0.3) {
                    this.gigglesHelpUsed = true;
                    const restored = Math.min(12, this.player.maxHp - this.player.hp);
                    this.player.hp += restored;
                    this.combatText.showBanner('▰ GG · Giggles’ emergency field kit restores ' + Math.round(restored) + ' health. Keep going only if you want to.');
                }

                this.updateProjectiles(effectiveDt);
                if (!this.isRunVisible()) return;
                this.collectDefeatedEnemies();
                if (!this.canPlay()) return;

                // Update Boss health bar
                if (this.activeBoss) {
                    const percent = Math.max(0, (this.activeBoss.hp / this.activeBoss.maxHp) * 100);
                    document.getElementById('bossHpBar').style.width = `${percent}%`;
                    document.getElementById('bossHpText').textContent = `${Math.round(this.activeBoss.hp)} / ${Math.round(this.activeBoss.maxHp)}`;
                }

                // Update Loot Pickups
                const pickupRange = this.pickupRange();
                this.loot.forEach(l => {
                    l.update(effectiveDt, this.player, pickupRange);
                    const dist = Math.hypot(this.player.x - l.x, this.player.y - l.y);
                    if (dist < this.player.radius + l.radius) {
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

                // Portal Descent check
                const safespace = this.dungeon.rooms.find(r => r.type === 'safespace' || r.type === 'boss');
                if (safespace && (!this.activeBoss || this.activeBoss.hp <= 0)) {
                    const sx = safespace.cx * 48 + 24;
                    const sy = safespace.cy * 48 + 24;
                    if (Math.hypot(this.player.x - sx, this.player.y - sy) < 45) {
                        this.floorIndex++;
                        this.buildDungeonLayer();
                        this.combatText.showBanner(`DESCENDED TO LAYER ${this.floorIndex}`);
                        this.audio.playSfx('spell', 1.3);
                    }
                }
            }

            // Update weapon viewmodel animation
            if (this.weaponGroup) {
                const animDt = effectiveDt > 0 ? effectiveDt : dt * 1.5;
                this.weaponBobPhase = ((this.weaponBobPhase || 0) + animDt * 3) % (Math.PI * 20);
                if (this.swingTime > 0) {
                    this.swingTime = Math.max(0, this.swingTime - animDt);
                    const progress = (this.swingDuration - this.swingTime) / this.swingDuration;
                    const arc = Math.sin(progress * Math.PI);

                    if (this.weaponGroup.mainHand) {
                        const reverse = this.player.classType === ClassType.WARRIOR && this.swingCombo === 2;
                        this.weaponGroup.mainHand.position.x = 2.8 + arc * (reverse ? 2.8 : -4.5);
                        this.weaponGroup.mainHand.position.y = -2.8 + arc * 1.8;
                        this.weaponGroup.mainHand.rotation.z = -Math.PI / 7 - arc * 1.5;
                    }
                } else {
                    // Idle bobbing
                    const idleBob = Math.sin(this.weaponBobPhase) * 0.15;
                    if (this.weaponGroup.mainHand) {
                        this.weaponGroup.mainHand.position.y = -2.8 + idleBob;
                    }
                }
                if (this.weaponGroup.offHand) {
                    const hand = this.weaponGroup.offHand;
                    const blocking = this.player.isBlocking;
                    const blend = 1 - Math.exp(-16 * animDt);
                    hand.position.x += ((blocking ? -1 : -3.2) - hand.position.x) * blend;
                    hand.position.y += ((blocking ? -1.8 : -3.2) - hand.position.y) * blend;
                    hand.position.z += ((blocking ? -4.5 : -6) - hand.position.z) * blend;
                    hand.rotation.y += ((blocking ? 0 : Math.PI / 6) - hand.rotation.y) * blend;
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

            this.camera3d.position.set(this.player.x, this.player.yElevation + 20, this.player.y).add(shakeOffset);

            // Synchronize player lantern and flashlight
            this.playerLantern.position.copy(this.camera3d.position);
            this.flashlight.position.copy(this.camera3d.position);

            const forward = new THREE.Vector3();
            this.camera3d.getWorldDirection(forward);
            this.flashlightTarget.position.copy(this.camera3d.position).add(forward.multiplyScalar(100));

            this.vfx.update(effectiveDt > 0 ? effectiveDt : dt * 0.1);
            this.updateHUD();
            this.drawMinimap();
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

            // Draw rooms & corridors
            ctx.fillStyle = '#1e293b';
            for (let x = 0; x < this.dungeon.gridSize; x++) {
                for (let y = 0; y < this.dungeon.gridSize; y++) {
                    if (this.dungeon.grid[x][y] !== 1) {
                        const mx = (x * 48 + 24 - this.player.x) * scale;
                        const my = (y * 48 + 24 - this.player.y) * scale;
                        ctx.fillRect(mx - 4, my - 4, 8, 8);
                    }
                }
            }

            // Draw portal
            const safespace = this.dungeon.rooms.find(r => r.type === 'safespace' || r.type === 'boss');
            if (safespace) {
                const sx = (safespace.cx * 48 + 24 - this.player.x) * scale;
                const sy = (safespace.cy * 48 + 24 - this.player.y) * scale;
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath();
                ctx.arc(sx, sy, 5, 0, Math.PI * 2);
                ctx.fill();
            }

            // Draw enemies
            ctx.fillStyle = '#ef4444';
            this.enemies.forEach(e => {
                const ex = (e.x - this.player.x) * scale;
                const ey = (e.y - this.player.y) * scale;
                ctx.beginPath();
                ctx.arc(ex, ey, e.isBoss ? 6 : 3, 0, Math.PI * 2);
                ctx.fill();
            });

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

        updateHUD() {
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

        clearRunOverlays() {
            clearTimeout(this.helpTimer);
            clearTimeout(this.briefingTimer);
            this.hubController.cancelDialogue();
            const help = document.getElementById('gigglesHelpDraft');
            help?._releaseGame?.();
            help?.remove();
            document.getElementById('gigglesHelpReopen')?.remove();
            document.getElementById('gigglesHelpToast')?.remove();
            for (const id of ['levelUpScreen', 'pauseScreen', 'mobileModePanel']) {
                document.getElementById(id)?.classList.add('hidden');
            }
        }

        openGigglesHelp(newRun = false) {
            if (!this.canPlay()) return;
            this.input.clearGameplayInput();
            window.GigglesHelpDraft?.present('gravegain3dA', this, () => this.updateHUD(), newRun);
        }

        isRunVisible() {
            return !!this.player &&
                !document.getElementById('gameMain').classList.contains('hidden');
        }

        hasBlockingModal() {
            return ['levelUpScreen', 'storyDialogueScreen', 'settingsScreen'].some(id => {
                const screen = document.getElementById(id);
                return screen && !screen.classList.contains('hidden');
            }) || !!document.getElementById('gigglesHelpDraft');
        }

        canPlay() {
            return this.isRunVisible() && !!this.dungeon && !this.player.isDead && !this.isPaused && !this.hasBlockingModal();
        }

        togglePause() {
            if (!this.isRunVisible() || this.hasBlockingModal() || this.isTurnProcessing) return;
            const pauseScreen = document.getElementById('pauseScreen');
            if (this.isPaused && pauseScreen.classList.contains('hidden')) return;
            this.input.clearGameplayInput();
            if (this.isPaused) {
                document.getElementById('pauseScreen').classList.add('hidden');
                this.container.classList.remove('paused');
                this.isPaused = false;
                // Only request pointer lock on desktop (not touch devices)
                if (!document.body.classList.contains('touch-enabled')) {
                    requestPointerLockSafely(this.container);
                }
            } else {
                this.isPaused = true;
                this.container.classList.add('paused');
                document.getElementById('pauseScreen').classList.remove('hidden');
                exitPointerLockSafely();
            }
        }

        gameOver(victory = false) {
            if (!this.isRunVisible()) return false;
            // Campaign death tracking feeds the 1-3 star rating. Endless
            // (no currentMission) is untouched.
            try {
                if (!victory && this.currentMission && !this.currentMission.completed) {
                    this._missionDeaths = (Number(this._missionDeaths) || 0) + 1;
                }
            } catch (_) { /* ignore */ }
            this.clearRunOverlays();
            this.isPaused = true;
            this.input.clearGameplayInput();
            exitPointerLockSafely();
            document.getElementById('gameMain').classList.add('hidden');
            document.getElementById('gameOverScreen').classList.remove('hidden');

            document.getElementById('gameOverTitle').textContent = victory ? 'RUN COMPLETED' : 'RUN TERMINATED';
            document.getElementById('gameOverSub').textContent = victory ? 'Extraction beacon established' : 'Vitals flatlined';

            document.getElementById('goRaceClass').textContent = `${this.player.race.toUpperCase()} ${this.player.classType.toUpperCase()}`;
            document.getElementById('goFloor').textContent = `Layer ${this.floorIndex}`;
            document.getElementById('goKills').textContent = this.kills;
            document.getElementById('goGold').textContent = this.gold;
            document.getElementById('goXp').textContent = this.player.xp;

            this.audio.speak(victory ? 'Run Completed. Returning to Starship.' : 'Game Over. Run Terminated.');
            this.audio.stopAmbientMusic();
            this.clearWeapon();
            this.clearDungeon();
            this.saveSave();
            return true;
        }

        // =========================================================================
        // 16. UI SETUP & LUCKYSTARSHIP HUB INTEGRATION
        // =========================================================================
        setupUI() {
            // Main menu buttons
            document.getElementById('ggHelpButton').addEventListener('click', () => this.openGigglesHelp());
            window.addEventListener('keydown', event => {
                if (event.repeat) return;
                if (event.code === 'KeyG') this.openGigglesHelp();
                if (event.code === 'KeyE') this.secondaryObjectives.interact();
            });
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
                    if (!this.isStoryMissionUnlocked(this.selectedStoryMissionId)) return;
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

            document.getElementById('btnEnterHub').addEventListener('click', () => this.enterHub());

            document.getElementById('btnOpenSettings').addEventListener('click', () => {
                document.getElementById('settingsScreen').classList.remove('hidden');
            });

            document.getElementById('btnSaveSettings').addEventListener('click', () => {
                this.applyPlayerSettings();
                const requestedDifficulty = document.getElementById('settingsDifficulty').value;
                this.difficulty = DifficultyData[requestedDifficulty] ? requestedDifficulty : 'normal';
                const settings = {};
                for (const [id, property] of Object.entries(this.settingsFields())) {
                    settings[id] = document.getElementById(id)[property];
                }
                SaveSystem.saveSettings(settings);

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
            document.getElementById('btnAbandon').addEventListener('click', () => this.leaveRun(false));
            document.getElementById('btnReturnToHub').addEventListener('click', () => this.leaveRun(true));

            document.getElementById('btnGoToMenu').addEventListener('click', () => {
                document.getElementById('gameOverScreen').classList.add('hidden');
                document.getElementById('mainMenuScreen').classList.remove('hidden');
            });
        }

        enterHub() {
            document.getElementById('mainMenuScreen').classList.add('hidden');
            document.getElementById('hubScreen').classList.remove('hidden');
            this.updateHubQuartersUI();
            this.renderBotany();
            this.renderArmory();
            this.generateRepairMiniGame();
        }

        leaveRun(toHub) {
            if (!this.isRunVisible()) return;
            this.clearRunOverlays();
            this.input.clearGameplayInput();
            this.container.classList.remove('paused');
            this.isPaused = false;
            this.clearWeapon();
            this.clearDungeon();
            this.audio.stopAmbientMusic();
            this.audio.stopSpeech();
            this.currentMission = null;
            document.getElementById('gameMain').classList.add('hidden');
            exitPointerLockSafely();
            this.saveSave();
            window.GraveGainAAA?.emit('runEnd', { victory: false, abandoned: true });
            if (toHub) this.enterHub();
            else document.getElementById('mainMenuScreen').classList.remove('hidden');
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
                    else if (id === 'slay_elites') hit = !enemyKilled.isBoss && (enemyKilled.elite || enemyKilled.armored);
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
            this.secondaryObjectives.onKill(enemyKilled);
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
            if (m.secondaryObjective?.id === 'tutorial_flawless') {
                m.secondaryObjective.current = this._missionDeaths ? 0 : 1;
            }
            document.getElementById('levelUpScreen')?.classList.add('hidden');
            this.isPaused = false;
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

        isStoryMissionUnlocked(missionId) {
            const engine = window.GraveGainStoryEngine;
            const mission = engine?.getMission(missionId);
            if (!mission) return false;
            if (!mission.unlockedBy) return true;
            const progress = engine.getProgress();
            return !!(progress?.completedMissions?.includes(mission.unlockedBy) ||
                progress?.stars?.[mission.unlockedBy] > 0);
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
        if (!window.THREE) {
            const msg = document.createElement('div');
            msg.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#04030a;color:#f5e6c8;font-family:sans-serif;font-size:1rem;text-align:center;padding:2rem;z-index:9999;';
            msg.textContent = 'GraveGain3D could not load the Three.js 3D library (both CDN sources unreachable). Check your connection and reload.';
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
                    return gg.canPlay();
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
                    if (gg.canPlay()) {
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
                    if (gg.canPlay()) {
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
