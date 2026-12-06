/* MoonRock Survivors 3D arena. Engine coordinates (x, y) map to the XZ ground plane. */
(function (root) {
    'use strict';

    const DATA = root.MoonRockSurvivorsData;
    const HERO_MODELS = { lisa: 'human', brighteyes: 'elf', borin: 'dwarf', groknak: 'orc' };
    const ENEMY_MODELS = {
        swarmer: 'goblin-skeleton', charger: 'grave-wolf', spitter: 'mire-toad',
        shieldbearer: 'iron-beetle', exploder: 'flaming-skull', stalker: 'void-shade',
        golem: 'chem-golem', brute_miniboss: 'orc-berserker', boss_dreadnought: 'bone-goliath',
        boss_matriarch: 'elven-necromancer', boss_malakor: 'lucifer-hades', scavenger: 'scrap-scavenger',
        iron_beetle: 'iron-beetle', crystal_moth: 'crystal-moth', void_shade: 'void-shade',
        ember_drake: 'ember-drake', boss_thane: 'dwarven-thane', boss_weaver: 'tomb-spider', boss_titan: 'necro-titan'
    };
    const WEAPON_MODELS = {
        pulse_rifle: 'gg3db-m4-carbine', thorn_orbs: 'gg3d-astral-staff',
        rotary_saw: 'gg3d-wpn-twinblade', cleaver_boom: 'gg3d-wpn-battleaxe',
        arc_tesla: 'gg3dc-electro', plasma_mortar: 'gg3dc-devastator',
        frost_lances: 'gg3d-wpn-wand', rail_beam: 'gg3dc-vortex', solar_chakram: 'gg3d-wpn-chakram',
        grotto_crossbow: 'gg3d-wpn-crossbow', rift_grimoire: 'gg3d-wpn-grimoire',
        breach_scattergun: 'gg3db-breach-shotgun', hyperstorm_gatling: 'gg3d-wpn-railgun',
        astral_briar_halo: 'gg3d-wpn-staff', magma_grinder: 'gg3d-wpn-scythe',
        bloodmoon_tempest: 'gg3d-wpn-halberd', farstar_matrix: 'gg3d-magitech-chemgun',
        supernova_barrage: 'gg3dc-devastator', solar_eclipse: 'gg3d-wpn-chakram',
        ironwood_volley: 'gg3d-wpn-crossbow', rift_collapse: 'gg3d-wpn-grimoire',
        siegebreaker: 'gg3dc-shotgun'
    };

    const SECTOR_ART = [
        { prop: 'supply-crate', light: '#ffc78f', sky: '#7296d2', ground: '#363b45', scatter: '#363d49', structure: 'metal' },
        { prop: 'biolum-tree', light: '#a7ffe1', sky: '#4f8abb', ground: '#243933', scatter: '#344e46', structure: 'crystal' },
        { prop: 'dungeon-brazier', light: '#ff9d62', sky: '#8f668b', ground: '#432729', scatter: '#4d3439', structure: 'stone' },
        { prop: 'loot-hoard', light: '#ffca87', sky: '#82778e', ground: '#4a3428', scatter: '#60493b', structure: 'metal' },
        { prop: 'sparkite-crystal', light: '#b0f4ff', sky: '#4f85a7', ground: '#203943', scatter: '#2a4955', structure: 'crystal' },
        { prop: 'necro-pylon', light: '#c3a6ff', sky: '#6c609b', ground: '#312744', scatter: '#423751', structure: 'stone' }
    ];

    function noise(x, y) {
        const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
        return n - Math.floor(n);
    }

    function create(canvas, overlay) {
        const T = root.THREE;
        const models = new Map(root.GGG_MODEL_CATALOG.map(entry => [entry.id, entry]));
        const gpu = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
        gpu.outputEncoding = T.sRGBEncoding;
        gpu.toneMapping = T.ACESFilmicToneMapping;
        gpu.toneMappingExposure = 1.14;
        gpu.shadowMap.enabled = true;
        gpu.shadowMap.type = T.PCFSoftShadowMap;
        const ctx = overlay.getContext('2d');
        const scene = new T.Scene();
        const camera = new T.OrthographicCamera(-480, 480, 345, -345, 1, 3000);
        const ambient = new T.HemisphereLight(0x9ebcee, 0x6d585a, 0.89);
        const sun = new T.DirectionalLight(0xffe3c8, 2.25);
        sun.position.set(-240, 530, 330);
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        Object.assign(sun.shadow.camera, { left: -340, right: 340, top: 330, bottom: -330, near: 10, far: 970 });
        sun.shadow.bias = -0.0004;
        sun.shadow.normalBias = 0.7;
        sun.shadow.camera.updateProjectionMatrix();
        const fieldLight = new T.PointLight(0x8ae2ff, 0.9, 115, 1.4);
        const weaponLight = new T.PointLight(0xffdc96, 1.6, 95, 1.4);
        scene.add(ambient, sun, sun.target, fieldLight, weaponLight);
        scene.fog = new T.FogExp2(0x18202d, 0.00038);
        const projection = new T.Vector3();
        const dummy = new T.Object3D();
        const transform = new T.Matrix4();
        const tint = new T.Color();
        const scratch = new T.Vector3();
        const up = new T.Vector3(0, 1, 0);
        let width, height, dpr, stage, lastRun, terrainX, terrainY, vignette;

        function fitModel(id, size, axis) {
            const entry = models.get(id);
            if (!entry || typeof entry.build !== 'function') return null;
            const model = entry.build(T);
            const bounds = new T.Box3().setFromObject(model);
            const dimensions = bounds.getSize(new T.Vector3());
            const scale = size / (axis === 'height' ? dimensions.y : Math.max(dimensions.x, dimensions.y, dimensions.z));
            const container = new T.Group();
            container.scale.setScalar(scale);
            container.add(model);
            if (axis === 'height') model.position.y = -bounds.min.y;
            return { container, model };
        }

        // One GPU draw per model part, shared across all enemies of that type.
        function modelBatch(id, capacity, size, axis) {
            const fitted = fitModel(id, size, axis);
            if (!fitted) return null;
            const { container, model } = fitted;
            const parts = [];
            model.traverseVisible(part => {
                if (!part.isMesh) return;
                const mesh = new T.InstancedMesh(part.geometry, part.material, capacity);
                // Three r128 allocates instance colors using the current active count.
                mesh.setColorAt(0, tint.set('#ffffff'));
                mesh.count = 0;
                mesh.visible = false;
                mesh.frustumCulled = false;
                scene.add(mesh);
                parts.push({ part, mesh });
            });
            return {
                rows: [],
                draw(time, animation) {
                    if (this.rows.length) {
                        model.userData.animate?.(time, animation);
                        container.updateMatrixWorld(true);
                    }
                    for (const { part, mesh } of parts) {
                        mesh.count = this.rows.length;
                        mesh.visible = mesh.count > 0;
                        if (!mesh.visible) continue;
                        for (let i = 0; i < this.rows.length; i++) {
                            const row = this.rows[i];
                            dummy.position.set(row.x, row.height, row.y);
                            dummy.rotation.set(0, row.angle, 0);
                            dummy.scale.setScalar(row.scale);
                            dummy.updateMatrix();
                            mesh.setMatrixAt(i, transform.multiplyMatrices(dummy.matrix, part.matrixWorld));
                            mesh.setColorAt(i, tint.set(row.color));
                        }
                        mesh.instanceMatrix.needsUpdate = true;
                        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
                    }
                    this.rows.length = 0;
                }
            };
        }

        function batch(geometry, capacity, material) {
            const mesh = new T.InstancedMesh(geometry, material, capacity);
            mesh.setColorAt(0, tint.set('#ffffff'));
            mesh.frustumCulled = false;
            mesh.count = 0;
            mesh.visible = false;
            scene.add(mesh);
            return mesh;
        }

        function place(mesh, x, y, z, sx, sy, sz, color, angle = 0) {
            if (!mesh || mesh.count >= mesh.instanceMatrix.count) return;
            if (color == null || color === '') color = '#ffffff';
            dummy.position.set(x, y, z);
            dummy.rotation.set(0, angle, 0);
            dummy.scale.set(sx, sy, sz);
            dummy.updateMatrix();
            mesh.setMatrixAt(mesh.count, dummy.matrix);
            mesh.setColorAt(mesh.count, tint.set(color));
            mesh.count++;
        }

        function commit(mesh) {
            mesh.visible = mesh.count > 0;
            if (!mesh.visible) return;
            mesh.instanceMatrix.needsUpdate = true;
            if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        }

        const slate = new T.MeshStandardMaterial({ roughness: 0.93, flatShading: true });
        const lit = new T.MeshStandardMaterial({ roughness: 0.45, metalness: 0.24, flatShading: true });
        const glow = new T.MeshBasicMaterial({ toneMapped: false });
        const groundPattern = document.createElement('canvas');
        const textureSize = 512;
        groundPattern.width = groundPattern.height = textureSize;
        const groundCtx = groundPattern.getContext('2d');
        const surface = groundCtx.createImageData(textureSize, textureSize);
        // Tile the noise at each scale so the terrain texture wraps without seams.
        function grain(x, y, period) {
            const ux = x * period / textureSize;
            const uy = y * period / textureSize;
            const ix = Math.floor(ux);
            const iy = Math.floor(uy);
            const fx = (ux - ix) ** 2 * (3 - 2 * (ux - ix));
            const fy = (uy - iy) ** 2 * (3 - 2 * (uy - iy));
            const a = noise(ix, iy) * (1 - fx) + noise((ix + 1) % period, iy) * fx;
            const b = noise(ix, (iy + 1) % period) * (1 - fx) + noise((ix + 1) % period, (iy + 1) % period) * fx;
            return a * (1 - fy) + b * fy;
        }
        for (let y = 0; y < textureSize; y++) {
            for (let x = 0; x < textureSize; x++) {
                const vein = Math.abs(grain(x, y, 8) - 0.46);
                const value = 121 + grain(x, y, 5) * 48 + grain(x, y, 24) * 45 + noise(x, y) * 19 - Math.max(0, 1 - vein * 35) * 23;
                const pixel = 4 * (y * textureSize + x);
                surface.data.set([value, value, value, 255], pixel);
            }
        }
        groundCtx.putImageData(surface, 0, 0);
        const groundTexture = new T.CanvasTexture(groundPattern);
        groundTexture.wrapS = groundTexture.wrapT = T.RepeatWrapping;
        groundTexture.repeat.set(12, 12);
        const ground = new T.Mesh(new T.PlaneGeometry(3072, 3072), new T.MeshStandardMaterial({
            map: groundTexture, bumpMap: groundTexture, bumpScale: 2.4, roughness: 0.96
        }));
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        scene.add(ground);
        const stones = batch(new T.DodecahedronGeometry(1), 760, slate);
        stones.castShadow = true;
        const masonry = batch(new T.BoxGeometry(2, 2, 2), 450, slate);
        masonry.castShadow = true;
        masonry.receiveShadow = true;
        const formations = batch(new T.ConeGeometry(1, 2, 6), 760, lit);
        formations.castShadow = true;
        const rimGeometry = new T.RingGeometry(0.94, 1, 48);
        rimGeometry.rotateX(-Math.PI / 2);
        const padGeometry = new T.CircleGeometry(1, 32);
        padGeometry.rotateX(-Math.PI / 2);
        const rings = batch(rimGeometry, 450, glow);
        const fields = batch(padGeometry, 150, new T.MeshBasicMaterial({ transparent: true, opacity: 0.32, depthWrite: false }));
        const crystals = batch(new T.OctahedronGeometry(1), 450, lit);
        const radialCanvas = document.createElement('canvas');
        radialCanvas.width = radialCanvas.height = 64;
        const radialCtx = radialCanvas.getContext('2d');
        const gradient = radialCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.28, '#ffffff72');
        gradient.addColorStop(1, '#ffffff00');
        radialCtx.fillStyle = gradient;
        radialCtx.fillRect(0, 0, 64, 64);
        const groundGlow = new T.PlaneGeometry(2, 2);
        groundGlow.rotateX(-Math.PI / 2);
        const glowMap = new T.CanvasTexture(radialCanvas);
        const shadows = batch(groundGlow, 300, new T.MeshBasicMaterial({
            map: glowMap, transparent: true, opacity: 0.74, depthWrite: false
        }));
        const softLight = batch(groundGlow, 120, new T.MeshBasicMaterial({
            map: glowMap, transparent: true, opacity: 0.72, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false
        }));
        const sparks = batch(new T.OctahedronGeometry(1), 480, glow);
        const decals = batch(groundGlow, 420, new T.MeshBasicMaterial({
            map: glowMap, transparent: true, opacity: 0.54, depthWrite: false
        }));
        const projectiles = batch(new T.OctahedronGeometry(1), 420, glow);
        const pods = batch(new T.CylinderGeometry(0.68, 1, 2, 6), 80, lit);
        const trim = batch(new T.BoxGeometry(2, 2, 2), 110, lit);
        const lasers = batch(new T.CylinderGeometry(1, 1, 1, 6), 210, glow);
        const transient = [rings, shadows, fields, crystals, softLight, sparks, projectiles, pods, trim, lasers];
        const enemies = new Map();
        const flyingWeapons = new Map();
        const landmarks = new Map();
        const terrainLights = [];
        const objectiveModels = new Map();
        const squad = [];

        function resize() {
            width = Math.max(1, canvas.parentElement.clientWidth);
            height = Math.max(1, canvas.parentElement.clientHeight);
            dpr = Math.min(1.5, root.devicePixelRatio || 1);
            gpu.setPixelRatio(dpr);
            gpu.setSize(width, height, false);
            overlay.width = Math.round(width * dpr);
            overlay.height = Math.round(height * dpr);
            const half = Math.max(315, 215 * height / width);
            camera.left = -half * width / height;
            camera.right = -camera.left;
            camera.top = half;
            camera.bottom = -half;
            camera.updateProjectionMatrix();
            const reach = Math.hypot(width, height) * 0.5;
            vignette = ctx.createRadialGradient(width / 2, height / 2, reach * 0.31, width / 2, height / 2, reach);
            vignette.addColorStop(0, '#03050a00');
            vignette.addColorStop(1, '#03050a9c');
        }

        function terrain(state) {
            const cell = 128;
            const cx = Math.floor(state.x / cell);
            const cy = Math.floor(state.y / cell);
            const changedStage = stage !== state.stage;
            if (!changedStage && terrainX === cx && terrainY === cy) return;
            stage = state.stage;
            terrainX = cx;
            terrainY = cy;
            ground.position.set(Math.floor(cx / 2) * cell * 2, 0, Math.floor(cy / 2) * cell * 2);
            const art = SECTOR_ART[stage.index];
            ground.material.color.set(art.ground).multiplyScalar(0.31);
            sun.color.set(art.light);
            ambient.color.set(art.sky);
            if (!landmarks.has(art.prop)) {
                const built = modelBatch('gg-prop-' + art.prop, 54, 45, 'height');
                if (built) landmarks.set(art.prop, built);
            }
            const landmarksBatch = landmarks.get(art.prop);
            scene.background = new T.Color(stage.bgColor);
            scene.fog.color.copy(scene.background);
            stones.count = formations.count = decals.count = masonry.count = 0;
            terrainLights.length = 0;
            for (let y = cy - 9; y <= cy + 9; y++) {
                for (let x = cx - 9; x <= cx + 9; x++) {
                    const n = noise(x, y + stage.index * 812);
                    const px = x * cell + noise(x + 1, y) * 105;
                    const py = y * cell + noise(x, y + 1) * 105;
                    const height = 2 + n * 9;
                    const rockColor = tint.set(art.scatter).multiplyScalar(0.32 + n * 0.31).getHex();
                    const landmark = !!(landmarksBatch && n > 0.88 && Math.hypot(px, py) > 190 && landmarksBatch.rows.length < 54);
                    if (n > 0.23) place(stones, px, 0, py, 9 + n * 21, height, 6 + n * 14, rockColor, n * 7);
                    if (n > 0.56) {
                        place(stones, px + 23, 0, py - 14, 6, height * 0.55, 9, rockColor, n * 11);
                        place(decals, px + 8, 0.14, py + 3, 33 + n * 18, 1, 22 + n * 18, '#080910', n * 7);
                    }
                    if (!landmark) continue;

                    const angle = Math.floor(noise(x + 2, y + 3) * 4) * Math.PI / 2;
                    landmarksBatch.rows.push({ x: px, y: py, height: 0.6, angle,
                        scale: 0.68 + noise(y, x) * 0.44, color: '#dddddd' });
                    if (art.structure === 'crystal') {
                        terrainLights.push({ x: px, y: py, color: stage.accentColor });
                        const crystalColor = tint.set(stage.accentColor).multiplyScalar(0.29).getHex();
                        for (let i = 0; i < 4; i++) {
                            const theta = angle + i * Math.PI * 0.58;
                            const r = 18 + noise(i, x) * 28;
                            place(formations, px + Math.cos(theta) * r, 5 + i * 3, py + Math.sin(theta) * r,
                                6 + i, 10 + i * 4, 7, crystalColor, theta);
                        }
                    } else {
                        const metal = art.structure === 'metal';
                        for (let i = -1; i <= 1; i++) {
                            const lx = px + Math.cos(angle) * i * 32;
                            const ly = py + Math.sin(angle) * i * 32;
                            place(masonry, lx, 1.6, ly, 15, 2, 24, rockColor, -angle);
                            if (i !== 0) place(masonry, lx, 8, ly - 9, 4, metal ? 9 : 15, 11, rockColor, -angle);
                        }
                        terrainLights.push({ x: px, y: py, color: metal ? '#d69963' : stage.accentColor });
                    }
                }
            }
            commit(stones);
            commit(masonry);
            commit(formations);
            commit(decals);
            for (const mesh of landmarks.values()) mesh.draw(state.elapsed, 'idle');
        }

        function drawSquad(state) {
            const angle = Math.atan2(state.facingX, state.facingY);
            const moving = Math.hypot(state.vx, state.vy) > 8;
            for (const [i, member] of state.squad.entries()) {
                if (!squad[i]) {
                    const figure = fitModel('gg-race-' + (HERO_MODELS[member.id] || 'human'), i ? 44 : 52, 'height');
                    if (!figure) continue;
                    figure.model.traverse(part => {
                        if (part.isMesh && !part.material.transparent) part.castShadow = true;
                    });
                    figure.mount = root.GGG_GRAVEGAIN_WEAPON_MOUNT(figure.model);
                    figure.weapons = new Map();
                    squad[i] = figure;
                    scene.add(figure.container);
                }
                const figure = squad[i];
                const side = i === 0 ? 0 : (i === 1 ? -29 : 29);
                const back = i ? 26 : 0;
                const x = state.x + Math.cos(angle) * side - state.facingX * back;
                const y = state.y - Math.sin(angle) * side - state.facingY * back;
                figure.container.position.set(x, state.dashActiveTimer > 0 ? 4 : 0.8, y);
                figure.container.rotation.y = angle;
                const recent = i === 0 && state.elapsed - state.lastAttackAt < 0.28;
                const starter = DATA.getWeapon(member.starterWeapon);
                const evolution = starter && starter.evolutionId;
                const equipped = recent && state.lastWeapon || (evolution && state.evolved[evolution] ? evolution : member.starterWeapon);
                if (recent) {
                    const tintSource = DATA.getWeapon(equipped) || DATA.getEvolution(equipped);
                    weaponLight.position.set(x + state.facingX * 13, 23, y + state.facingY * 13);
                    if (tintSource && tintSource.color) weaponLight.color.set(tintSource.color);
                    weaponLight.intensity = 2.2 * (1 - (state.elapsed - state.lastAttackAt) / 0.28);
                }
                if (!figure.weapons.has(equipped)) {
                    const weapon = fitModel(WEAPON_MODELS[equipped] || 'gg3db-m4-carbine', 0.9);
                    if (weapon) {
                        weapon.container.position.set(0, 0.03, 0.06);
                        figure.mount.add(weapon.container);
                    }
                    figure.weapons.set(equipped, weapon);
                }
                for (const [id, weapon] of figure.weapons) {
                    if (!weapon) continue;
                    weapon.container.visible = id === equipped;
                    if (id === equipped) {
                        const anim = weapon.model.userData.animations || [];
                        weapon.model.userData.animate?.(recent ? state.elapsed - state.lastAttackAt : 0,
                            recent ? (anim.includes('fire') ? 'fire' : 'swing') : 'idle');
                    }
                }
                figure.model.userData.animate?.(state.elapsed + i * 0.2, moving ? 'run' : 'idle');
                place(shadows, x + 3, 0.28, y - 3, 24, 1, 19, '#05080d');
                place(rings, x, 0.8, y, i ? 14 : 19, 1, i ? 14 : 19, member.color);
            }
        }

        function enemyBatch(typeId) {
            const mapped = ENEMY_MODELS[typeId] || 'goblin-skeleton';
            if (!enemies.has(mapped)) {
                const built = modelBatch('gg-enemy-' + mapped, 244, 1, 'height');
                if (!built) return null;
                enemies.set(mapped, built);
            }
            return enemies.get(mapped);
        }

        function drawEnemies(state) {
            for (const enemy of state.enemies) {
                if (!near(state, enemy, 130) || enemy.hp <= 0) continue;
                const batch = enemyBatch(enemy.typeId);
                const broad = enemy.typeId === 'boss_weaver' || enemy.typeId === 'shieldbearer' || enemy.typeId === 'iron_beetle';
                const size = enemy.isBoss ? enemy.radius * (broad ? 2.1 : 2.7) : enemy.radius * (broad ? 1.7 : 2.5);
                const angle = Math.atan2(state.x - enemy.x, state.y - enemy.y);
                if (batch && batch.rows.length < 244) {
                    batch.rows.push({ x: enemy.x, y: enemy.y, height: 0.8, scale: size, angle,
                        color: enemy.slowTimer > 0 ? '#81d7ff' : (enemy.hitFlash > 0 ? '#fff1c2' : '#ffffff') });
                } else if (!batch) {
                    place(crystals, enemy.x, size * 0.45, enemy.y, enemy.radius * 0.35, size * 0.5, enemy.radius * 0.35, enemy.color || '#f46b59', angle);
                }
                place(shadows, enemy.x + 4, 0.25, enemy.y - 4, enemy.radius * 1.6, 1, enemy.radius * 1.25, '#06070b');
                if (enemy.isBoss || enemy.elite) {
                    place(rings, enemy.x, 0.65, enemy.y, enemy.radius, 1, enemy.radius, enemy.color);
                    label(enemy.x, enemy.y, size + 11, enemy.name, '#fff0d4');
                    progress(enemy.x, enemy.y, size + 5, enemy.hp / enemy.maxHp, enemy.color, enemy.isBoss ? 94 : 46);
                }
            }
            for (const mesh of enemies.values()) mesh.draw(state.elapsed, 'move');
        }

        function near(state, entity, padding = 0) {
            return Math.abs(entity.x - state.x) < camera.right + padding &&
                Math.abs(entity.y - state.y) < camera.top * 1.53 + padding;
        }

        function project(x, y, h) {
            projection.set(x, h, y).project(camera);
            return { x: (projection.x * 0.5 + 0.5) * width, y: (0.5 - projection.y * 0.5) * height };
        }

        function label(x, y, h, text, color) {
            const point = project(x, y, h);
            ctx.font = '700 11px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#0a1019';
            ctx.strokeText(text, point.x, point.y);
            ctx.fillStyle = color;
            ctx.fillText(text, point.x, point.y);
        }

        function progress(x, y, h, fraction, color, w = 52) {
            const point = project(x, y, h);
            ctx.fillStyle = '#0a1019';
            ctx.fillRect(point.x - w / 2 - 1, point.y - 1, w + 2, 5);
            ctx.fillStyle = color;
            ctx.fillRect(point.x - w / 2, point.y, w * Math.max(0, Math.min(1, fraction)), 3);
        }

        function objective(state, item, title, color, amount, prop) {
            const point = project(item.x, item.y, 35);
            const insetTop = height < 470 ? 102 : 118;
            if (point.x < 60 || point.x > width - 60 || point.y < insetTop || point.y > height - 44) {
                const edgeX = Math.max(60, Math.min(width - 60, point.x));
                const edgeY = Math.max(insetTop, Math.min(height - 44, point.y));
                ctx.font = '700 10px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.strokeStyle = '#0a1019';
                ctx.lineWidth = 4;
                ctx.strokeText(title, edgeX, edgeY);
                ctx.fillStyle = color;
                ctx.fillText(title, edgeX, edgeY);
                ctx.save();
                ctx.translate(edgeX, edgeY + 9);
                ctx.rotate(Math.atan2(point.y - height / 2, point.x - width / 2));
                ctx.fillRect(-4, -1, 7, 2);
                ctx.beginPath();
                ctx.moveTo(7, 0);
                ctx.lineTo(2, -3);
                ctx.lineTo(2, 3);
                ctx.fill();
                ctx.restore();
            } else {
                label(item.x, item.y, 40, title, color);
                if (amount !== undefined) progress(item.x, item.y, 34, amount, color);
            }
            if (!near(state, item, 100)) return;
            place(rings, item.x, 0.72, item.y, item.radius, 1, item.radius, color);
            place(fields, item.x, 0.35, item.y, item.radius, 1, item.radius, color);
            if (!objectiveModels.has(prop)) {
                const built = modelBatch('gg-prop-' + prop, 80, 38, 'height');
                if (built) objectiveModels.set(prop, built);
            }
            const model = objectiveModels.get(prop);
            if (model && model.rows.length < 80) model.rows.push({ x: item.x, y: item.y, height: 0.8, angle: 0.45, scale: 1, color });
            place(pods, item.x, 2, item.y, 19, 2, 19, '#43536b', 0.45);
            place(softLight, item.x, 0.85, item.y, 49, 1, 49, color);
            place(projectiles, item.x, 46 + Math.sin(state.elapsed * 4) * 3, item.y, 3, 5, 3, color, state.elapsed);
        }

        function drawWorld(state) {
            const time = state.elapsed;
            for (const light of terrainLights) {
                if (!near(state, light, 60)) continue;
                place(softLight, light.x, 0.45, light.y, 58, 1, 58, light.color);
            }
            for (const hazard of state.hazards) {
                if (!near(state, hazard, 75)) continue;
                const colors = { magma: '#a03627', spore: '#467a49', void: '#814ec4', crater: '#3e4756', frost: '#7dd3fc', toxin: '#84cc16', static: '#fde047', gravity: '#c4b5fd' };
                const color = colors[hazard.kind] || '#3e4756';
                place(fields, hazard.x, 0.26, hazard.y, hazard.radius, 1, hazard.radius, color);
                const active = hazard.kind === 'magma' || (hazard.kind === 'void' && time % 3 < 0.65);
                place(rings, hazard.x, 0.55, hazard.y, hazard.radius, 1, hazard.radius, active ? '#ff6655' : color);
                if (active) place(softLight, hazard.x, 0.68, hazard.y, hazard.radius, 1, hazard.radius, color);
            }
            for (const ore of state.ores) {
                if (!near(state, ore, 70)) continue;
                place(rings, ore.x, 0.65, ore.y, ore.mineRadius, 1, ore.mineRadius, ore.color);
                place(softLight, ore.x, 0.44, ore.y, 45, 1, 45, ore.color);
                for (let i = 0; i < 5; i++) {
                    const angle = i * Math.PI * 0.4;
                    place(crystals, ore.x + Math.cos(angle) * 13, 9 + i * 2, ore.y + Math.sin(angle) * 13,
                        7, 12 + i * 2, 7, ore.color, angle);
                }
                if (ore.progress > 0) progress(ore.x, ore.y, 38, ore.progress / ore.duration, ore.glow);
            }
            for (const pod of state.cryoPods) objective(state, pod, 'RESCUE ' + pod.hero.name.split(' ')[0].toUpperCase(), '#79f7aa', pod.progress / pod.duration, 'botany-pod');
            for (const pod of state.supplyPods) objective(state, pod, 'SUPPLY DROP', '#67ddff', pod.charge / pod.duration, 'supply-crate');
            if (state.extractionPod && !state.endlessMode) {
                const pod = state.extractionPod;
                objective(state, pod, 'EXTRACT · ' + Math.ceil(pod.timer) + 's', '#ffdd72', undefined, 'safespace-portal');
            }
            for (const model of objectiveModels.values()) model.draw(time, 'idle');
            for (const pickup of state.pickups) {
                if (!near(state, pickup, 25)) continue;
                const r = pickup.radius;
                const h = 6 + Math.sin(time * 5 + pickup.id) * 2;
                if (pickup.kind === 'chest') {
                    place(trim, pickup.x, h, pickup.y, 12, 7, 9, pickup.color, time * 0.6);
                } else {
                    place(crystals, pickup.x, h, pickup.y, r * 0.64, r, r * 0.64, pickup.color, time * 2 + pickup.id);
                }
            }
            for (const strike of state.strikes) {
                const radius = strike.radius;
                place(rings, strike.x, 1.15, strike.y, radius, 1, radius, strike.color);
                const filling = radius * (1 - strike.time / strike.duration);
                place(fields, strike.x, 0.53, strike.y, filling, 1, filling, strike.color);
            }
            for (const fx of state.explosions) {
                const life = fx.life / fx.maxLife;
                const radius = fx.radius * (1.08 - life * 0.73);
                place(rings, fx.x, 2 + life * 8, fx.y, radius, 1, radius, fx.color);
                place(softLight, fx.x, 0.99, fx.y, radius * 1.45, 1, radius * 1.45, fx.color);
                for (let i = 0; i < 16; i++) {
                    const angle = i * 2.39996 + fx.x;
                    const range = radius * (0.4 + noise(i, fx.y) * 0.75);
                    const h = 5 + Math.sin(Math.PI * life) * (10 + noise(fx.x, i) * 50);
                    place(sparks, fx.x + Math.cos(angle) * range, h, fx.y + Math.sin(angle) * range,
                        1 + life * 2, 2 + life * 4, 1 + life * 2, i % 3 === 0 ? '#fff2cb' : fx.color, angle);
                }
            }
            const aura = state.evolved.magma_grinder ? DATA.getEvolution('magma_grinder') : DATA.getWeapon('rotary_saw');
            const sawRank = state.evolved.magma_grinder ? 5 : state.weapons.rotary_saw;
            if (sawRank) {
                const area = 1 + (state.passives.moon_alloy || 0) * 0.12;
                const radius = aura.stats.range * (1 + (sawRank - 1) * 0.1) * area;
                place(rings, state.x, 0.5, state.y, radius, 1, radius, aura.color);
            }
            const evolved = !!state.evolved.astral_briar_halo;
            const orbit = evolved ? DATA.getEvolution('astral_briar_halo') : DATA.getWeapon('thorn_orbs');
            const orbitRank = state.weapons.thorn_orbs || 0;
            if (evolved || orbitRank) {
                const count = orbit.stats.count + (evolved ? 0 : Math.floor(orbitRank * 0.8));
                const radius = orbit.stats.range * (1 + (state.passives.moon_alloy || 0) * 0.12);
                for (let i = 0; i < count; i++) {
                    const angle = time * orbit.stats.speed + i * Math.PI * 2 / count;
                    place(crystals, state.x + Math.cos(angle) * radius, 13, state.y + Math.sin(angle) * radius,
                        7, 12, 7, orbit.color, time * 3);
                }
            }
            const dustCellX = Math.floor(state.x / 90);
            const dustCellY = Math.floor(state.y / 90);
            for (let y = dustCellY - 6; y <= dustCellY + 6; y++) {
                for (let x = dustCellX - 11; x <= dustCellX + 11; x++) {
                    const n = noise(x, y);
                    if (n < 0.6) continue;
                    const drift = Math.sin(time * 0.6 + n * 32);
                    place(sparks, x * 90 + n * 74 + drift * 23, 12 + n * 70 + drift * 7,
                        y * 90 + n * 51, 0.48, 0.55, 0.48, SECTOR_ART[state.stage.index].scatter);
                }
            }
            for (const ghost of state.dashGhosts) {
                place(rings, ghost.x, 1, ghost.y, 18 * ghost.life / 0.25, 1, 18 * ghost.life / 0.25, ghost.color);
            }
            for (const shot of state.projectiles) {
                if (!near(state, shot, 40)) continue;
                if (shot.kind === 'boomerang') {
                    const id = WEAPON_MODELS[shot.weaponId || 'cleaver_boom'];
                    if (id && !flyingWeapons.has(id)) {
                        const built = modelBatch(id, 64, 26);
                        if (built) flyingWeapons.set(id, built);
                    }
                    const renderBatch = flyingWeapons.get(id);
                    if (renderBatch && renderBatch.rows.length < 64) renderBatch.rows.push({
                        x: shot.x, y: shot.y, height: 18, angle: time * 14 + shot.id, scale: 1, color: '#ffffff'
                    });
                } else {
                    place(projectiles, shot.x, shot.fromPlayer ? 18 : 12, shot.y, shot.radius * 0.54,
                        shot.radius * 0.54, shot.radius * (shot.fromPlayer ? 2.1 : 1.1), shot.color, Math.atan2(shot.vx, shot.vy));
                }
            }
            for (const mesh of flyingWeapons.values()) mesh.draw(time, 'idle');
            for (const beam of state.beams) {
                for (let i = 1; i < beam.points.length && lasers.count < lasers.instanceMatrix.count; i++) {
                    const a = beam.points[i - 1];
                    const b = beam.points[i];
                    scratch.set(b.x - a.x, 0, b.y - a.y);
                    const length = scratch.length();
                    if (length < 1) continue;
                    dummy.position.set((a.x + b.x) / 2, 19, (a.y + b.y) / 2);
                    dummy.quaternion.setFromUnitVectors(up, scratch.divideScalar(length));
                    dummy.scale.set(beam.width * beam.life / beam.maxLife, length, beam.width * beam.life / beam.maxLife);
                    dummy.updateMatrix();
                    lasers.setMatrixAt(lasers.count, dummy.matrix);
                    lasers.setColorAt(lasers.count++, tint.set(beam.color));
                }
            }
        }

        function minimap(state) {
            const size = width < 630 ? 72 : 108;
            const x = width - size - 15;
            const y = width < 630 ? 126 : 67;
            ctx.save();
            ctx.fillStyle = '#101827d9';
            ctx.strokeStyle = '#84b8dd77';
            ctx.fillRect(x, y, size, size);
            ctx.strokeRect(x, y, size, size);
            ctx.beginPath();
            ctx.rect(x, y, size, size);
            ctx.clip();
            function mark(item, color, radius) {
                ctx.fillStyle = color;
                ctx.fillRect(x + size / 2 + (item.x - state.x) * size / 1440 - radius,
                    y + size / 2 + (item.y - state.y) * size / 1440 - radius, radius * 2, radius * 2);
            }
            for (const item of state.ores) mark(item, item.color, 1.6);
            for (const item of state.enemies) mark(item, item.isBoss ? '#ffdd72' : '#f46b59', item.isBoss ? 3 : 1);
            for (const item of state.cryoPods) mark(item, '#79f7aa', 2.4);
            for (const item of state.supplyPods) mark(item, '#67ddff', 2.4);
            if (state.extractionPod) mark(state.extractionPod, '#ffdd72', 3.2);
            mark(state, '#ffffff', 2.5);
            ctx.restore();
        }

        function render(state) {
            if (!state || gpu.getContext().isContextLost()) return;
            if (state !== lastRun) {
                for (const figure of squad.splice(0)) {
                    scene.remove(figure.container);
                    const resources = new Set();
                    figure.container.traverse(part => {
                        if (!part.isMesh) return;
                        resources.add(part.geometry);
                        for (const material of [].concat(part.material)) resources.add(material);
                    });
                    resources.forEach(resource => resource.dispose());
                }
                lastRun = state;
            }
            const shake = state.screenShake * 0.36;
            const camX = state.x + Math.sin(state.elapsed * 91) * shake;
            const camY = state.y + Math.cos(state.elapsed * 67) * shake;
            camera.position.set(camX, 660, camY + 650);
            camera.lookAt(camX, 0, camY);
            camera.updateMatrixWorld();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = vignette;
            ctx.fillRect(0, 0, width, height);
            for (const mesh of transient) mesh.count = 0;
            terrain(state);
            sun.target.position.set(state.x, 0, state.y);
            sun.position.set(state.x - 240, 530, state.y + 330);
            fieldLight.position.set(state.x, 32, state.y + 8);
            fieldLight.color.set(state.stage.accentColor);
            weaponLight.intensity = 0;
            drawWorld(state);
            drawSquad(state);
            drawEnemies(state);
            for (const mesh of transient) commit(mesh);
            gpu.render(scene, camera);
            progress(state.x, state.y, 61, state.hp / state.maxHp, state.hp > state.maxHp * 0.35 ? '#79f7aa' : '#ff605b');
            for (const text of state.floatTexts) {
                ctx.globalAlpha = Math.max(0, text.life / text.maxLife);
                label(text.x, text.y, 32, text.text, text.color);
            }
            ctx.globalAlpha = 1;
            if (state.phase !== 'victory' && state.phase !== 'defeat') minimap(state);
        }

        resize();
        return { resize, render };
    }

    root.MoonRockSurvivorsRenderer = { create };
})(window);
