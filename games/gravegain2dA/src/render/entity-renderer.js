/* GraveGain2DA Native Babylon.js Entity Renderer
 * Combines 2dA twin-stick visuals (split upper/lower player rig, bodyYaw/aimYaw,
 * laser sight, aim ground ring, dash afterimage ghosts, 5 projectile thin-instance pools,
 * move/tether markers, race/class appearance) WITH all 2dC tactical visuals
 * (ambushHidden, enemy shields & boss weak-points, phase shield aura, enemy telegraph
 * ground rings, priority/auto-target highlights, and all 2dC loot/conduit/shrine/cache rigs).
 */
(function (root) {
    'use strict';
    var renderNs = (root.GraveGainRender = root.GraveGainRender || {});

    function hexColor3(B, h) {
        return new B.Color3(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255);
    }

    function createThinPool(B, mesh, maxCount, withColor) {
        var mats = new Float32Array(maxCount * 16);
        var cols = withColor ? new Float32Array(maxCount * 4) : null;
        if (cols) {
            for (var i = 0; i < maxCount; i++) {
                cols[i * 4] = 1; cols[i * 4 + 1] = 1; cols[i * 4 + 2] = 1; cols[i * 4 + 3] = 1;
            }
        }
        mesh.alwaysSelectAsActiveMesh = true;
        mesh.thinInstanceSetBuffer('matrix', mats, 16, false);
        if (cols) mesh.thinInstanceSetBuffer('color', cols, 4, false);
        mesh.thinInstanceCount = 0;
        mesh.isVisible = false;
        return { mesh: mesh, mats: mats, cols: cols, maxCount: maxCount };
    }

    function writeMatrix(buf, idx, px, py, pz, rx, ry, rz, sx, sy, sz, B) {
        var q = B.Quaternion.RotationYawPitchRoll(ry || 0, rx || 0, rz || 0);
        var m = B.Matrix.Compose(new B.Vector3(sx, sy, sz), q, new B.Vector3(px, py, pz));
        m.copyToArray(buf, idx * 16);
    }

    function writeColor(buf, idx, c3, alpha) {
        if (!buf) return;
        var off = idx * 4;
        buf[off] = c3.r; buf[off + 1] = c3.g; buf[off + 2] = c3.b;
        buf[off + 3] = alpha !== undefined ? alpha : 1;
    }

    function commitPool(pool, count) {
        pool.mesh.thinInstanceCount = count;
        pool.mesh.isVisible = count > 0;
        if (count > 0) {
            pool.mesh.thinInstanceBufferUpdated('matrix');
            if (pool.cols) pool.mesh.thinInstanceBufferUpdated('color');
        }
    }

    var EntityRenderer = {
        create: function (opts) {
            opts = opts || {};
            var B = root.BABYLON;
            var scene = opts.scene || null;

            if (!B || !scene) {
                return {
                    sync: function () {},
                    applyAppearance: function () {},
                    dispose: function () {}
                };
            }

            var entityRoot = new B.TransformNode('ggEntityRoot', scene);
            var matsToDispose = [];
            var meshesToDispose = [];
            function trackMat(m) { matsToDispose.push(m); return m; }
            function trackMesh(m) { meshesToDispose.push(m); return m; }

            // Player Split Rig (lowerYaw vs upper aimYaw)
            var playerRoot = new B.TransformNode('ggPlayerRoot', scene);
            playerRoot.parent = entityRoot;

            var playerLower = new B.TransformNode('ggPlayerLower', scene);
            playerLower.parent = playerRoot;

            var playerUpper = new B.TransformNode('ggPlayerUpper', scene);
            playerUpper.parent = playerRoot;

            var playerArmorMat = trackMat(new B.StandardMaterial('ggPArmor', scene));
            playerArmorMat.diffuseColor = hexColor3(B, 0x3b82f6);
            playerArmorMat.emissiveColor = hexColor3(B, 0x0f172a);

            var playerSecondaryMat = trackMat(new B.StandardMaterial('ggPTrim', scene));
            playerSecondaryMat.diffuseColor = hexColor3(B, 0xf59e0b);

            var skinMat = trackMat(new B.StandardMaterial('ggPSkin', scene));
            skinMat.diffuseColor = hexColor3(B, 0xe8be9e);

            var gunMat = trackMat(new B.StandardMaterial('ggPGun', scene));
            gunMat.diffuseColor = hexColor3(B, 0x94a3b8);
            gunMat.emissiveColor = hexColor3(B, 0x1e293b);

            var eyeMat = trackMat(new B.StandardMaterial('ggPEye', scene));
            eyeMat.disableLighting = true;
            eyeMat.emissiveColor = hexColor3(B, 0x38bdf8);

            var shadowMat = trackMat(new B.StandardMaterial('ggShadowRingMat', scene));
            shadowMat.disableLighting = true;
            shadowMat.diffuseColor = hexColor3(B, 0x000000);
            shadowMat.alpha = 0.35;

            var pShadow = trackMesh(B.MeshBuilder.CreateDisc('ggPShadow', { radius: 0.45, tessellation: 16 }, scene));
            pShadow.parent = playerRoot; pShadow.rotation.x = Math.PI / 2; pShadow.position.y = 0.03; pShadow.material = shadowMat;

            var pLegL = trackMesh(B.MeshBuilder.CreateBox('ggPLegL', { width: 0.19, height: 0.56, depth: 0.22 }, scene));
            pLegL.parent = playerLower; pLegL.position.set(-0.14, 0.28, 0); pLegL.material = playerSecondaryMat;

            var pLegR = trackMesh(B.MeshBuilder.CreateBox('ggPLegR', { width: 0.19, height: 0.56, depth: 0.22 }, scene));
            pLegR.parent = playerLower; pLegR.position.set(0.14, 0.28, 0); pLegR.material = playerSecondaryMat;

            var pTorso = trackMesh(B.MeshBuilder.CreateBox('ggPTorso', { width: 0.54, height: 0.72, depth: 0.34 }, scene));
            pTorso.parent = playerUpper; pTorso.position.set(0, 0.88, 0); pTorso.material = playerArmorMat;

            var pPauldronL = trackMesh(B.MeshBuilder.CreateBox('ggPPaulL', { width: 0.22, height: 0.22, depth: 0.32 }, scene));
            pPauldronL.parent = playerUpper; pPauldronL.position.set(-0.36, 1.15, 0); pPauldronL.material = playerSecondaryMat;

            var pPauldronR = trackMesh(B.MeshBuilder.CreateBox('ggPPaulR', { width: 0.22, height: 0.22, depth: 0.32 }, scene));
            pPauldronR.parent = playerUpper; pPauldronR.position.set(0.36, 1.15, 0); pPauldronR.material = playerSecondaryMat;

            var pHead = trackMesh(B.MeshBuilder.CreateSphere('ggPHead', { diameter: 0.4, segments: 10 }, scene));
            pHead.parent = playerUpper; pHead.position.set(0, 1.44, 0); pHead.material = skinMat;

            var pVisor = trackMesh(B.MeshBuilder.CreateBox('ggPVisor', { width: 0.3, height: 0.1, depth: 0.16 }, scene));
            pVisor.parent = playerUpper; pVisor.position.set(0, 1.47, 0.16); pVisor.material = eyeMat;

            var pGun = trackMesh(B.MeshBuilder.CreateBox('ggPGunMesh', { width: 0.16, height: 0.18, depth: 0.72 }, scene));
            pGun.parent = playerUpper; pGun.position.set(0.28, 0.94, 0.38); pGun.material = gunMat;

            // Optional Dwarf beard & Mage hat
            var pBeardMat = trackMat(new B.StandardMaterial('ggPBeardMat', scene));
            pBeardMat.diffuseColor = hexColor3(B, 0x92400e);
            var pBeard = trackMesh(B.MeshBuilder.CreateBox('ggPBeard', { width: 0.32, height: 0.28, depth: 0.2 }, scene));
            pBeard.parent = playerUpper; pBeard.position.set(0, 1.24, 0.15); pBeard.material = pBeardMat; pBeard.isVisible = false;

            var pHatMat = trackMat(new B.StandardMaterial('ggPHatMat', scene));
            pHatMat.diffuseColor = hexColor3(B, 0x6d28d9);
            var pHat = trackMesh(B.MeshBuilder.CreateCylinder('ggPHat', { diameterTop: 0.04, diameterBottom: 0.56, height: 0.55, tessellation: 10 }, scene));
            pHat.parent = playerUpper; pHat.position.set(0, 1.82, 0); pHat.material = pHatMat; pHat.isVisible = false;

            // Shield / StoneForm bubble
            var bubbleMat = trackMat(new B.StandardMaterial('ggPBubbleMat', scene));
            bubbleMat.disableLighting = true;
            bubbleMat.emissiveColor = hexColor3(B, 0x38bdf8);
            bubbleMat.alpha = 0.28;
            var pBubble = trackMesh(B.MeshBuilder.CreateSphere('ggPBubble', { diameter: 1.9, segments: 12 }, scene));
            pBubble.parent = playerRoot; pBubble.position.y = 0.9; pBubble.material = bubbleMat; pBubble.isVisible = false;

            // Overdrive aura ring
            var odMat = trackMat(new B.StandardMaterial('ggPODMat', scene));
            odMat.disableLighting = true;
            odMat.emissiveColor = hexColor3(B, 0xf59e0b);
            odMat.alpha = 0.85;
            var pOverdriveRing = trackMesh(B.MeshBuilder.CreateTorus('ggPODRing', { diameter: 1.5, thickness: 0.08, tessellation: 24 }, scene));
            pOverdriveRing.parent = playerRoot; pOverdriveRing.position.y = 0.1; pOverdriveRing.material = odMat; pOverdriveRing.isVisible = false;

            // Laser sight + Aim ground ring
            var laserPoints = [new B.Vector3(0, 1, 0), new B.Vector3(0, 1, 6)];
            var laserLine = trackMesh(B.MeshBuilder.CreateLines('ggLaserLine', { points: laserPoints, updatable: true }, scene));
            laserLine.parent = entityRoot;
            laserLine.color = hexColor3(B, 0x38bdf8);

            var aimRingMat = trackMat(new B.StandardMaterial('ggAimRingMat', scene));
            aimRingMat.disableLighting = true;
            aimRingMat.emissiveColor = hexColor3(B, 0x38bdf8);
            aimRingMat.alpha = 0.65;
            var aimGroundRing = trackMesh(B.MeshBuilder.CreateTorus('ggAimGroundRing', { diameter: 0.72, thickness: 0.06, tessellation: 18 }, scene));
            aimGroundRing.parent = entityRoot;
            aimGroundRing.material = aimRingMat;
            aimGroundRing.isVisible = false;

            // Click-move & tether markers
            var moveMarkerMat = trackMat(new B.StandardMaterial('ggMoveMat', scene));
            moveMarkerMat.disableLighting = true;
            moveMarkerMat.emissiveColor = hexColor3(B, 0x38bdf8);
            moveMarkerMat.alpha = 0.8;
            var moveMarker = trackMesh(B.MeshBuilder.CreateTorus('ggMoveMarker', { diameter: 0.85, thickness: 0.07, tessellation: 18 }, scene));
            moveMarker.parent = entityRoot; moveMarker.material = moveMarkerMat; moveMarker.isVisible = false;

            // Dash afterimage ghosts pool (16 instances)
            var ghostMat = trackMat(new B.StandardMaterial('ggDashGhostMat', scene));
            ghostMat.disableLighting = true;
            ghostMat.emissiveColor = hexColor3(B, 0x38bdf8);
            ghostMat.alpha = 0.36;
            var ghostBase = trackMesh(B.MeshBuilder.CreateBox('ggDashGhostBase', { width: 0.52, height: 1.35, depth: 0.34 }, scene));
            ghostBase.parent = entityRoot; ghostBase.material = ghostMat;
            var dashGhostPool = createThinPool(B, ghostBase, 16, false);

            // 5 Projectile Thin-Instanced Pools
            var projWhiteMat = trackMat(new B.StandardMaterial('ggProjMat', scene));
            projWhiteMat.disableLighting = true;
            projWhiteMat.emissiveColor = new B.Color3(1, 1, 1);

            var bulletBase = trackMesh(B.MeshBuilder.CreateBox('ggProjBullet', { width: 0.12, height: 0.12, depth: 0.48 }, scene));
            bulletBase.parent = entityRoot; bulletBase.material = projWhiteMat;
            var bulletPool = createThinPool(B, bulletBase, 180, true);

            var plasmaBase = trackMesh(B.MeshBuilder.CreateSphere('ggProjPlasma', { diameter: 0.34, segments: 8 }, scene));
            plasmaBase.parent = entityRoot; plasmaBase.material = projWhiteMat;
            var plasmaPool = createThinPool(B, plasmaBase, 140, true);

            var laserBase = trackMesh(B.MeshBuilder.CreateBox('ggProjLaser', { width: 0.08, height: 0.08, depth: 1.1 }, scene));
            laserBase.parent = entityRoot; laserBase.material = projWhiteMat;
            var laserPool = createThinPool(B, laserBase, 120, true);

            var enemyBoltBase = trackMesh(B.MeshBuilder.CreatePolyhedron('ggProjEnemy', { type: 1, size: 0.18 }, scene));
            enemyBoltBase.parent = entityRoot; enemyBoltBase.material = projWhiteMat;
            var enemyBoltPool = createThinPool(B, enemyBoltBase, 160, true);

            var sawBase = trackMesh(B.MeshBuilder.CreateCylinder('ggProjSaw', { diameter: 0.56, height: 0.06, tessellation: 10 }, scene));
            sawBase.parent = entityRoot; sawBase.material = projWhiteMat;
            var sawPool = createThinPool(B, sawBase, 64, true);

            var enemyRigs = Object.create(null);
            var telegraphRigs = Object.create(null);
            var lootMeshes = Object.create(null);
            var playerAnimTime = 0;

            function createEnemyRig(e) {
                var sc = e.isBoss ? 1.65 : (e.elite ? 1.25 : 1.0);
                var bodyHex = e.color || (e.isBoss ? 0xdc2626 : (e.elite ? 0xf59e0b : 0xef4444));
                var grp = new B.TransformNode('ggEnemy_' + e.id, scene);
                grp.parent = entityRoot;

                var bodyMat = trackMat(new B.StandardMaterial('ggEMat_' + e.id, scene));
                bodyMat.diffuseColor = hexColor3(B, bodyHex);

                var body = trackMesh(B.MeshBuilder.CreateBox('ggEBody_' + e.id, { width: 0.56 * sc, height: 0.9 * sc, depth: 0.4 * sc }, scene));
                body.parent = grp; body.position.y = 0.68 * sc; body.material = bodyMat;

                var head = trackMesh(B.MeshBuilder.CreateSphere('ggEHead_' + e.id, { diameter: 0.36 * sc, segments: 8 }, scene));
                head.parent = grp; head.position.y = 1.32 * sc; head.material = bodyMat;

                var shield = null;
                if (e.hasShield || e.archetype === 'shieldbearer' || e.isBoss) {
                    shield = trackMesh(B.MeshBuilder.CreateBox('ggEShield_' + e.id, { width: 0.38 * sc, height: 0.68 * sc, depth: 0.12 * sc }, scene));
                    shield.parent = grp; shield.position.set(0.36 * sc, 0.9 * sc, 0.28 * sc); shield.rotation.y = -0.14; shield.material = bodyMat;
                }

                var weakPoint = null;
                if (e.isBoss) {
                    var wpMat = trackMat(new B.StandardMaterial('ggEWPMat_' + e.id, scene));
                    wpMat.disableLighting = true; wpMat.emissiveColor = hexColor3(B, 0xfacc15);
                    weakPoint = trackMesh(B.MeshBuilder.CreateSphere('ggEWP_' + e.id, { diameter: 0.36, segments: 8 }, scene));
                    weakPoint.parent = grp; weakPoint.position.set(0, 1.85 * sc, 0); weakPoint.material = wpMat;
                }

                var phaseShield = null;
                if (e.isBoss || e.elite) {
                    var psMat = trackMat(new B.StandardMaterial('ggEPSMat_' + e.id, scene));
                    psMat.disableLighting = true; psMat.emissiveColor = hexColor3(B, 0x38bdf8); psMat.alpha = 0.28;
                    phaseShield = trackMesh(B.MeshBuilder.CreateSphere('ggEPS_' + e.id, { diameter: 2.1 * sc, segments: 12 }, scene));
                    phaseShield.parent = grp; phaseShield.position.y = 0.95 * sc; phaseShield.material = psMat; phaseShield.isVisible = false;
                }

                var hpBgMat = trackMat(new B.StandardMaterial('ggEHPBg_' + e.id, scene));
                hpBgMat.disableLighting = true; hpBgMat.emissiveColor = hexColor3(B, 0x0f172a);
                var hpFillMat = trackMat(new B.StandardMaterial('ggEHPFg_' + e.id, scene));
                hpFillMat.disableLighting = true; hpFillMat.emissiveColor = hexColor3(B, e.isBoss ? 0xfacc15 : 0xef4444);

                var hpW = 0.85 * sc;
                var hpBg = trackMesh(B.MeshBuilder.CreateBox('ggEHPB_' + e.id, { width: hpW, height: 0.08, depth: 0.04 }, scene));
                hpBg.parent = grp; hpBg.position.y = (e.isBoss ? 2.25 : 1.72) * sc; hpBg.material = hpBgMat;
                var hpFill = trackMesh(B.MeshBuilder.CreateBox('ggEHPF_' + e.id, { width: hpW, height: 0.09, depth: 0.05 }, scene));
                hpFill.parent = grp; hpFill.position.y = hpBg.position.y; hpFill.material = hpFillMat;

                return {
                    grp: grp,
                    bodyMat: bodyMat,
                    shield: shield,
                    weakPoint: weakPoint,
                    phaseShield: phaseShield,
                    hpFill: hpFill,
                    hpBg: hpBg,
                    hpW: hpW
                };
            }

            function createLootMesh(l) {
                var color = l.type === 'conduit' ? 0x22d3ee
                    : (l.type === 'shrine' ? 0xc084fc
                    : (l.type === 'weapon' || l.type === 'laser_designator' ? 0xf59e0b
                    : (l.type === 'secretCache' || l.type === 'treasureCache' ? 0xe879f9
                    : (l.type === 'shield_pickup' ? 0x60a5fa
                    : (l.type === 'rage_potion' ? 0xef4444
                    : (l.type === 'gold' || l.type === 'gold_multiplier' ? 0xfacc15 : 0x4ade80))))));
                if (l.objectiveKind === 'anchor') color = 0xa855f7;
                else if (l.objectiveKind === 'forge_cache') color = 0xf59e0b;
                else if (l.objectiveKind === 'toxic_vent') color = 0x84cc16;
                else if (l.objectiveKind === 'memorial_beacon') color = 0x38bdf8;

                var mat = trackMat(new B.StandardMaterial('ggLMat_' + l.id, scene));
                mat.disableLighting = true;
                mat.emissiveColor = hexColor3(B, color);

                var mesh;
                if (l.type === 'conduit' || l.type === 'shrine') {
                    mesh = trackMesh(B.MeshBuilder.CreateCylinder('ggLoot_' + l.id, { diameterTop: 0.1, diameterBottom: 0.75, height: 1.45, tessellation: 8 }, scene));
                } else if (l.type === 'weapon') {
                    mesh = trackMesh(B.MeshBuilder.CreateBox('ggLoot_' + l.id, { width: 0.65, height: 0.25, depth: 0.22 }, scene));
                } else {
                    mesh = trackMesh(B.MeshBuilder.CreatePolyhedron('ggLoot_' + l.id, { type: 1, size: 0.28 }, scene));
                }
                mesh.parent = entityRoot;
                mesh.material = mat;
                return { mesh: mesh, mat: mat };
            }

            function applyAppearance(cfg) {
                cfg = cfg || {};
                if (cfg.armorHex !== undefined) playerArmorMat.diffuseColor = hexColor3(B, cfg.armorHex);
                if (cfg.trimHex !== undefined) playerSecondaryMat.diffuseColor = hexColor3(B, cfg.trimHex);
                pBeard.isVisible = cfg.race === 'Dwarf';
                pHat.isVisible = cfg.race === 'Elf' || cfg.className === 'Mage';
            }

            function sync(state, terrain, dt) {
                dt = dt || 0.016;
                playerAnimTime += dt;
                if (!state) return;

                var p = state.player;
                if (p) {
                    var py = p.y !== undefined ? p.y : (terrain && terrain.getHeightAt ? terrain.getHeightAt(p.x, p.z) : 0);
                    playerRoot.position.set(p.x, py, p.z);

                    var bodyYaw = typeof p.bodyYaw === 'number' ? p.bodyYaw : (p.facing || 0);
                    var aimYaw = typeof p.aimYaw === 'number' ? p.aimYaw : bodyYaw;
                    playerLower.rotation.y = bodyYaw;
                    playerUpper.rotation.y = aimYaw;

                    var speed = Math.hypot(p.vx || 0, p.vz || 0);
                    if (speed > 0.2) {
                        var swing = Math.sin(playerAnimTime * 11) * 0.45;
                        pLegL.rotation.x = swing;
                        pLegR.rotation.x = -swing;
                    } else {
                        pLegL.rotation.x = 0;
                        pLegR.rotation.x = 0;
                    }

                    pBeard.isVisible = p.race === 'Dwarf';
                    pHat.isVisible = p.race === 'Elf' || p.className === 'Mage';

                    pBubble.isVisible = !!(p.stoneForm || p.shieldBubble > 0);
                    if (pBubble.isVisible) {
                        bubbleMat.emissiveColor = hexColor3(B, p.stoneForm ? 0xf59e0b : 0x38bdf8);
                    }
                    pOverdriveRing.isVisible = !!p.overdriveActive;
                    if (pOverdriveRing.isVisible) pOverdriveRing.rotation.y = playerAnimTime * 4;

                    // Laser sight
                    var aimLen = 8.5;
                    var sx = p.x + Math.sin(aimYaw) * 0.45;
                    var sz = p.z + Math.cos(aimYaw) * 0.45;
                    var ex = p.x + Math.sin(aimYaw) * aimLen;
                    var ez = p.z + Math.cos(aimYaw) * aimLen;
                    laserLine = B.MeshBuilder.CreateLines('ggLaserLine', {
                        points: [new B.Vector3(sx, py + 0.94, sz), new B.Vector3(ex, py + 0.94, ez)],
                        updatable: true,
                        instance: laserLine
                    });
                    laserLine.color = hexColor3(B, p.overdriveActive ? 0xf59e0b : 0x38bdf8);

                    if (state.aimWorld) {
                        aimGroundRing.isVisible = true;
                        aimGroundRing.position.set(state.aimWorld.x, (state.aimWorld.y !== undefined ? state.aimWorld.y : py) + 0.06, state.aimWorld.z);
                    } else {
                        aimGroundRing.isVisible = false;
                    }

                    if (state.moveTarget) {
                        moveMarker.isVisible = true;
                        moveMarker.position.set(state.moveTarget.x, py + 0.06, state.moveTarget.z);
                    } else {
                        moveMarker.isVisible = false;
                    }

                    // Dash ghosts
                    var ghosts = state.dashAfterimages || [];
                    var gi = 0;
                    for (var g = 0; g < ghosts.length && gi < 16; g++) {
                        var gh = ghosts[g];
                        writeMatrix(dashGhostPool.mats, gi++, gh.x, (gh.y || py) + 0.72, gh.z, 0, gh.yaw || aimYaw, 0, 1, 1, 1, B);
                    }
                    commitPool(dashGhostPool, gi);
                }

                // Enemies & Telegraphs
                var activeEnemyIds = Object.create(null);
                var activeTelegraphs = Object.create(null);
                var enemies = state.enemies || [];
                for (var i = 0; i < enemies.length; i++) {
                    var e = enemies[i];
                    if (e.hp <= 0) continue;
                    activeEnemyIds[e.id] = true;
                    var rig = enemyRigs[e.id];
                    if (!rig) rig = enemyRigs[e.id] = createEnemyRig(e);

                    rig.grp.setEnabled(!e.ambushHidden);
                    var ey = e.y !== undefined ? e.y : (terrain && terrain.getHeightAt ? terrain.getHeightAt(e.x, e.z) : 0);
                    rig.grp.position.set(e.x, ey, e.z);
                    rig.grp.rotation.y = e.facing || 0;

                    var hpRatio = Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp || 1)));
                    rig.hpFill.scaling.x = Math.max(0.02, hpRatio);
                    rig.hpFill.position.x = -(rig.hpW * (1 - hpRatio)) * 0.5;

                    if (rig.phaseShield) {
                        rig.phaseShield.isVisible = !!(e.phaseShieldTimer > 0 || e.phaseShieldRequiresConduit);
                    }

                    if (e.hitFlash > 0) {
                        rig.bodyMat.emissiveColor = hexColor3(B, 0xffffff);
                    } else if (e.isPriorityTarget) {
                        rig.bodyMat.emissiveColor = hexColor3(B, 0xfb7185);
                    } else if (e.autoTargeted) {
                        rig.bodyMat.emissiveColor = hexColor3(B, 0x22d3ee);
                    } else {
                        rig.bodyMat.emissiveColor = hexColor3(B, 0x000000);
                    }

                    if (e.telegraph && !e.ambushHidden) {
                        activeTelegraphs[e.id] = true;
                        var tr = telegraphRigs[e.id];
                        if (!tr) {
                            var tMat = trackMat(new B.StandardMaterial('ggTMat_' + e.id, scene));
                            tMat.disableLighting = true;
                            tMat.alpha = 0.72;
                            var tMesh = trackMesh(B.MeshBuilder.CreateTorus('ggTRing_' + e.id, { diameter: 1.0, thickness: 0.1, tessellation: 24 }, scene));
                            tMesh.parent = entityRoot;
                            tMesh.material = tMat;
                            tr = telegraphRigs[e.id] = { mesh: tMesh, mat: tMat };
                        }
                        var tel = e.telegraph;
                        var tx = typeof tel.x === 'number' ? tel.x : e.x;
                        var tz = typeof tel.z === 'number' ? tel.z : e.z;
                        var ty = terrain && terrain.getHeightAt ? terrain.getHeightAt(tx, tz) : ey;
                        var sc2 = Math.max(0.65, Number(tel.radius) || 1.5);
                        tr.mesh.position.set(tx, ty + 0.08, tz);
                        tr.mesh.scaling.set(sc2 * 2, 1, sc2 * 2);
                        tr.mat.emissiveColor = hexColor3(B, tel.type === 'summon' ? 0xa855f7 : (tel.type === 'fan' ? 0xf59e0b : 0xef4444));
                    }
                }

                var oldEnemyKeys = Object.keys(enemyRigs);
                for (var oe = 0; oe < oldEnemyKeys.length; oe++) {
                    var eid = oldEnemyKeys[oe];
                    if (!activeEnemyIds[eid]) {
                        try { enemyRigs[eid].grp.dispose(); } catch (_) {}
                        delete enemyRigs[eid];
                    }
                }

                var oldTelKeys = Object.keys(telegraphRigs);
                for (var ot = 0; ot < oldTelKeys.length; ot++) {
                    var tid = oldTelKeys[ot];
                    if (!activeTelegraphs[tid]) {
                        try { telegraphRigs[tid].mesh.dispose(); telegraphRigs[tid].mat.dispose(); } catch (_) {}
                        delete telegraphRigs[tid];
                    }
                }

                // Loot / Conduits / Shrines / Secret Caches
                var activeLootIds = Object.create(null);
                var loot = state.loot || [];
                for (var li = 0; li < loot.length; li++) {
                    var l = loot[li];
                    if (l.collected) continue;
                    activeLootIds[l.id] = true;
                    var lm = lootMeshes[l.id];
                    if (!lm) lm = lootMeshes[l.id] = createLootMesh(l);
                    var ly = l.y !== undefined ? l.y : (terrain && terrain.getHeightAt ? terrain.getHeightAt(l.x, l.z) : 0);
                    var bob = (l.type === 'conduit' || l.type === 'shrine') ? 0.72 : (0.45 + Math.sin(playerAnimTime * 3.5 + li) * 0.1);
                    lm.mesh.position.set(l.x, ly + bob, l.z);
                    lm.mesh.rotation.y = playerAnimTime * (l.type === 'weapon' ? 1.8 : 1.2);
                }

                var oldLootKeys = Object.keys(lootMeshes);
                for (var ol = 0; ol < oldLootKeys.length; ol++) {
                    var lid = oldLootKeys[ol];
                    if (!activeLootIds[lid]) {
                        try { lootMeshes[lid].mesh.dispose(); lootMeshes[lid].mat.dispose(); } catch (_) {}
                        delete lootMeshes[lid];
                    }
                }

                // Projectiles
                var bi = 0, pi = 0, lsi = 0, ei = 0, swi = 0;
                var projs = state.projectiles || [];
                for (var prI = 0; prI < projs.length; prI++) {
                    var pr = projs[prI];
                    var yaw = Math.atan2(pr.vx || 0, pr.vz || 1);
                    var col = hexColor3(B, pr.color || (pr.fromPlayer ? 0xfde047 : 0xf43f5e));
                    var py2 = pr.y !== undefined ? pr.y : 0.9;
                    if (!pr.fromPlayer && ei < 160) {
                        writeMatrix(enemyBoltPool.mats, ei, pr.x, py2, pr.z, 0, yaw, 0, 1, 1, 1, B);
                        writeColor(enemyBoltPool.cols, ei, col, 1);
                        ei++;
                    } else if (pr.weaponId === 'sawblade' && swi < 64) {
                        writeMatrix(sawPool.mats, swi, pr.x, py2, pr.z, 0, playerAnimTime * 16, 0, 1, 1, 1, B);
                        writeColor(sawPool.cols, swi, col, 1);
                        swi++;
                    } else if ((pr.weaponId === 'railgun' || pr.weaponId === 'beam_prism' || pr.kind === 'laser') && lsi < 120) {
                        writeMatrix(laserPool.mats, lsi, pr.x, py2, pr.z, 0, yaw, 0, 1, 1, 1, B);
                        writeColor(laserPool.cols, lsi, col, 1);
                        lsi++;
                    } else if ((pr.weaponId === 'arc_coil' || pr.kind === 'plasma') && pi < 140) {
                        writeMatrix(plasmaPool.mats, pi, pr.x, py2, pr.z, 0, yaw, 0, 1, 1, 1, B);
                        writeColor(plasmaPool.cols, pi, col, 1);
                        pi++;
                    } else if (bi < 180) {
                        writeMatrix(bulletPool.mats, bi, pr.x, py2, pr.z, 0, yaw, 0, 1, 1, 1, B);
                        writeColor(bulletPool.cols, bi, col, 1);
                        bi++;
                    }
                }
                commitPool(bulletPool, bi);
                commitPool(plasmaPool, pi);
                commitPool(laserPool, lsi);
                commitPool(enemyBoltPool, ei);
                commitPool(sawPool, swi);
            }

            function dispose() {
                for (var i = 0; i < meshesToDispose.length; i++) {
                    try { meshesToDispose[i].dispose(); } catch (_) {}
                }
                for (var j = 0; j < matsToDispose.length; j++) {
                    try { matsToDispose[j].dispose(); } catch (_) {}
                }
                meshesToDispose.length = 0;
                matsToDispose.length = 0;
            }

            return {
                sync: sync,
                applyAppearance: applyAppearance,
                dispose: dispose
            };
        }
    };

    renderNs.EntityRenderer = EntityRenderer;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = EntityRenderer;
    }
})(typeof globalThis !== 'undefined' ? globalThis : window);
