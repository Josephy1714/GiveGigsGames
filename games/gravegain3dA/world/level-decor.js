(function () {
    'use strict';

    /**
     * LevelDecor: Adds ruined-temple architectural depth, bioluminescent flora,
     * carved totems, floor sigils, and atmospheric accent lighting to
     * GraveGain 3DA dungeons.
     */
    const LevelDecor = {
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
                color: 0x3b4958,
                roughness: 0.88,
                metalness: 0.08
            });
            const darkStoneMat = new THREE.MeshStandardMaterial({
                color: 0x25303b,
                roughness: 0.92,
                metalness: 0.05
            });
            const mossMat = new THREE.MeshStandardMaterial({
                color: 0x5c752b,
                roughness: 0.94
            });
            const blossomMat = new THREE.MeshStandardMaterial({
                color: 0xc084fc,
                emissive: 0x6b21a8,
                emissiveIntensity: 0.35,
                roughness: 0.7
            });
            const bronzeMat = new THREE.MeshStandardMaterial({
                color: 0x92400e,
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
                color: 0x2dd4bf,
                emissive: 0x14b8a6,
                emissiveIntensity: 1.1,
                roughness: 0.3
            });
            const amberRuneMat = new THREE.MeshStandardMaterial({
                color: 0xfbbf24,
                emissive: 0xd97706,
                emissiveIntensity: 1.0,
                roughness: 0.35
            });
            const plantBulbMat = new THREE.MeshStandardMaterial({
                color: 0xa3e635,
                emissive: 0x65a30d,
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

            function addPointLight(color, intensity, distance, x, y, z) {
                if (remainingLights <= 0 || isLow) return null;
                remainingLights--;
                const light = new THREE.PointLight(color, intensity, distance, 1.5);
                light.position.set(x, y, z);
                scene.add(light);
                mapMeshes.push(light);
                return light;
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

            function spawnHangingVines(x, z) {
                const group = new THREE.Group();
                group.position.set(x, 0, z);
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
                    const flame = window.GraveGainProceduralTextures.createTorchFlameSprite();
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
                            const flame = window.GraveGainProceduralTextures.createTorchFlameSprite();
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
                    const flame = window.GraveGainProceduralTextures.createTorchFlameSprite();
                    flame.position.y = 81.5;
                    flame.scale.set(6, 6, 1);
                    group.add(flame);
                    animFlicker(flame, 6, false);
                }
                addMesh(group);
            }

            function spawnChandelier(x, z) {
                const group = new THREE.Group();
                group.position.set(x, 0, z);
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
                        const flame = window.GraveGainProceduralTextures.createTorchFlameSprite();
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

            function spawnHangingChains(x, z) {
                const group = new THREE.Group();
                group.position.set(x, 0, z);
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

            // Decorate each room based on its type and size
            dungeon.rooms.forEach((room) => {
                const cx = room.cx * TILE_SIZE + 24;
                const cz = room.cy * TILE_SIZE + 24;
                const minX = room.x * TILE_SIZE + 22;
                const maxX = (room.x + room.w) * TILE_SIZE - 22;
                const minZ = room.y * TILE_SIZE + 22;
                const maxZ = (room.y + room.h) * TILE_SIZE - 22;

                // Corner pillars in larger rooms (w >= 6 && h >= 6)
                if (room.w >= 6 && room.h >= 6 && !isLow) {
                    const corners = [
                        [minX, minZ],
                        [maxX, minZ],
                        [minX, maxZ],
                        [maxX, maxZ]
                    ];
                    corners.forEach(([px, pz]) => {
                        const p = new THREE.Mesh(pillarGeo, darkStoneMat);
                        p.position.set(px, 28, pz);
                        addMesh(p);

                        const cap = new THREE.Mesh(capGeo, stoneMat);
                        cap.position.set(px, 57, pz);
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

                // Room-type focal pieces
                if (room.type === 'spawn') {
                    spawnFloorSigil(cx, cz, true);
                } else if (room.type === 'boss') {
                    spawnFloorSigil(cx, cz, true);
                    spawnBackwallStatue(cx, minZ + 8);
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
                    spawnChandelier(cx, cz);
                    spawnHangingChains(minX + 20, minZ + 20);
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
                    const beamY = 66;
                    for (let bx = room.x + 2; bx < room.x + room.w - 1; bx += 3) {
                        const beam = new THREE.Mesh(new THREE.BoxGeometry(5, 6, room.h * TILE_SIZE - 8), darkStoneMat);
                        beam.position.set(bx * TILE_SIZE + 24, beamY, (room.y + room.h / 2) * TILE_SIZE);
                        addMesh(beam);
                        const strap = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2, 4), bronzeMat);
                        strap.position.set(bx * TILE_SIZE + 24, beamY - 3.4, (room.y + room.h / 2) * TILE_SIZE);
                        addMesh(strap);
                    }
                }

                // Per-theme identity dressing (uses room center + corners).
                if (theme === 'elven_grove') {
                    spawnHangingVines(cx, cz);
                    if (room.w >= 6) spawnChargePlant(maxX - 14, maxZ - 14, 1.15);
                } else if (theme === 'dwarven_vault') {
                    spawnGoldBrazier(minX + 12, minZ + 12);
                    if (room.w >= 6 && room.h >= 6) spawnGoldBrazier(maxX - 12, maxZ - 12);
                } else if (theme === 'orc_wastes') {
                    spawnBonePile(cx, cz);
                } else if (theme === 'toxic_catacombs') {
                    spawnSlimePool(cx, cz);
                    if (room.w >= 6) spawnSlimePool(minX + 16, minZ + 16);
                } else if (theme === 'stone_crypt') {
                    if (room.type === 'graveyard' || room.w >= 7) spawnCoffinRow(cx, cz);
                } else if (theme === 'metallic_ship') {
                    spawnVentStack(maxX - 12, minZ + 12);
                } else if (theme === 'citadel_darkness') {
                    spawnVoidCluster(cx, cz);
                }
            });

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
                    const isOpen = (x, y) => x >= 0 && y >= 0 && x < size && y < size && grid[x][y] !== 1;
                    let archBudget = 14;
                    for (let y = 2; y < size - 2 && archBudget > 0; y += 1) {
                        for (let x = 2; x < size - 2 && archBudget > 0; x += 1) {
                            if (!isOpen(x, y) || inRoom(x, y)) continue;
                            if ((x + y) % 5 !== 0) continue;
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
                        : theme === 'dwarven_vault' ? 0xffb84d : 0xff9922;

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
                    let sconceBudget = isLow ? 6 : 16;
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
                                    const flame = window.GraveGainProceduralTextures.createTorchFlameSprite();
                                    flame.position.set(sx, 42.5, sz);
                                    flame.scale.set(5, 5, 1);
                                    addMesh(flame);
                                    animFlicker(flame, 5, false);
                                }
                                addPointLight(sconceLightColor, 1.2, 110, sx, 40, sz);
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
                    for (let i = 0; i < weather.count; i++) {
                        wPos[i * 3] = (Math.random() - 0.5) * 900;
                        wPos[i * 3 + 1] = Math.random() * 64;
                        wPos[i * 3 + 2] = (Math.random() - 0.5) * 900;
                    }
                    wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
                    const wMat = new THREE.PointsMaterial({
                        color: weather.color, size: weather.size, transparent: true,
                        opacity: weather.op, depthWrite: false
                    });
                    const weatherPts = new THREE.Points(wGeo, wMat);
                    weatherPts.frustumCulled = false;
                    addMesh(weatherPts);
                    LevelDecor._anim.weather = { pts: weatherPts, vy: weather.vy, drift: weather.drift, count: weather.count, seed: Math.random() * 10 };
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
                            spots.push({
                                x: (room.x + Math.random() * room.w) * TILE_SIZE,
                                z: (room.y + Math.random() * room.h) * TILE_SIZE,
                                r: Math.random() * Math.PI,
                                s: 0.7 + Math.random() * 0.9,
                                h: (room.level || 0) * 24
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
                    const spotColor = spotColors[theme];
                    if (spotColor !== undefined) {
                        const spotGeo = new THREE.CircleGeometry(7, 12);
                        const spotMat = new THREE.MeshBasicMaterial({ color: spotColor, transparent: true, opacity: 0.35, depthWrite: false });
                        dungeon.rooms.forEach((room) => {
                            if (Math.random() < 0.45) return;
                            const sp = new THREE.Mesh(spotGeo, spotMat);
                            sp.rotation.x = -Math.PI / 2;
                            sp.position.set(
                                (room.x + 1 + Math.random() * Math.max(1, room.w - 2)) * TILE_SIZE,
                                (room.level || 0) * 24 + 0.4,
                                (room.y + 1 + Math.random() * Math.max(1, room.h - 2)) * TILE_SIZE
                            );
                            const ss = 0.7 + Math.random() * 0.8;
                            sp.scale.set(ss, ss, 1);
                            addMesh(sp);
                        });
                    }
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
                        pos[i * 3] = (Math.random() - 0.5) * 900;
                        pos[i * 3 + 1] = 4 + Math.random() * 60;
                        pos[i * 3 + 2] = (Math.random() - 0.5) * 900;
                    }
                    moteGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
                    const moteMat = new THREE.PointsMaterial({
                        color: 0xd6cba8, size: 0.9, transparent: true,
                        opacity: 0.35, depthWrite: false
                    });
                    const motes = new THREE.Points(moteGeo, moteMat);
                    motes.frustumCulled = false;
                    addMesh(motes);
                    LevelDecor._anim.motes = motes;
                } catch (_) { /* motes are garnish */ }
            }
        }
    };

    LevelDecor.tick = function (dt) {
        const A = LevelDecor._anim;
        if (!A) return;
        LevelDecor._animT = (LevelDecor._animT || 0) + dt;
        const t = LevelDecor._animT;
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
                    if (y > 66) y = 0;
                    if (y < 0) y = 66;
                    arr[i * 3 + 1] = y;
                    arr[i * 3] += Math.sin(t * 0.7 + w.seed + i) * w.drift * dt;
                }
                pos.needsUpdate = true;
            }
        }
    };

    window.LevelDecor = LevelDecor;
})();
