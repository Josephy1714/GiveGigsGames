(function () {
    'use strict';

    const mapTerrainColors = {
        2: '#254777', 3: '#496925', 4: '#9e422b', 5: '#315b63',
        6: '#493d32', 7: '#514a57', 8: '#33475e', 9: '#684256'
    };
    const mapTerraceColors = ['#1e293b', '#304157', '#40566e', '#526d86', '#66849e'];
    const mapBiomeTints = {
        metallic_ship:   ['#172536', '#21354d', '#2d4868', '#3c5e85', '#4c75a1'],
        elven_grove:     ['#112a22', '#193d31', '#235443', '#2e6c56', '#3a856b'],
        dwarven_vault:   ['#2b1d12', '#3f2b1b', '#573c25', '#704e30', '#8b623d'],
        orc_wastes:      ['#2d1414', '#431d1d', '#5c2828', '#773434', '#944242'],
        toxic_catacombs: ['#132714', '#1d3a1f', '#28502b', '#346838', '#428247'],
        stone_crypt:     mapTerraceColors,
        citadel_darkness:['#211534', '#311f4d', '#432b69', '#563887', '#6b47a6']
    };

    /**
     * LevelDecor: Adds ruined-temple architectural depth, bioluminescent flora,
     * carved totems, floor sigils, and atmospheric accent lighting to
     * GraveGain 3DA dungeons.
     */
    const LevelDecor = {
        clearFloor(scene, meshes) {
            const instances = new Set();
            const geometries = new Set();
            const materials = new Set();
            for (const mesh of meshes) {
                scene.remove(mesh);
                mesh.traverse(child => {
                    if (child.isInstancedMesh) instances.add(child);
                    // Three.js sprites share their quad across all scenes.
                    if (child.geometry && !child.isSprite) geometries.add(child.geometry);
                    if (Array.isArray(child.material)) child.material.forEach(material => materials.add(material));
                    else if (child.material) materials.add(child.material);
                });
            }
            instances.forEach(instance => instance.dispose?.());
            geometries.forEach(geometry => geometry.dispose());
            const textures = new Set();
            materials.forEach(material => {
                if (material.userData?.ownsMap && material.map) textures.add(material.map);
                material.dispose();
            });
            textures.forEach(texture => texture.dispose());
            LevelDecor._exitPortal = null;
            LevelDecor._anim = null;
            LevelDecor._animT = 0;
        },

        runUpgradeOffers(player, perks) {
            const available = perks.filter(perk => !player.hasPerk(perk.id));
            if (player.runUpgradeOffers?.length) {
                const saved = player.runUpgradeOffers
                    .map(id => available.find(perk => perk.id === id))
                    .filter(Boolean);
                if (saved.length) return saved;
            }
            const offers = [];
            while (offers.length < 3 && available.length) {
                const index = Math.floor(Math.random() * available.length);
                offers.push(available.splice(index, 1)[0]);
            }
            player.runUpgradeOffers = offers.map(perk => perk.id);
            return offers;
        },

        focusUpgradeDialog(dialog, dismissButton) {
            dialog.setAttribute('role', 'dialog');
            dialog.setAttribute('aria-modal', 'true');
            dialog.setAttribute('aria-label', 'Choose an upgrade');
            dialog.onkeydown = event => {
                if (event.key === 'Escape' || event.code === 'KeyP') {
                    event.preventDefault();
                    event.stopPropagation();
                    if (!event.repeat) dismissButton.click();
                } else if (event.key === 'Tab') {
                    const buttons = dialog.querySelectorAll('button:not([disabled])');
                    const first = buttons[0];
                    const last = buttons[buttons.length - 1];
                    if (!first) return;
                    if (event.shiftKey && document.activeElement === first) {
                        event.preventDefault();
                        last.focus();
                    } else if (!event.shiftKey && document.activeElement === last) {
                        event.preventDefault();
                        first.focus();
                    }
                }
            };
            dismissButton.focus();
        },

        mapTileColor(tile, level, biome) {
            if (mapTerrainColors[tile]) return mapTerrainColors[tile];
            const ramp = (biome && mapBiomeTints[biome]) || mapTerraceColors;
            const idx = Math.max(0, Math.min(ramp.length - 1, level || 0));
            return ramp[idx];
        },

        roomEnemyRoster(pool, count) {
            if (!pool?.length) return [];
            const roster = [];
            let remaining = [];
            while (roster.length < count) {
                if (!remaining.length) remaining = [...pool];
                const index = Math.floor(Math.random() * remaining.length);
                roster.push(remaining.splice(index, 1)[0]);
            }
            return roster;
        },

        enemySpawnPoints(dungeon, room, count, props) {
            const candidates = [];
            for (let x = room.x + 1; x < room.x + room.w - 1; x++) {
                for (let y = room.y + 1; y < room.y + room.h - 1; y++) {
                    if (dungeon.grid[x]?.[y] !== 0) continue;
                    const worldX = x * 48 + 24;
                    const worldY = y * 48 + 24;
                    if (props.some(prop => !prop.broken &&
                        Math.hypot(prop.x - worldX, prop.z - worldY) < (prop.radius || 16) + 18)) continue;
                    candidates.push({ x: worldX, y: worldY });
                }
            }
            const points = [];
            while (points.length < count && candidates.length) {
                const index = Math.floor(Math.random() * candidates.length);
                points.push(candidates[index]);
                candidates[index] = candidates[candidates.length - 1];
                candidates.pop();
            }
            return points;
        },

        pickupRing(type) {
            const colors = { gold: 0xfbbf24, potion: 0x6ee7a0, ammo: 0x7dd3fc, food: 0xfda96f };
            if (!colors[type]) return null;
            const ring = new THREE.Mesh(new THREE.RingGeometry(6, 8, 18),
                new THREE.MeshBasicMaterial({ color: colors[type], transparent: true, opacity: 0.7, depthWrite: false }));
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = 0.8;
            return ring;
        },

        roomProp(catalog, room, theme, index) {
            const themedRooms = {
                spawn: ['supply-crate'],
                armory: ['supply-crate'],
                boss: ['necro-pylon', 'dungeon-brazier'],
                safespace: ['dungeon-brazier', 'supply-crate'],
                forge: ['sparkite-crystal', 'dungeon-brazier'],
                graveyard: ['colonial-gravestone', 'sarcophagus'],
                grove: ['biolum-tree', 'botany-pod'],
                lab: ['alchemical-table', 'botany-pod'],
                sanctum: ['necro-pylon', 'sarcophagus'],
                treasury: ['treasure-chest', 'loot-hoard']
            };
            const biomeProps = {
                metallic_ship: ['supply-crate', 'botany-pod'],
                elven_grove: ['biolum-tree', 'botany-pod'],
                dwarven_vault: ['sparkite-crystal', 'treasure-chest'],
                orc_wastes: ['dungeon-brazier', 'supply-crate'],
                toxic_catacombs: ['alchemical-table', 'botany-pod'],
                stone_crypt: ['sarcophagus', 'colonial-gravestone'],
                citadel_darkness: ['necro-pylon', 'dungeon-brazier']
            };
            const options = themedRooms[room.type] || biomeProps[theme];
            const id = options && 'gg-prop-' + options[index % options.length];
            return catalog.find(entry => entry.id === id) || catalog[index % catalog.length];
        },

        buildExitPortal(x, height, z, spawn) {
            LevelDecor._exitPortal = null;
            const entry = window.GGG_MODEL_CATALOG?.find(model => model.id === 'gg-prop-safespace-portal');
            if (!entry) return null;
            let portal;
            try { portal = entry.build(THREE); } catch (_) { return null; }
            portal.position.set(x, height, z);
            portal.scale.setScalar(20);
            if (spawn) portal.rotation.y = Math.atan2(spawn.cx * 48 + 24 - x, spawn.cy * 48 + 24 - z);
            LevelDecor._exitPortal = portal;
            return portal;
        },

        /**
         * Populate the scene with temple props and accent lighting.
         * @param {Object} opts
         * @param {THREE.Scene} opts.scene
         * @param {Object} opts.dungeon - Generated dungeon object (grid, gridSize, rooms, theme)
         * @param {Array} opts.mapMeshes - Array to push created meshes/lights into for cleanup
         * @param {Object} opts.gfxPreset - Current graphics preset
         * @param {number} opts.lightBudget - Remaining PointLight budget
         */
        build(opts) {
            const scene = opts.scene;
            const dungeon = opts.dungeon;
            const mapMeshes = opts.mapMeshes;
            const presetName = (opts.gfxPreset && opts.gfxPreset.name) || 'balanced';

            // Skip heavy decor on potato preset to preserve framerate
            if (presetName === 'potato') return;
            const isLow = presetName === 'low';

            const TILE_SIZE = 48;
            let remainingLights = typeof opts.lightBudget === 'number' ? opts.lightBudget : 4;
            const theme = (dungeon && dungeon.theme) || 'stone_crypt';
            const palette = {
                metallic_ship: { stone: 0x384758, dark: 0x202b39, metal: 0x657d96, accent: 0x63c7ef, glow: 0x3bd7ff, flora: 0x7397a5 },
                elven_grove: { stone: 0x354b3c, dark: 0x1e3027, metal: 0x657b45, accent: 0x9bcf5d, glow: 0xc7f36b, flora: 0x7bc45a },
                dwarven_vault: { stone: 0x514033, dark: 0x302319, metal: 0xa3732e, accent: 0xf0b94f, glow: 0xffd36b, flora: 0x8f7037 },
                orc_wastes: { stone: 0x503b38, dark: 0x2b201f, metal: 0x70443c, accent: 0xc64435, glow: 0xff6735, flora: 0x9a4931 },
                toxic_catacombs: { stone: 0x354333, dark: 0x1c291c, metal: 0x51663c, accent: 0x8ccc39, glow: 0xc7ff54, flora: 0x82b93f },
                stone_crypt: { stone: 0x3a4654, dark: 0x1c242c, metal: 0x6a4a2e, accent: 0xd4a06a, glow: 0xffb070, flora: 0x5a7048 },
                citadel_darkness: { stone: 0x3a3048, dark: 0x1c1628, metal: 0x554276, accent: 0xd4a574, glow: 0xc7a5ff, flora: 0x6a5080 }
            }[theme] || { stone: 0x3b4958, dark: 0x25303b, metal: 0x72502e, accent: 0xb6a27c, glow: 0x83e8d4, flora: 0x789444 };
            const isSandSolid = !dungeon.biomes;
            const floorSamples = [];
            const floorElevation = (x, y) =>
                (dungeon.heights?.[y * dungeon.gridSize + x] || 0) * (dungeon.stepH || 24);
            if (dungeon.grid) {
                for (let x = 0; x < dungeon.gridSize; x++) {
                    for (let y = 0; y < dungeon.gridSize; y++) {
                        if (dungeon.grid[x][y] !== 1 && (!isSandSolid || dungeon.grid[x][y] !== 6)) floorSamples.push({ x, y });
                    }
                }
            }
            const mapCenter = dungeon.gridSize * TILE_SIZE / 2;
            const sampleFloorPoint = () => {
                const middle = Math.floor(dungeon.gridSize / 2);
                const tile = floorSamples.length ? floorSamples[Math.floor(Math.random() * floorSamples.length)] : { x: middle, y: middle };
                return {
                    x: (tile.x + 0.15 + Math.random() * 0.7) * TILE_SIZE,
                    z: (tile.y + 0.15 + Math.random() * 0.7) * TILE_SIZE,
                    y: floorElevation(tile.x, tile.y)
                };
            };

            // Living-detail registry: build() records animated bits, tick() moves them.
            // Bobbing uses child-local offsets so the runtime height post-pass (which
            // lifts whole groups) never fights the animation.
            LevelDecor._anim = { sway: [], pulse: [], spin: [], flicker: [] };
            LevelDecor._animT = 0;
            const animSway = (obj, amp, speed, phase) => {
                obj.userData.baseRotZ = obj.rotation.z;
                LevelDecor._anim.sway.push({ obj, amp, speed, phase: phase || Math.random() * Math.PI * 2 });
            };
            const animPulse = (mat, base, amp, speed, phase) => {
                LevelDecor._anim.pulse.push({ mat, base, amp, speed, phase: phase || Math.random() * Math.PI * 2 });
            };
            const animSpin = (obj, speed) => { LevelDecor._anim.spin.push({ obj, speed }); };
            const animFlicker = (lightOrSprite, base, isLight) => {
                LevelDecor._anim.flicker.push({ o: lightOrSprite, base, isLight: !!isLight, seed: Math.random() * 100 });
            };

            // Shared materials (cool slate stone, moss, warm amber sigil, mint rune, lime charge plant)
            const stoneMat = new THREE.MeshStandardMaterial({
                color: palette.stone,
                roughness: 0.88,
                metalness: 0.08
            });
            const darkStoneMat = new THREE.MeshStandardMaterial({
                color: palette.dark,
                roughness: 0.92,
                metalness: 0.05
            });
            const mossMat = new THREE.MeshStandardMaterial({
                color: palette.flora,
                roughness: 0.94
            });
            const blossomMat = new THREE.MeshStandardMaterial({
                color: 0xc084fc,
                emissive: 0x6b21a8,
                emissiveIntensity: 0.35,
                roughness: 0.7
            });
            const bronzeMat = new THREE.MeshStandardMaterial({
                color: palette.metal,
                roughness: 0.45,
                metalness: 0.65
            });
            const barrelMat = new THREE.MeshStandardMaterial({
                color: 0x5c3a21,
                roughness: 0.85
            });
            const urnMat = new THREE.MeshStandardMaterial({
                color: 0x4b5563,
                roughness: 0.78,
                metalness: 0.1
            });
            const mintRuneMat = new THREE.MeshStandardMaterial({
                color: palette.glow,
                emissive: palette.glow,
                emissiveIntensity: 1.1,
                roughness: 0.3
            });
            const amberRuneMat = new THREE.MeshStandardMaterial({
                color: palette.accent,
                emissive: palette.accent,
                emissiveIntensity: 1.0,
                roughness: 0.35
            });
            const plantBulbMat = new THREE.MeshStandardMaterial({
                color: palette.flora,
                emissive: palette.flora,
                emissiveIntensity: 0.95,
                roughness: 0.4
            });
            const plantLeafMat = new THREE.MeshStandardMaterial({
                color: 0x4d7c0f,
                roughness: 0.8
            });

            // Shared geometries
            const pillarGeo = new THREE.CylinderGeometry(5, 6.5, 56, 8);
            const capGeo = new THREE.BoxGeometry(15, 6, 15);
            const urnGeo = new THREE.CylinderGeometry(3.2, 2.2, 9, 8);
            const rubbleGeo = new THREE.DodecahedronGeometry(4.5, 0);
            const bulbGeo = new THREE.SphereGeometry(3.2, 8, 6);
            const leafGeo = new THREE.ConeGeometry(2.4, 6, 5);
            const sigilRingGeo = new THREE.RingGeometry(14, 17, 24);
            const sigilInnerGeo = new THREE.RingGeometry(7, 8.5, 16);

            function addMesh(mesh) {
                scene.add(mesh);
                mapMeshes.push(mesh);
                return mesh;
            }

            let firstFlame = null;
            function createFloorFlame() {
                if (!firstFlame) {
                    firstFlame = window.GraveGainProceduralTextures.createTorchFlameSprite();
                    return firstFlame;
                }
                // Each flame keeps its own color and opacity for flicker.
                // Only the floor-owned texture is shared.
                const flame = new THREE.Sprite(firstFlame.material.clone());
                return flame;
            }

            // Mark the upper lip of each walkable step so elevation changes
            // read clearly when approached from either side.
            if (dungeon.heights && dungeon.grid) {
                const size = dungeon.gridSize;
                const stepHeight = dungeon.stepH || 24;
                const edges = [];
                const walkable = (x, y) => {
                    const tile = dungeon.grid[x]?.[y];
                    return tile !== undefined && tile !== 1 && (!isSandSolid || tile !== 6);
                };
                for (let y = 0; y < size; y++) {
                    for (let x = 0; x < size; x++) {
                        if (!walkable(x, y)) continue;
                        const level = dungeon.heights[y * size + x];
                        for (const [dx, dy] of [[1, 0], [0, 1]]) {
                            if (!walkable(x + dx, y + dy)) continue;
                            const next = dungeon.heights[(y + dy) * size + x + dx];
                            if (Math.abs(level - next) !== 1) continue;
                            const inset = next > level ? 1.8 : -1.8;
                            edges.push({
                                x: (x + 0.5) * TILE_SIZE + dx * (24 + inset),
                                y: Math.max(level, next) * stepHeight + 0.32,
                                z: (y + 0.5) * TILE_SIZE + dy * (24 + inset),
                                alongZ: dx !== 0
                            });
                        }
                    }
                }
                if (edges.length) {
                    const strips = new THREE.InstancedMesh(new THREE.BoxGeometry(36, 0.45, 2.6),
                        new THREE.MeshBasicMaterial({ color: palette.accent }), edges.length);
                    const pose = new THREE.Object3D();
                    edges.forEach((edge, index) => {
                        pose.position.set(edge.x, edge.y, edge.z);
                        pose.rotation.y = edge.alongZ ? Math.PI / 2 : 0;
                        pose.updateMatrix();
                        strips.setMatrixAt(index, pose.matrix);
                    });
                    strips.instanceMatrix.needsUpdate = true;
                    strips.frustumCulled = false;
                    addMesh(strips);
                }
            }

            function addPointLight(color, intensity, distance, x, y, z) {
                if (remainingLights <= 0 || isLow) return null;
                remainingLights--;
                const light = new THREE.PointLight(color, intensity, distance, 1.5);
                light.position.set(x, y, z);
                scene.add(light);
                mapMeshes.push(light);
                return light;
            }

            const roomSigns = {
                spawn: 'BREACH', boss: 'WARDEN', safespace: 'REFUGE',
                forge: 'FORGE', treasury: 'VAULT', lab: 'LAB',
                sanctum: 'SANCTUM', graveyard: 'CRYPT', grove: 'GROVE',
                armory: 'ARMORY', arena: 'ARENA'
            };

            const thresholdGeometries = new Map();
            const thresholdSignMaterials = new Map();
            let thresholdSignGeometry;
            function spawnThreshold(x, y, z, alongX, outward, label, width) {
                const frame = new THREE.Group();
                if (!thresholdGeometries.has(alongX)) {
                    thresholdGeometries.set(alongX, {
                        jamb: new THREE.BoxGeometry(6, 54, 7),
                        collar: new THREE.BoxGeometry(9, 4, 10),
                        cross: new THREE.BoxGeometry(alongX ? 52 : 7, 7, alongX ? 7 : 52),
                        rune: new THREE.BoxGeometry(alongX ? 28 : 4, 2, alongX ? 4 : 28)
                    });
                }
                const geometry = thresholdGeometries.get(alongX);
                const postOffset = width / 2 - 2;
                [-1, 1].forEach((side) => {
                    const jamb = new THREE.Mesh(geometry.jamb, darkStoneMat);
                    jamb.position.set(alongX ? side * postOffset : 0, 27, alongX ? 0 : side * postOffset);
                    frame.add(jamb);
                    const collar = new THREE.Mesh(geometry.collar, bronzeMat);
                    collar.position.set(jamb.position.x, 51, jamb.position.z);
                    frame.add(collar);
                });
                const cross = new THREE.Mesh(geometry.cross, stoneMat);
                cross.position.y = 54;
                const crossScale = (width + 4) / 52;
                cross.scale.set(alongX ? crossScale : 1, 1, alongX ? 1 : crossScale);
                frame.add(cross);
                const rune = new THREE.Mesh(geometry.rune, amberRuneMat);
                rune.position.y = 58.5;
                frame.add(rune);
                frame.position.set(x, y, z);
                frame.userData.lifted = true;
                if (label && !thresholdSignMaterials.has(label)) {
                    const canvas = document.createElement('canvas');
                    canvas.width = 256;
                    canvas.height = 48;
                    const context = canvas.getContext('2d');
                    if (context) {
                        context.fillStyle = '#10131a';
                        context.fillRect(0, 0, 256, 48);
                        context.strokeStyle = '#' + palette.accent.toString(16).padStart(6, '0');
                        context.strokeRect(3, 3, 250, 42);
                        context.fillStyle = '#fff2d6';
                        context.font = 'bold 30px monospace';
                        context.textAlign = 'center';
                        context.textBaseline = 'middle';
                        context.fillText(label, 128, 25);
                        const texture = new THREE.CanvasTexture(canvas);
                        const material = new THREE.MeshBasicMaterial({ map: texture });
                        material.userData.ownsMap = true;
                        thresholdSignMaterials.set(label, material);
                    }
                }
                const signMaterial = thresholdSignMaterials.get(label);
                if (signMaterial) {
                    thresholdSignGeometry ||= new THREE.PlaneGeometry(34, 6.375);
                    const sign = new THREE.Mesh(thresholdSignGeometry, signMaterial);
                    sign.position.set(alongX ? 0 : outward * 3.6, 54, alongX ? outward * 3.6 : 0);
                    sign.rotation.y = alongX ? (outward > 0 ? 0 : Math.PI) : outward * Math.PI / 2;
                    frame.add(sign);
                }
                addMesh(frame);
            }

            function spawnChargePlant(x, z, scale) {
                const s = scale || 1;
                const group = new THREE.Group();
                group.position.set(x, 0, z);

                const bulb = new THREE.Mesh(bulbGeo, plantBulbMat);
                bulb.position.y = 3.2 * s;
                bulb.scale.set(s, s * 1.25, s);
                group.add(bulb);

                for (let i = 0; i < 4; i++) {
                    const leaf = new THREE.Mesh(leafGeo, plantLeafMat);
                    const angle = (i / 4) * Math.PI * 2 + 0.3;
                    leaf.position.set(Math.cos(angle) * 2.4 * s, 5.5 * s, Math.sin(angle) * 2.4 * s);
                    leaf.rotation.z = -Math.cos(angle) * 0.7;
                    leaf.rotation.x = Math.sin(angle) * 0.7;
                    leaf.scale.setScalar(s);
                    group.add(leaf);
                }

                addMesh(group);
            }

            function spawnUrnCluster(x, z) {
                const group = new THREE.Group();
                group.position.set(x, 0, z);

                const u1 = new THREE.Mesh(urnGeo, urnMat);
                u1.position.set(0, 4.5, 0);
                group.add(u1);

                const u2 = new THREE.Mesh(urnGeo, urnMat);
                u2.position.set(5.5, 3.6, 3.2);
                u2.scale.setScalar(0.8);
                group.add(u2);

                const rub = new THREE.Mesh(rubbleGeo, mossMat);
                rub.position.set(-4.5, 2.2, 4);
                rub.scale.set(1.1, 0.6, 0.9);
                group.add(rub);

                addMesh(group);
            }

            function spawnFloorSigil(x, z, isAmber) {
                const mat = isAmber ? amberRuneMat : mintRuneMat;
                const outer = new THREE.Mesh(sigilRingGeo, mat);
                outer.rotation.x = -Math.PI / 2;
                outer.position.set(x, 0.55, z);
                addMesh(outer);

                const inner = new THREE.Mesh(sigilInnerGeo, mat);
                inner.rotation.x = -Math.PI / 2;
                inner.position.set(x, 0.58, z);
                addMesh(inner);
            }

            function spawnCarvedTotem(x, z) {
                const group = new THREE.Group();
                group.position.set(x, 0, z);

                // Stepped base plinth
                const base = new THREE.Mesh(new THREE.BoxGeometry(26, 6, 26), darkStoneMat);
                base.position.y = 3;
                group.add(base);

                // Glowing rune band
                const runeBand = new THREE.Mesh(new THREE.BoxGeometry(22, 4, 22), mintRuneMat);
                runeBand.position.y = 8;
                group.add(runeBand);

                // Carved central column
                const col = new THREE.Mesh(new THREE.CylinderGeometry(7, 8.5, 32, 8), stoneMat);
                col.position.y = 26;
                group.add(col);

                // Crown cap + bronze trim + ember eye slits (garnish)
                const crown = new THREE.Mesh(new THREE.BoxGeometry(18, 7, 18), darkStoneMat);
                crown.position.y = 44;
                group.add(crown);
                const trim = new THREE.Mesh(new THREE.BoxGeometry(19, 1.6, 19), bronzeMat);
                trim.position.y = 40.2;
                group.add(trim);
                const slit = new THREE.Mesh(new THREE.BoxGeometry(8, 1.8, 1), emberMat);
                slit.position.set(0, 26, 7.6);
                group.add(slit);
                const slit2 = new THREE.Mesh(new THREE.BoxGeometry(1, 1.8, 8), emberMat);
                slit2.position.set(7.6, 26, 0);
                group.add(slit2);

                addMesh(group);
                addPointLight(0x2dd4bf, 1.4, 150, x, 18, z);
            }

            function spawnBackwallStatue(x, z) {
                const group = new THREE.Group();
                group.position.set(x, 0, z);

                // Pedestal
                const ped = new THREE.Mesh(new THREE.BoxGeometry(34, 14, 18), darkStoneMat);
                ped.position.y = 7;
                group.add(ped);

                // Torso / monolith
                const body = new THREE.Mesh(new THREE.BoxGeometry(22, 30, 14), stoneMat);
                body.position.y = 29;
                group.add(body);

                // Shoulders / head
                const head = new THREE.Mesh(new THREE.CylinderGeometry(6, 7.5, 12, 6), stoneMat);
                head.position.y = 50;
                group.add(head);

                // Glowing eyes / rune core
                const eye = new THREE.Mesh(new THREE.BoxGeometry(8, 2.5, 2), amberRuneMat);
                eye.position.set(0, 49, 6.8);
                group.add(eye);

                addMesh(group);
                addPointLight(0xf59e0b, 1.3, 140, x, 32, z + 16);
            }

            function spawnForgeTower(x, z) {
                const group = new THREE.Group();
                group.position.set(x, 0, z);

                const base = new THREE.Mesh(new THREE.BoxGeometry(30, 12, 30), darkStoneMat);
                base.position.y = 6;
                group.add(base);

                const hearth = new THREE.Mesh(new THREE.BoxGeometry(14, 9, 31), amberRuneMat);
                hearth.position.y = 6;
                group.add(hearth);

                const chimney = new THREE.Mesh(new THREE.CylinderGeometry(8, 13, 38, 6), stoneMat);
                chimney.position.y = 31;
                group.add(chimney);

                const crown = new THREE.Mesh(new THREE.CylinderGeometry(11, 8, 8, 6), bronzeMat);
                crown.position.y = 53;
                group.add(crown);

                addMesh(group);
                addPointLight(0xf97316, 1.6, 160, x, 14, z + 18);
            }

            function spawnBarrelCluster(x, z) {
                const group = new THREE.Group();
                group.position.set(x, 0, z);
                const bGeo = new THREE.CylinderGeometry(3.8, 3.8, 9, 10);
                [[0, 0], [8.5, 2], [4, 7.5]].forEach(([bx, bz]) => {
                    const b = new THREE.Mesh(bGeo, barrelMat);
                    b.position.set(bx, 4.5, bz);
                    group.add(b);
                });
                addMesh(group);
            }

            function spawnMossyTerrace(x, z) {
                const turf = new THREE.Mesh(new THREE.BoxGeometry(22, 5, 14), mossMat);
                turf.position.set(x, 66, z);
                addMesh(turf);

                const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 0), blossomMat);
                bloom.position.set(x + 4, 68.5, z + 3);
                addMesh(bloom);
            }

            // ---- Theme-exclusive dressing (per-theme identity) ----
            const boneMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.9 });
            const bloodMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.8 });
            const slimeMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, emissive: 0x3f6212, emissiveIntensity: 0.9, roughness: 0.3 });
            const glowcapMat = new THREE.MeshStandardMaterial({ color: 0xbbf7d0, emissive: 0x34d399, emissiveIntensity: 1.2, roughness: 0.4 });
            const voidMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, emissive: 0x7c3aed, emissiveIntensity: 1.3, roughness: 0.25, metalness: 0.3 });
            const pipeMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.7 });
            const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.3 });
            const candleMat = new THREE.MeshStandardMaterial({ color: 0xf5f0e1, roughness: 0.6 });
            animPulse(glowcapMat, 1.2, 0.5, 1.6);
            animPulse(voidMat, 1.3, 0.6, 1.1);
            animPulse(slimeMat, 0.9, 0.35, 0.9);
            animPulse(mintRuneMat, 1.1, 0.45, 1.4);
            animPulse(amberRuneMat, 1.0, 0.4, 1.2);
            animPulse(plantBulbMat, 0.95, 0.35, 1.0);
            animPulse(blossomMat, 0.35, 0.18, 0.8);
            const violetRuneMat = new THREE.MeshStandardMaterial({
                color: 0xc4b5fd,
                emissive: 0x8b5cf6,
                emissiveIntensity: 1.15,
                roughness: 0.3
            });
            const emberMat = new THREE.MeshStandardMaterial({
                color: 0xfb923c,
                emissive: 0xea580c,
                emissiveIntensity: 1.25,
                roughness: 0.35
            });
            animPulse(violetRuneMat, 1.15, 0.5, 1.3);
            animPulse(emberMat, 1.25, 0.5, 2.1);

            function spawnHangingVines(x, z, ceilOffset) {
                const group = new THREE.Group();
                group.position.set(x, ceilOffset || 0, z);
                for (let i = 0; i < 4; i++) {
                    const len = 22 + Math.random() * 26;
                    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, len, 5), mossMat);
                    vine.position.set((Math.random() - 0.5) * 20, 72 - len / 2, (Math.random() - 0.5) * 20);
                    group.add(vine);
                    animSway(vine, 0.08, 0.7 + Math.random() * 0.6);
                }
                for (let i = 0; i < 3; i++) {
                    const fly = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 5),
                        new THREE.MeshBasicMaterial({ color: 0xd9f99d }));
                    fly.position.set((Math.random() - 0.5) * 24, 18 + Math.random() * 30, (Math.random() - 0.5) * 24);
                    fly.userData.baseY = fly.position.y;
                    group.add(fly);
                    LevelDecor._anim.sway.push({ obj: fly, amp: 3.2, speed: 0.9, phase: Math.random() * 6, bobY: true });
                }
                addMesh(group);
            }

            function spawnGoldBrazier(x, z) {
                const group = new THREE.Group();
                group.position.set(x, 0, z);
                const bowl = new THREE.Mesh(new THREE.CylinderGeometry(6, 3.5, 5, 8), goldMat);
                bowl.position.y = 8;
                group.add(bowl);
                const stem = new THREE.Mesh(new THREE.CylinderGeometry(2, 3, 8, 8), darkStoneMat);
                stem.position.y = 4;
                group.add(stem);
                if (window.GraveGainProceduralTextures && window.GraveGainProceduralTextures.createTorchFlameSprite) {
                    const flame = createFloorFlame();
                    flame.position.y = 15;
                    flame.scale.set(10, 10, 1);
                    group.add(flame);
                    animFlicker(flame, 10, false);
                }
                addMesh(group);
                addPointLight(0xfbbf24, 1.5, 150, x, 16, z);
            }

            function spawnBonePile(x, z) {
                const group = new THREE.Group();
                group.position.set(x, 0, z);
                for (let i = 0; i < 5; i++) {
                    const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 7 + Math.random() * 6, 5), boneMat);
                    bone.position.set((Math.random() - 0.5) * 12, 2 + Math.random() * 3, (Math.random() - 0.5) * 12);
                    bone.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
                    group.add(bone);
                }
                const skull = new THREE.Mesh(new THREE.SphereGeometry(2.6, 8, 6), boneMat);
                skull.position.set(1.5, 4.5, -1);
                group.add(skull);
                const stake = new THREE.Mesh(new THREE.ConeGeometry(1.6, 14, 6), darkStoneMat);
                stake.position.set(-6, 7, 3);
                group.add(stake);
                const stain = new THREE.Mesh(new THREE.CircleGeometry(9, 14), bloodMat);
                stain.rotation.x = -Math.PI / 2;
                stain.position.y = 0.35;
                group.add(stain);
                addMesh(group);
            }

            function spawnSlimePool(x, z) {
                const pool = new THREE.Mesh(new THREE.CircleGeometry(9 + Math.random() * 4, 18), slimeMat);
                pool.rotation.x = -Math.PI / 2;
                pool.position.set(x, 0.65, z);
                addMesh(pool);
                for (let i = 0; i < 3; i++) {
                    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 6), glowcapMat);
                    const a = Math.random() * Math.PI * 2;
                    cap.position.set(x + Math.cos(a) * 7, 3.4, z + Math.sin(a) * 7);
                    addMesh(cap);
                }
            }

            function spawnCoffinRow(x, z) {
                const group = new THREE.Group();
                group.position.set(x, 0, z);
                for (let i = -1; i <= 1; i++) {
                    const box = new THREE.Mesh(new THREE.BoxGeometry(7, 6, 20), darkStoneMat);
                    box.position.set(i * 10, 3, 0);
                    group.add(box);
                    const lid = new THREE.Mesh(new THREE.BoxGeometry(7, 1.5, 20), stoneMat);
                    lid.position.set(i * 10 + 1.5, 6.8, 0);
                    lid.rotation.z = 0.28;
                    group.add(lid);
                    if (i === 0) {
                        for (let c = 0; c < 3; c++) {
                            const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.5 + (c % 2), 6), candleMat);
                            candle.position.set(i * 10 - 2 + c * 2, 8.5, -8);
                            group.add(candle);
                        }
                        if (window.GraveGainProceduralTextures && window.GraveGainProceduralTextures.createTorchFlameSprite) {
                            const flame = createFloorFlame();
                            flame.position.set(0, 11.5, -8);
                            flame.scale.set(4, 4, 1);
                            group.add(flame);
                            animFlicker(flame, 4, false);
                        }
                    }
                }
                addMesh(group);
            }

            function spawnVentStack(x, z) {
                const group = new THREE.Group();
                group.position.set(x, 0, z);
                const stack = new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 44, 8), pipeMat);
                stack.position.y = 22;
                group.add(stack);
                const valve = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.8, 6, 12), bronzeMat);
                valve.position.set(0, 30, 4.5);
                group.add(valve);
                animSpin(valve, 0.8);
                const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6),
                    new THREE.MeshBasicMaterial({ color: 0xef4444 }));
                lamp.position.set(0, 45, 0);
                group.add(lamp);
                LevelDecor._anim.flicker.push({ o: lamp.material, base: 1, isLight: false, seed: Math.random() * 100, colorPulse: true });
                addMesh(group);
            }

            function spawnArch(x, z, alongX) {
                const group = new THREE.Group();
                group.position.set(x, 0, z);
                const postGeo = new THREE.BoxGeometry(6, 72, 6);
                // Posts stand across the corridor; lintel spans them.
                const off = 21;
                const p1 = new THREE.Mesh(postGeo, darkStoneMat);
                p1.position.set(alongX ? 0 : -off, 36, alongX ? -off : 0);
                const p2 = new THREE.Mesh(postGeo, darkStoneMat);
                p2.position.set(alongX ? 0 : off, 36, alongX ? off : 0);
                // Carved post collars + glowing rune studs (garnish).
                [p1, p2].forEach(p => {
                    const collar = new THREE.Mesh(new THREE.BoxGeometry(9, 4, 9), bronzeMat);
                    collar.position.y = -18;
                    p.add(collar);
                    const stud = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.6, 6.6), amberRuneMat);
                    stud.position.y = 8;
                    p.add(stud);
                });
                const lintel = new THREE.Mesh(new THREE.BoxGeometry(alongX ? 6 : 54, 8, alongX ? 54 : 6), stoneMat);
                lintel.position.y = 68;
                const capstone = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 10), bronzeMat);
                capstone.position.y = 74;
                group.add(p1, p2, lintel, capstone);
                // Ember brazier crowning the arch.
                const bowl = new THREE.Mesh(new THREE.CylinderGeometry(3, 2, 2.5, 8), bronzeMat);
                bowl.position.y = 78;
                group.add(bowl);
                if (window.GraveGainProceduralTextures && window.GraveGainProceduralTextures.createTorchFlameSprite) {
                    const flame = createFloorFlame();
                    flame.position.y = 81.5;
                    flame.scale.set(6, 6, 1);
                    group.add(flame);
                    animFlicker(flame, 6, false);
                }
                addMesh(group);
            }

            function spawnChandelier(x, z, ceilOffset) {
                const group = new THREE.Group();
                group.position.set(x, ceilOffset || 0, z);
                const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 18, 6), bronzeMat);
                chain.position.y = 63;
                group.add(chain);
                const ring = new THREE.Mesh(new THREE.TorusGeometry(9, 1.4, 8, 20), bronzeMat);
                ring.position.y = 52;
                ring.rotation.x = Math.PI / 2;
                group.add(ring);
                const pool = new THREE.Mesh(
                    new THREE.CircleGeometry(20, 20),
                    new THREE.MeshBasicMaterial({ color: 0xffc873, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false })
                );
                pool.rotation.x = -Math.PI / 2;
                pool.position.y = 0.6;
                group.add(pool);
                const shaft = new THREE.Mesh(
                    new THREE.ConeGeometry(11, 50, 14, 1, true),
                    new THREE.MeshBasicMaterial({ color: 0xffe3b3, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
                );
                shaft.position.y = 27;
                group.add(shaft);
                animSway(group, 0.035, 0.5);
                if (window.GraveGainProceduralTextures && window.GraveGainProceduralTextures.createTorchFlameSprite) {
                    for (let i = 0; i < 4; i++) {
                        const a = (i / 4) * Math.PI * 2;
                        const flame = createFloorFlame();
                        flame.position.set(Math.cos(a) * 9, 55, Math.sin(a) * 9);
                        flame.scale.set(3.5, 3.5, 1);
                        group.add(flame);
                        animFlicker(flame, 3.5, false);
                    }
                }
                addMesh(group);
                addPointLight(0xffc873, 1.2, 170, x, 52, z);
            }

            function spawnVoidCluster(x, z) {
                const group = new THREE.Group();
                group.position.set(x, 0, z);
                for (let i = 0; i < 3; i++) {
                    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(2.5 + Math.random() * 2.5, 0), voidMat);
                    shard.position.set((Math.random() - 0.5) * 14, 4 + Math.random() * 10, (Math.random() - 0.5) * 14);
                    shard.userData.baseY = shard.position.y;
                    shard.rotation.set(Math.random(), Math.random(), Math.random());
                    group.add(shard);
                    animSpin(shard, 0.4 + Math.random() * 0.5);
                }
                addMesh(group);
                addPointLight(0x8b5cf6, 1.3, 150, x, 14, z);
            }

            function spawnRuneObelisk(x, z, mat) {
                const rune = mat || violetRuneMat;
                const group = new THREE.Group();
                group.position.set(x, 0, z);
                const plinth = new THREE.Mesh(new THREE.BoxGeometry(10, 4, 10), darkStoneMat);
                plinth.position.y = 2;
                group.add(plinth);
                const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.4, 30, 4), stoneMat);
                shaft.position.y = 19;
                shaft.rotation.y = Math.PI / 4;
                group.add(shaft);
                for (let i = 0; i < 3; i++) {
                    const band = new THREE.Mesh(new THREE.BoxGeometry(4.6 - i * 0.5, 1.2, 4.6 - i * 0.5), rune);
                    band.position.y = 10 + i * 8;
                    band.rotation.y = Math.PI / 4;
                    group.add(band);
                }
                const tip = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 0), rune);
                tip.position.y = 36;
                group.add(tip);
                animSpin(tip, 0.9);
                addMesh(group);
            }

            function spawnHangingChains(x, z, ceilOffset) {
                const group = new THREE.Group();
                group.position.set(x, ceilOffset || 0, z);
                for (let i = 0; i < 3; i++) {
                    const len = 26 + Math.random() * 18;
                    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, len, 5), pipeMat);
                    chain.position.set((Math.random() - 0.5) * 18, 72 - len / 2, (Math.random() - 0.5) * 18);
                    group.add(chain);
                    animSway(chain, 0.06, 0.6 + Math.random() * 0.5);
                    const hook = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.6, 6, 10), bronzeMat);
                    hook.position.set(chain.position.x, 72 - len - 1, chain.position.z);
                    group.add(hook);
                    if (Math.random() < 0.5) {
                        const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), emberMat);
                        lamp.position.set(chain.position.x, 72 - len + 3, chain.position.z);
                        group.add(lamp);
                    }
                }
                addMesh(group);
            }

            function spawnFloorMosaic(x, z, large) {
                const r = large ? 1.4 : 1.0;
                const outer = new THREE.Mesh(new THREE.RingGeometry(11 * r, 12.5 * r, 28), violetRuneMat);
                outer.rotation.x = -Math.PI / 2;
                outer.position.set(x, 0.5, z);
                addMesh(outer);
                for (let i = 0; i < 6; i++) {
                    const a = (i / 6) * Math.PI * 2;
                    const petal = new THREE.Mesh(new THREE.CircleGeometry(2.4 * r, 10), i % 2 ? amberRuneMat : mintRuneMat);
                    petal.rotation.x = -Math.PI / 2;
                    petal.rotation.z = a;
                    petal.position.set(x + Math.cos(a) * 7 * r, 0.52, z + Math.sin(a) * 7 * r);
                    addMesh(petal);
                }
                const heart = new THREE.Mesh(new THREE.CircleGeometry(3 * r, 14), emberMat);
                heart.rotation.x = -Math.PI / 2;
                heart.position.set(x, 0.54, z);
                addMesh(heart);
            }

            // Decorate each room based on its type, size, height, and local biome
            dungeon.rooms.forEach((room) => {
                const roomTheme = room.biome || theme;
                const roomCeil = room.ceilingHeight || 96;
                const ceilScale = roomCeil / 96;
                const ceilOffset = Math.max(0, roomCeil - 96);
                const cx = room.cx * TILE_SIZE + 24;
                const cz = room.cy * TILE_SIZE + 24;
                const minX = room.x * TILE_SIZE + 22;
                const maxX = (room.x + room.w) * TILE_SIZE - 22;
                const minZ = room.y * TILE_SIZE + 22;
                const maxZ = (room.y + room.h) * TILE_SIZE - 22;

                // Corner pillars in larger rooms (w >= 6 && h >= 6)
                if (room.w >= 6 && room.h >= 6 && !isLow && !room.spectacle) {
                    const corners = [
                        [minX, minZ],
                        [maxX, minZ],
                        [minX, maxZ],
                        [maxX, maxZ]
                    ];
                    corners.forEach(([px, pz]) => {
                        const p = new THREE.Mesh(pillarGeo, darkStoneMat);
                        p.scale.set(1, ceilScale, 1);
                        p.position.set(px, 28 * ceilScale, pz);
                        addMesh(p);

                        const cap = new THREE.Mesh(capGeo, stoneMat);
                        cap.position.set(px, 57 * ceilScale, pz);
                        addMesh(cap);
                    });
                }

                // Bioluminescent charge plants in 1-2 corners
                spawnChargePlant(minX + 10, maxZ - 10, 1.0);
                if (room.w >= 5) {
                    spawnChargePlant(maxX - 10, minZ + 10, 0.85);
                }

                // Urns, barrels & mossy rubble
                spawnUrnCluster(maxX - 12, maxZ - 12);
                if (!isLow) {
                    spawnBarrelCluster(minX + 12, minZ + 12);
                    spawnMossyTerrace(cx, minZ - 14);
                }

                // Room-type focal pieces (leave stairs room center clear for descending staircase)
                const isStairsRoom = !!(room.hasStairsDown || room.type === 'safespace');
                if (room.type === 'spawn') {
                    spawnFloorSigil(cx, cz, true);
                } else if (room.type === 'boss') {
                    spawnFloorSigil(cx, cz, true);
                    spawnBackwallStatue(cx, minZ + 8);
                } else if (isStairsRoom) {
                    spawnFloorSigil(cx, cz, true);
                } else if (room.type === 'forge') {
                    spawnForgeTower(cx, cz);
                } else if (room.type === 'treasury' || room.type === 'lab' || room.type === 'sanctum') {
                    if (room.w >= 6 && room.h >= 6) {
                        spawnCarvedTotem(cx, cz);
                    } else {
                        spawnFloorSigil(cx, cz, false);
                    }
                } else if (room.type === 'graveyard') {
                    spawnBackwallStatue(cx, minZ + 8);
                }

                // Grand chandeliers over big halls.
                if (room.w >= 8 && room.h >= 8 && !isLow) {
                    spawnChandelier(cx, cz, ceilOffset);
                    spawnHangingChains(minX + 20, minZ + 20, ceilOffset);
                }

                // A marked grand hall gets a ceremonial aisle and medallion
                // so its silhouette reads differently from ordinary rooms.
                if (room.epic === 'grandhall' && !isLow) {
                    const alongX = room.w >= room.h;
                    const aisleLength = Math.max(120, (alongX ? maxX - minX : maxZ - minZ) - 80);
                    const runner = new THREE.Mesh(
                        new THREE.BoxGeometry(alongX ? aisleLength : 23, 0.7, alongX ? 23 : aisleLength),
                        bronzeMat
                    );
                    runner.position.set(cx, 0.8, cz);
                    addMesh(runner);
                    const inlay = new THREE.Mesh(
                        new THREE.BoxGeometry(alongX ? aisleLength - 12 : 3.5, 0.8, alongX ? 3.5 : aisleLength - 12),
                        amberRuneMat
                    );
                    inlay.position.set(cx, 1.25, cz);
                    addMesh(inlay);
                    spawnFloorMosaic(cx, cz, true);
                    const axisRoomSize = alongX ? room.w : room.h;
                    for (let i = 1; i < axisRoomSize - 1; i += 3) {
                        const lx = alongX ? (room.x + i) * TILE_SIZE + 24 : cx;
                        const lz = alongX ? cz : (room.y + i) * TILE_SIZE + 24;
                        if (Math.abs((alongX ? lx : lz) - (alongX ? cx : cz)) < 72) continue;
                        spawnChandelier(lx, lz, ceilOffset);
                        spawnHangingChains(lx, lz, ceilOffset);
                    }
                }

                // Concept-art epic rooms: torture gear, nave arches, cave debris,
                // and raised-dais markers (decorative only — no new colliders).
                if (room.epic === 'courtyard' && !isLow) {
                    // Cached yard silhouette: colonnade stubs + warm braziers + moss.
                    for (let i = 0; i < 6; i++) {
                        const a = (i / 6) * Math.PI * 2;
                        const px = cx + Math.cos(a) * Math.min(70, (maxX - minX) * 0.32);
                        const pz = cz + Math.sin(a) * Math.min(70, (maxZ - minZ) * 0.32);
                        const col = new THREE.Mesh(pillarGeo, darkStoneMat);
                        col.scale.set(0.9, ceilScale * 1.1, 0.9);
                        col.position.set(px, 32 * ceilScale, pz);
                        addMesh(col);
                        const arch = new THREE.Mesh(new THREE.TorusGeometry(10, 1.6, 6, 12, Math.PI), stoneMat);
                        arch.rotation.y = a + Math.PI / 2;
                        arch.position.set(px, 52 * ceilScale, pz);
                        addMesh(arch);
                    }
                    spawnGoldBrazier(minX + 18, minZ + 18);
                    spawnGoldBrazier(maxX - 18, maxZ - 18);
                    spawnMossyTerrace(cx, cz - 24);
                    spawnChargePlant(maxX - 20, minZ + 20, 1.05);
                    addPointLight(0xffa050, 1.7, 160, cx, 28, cz);
                } else if ((room.epic === 'great_hall' || room.epic === 'armory') && !isLow) {
                    // Keep cutaway: long table / weapon racks / fireplace glow.
                    const table = new THREE.Mesh(new THREE.BoxGeometry(54, 5, 16), bronzeMat);
                    table.position.set(cx, 6, cz);
                    addMesh(table);
                    for (let i = -2; i <= 2; i++) {
                        const rack = new THREE.Mesh(new THREE.BoxGeometry(3, 22, 10), darkStoneMat);
                        rack.position.set(minX + 16, 14, cz + i * 14);
                        addMesh(rack);
                    }
                    const hearth = new THREE.Mesh(new THREE.BoxGeometry(22, 18, 8), emberMat);
                    hearth.position.set(cx, 12, minZ + 14);
                    addMesh(hearth);
                    addPointLight(0xff7a30, 2.0, 170, cx, 20, minZ + 18);
                    if (room.epic === 'armory') {
                        spawnBarrelCluster(maxX - 14, maxZ - 14);
                        spawnUrnCluster(maxX - 18, minZ + 16);
                    } else {
                        spawnChandelier(cx, cz, ceilOffset);
                        spawnBackwallStatue(cx, maxZ - 12);
                    }
                } else if (room.epic === 'torture' && !isLow) {
                    const rack = new THREE.Mesh(new THREE.BoxGeometry(28, 4, 10), bronzeMat);
                    rack.position.set(cx - 30, 6, cz + 18);
                    addMesh(rack);
                    for (let i = 0; i < 4; i++) {
                        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 22, 5), darkStoneMat);
                        spoke.position.set(cx - 40 + i * 7, 14, cz + 18);
                        addMesh(spoke);
                    }
                    const wheel = new THREE.Mesh(new THREE.TorusGeometry(10, 1.4, 6, 16), bronzeMat);
                    wheel.rotation.x = Math.PI / 2;
                    wheel.position.set(cx + 36, 3, cz - 20);
                    addMesh(wheel);
                    spawnHangingChains(cx + 20, cz - 28, ceilOffset);
                    spawnBonePile(cx - 18, cz - 22);
                } else if (room.epic === 'crypt_nave' && !isLow) {
                    const alongX = room.w >= room.h;
                    for (let i = 1; i < (alongX ? room.w : room.h) - 1; i += 2) {
                        const px = alongX ? (room.x + i) * TILE_SIZE + 24 : minX + 10;
                        const pz = alongX ? minZ + 10 : (room.y + i) * TILE_SIZE + 24;
                        const col = new THREE.Mesh(pillarGeo, darkStoneMat);
                        col.scale.set(0.85, ceilScale * 1.05, 0.85);
                        col.position.set(px, 30 * ceilScale, pz);
                        addMesh(col);
                        const col2 = col.clone();
                        col2.position.set(
                            alongX ? px : maxX - 10,
                            30 * ceilScale,
                            alongX ? maxZ - 10 : pz
                        );
                        addMesh(col2);
                    }
                    spawnHangingChains(cx, cz, ceilOffset);
                } else if (room.epic === 'cave_grotto' && !isLow) {
                    for (let i = 0; i < 5; i++) {
                        const rock = new THREE.Mesh(
                            new THREE.DodecahedronGeometry(5 + Math.random() * 6, 0),
                            stoneMat
                        );
                        rock.position.set(
                            minX + 16 + Math.random() * Math.max(20, maxX - minX - 32),
                            4 + Math.random() * 4,
                            minZ + 16 + Math.random() * Math.max(20, maxZ - minZ - 32)
                        );
                        rock.rotation.set(Math.random(), Math.random(), Math.random());
                        addMesh(rock);
                    }
                    spawnMossyTerrace(cx, cz - 20);
                    spawnChargePlant(maxX - 16, maxZ - 16, 1.1);
                } else if ((room.epic === 'raised_dais' || room.epic === 'walkway') && !isLow) {
                    spawnFloorMosaic(cx, cz, false);
                    spawnRuneObelisk(minX + 16, minZ + 16, amberRuneMat);
                    spawnRuneObelisk(maxX - 16, maxZ - 16, amberRuneMat);
                    if (room.epic === 'raised_dais') spawnChandelier(cx, cz, ceilOffset);
                }

                // Moat rooms keep the bridge visible from across the chamber:
                // twin rune pylons and a suspended stone lintel mark the safe
                // crossing without adding any new collision blockers.
                if (room.epic === 'moat' && Number.isFinite(room.bridgeAt) && !isLow) {
                    const bridgeX = room.moatAxis === 'x' ? room.bridgeAt * TILE_SIZE + 24 : cx;
                    const bridgeZ = room.moatAxis === 'x' ? cz : room.bridgeAt * TILE_SIZE + 24;
                    for (const side of [-1, 1]) {
                        const p = new THREE.Mesh(pillarGeo, darkStoneMat);
                        p.scale.set(1, ceilScale, 1);
                        p.position.set(bridgeX + (room.moatAxis === 'x' ? side * 30 : 0), 28 * ceilScale, bridgeZ + (room.moatAxis === 'z' ? side * 30 : 0));
                        addMesh(p);
                        const cap = new THREE.Mesh(capGeo, amberRuneMat);
                        cap.position.set(p.position.x, 57 * ceilScale, p.position.z);
                        addMesh(cap);
                    }
                    const acrossX = room.moatAxis === 'x';
                    const lintel = new THREE.Mesh(new THREE.BoxGeometry(acrossX ? 76 : 5, 5, acrossX ? 5 : 76), bronzeMat);
                    lintel.position.set(bridgeX, 60 * ceilScale, bridgeZ);
                    addMesh(lintel);
                    const length = (room.moatWidth || 1) * TILE_SIZE;
                    const shift = (length - TILE_SIZE) / 2;
                    for (const side of [-1, 1]) {
                        const guide = new THREE.Mesh(new THREE.BoxGeometry(acrossX ? 3 : length, 0.5, acrossX ? length : 3), mintRuneMat);
                        guide.position.set(bridgeX + (acrossX ? side * 20 : -shift),
                            0.82, bridgeZ + (acrossX ? -shift : side * 20));
                        addMesh(guide);
                    }
                }

                // Rune obelisks flank focal rooms; mosaics mark spawn/boss floors.
                if (!isLow && (room.type === 'boss' || room.type === 'treasury' || room.type === 'sanctum' || room.type === 'lab')) {
                    spawnRuneObelisk(minX + 14, minZ + 14, room.type === 'boss' ? emberMat : violetRuneMat);
                    if (room.w >= 6 && room.h >= 6) {
                        spawnRuneObelisk(maxX - 14, maxZ - 14, room.type === 'boss' ? emberMat : violetRuneMat);
                    }
                }
                if (room.type === 'spawn' || room.type === 'boss') {
                    spawnFloorMosaic(cx, cz, room.type === 'boss');
                }

                // Ceiling beams across wide rooms (skipped on potato).
                if (room.w >= 7 && !isLow) {
                    const beamY = 66 + ceilOffset;
                    for (let bx = room.x + 2; bx < room.x + room.w - 1; bx += 3) {
                        const beam = new THREE.Mesh(new THREE.BoxGeometry(5, 6, room.h * TILE_SIZE - 8), darkStoneMat);
                        beam.position.set(bx * TILE_SIZE + 24, beamY, (room.y + room.h / 2) * TILE_SIZE);
                        addMesh(beam);
                        const strap = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2, 4), bronzeMat);
                        strap.position.set(bx * TILE_SIZE + 24, beamY - 3.4, (room.y + room.h / 2) * TILE_SIZE);
                        addMesh(strap);
                    }
                }

                // Per-theme identity dressing (uses local room biome when multi-biome).
                if (roomTheme === 'elven_grove') {
                    spawnHangingVines(cx, cz, ceilOffset);
                    if (room.w >= 6) spawnChargePlant(maxX - 14, maxZ - 14, 1.15);
                } else if (roomTheme === 'dwarven_vault') {
                    spawnGoldBrazier(minX + 12, minZ + 12);
                    if (room.w >= 6 && room.h >= 6) spawnGoldBrazier(maxX - 12, maxZ - 12);
                } else if (roomTheme === 'orc_wastes' && !isStairsRoom) {
                    spawnBonePile(cx, cz);
                } else if (roomTheme === 'toxic_catacombs' && !isStairsRoom) {
                    spawnSlimePool(cx, cz);
                    if (room.w >= 6) spawnSlimePool(minX + 16, minZ + 16);
                } else if (roomTheme === 'stone_crypt' && !isStairsRoom) {
                    if (room.type === 'graveyard' || room.w >= 7) spawnCoffinRow(cx, cz);
                } else if (roomTheme === 'metallic_ship') {
                    spawnVentStack(maxX - 12, minZ + 12);
                } else if (roomTheme === 'citadel_darkness' && !isStairsRoom) {
                    spawnVoidCluster(cx, cz);
                }
            });

            // Frame every room-to-corridor opening so route choices read as
            // authored doorways. The luminous cap color follows the floor's
            // biome palette; frames are decorative and do not alter collision.
            if (!isLow && dungeon.grid && dungeon.rooms) {
                const grid = dungeon.grid;
                const size = dungeon.gridSize;
                const isOpen = (x, y) => x >= 0 && y >= 0 && x < size && y < size &&
                    grid[x][y] !== 1 && (!isSandSolid || grid[x][y] !== 6);
                dungeon.rooms.forEach((room) => {
                    const sides = [
                        { axis: 'x', alongX: true, fixed: room.y, outside: (u) => [u, room.y - 1], start: room.x + 1, end: room.x + room.w - 1 },
                        { axis: 'x', alongX: true, fixed: room.y + room.h - 1, outside: (u) => [u, room.y + room.h], start: room.x + 1, end: room.x + room.w - 1 },
                        { axis: 'z', alongX: false, fixed: room.x, outside: (u) => [room.x - 1, u], start: room.y + 1, end: room.y + room.h - 1 },
                        { axis: 'z', alongX: false, fixed: room.x + room.w - 1, outside: (u) => [room.x + room.w, u], start: room.y + 1, end: room.y + room.h - 1 }
                    ];
                    sides.forEach((side) => {
                        const openings = [];
                        for (let u = side.start; u < side.end; u++) {
                            const [ox, oy] = side.outside(u);
                            const ix = side.alongX ? u : side.fixed;
                            const iy = side.alongX ? side.fixed : u;
                            if (isOpen(ix, iy) && isOpen(ox, oy)) openings.push(u);
                        }
                        for (let i = 0; i < openings.length;) {
                            const first = openings[i];
                            let last = first;
                            i++;
                            while (i < openings.length && openings[i] === last + 1) last = openings[i++];
                            const lane = (first + last) / 2;
                            const tx = side.axis === 'x' ? lane : side.fixed;
                            const ty = side.axis === 'x' ? side.fixed : lane;
                            const [ox, oy] = side.outside(lane);
                            const outward = side.alongX ? oy - ty : ox - tx;
                            const inset = TILE_SIZE / 2 - 8;
                            const x = (tx + 0.5) * TILE_SIZE + (side.alongX ? 0 : outward * inset);
                            const z = (ty + 0.5) * TILE_SIZE + (side.alongX ? outward * inset : 0);
                            const spectacleLabel = room.spectacle ? String(room.spectacle).toUpperCase() : '';
                            spawnThreshold(x, floorElevation(Math.floor(tx), Math.floor(ty)), z, side.alongX,
                                outward, room.epic === 'grandhall' ? 'GRAND HALL' : (spectacleLabel || roomSigns[room.type]),
                                (last - first + 1) * TILE_SIZE);
                        }
                    });
                });
            }

            // Corridor arches: where an open non-room tile runs straight with
            // walls on both sides, frame it with posts + lintel every few tiles.
            if (!isLow) {
                try {
                    const grid = dungeon.grid;
                    const size = dungeon.gridSize;
                    const inRoom = (x, y) => {
                        for (const r of dungeon.rooms) {
                            if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return true;
                        }
                        return false;
                    };
                    const isOpen = (x, y) => x >= 0 && y >= 0 && x < size && y < size &&
                        grid[x][y] !== 1 && (!isSandSolid || grid[x][y] !== 6);
                    const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
                    const junctionRing = new THREE.RingGeometry(8, 9.4, 24);
                    const arrowShape = new THREE.Shape();
                    arrowShape.moveTo(-3, -13);
                    arrowShape.lineTo(0, -19);
                    arrowShape.lineTo(3, -13);
                    arrowShape.lineTo(0, -15);
                    arrowShape.closePath();
                    const junctionArrow = new THREE.ShapeGeometry(arrowShape);
                    const junctionMaterial = new THREE.MeshBasicMaterial({ color: palette.accent, side: THREE.DoubleSide });
                    const markedJunctions = [];
                    let archBudget = 14;
                    for (let y = 2; y < size - 2; y += 1) {
                        for (let x = 2; x < size - 2; x += 1) {
                            if (!isOpen(x, y) || inRoom(x, y)) continue;
                            if (grid[x][y] === 0 && markedJunctions.length < 14 &&
                                !markedJunctions.some(mark => Math.abs(mark.x - x) + Math.abs(mark.y - y) < 4)) {
                                const branches = directions.filter(([dx, dy]) =>
                                    isOpen(x + dx, y + dy) && isOpen(x + dx * 2, y + dy * 2));
                                if (branches.length >= 3) {
                                    const marker = new THREE.Group();
                                    marker.position.set(x * TILE_SIZE + 24, 0.85, y * TILE_SIZE + 24);
                                    marker.rotation.x = -Math.PI / 2;
                                    marker.add(new THREE.Mesh(junctionRing, junctionMaterial));
                                    for (const [dx, dy] of branches) {
                                        const arrow = new THREE.Mesh(junctionArrow, junctionMaterial);
                                        arrow.rotation.z = Math.atan2(dx, dy);
                                        marker.add(arrow);
                                    }
                                    addMesh(marker);
                                    markedJunctions.push({ x, y });
                                }
                            }
                            if (archBudget <= 0 || (x + y) % 5 !== 0) continue;
                            const wallsNS = !isOpen(x, y - 1) && !isOpen(x, y + 1) && isOpen(x - 1, y) && isOpen(x + 1, y);
                            const wallsEW = !isOpen(x - 1, y) && !isOpen(x + 1, y) && isOpen(x, y - 1) && isOpen(x, y + 1);
                            if (wallsNS && !wallsEW) {
                                spawnArch(x * TILE_SIZE + 24, y * TILE_SIZE + 24, true);
                                archBudget--;
                            } else if (wallsEW && !wallsNS) {
                                spawnArch(x * TILE_SIZE + 24, y * TILE_SIZE + 24, false);
                                archBudget--;
                            }
                        }
                    }
                    if (!markedJunctions.length) {
                        junctionRing.dispose();
                        junctionArrow.dispose();
                        junctionMaterial.dispose();
                    }
                } catch (_) { /* arches are garnish */ }
            }

            // ---- Varied wall dressing: buttresses, trim, sconces, base wear ----
            // Additive garnish hugging exposed wall faces so the flat instanced
            // walls read as built architecture. Never touches collision, tiles,
            // or gameplay. Follows the isLow pattern (reduced counts, no new
            // lights, no frames on low; potato already returned early).
            try {
                const wgrid = dungeon.grid;
                const wsize = dungeon.gridSize;
                if (wgrid && wsize) {
                    const wIsOpen = (x, y) => x >= 0 && y >= 0 && x < wsize && y < wsize && wgrid[x][y] !== 1;
                    const wIsWall = (x, y) => x >= 0 && y >= 0 && x < wsize && y < wsize && wgrid[x][y] === 1;
                    const wInRoom = (x, y) => {
                        for (const r of dungeon.rooms) {
                            if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return true;
                        }
                        return false;
                    };
                    // Themed accent for trim studs + pilaster collars.
                    const accentMat = theme === 'dwarven_vault' ? goldMat
                        : theme === 'citadel_darkness' ? violetRuneMat
                        : theme === 'toxic_catacombs' ? glowcapMat
                        : theme === 'elven_grove' ? plantBulbMat
                        : theme === 'metallic_ship' ? pipeMat
                        : theme === 'orc_wastes' ? bloodMat
                        : bronzeMat;
                    const sconceGlowMat = theme === 'citadel_darkness' ? violetRuneMat
                        : theme === 'toxic_catacombs' ? glowcapMat
                        : theme === 'elven_grove' ? plantBulbMat
                        : emberMat;
                    const sconceLightColor = theme === 'citadel_darkness' ? 0x8b5cf6
                        : theme === 'toxic_catacombs' ? 0x9dff57
                        : theme === 'elven_grove' ? 0xd9f99d
                        : theme === 'metallic_ship' ? 0xbcd7ff
                        : theme === 'orc_wastes' ? 0xff5a2b
                        : theme === 'dwarven_vault' ? 0xffb84d
                        : theme === 'stone_crypt' ? 0xffa050 : 0xff9922;

                    const pilasterGeo = new THREE.BoxGeometry(7, 62, 5);
                    const pilasterCapGeo = new THREE.BoxGeometry(10, 4, 7);
                    const trimGeo = new THREE.BoxGeometry(44, 3, 1.6);
                    const trimStudGeo = new THREE.BoxGeometry(3, 5, 2.2);
                    const wallCrackGeo = new THREE.PlaneGeometry(10, 7);
                    const wallCrackMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0f, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
                    const sconceArmGeo = new THREE.CylinderGeometry(0.9, 0.9, 7, 6);
                    const sconceCupGeo = new THREE.CylinderGeometry(2.6, 1.4, 2.4, 8);
                    const sconcePlateGeo = new THREE.BoxGeometry(6, 9, 1.2);
                    const sconceDiscGeo = new THREE.CircleGeometry(2.0, 10);
                    const jambGeo = new THREE.BoxGeometry(5, 56, 5);
                    const frameLintelGeo = new THREE.BoxGeometry(46, 5, 6);
                    const hasFlame = window.GraveGainProceduralTextures && window.GraveGainProceduralTextures.createTorchFlameSprite;

                    // Exposed faces: wall tile + open-neighbour direction.
                    const faces = [];
                    const junctions = [];
                    for (let wy = 1; wy < wsize - 1; wy++) {
                        for (let wx = 1; wx < wsize - 1; wx++) {
                            if (!wIsWall(wx, wy)) continue;
                            const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => wIsOpen(wx + dx, wy + dy));
                            if (!open.length) continue;
                            open.forEach(([dx, dy]) => faces.push({ wx, wy, dx, dy }));
                            if (open.length >= 2) junctions.push({ wx, wy, open });
                        }
                    }

                    // Reservoir-style spread: acceptance odds track remaining
                    // budget over remaining candidates so garnish spreads evenly.
                    let trimBudget = isLow ? 14 : 32;
                    let sconceBudget = isLow ? 8 : 22;
                    let rubbleBudget = isLow ? 10 : 24;
                    let remaining = faces.length;
                    faces.forEach((f) => {
                        const r = Math.random() * remaining;
                        remaining--;
                        const wcx = f.wx * TILE_SIZE + 24;
                        const wcz = f.wy * TILE_SIZE + 24;
                        const alongX = f.dy !== 0; // face spans X when opening is N/S
                        const rotY = alongX ? 0 : Math.PI / 2;
                        if (r < trimBudget) {
                            // Horizontal trim band + themed stud.
                            trimBudget--;
                            const trim = new THREE.Mesh(trimGeo, darkStoneMat);
                            trim.rotation.y = rotY;
                            trim.position.set(wcx + f.dx * 24.8, 44, wcz + f.dy * 24.8);
                            addMesh(trim);
                            if (!isLow) {
                                const stud = new THREE.Mesh(trimStudGeo, accentMat);
                                stud.rotation.y = rotY;
                                stud.position.set(wcx + f.dx * 25.2, 44, wcz + f.dy * 25.2);
                                addMesh(stud);
                            }
                        } else if (r < trimBudget + sconceBudget) {
                            // Wall sconce, 3 variants by hash.
                            sconceBudget--;
                            const sx = wcx + f.dx * 27.5;
                            const sz = wcz + f.dy * 27.5;
                            const variant = Math.abs(f.wx * 5 + f.wy * 11 + f.dx + f.dy * 2) % 3;
                            if (variant === 1) {
                                // Rune-etched glow plate: flat, no flame.
                                const plate = new THREE.Mesh(sconcePlateGeo, sconceGlowMat);
                                plate.rotation.y = rotY;
                                plate.position.set(wcx + f.dx * 24.9, 40, wcz + f.dy * 24.9);
                                addMesh(plate);
                            } else if (variant === 2) {
                                // Brazier cup with ember glow disc (cheap, no sprite).
                                const cup = new THREE.Mesh(sconceCupGeo, accentMat);
                                cup.position.set(sx, 38, sz);
                                addMesh(cup);
                                const disc = new THREE.Mesh(sconceDiscGeo, sconceGlowMat);
                                disc.rotation.x = -Math.PI / 2;
                                disc.position.set(sx, 39.4, sz);
                                addMesh(disc);
                            } else {
                                // Iron bracket + cup + flame (light only off-low).
                                const arm = new THREE.Mesh(sconceArmGeo, darkStoneMat);
                                if (alongX) arm.rotation.x = Math.PI / 2;
                                else arm.rotation.z = Math.PI / 2;
                                arm.position.set(wcx + f.dx * 26.5, 38, wcz + f.dy * 26.5);
                                addMesh(arm);
                                const cup = new THREE.Mesh(sconceCupGeo, bronzeMat);
                                cup.position.set(sx, 38, sz);
                                addMesh(cup);
                                if (hasFlame) {
                                    const flame = createFloorFlame();
                                    flame.position.set(sx, 42.5, sz);
                                    flame.scale.set(5, 5, 1);
                                    addMesh(flame);
                                    animFlicker(flame, 5, false);
                                }
                                addPointLight(sconceLightColor, theme === 'stone_crypt' ? 1.85 : 1.45, 140, sx, 40, sz);
                            }
                        } else if (r < trimBudget + sconceBudget + rubbleBudget) {
                            // Crack plane on the face + rubble chunk at the base.
                            rubbleBudget--;
                            const crack = new THREE.Mesh(wallCrackGeo, wallCrackMat);
                            crack.rotation.y = alongX ? (f.dy > 0 ? 0 : Math.PI) : (f.dx > 0 ? Math.PI / 2 : -Math.PI / 2);
                            crack.position.set(wcx + f.dx * 24.7, 13 + Math.random() * 15, wcz + f.dy * 24.7);
                            addMesh(crack);
                            if (!isLow || Math.random() < 0.5) {
                                const chunk = new THREE.Mesh(rubbleGeo, Math.random() < 0.5 ? mossMat : darkStoneMat);
                                chunk.position.set(wcx + f.dx * (30 + Math.random() * 6), 2.2, wcz + f.dy * (30 + Math.random() * 6));
                                chunk.scale.set(0.9 + Math.random() * 0.5, 0.55, 0.8);
                                chunk.rotation.y = Math.random() * 3;
                                addMesh(chunk);
                            }
                        }
                    });

                    // Buttress pilasters at wall junctions (corner heft).
                    let buttressBudget = isLow ? 8 : 20;
                    let jrem = junctions.length;
                    junctions.forEach((j) => {
                        const r = Math.random() * jrem;
                        jrem--;
                        if (r >= buttressBudget) return;
                        buttressBudget--;
                        const jdx = j.open[0][0];
                        const jdy = j.open[0][1];
                        const wcx = j.wx * TILE_SIZE + 24;
                        const wcz = j.wy * TILE_SIZE + 24;
                        const pil = new THREE.Mesh(pilasterGeo, stoneMat);
                        pil.rotation.y = jdy !== 0 ? 0 : Math.PI / 2;
                        pil.position.set(wcx + jdx * 25.5, 31, wcz + jdy * 25.5);
                        addMesh(pil);
                        const cap = new THREE.Mesh(pilasterCapGeo, darkStoneMat);
                        cap.rotation.y = pil.rotation.y;
                        cap.position.set(wcx + jdx * 25.5, 63, wcz + jdy * 25.5);
                        addMesh(cap);
                        if (!isLow) {
                            const collar = new THREE.Mesh(pilasterCapGeo, accentMat);
                            collar.rotation.y = pil.rotation.y;
                            collar.scale.set(0.85, 0.5, 0.85);
                            collar.position.set(wcx + jdx * 25.5, 59.5, wcz + jdy * 25.5);
                            addMesh(collar);
                        }
                    });

                    // Light architrave frames over straight corridor runs
                    // (distinct from the grand spawnArch pieces; skipped on low).
                    if (!isLow) {
                        let frameBudget = 6;
                        for (let y = 2; y < wsize - 2 && frameBudget > 0; y++) {
                            for (let x = 2; x < wsize - 2 && frameBudget > 0; x++) {
                                if (!wIsOpen(x, y) || wInRoom(x, y)) continue;
                                if ((x * 3 + y * 7) % 9 !== 0) continue;
                                const runNS = wIsOpen(x, y - 1) && wIsOpen(x, y + 1) && !wIsOpen(x - 1, y) && !wIsOpen(x + 1, y);
                                const runEW = wIsOpen(x - 1, y) && wIsOpen(x + 1, y) && !wIsOpen(x, y - 1) && !wIsOpen(x, y + 1);
                                if (!runNS && !runEW) continue;
                                frameBudget--;
                                const cx = x * TILE_SIZE + 24;
                                const cz = y * TILE_SIZE + 24;
                                const j1 = new THREE.Mesh(jambGeo, stoneMat);
                                const j2 = new THREE.Mesh(jambGeo, stoneMat);
                                const lintel = new THREE.Mesh(frameLintelGeo, darkStoneMat);
                                if (runNS) {
                                    j1.position.set(cx - 20, 28, cz);
                                    j2.position.set(cx + 20, 28, cz);
                                } else {
                                    j1.position.set(cx, 28, cz - 20);
                                    j2.position.set(cx, 28, cz + 20);
                                    lintel.rotation.y = Math.PI / 2;
                                }
                                lintel.position.set(cx, 58, cz);
                                addMesh(j1);
                                addMesh(j2);
                                addMesh(lintel);
                            }
                        }
                    }
                }
            } catch (_) { /* wall dressing is garnish */ }

            // Vault colonnades, rose windows, clerestory glass, and lantern shafts
            // described by GraveGainDungeonSpectacle.impress.
            try {
                if (window.GraveGainDungeonSpectacle && typeof window.GraveGainDungeonSpectacle.dress === 'function') {
                    window.GraveGainDungeonSpectacle.dress({
                        scene: scene,
                        dungeon: dungeon,
                        mapMeshes: mapMeshes,
                        palette: palette,
                        isLow: isLow,
                        addMesh: addMesh,
                        addPointLight: addPointLight,
                        animPulse: animPulse,
                        floorElevation: floorElevation
                    });
                }
            } catch (_) { /* spectacle dressing is garnish */ }

            // Theme weather: a second particle layer that falls, rises, or
            // drifts depending on the dungeon family.
            if (!isLow && window.THREE) {
                try {
                    const weather = {
                        metallic_ship: { color: 0x7dd3fc, vy: -14, drift: 2, size: 1.1, count: 70, op: 0.5 },
                        elven_grove: { color: 0xbef264, vy: 3, drift: 6, size: 1.2, count: 80, op: 0.55 },
                        dwarven_vault: { color: 0xf59e0b, vy: 6, drift: 2, size: 1.3, count: 60, op: 0.5 },
                        orc_wastes: { color: 0xef4444, vy: 7, drift: 5, size: 1.4, count: 80, op: 0.5 },
                        toxic_catacombs: { color: 0xa3e635, vy: -4, drift: 7, size: 1.3, count: 80, op: 0.5 },
                        stone_crypt: { color: 0xe2e8f0, vy: -9, drift: 3, size: 1.0, count: 90, op: 0.45 },
                        citadel_darkness: { color: 0xa78bfa, vy: 4, drift: 4, size: 1.3, count: 80, op: 0.55 }
                    }[theme] || { color: 0xd6cba8, vy: -6, drift: 3, size: 1.0, count: 60, op: 0.4 };
                    const wGeo = new THREE.BufferGeometry();
                    const wPos = new Float32Array(weather.count * 3);
                    const wBase = new Float32Array(weather.count);
                    for (let i = 0; i < weather.count; i++) {
                        const point = sampleFloorPoint();
                        wPos[i * 3] = point.x - mapCenter;
                        wBase[i] = point.y;
                        wPos[i * 3 + 1] = point.y + Math.random() * 64;
                        wPos[i * 3 + 2] = point.z - mapCenter;
                    }
                    wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
                    const wMat = new THREE.PointsMaterial({
                        color: weather.color, size: weather.size, transparent: true,
                        opacity: weather.op, depthWrite: false
                    });
                    const weatherPts = new THREE.Points(wGeo, wMat);
                    weatherPts.position.set(mapCenter, 0, mapCenter);
                    weatherPts.userData.lifted = true; // particle Y values already include each tile's terrace height
                    weatherPts.frustumCulled = false;
                    addMesh(weatherPts);
                    LevelDecor._anim.weather = { pts: weatherPts, vy: weather.vy, drift: weather.drift, count: weather.count, bases: wBase, seed: Math.random() * 10 };
                } catch (_) { /* weather is garnish */ }
            }

            // Floor detail: instanced cracks everywhere + per-room theme spots.
            if (!isLow && window.THREE) {
                try {
                    const crackGeo = new THREE.PlaneGeometry(9, 1.6);
                    const crackMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0f, transparent: true, opacity: 0.55, depthWrite: false });
                    const spots = [];
                    dungeon.rooms.forEach((room) => {
                        const n = 1 + Math.floor(Math.random() * 2);
                        for (let i = 0; i < n; i++) {
                            const x = room.x + Math.floor(Math.random() * room.w);
                            const y = room.y + Math.floor(Math.random() * room.h);
                            if (dungeon.grid[x]?.[y] !== 0) continue;
                            spots.push({
                                x: (x + 0.25 + Math.random() * 0.5) * TILE_SIZE,
                                z: (y + 0.25 + Math.random() * 0.5) * TILE_SIZE,
                                r: Math.random() * Math.PI,
                                s: 0.7 + Math.random() * 0.9,
                                h: floorElevation(x, y)
                            });
                        }
                    });
                    if (spots.length) {
                        const crackInst = new THREE.InstancedMesh(crackGeo, crackMat, spots.length);
                        crackInst.frustumCulled = false;
                        const cd = new THREE.Object3D();
                        spots.forEach((sp, i) => {
                            cd.position.set(sp.x, sp.h + 0.45, sp.z);
                            cd.rotation.set(-Math.PI / 2, 0, sp.r);
                            cd.scale.set(sp.s, sp.s, 1);
                            cd.updateMatrix();
                            crackInst.setMatrixAt(i, cd.matrix);
                        });
                        crackInst.instanceMatrix.needsUpdate = true;
                        addMesh(crackInst);
                    }
                    // Theme floor spots: moss, blood, frost, scrap, slime, ash.
                    const spotColors = {
                        elven_grove: 0x3f6212, orc_wastes: 0x7f1d1d, stone_crypt: 0x94a3b8,
                        metallic_ship: 0x334155, toxic_catacombs: 0x365314,
                        dwarven_vault: 0x57534e, citadel_darkness: 0x2e1065
                    };
                    const spotGeo = new THREE.CircleGeometry(7, 12);
                    const spotMatCache = {};
                    dungeon.rooms.forEach((room) => {
                        const rTheme = room.biome || theme;
                        const spotColor = spotColors[rTheme];
                        if (spotColor === undefined || Math.random() < 0.45) return;
                        if (!spotMatCache[rTheme]) {
                            spotMatCache[rTheme] = new THREE.MeshBasicMaterial({ color: spotColor, transparent: true, opacity: 0.35, depthWrite: false });
                        }
                        const x = room.x + 1 + Math.floor(Math.random() * Math.max(1, room.w - 2));
                        const y = room.y + 1 + Math.floor(Math.random() * Math.max(1, room.h - 2));
                        if (dungeon.grid[x]?.[y] !== 0) return;
                        const sp = new THREE.Mesh(spotGeo, spotMatCache[rTheme]);
                        sp.rotation.x = -Math.PI / 2;
                        sp.position.set(
                            (x + 0.5) * TILE_SIZE,
                            floorElevation(x, y) + 0.4,
                            (y + 0.5) * TILE_SIZE
                        );
                        sp.userData.lifted = true;
                        const ss = 0.7 + Math.random() * 0.8;
                        sp.scale.set(ss, ss, 1);
                        addMesh(sp);
                    });
                } catch (_) { /* floor detail is garnish */ }
            }

            // Ambient dust motes drifting through torchlight, one lightweight
            // points cloud for the whole floor (skipped on low presets).
            if (!isLow && window.THREE) {
                try {
                    const moteCount = 90;
                    const moteGeo = new THREE.BufferGeometry();
                    const pos = new Float32Array(moteCount * 3);
                    for (let i = 0; i < moteCount; i++) {
                        const point = sampleFloorPoint();
                        pos[i * 3] = point.x - mapCenter;
                        pos[i * 3 + 1] = point.y + 4 + Math.random() * 60;
                        pos[i * 3 + 2] = point.z - mapCenter;
                    }
                    moteGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
                    const moteMat = new THREE.PointsMaterial({
                        color: 0xd6cba8, size: 0.9, transparent: true,
                        opacity: 0.35, depthWrite: false
                    });
                    const motes = new THREE.Points(moteGeo, moteMat);
                    motes.position.set(mapCenter, 0, mapCenter);
                    motes.userData.lifted = true; // particle Y values already include each tile's terrace height
                    motes.frustumCulled = false;
                    addMesh(motes);
                    LevelDecor._anim.motes = motes;
                } catch (_) { /* motes are garnish */ }
            }
        }
    };

    LevelDecor.tick = function (dt, exitLocked = false, roomProps = []) {
        LevelDecor._animT = (LevelDecor._animT || 0) + dt;
        const t = LevelDecor._animT;
        LevelDecor._exitPortal?.userData.animate?.(t, exitLocked ? 'locked' : 'active_surge');
        roomProps.forEach(({ model, animation }, index) => {
            model.userData.animate(t + index * 1.37, animation);
        });
        const A = LevelDecor._anim;
        if (!A) return;
        let i, e;
        for (i = 0; i < A.sway.length; i++) {
            e = A.sway[i];
            if (!e.obj) continue;
            if (e.bobY && e.obj.userData.baseY !== undefined) {
                e.obj.position.y = e.obj.userData.baseY + Math.sin(t * e.speed + e.phase) * e.amp;
            } else {
                e.obj.rotation.z = (e.obj.userData.baseRotZ || 0) + Math.sin(t * e.speed + e.phase) * e.amp;
            }
        }
        for (i = 0; i < A.pulse.length; i++) {
            e = A.pulse[i];
            if (e.mat) e.mat.emissiveIntensity = Math.max(0.05, e.base + Math.sin(t * e.speed + e.phase) * e.amp);
        }
        for (i = 0; i < A.spin.length; i++) {
            e = A.spin[i];
            if (e.obj) {
                e.obj.rotation.y += e.speed * dt;
                if (e.obj.userData.baseY !== undefined) {
                    e.obj.position.y = e.obj.userData.baseY + Math.sin(t * 0.8 + e.obj.position.x) * 1.6;
                }
            }
        }
        for (i = 0; i < A.flicker.length; i++) {
            e = A.flicker[i];
            if (!e.o) continue;
            const n = Math.sin(t * 11 + e.seed) * 0.5 + Math.sin(t * 23 + e.seed * 2) * 0.3 + Math.sin(t * 5 + e.seed) * 0.2;
            if (e.isLight) {
                e.o.intensity = Math.max(0.2, e.base * (1 + n * 0.35));
            } else if (e.colorPulse && e.o.color) {
                const k = 0.75 + n * 0.25;
                e.o.color.setRGB(0.94 * k + 0.06, 0.13 * k, 0.13 * k);
            } else if (e.o.scale) {
                const s = Math.max(0.3, e.base * (1 + n * 0.25));
                e.o.scale.set(s, s, 1);
            }
        }
        if (A.motes && A.motes.rotation) {
            A.motes.rotation.y += dt * 0.008;
        }
        if (A.weather && A.weather.pts) {
            const w = A.weather;
            const pos = w.pts.geometry.attributes.position;
            if (pos) {
                const arr = pos.array;
                for (let i = 0; i < w.count; i++) {
                    let y = arr[i * 3 + 1] + w.vy * dt;
                    const base = w.bases ? w.bases[i] : 0;
                    if (y > base + 66) y = base;
                    if (y < base) y = base + 66;
                    arr[i * 3 + 1] = y;
                    arr[i * 3] += Math.sin(t * 0.7 + w.seed + i) * w.drift * dt;
                }
                pos.needsUpdate = true;
            }
        }
    };

    window.LevelDecor = LevelDecor;
})();
