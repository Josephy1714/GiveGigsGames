(function() {
    'use strict';

    class EnemyEntity {
        constructor(typeData, x, y, difficultyScale = 1.0) {
            this.name = typeData.name;
            this.x = x;
            this.y = y; // mapped to 3D z
            this.radius = 16;
            this.angle = 0;
            this.type = typeData.type || 'skeleton';
            this.isBoss = !!typeData.isBoss;

            this.maxHp = typeData.hp * difficultyScale * (typeData.hpMultiplier || 1);
            this.hp = this.maxHp;
            this.dmg = typeData.dmg * difficultyScale * (typeData.damageMultiplier || 1);
            this.speed = typeData.speed;
            this.elite = !!typeData.elite;
            this.variantKey = EnemyEntity.matchVariant(typeData.variant || typeData.name || '');
            var styleScale = (EnemyEntity.STYLES[this.variantKey] || {}).scale || 1.0;
            this.scale = (typeData.scale || styleScale || 1.0) * (this.elite ? 1.35 : 1.0);
            this.bloodColor = typeData.bloodColor ||
                ((EnemyEntity.STYLES[this.variantKey] || {}).blood) || 0xddddcc;

            this.kx = 0;
            this.ky = 0;
            this.state = 'idle';
            this.spawnX = x;
            this.spawnY = y;
            this.attackTimer = 0;
            this.attackInterval = typeData.attackInterval || 1.0;
            this.tagged = false;
            this.statuses = { flaming: 0, bleeding: 0, staggered: 0, stunned: 0, confused: 0, scared: 0 };

            // Procedural animation state: hit-pop, strike lunge, wind-up crouch.
            this.hitPop = 0;
            this.strikeT = 0;
            this.spawnT = 0;
            // Real-physics procedural motion: vertical impulse, lean, bank, squash.
            this.vy = 0;
            this.altY = 0;
            this.squashT = 0;
            this.leanX = 0;
            this.leanZ = 0;
            this.prevAngle = 0;
            this.px = x;
            this.pz = y;
            // Death topple (voxel ragdoll prelude): counts down, then gone.
            this.dying = 0;
            this.gone = false;
            this.group3d = new THREE.Group();
            this.group3d.scale.set(this.scale, this.scale, this.scale);

            this.buildModel(typeData);
        }

        buildModel(typeData) {
            const ProceduralTextures = window.GraveGainProceduralTextures;
            const style = EnemyEntity.STYLES[this.variantKey] || {};
            const bodyColor = (style.body !== undefined) ? style.body : this.bloodColor;
            const boneMat = new THREE.MeshStandardMaterial({
                color: bodyColor, roughness: 0.72, metalness: style.metalness || 0.05,
                emissive: (style.aura !== undefined) ? style.aura : bodyColor,
                emissiveIntensity: (style.aura !== undefined) ? 0.12 : 0.04
            });
            const trimMat = new THREE.MeshStandardMaterial({
                color: (style.trim !== undefined) ? style.trim : 0x475569,
                roughness: 0.5, metalness: 0.55,
                emissive: (style.aura !== undefined) ? style.aura : 0x000000,
                emissiveIntensity: (style.aura !== undefined) ? 0.3 : 0.0
            });
            let eyeColor;
            if (style.eye !== undefined) eyeColor = style.eye;
            else eyeColor = this.isBoss ? 0xff0044 : (typeData.type === 'mage' ? 0x9333ea : 0xff2222);
            if (typeData.elite && !this.isBoss) eyeColor = 0xffd700;
            const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });

            // Shared-library model path: every fantasy model from the
            // GiveGigsGames 3D library (world/ggg-models.js) can drive an
            // enemy directly. Catalog meshes animate with a simple ground bob.
            var modelId = EnemyEntity.GRAVEGAIN_MODEL_IDS[this.variantKey] || style.model3d;
            var catalogEntry = modelId && window.GGG_MODEL_CATALOG
                ? window.GGG_MODEL_CATALOG.find(function (m) { return m.id === modelId; })
                : null;
            if (catalogEntry && !this.catalogMesh) {
                try {
                    var catMesh = catalogEntry.build(THREE);
                    var catScale = style.modelScale || 14;
                    catMesh.scale.set(catScale, catScale, catScale);
                    this.group3d.add(catMesh);
                    this.catalogMesh = catMesh;
                    this.torso = catMesh;
                    this.skull = null;
                } catch (_) { this.catalogMesh = null; }
            }

            if (this.catalogMesh) {
                // Catalog-driven rig: mesh attached above, nothing else to build.
            } else if (this.type === 'skull' || this.type === 'flyer' || this.variantKey === 'drone') {
                // Flying flaming skull (Drone Array rides the same rig + rotor)
                this.skull = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 8), boneMat);
                this.skull.position.y = 18;
                this.group3d.add(this.skull);

                const jaw = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 6), boneMat);
                jaw.position.set(0, -5, 1);
                this.skull.add(jaw);
                this.jaw = jaw;
                // Fangs + cheek spikes + halo ring + under-glow gem (decorative).
                [-1, 1].forEach(s => {
                    const fang = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.9), trimMat);
                    fang.position.set(s * 2.2, -1.5, 3.2);
                    jaw.add(fang);
                    const cheek = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3, 5), trimMat);
                    cheek.position.set(s * 4.6, 0.5, 0);
                    cheek.rotation.z = s * -Math.PI / 2.2;
                    this.skull.add(cheek);
                });
                const halo = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.7, 6, 20), trimMat);
                halo.position.y = 6.5;
                halo.rotation.x = Math.PI / 2;
                this.skull.add(halo);
                this.skullHalo = halo;
                const underGlow = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 6), eyeMat);
                underGlow.position.y = -8.5;
                this.skull.add(underGlow);

                const le = new THREE.Mesh(new THREE.SphereGeometry(1.0, 6, 6), eyeMat);
                le.position.set(-2, 1, 4.2);
                this.skull.add(le);
                const re = new THREE.Mesh(new THREE.SphereGeometry(1.0, 6, 6), eyeMat);
                re.position.set(2, 1, 4.2);
                this.skull.add(re);

                // Add flame sprite halo, tinted by variant aura when present
                if (ProceduralTextures && ProceduralTextures.createTorchFlameSprite) {
                    const flame = ProceduralTextures.createTorchFlameSprite();
                    if (style.aura !== undefined && flame.material && flame.material.color) {
                        flame.material.color.setHex(style.aura);
                    }
                    flame.position.y = 18;
                    flame.scale.set(20, 20, 1);
                    this.group3d.add(flame);
                }

                if (this.variantKey === 'drone') {
                    // Rotor disc + antenna mast
                    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.8, 12), trimMat);
                    rotor.position.y = 6;
                    this.skull.add(rotor);
                    this.rotor = rotor;
                    const mast = new THREE.Mesh(new THREE.BoxGeometry(1, 5, 1), trimMat);
                    mast.position.y = 3;
                    this.skull.add(mast);
                    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 6, 6), eyeMat);
                    beacon.position.y = 6;
                    mast.add(beacon);
                    if (this.skullHalo) this.skullHalo.position.y = 9.5;
                    // Side gun pods
                    [-1, 1].forEach(s => {
                        const pod = new THREE.Mesh(new THREE.BoxGeometry(3, 2.5, 5), trimMat);
                        pod.position.set(s * 6, -1, 0);
                        this.skull.add(pod);
                    });
                } else if (typeData.elite || this.isBoss) {
                    // Elite war-skull: brow spikes
                    [-1, 1].forEach(s => {
                        const spike = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3, 1.4), trimMat);
                        spike.position.set(s * 3, 5, 0);
                        this.skull.add(spike);
                    });
                }
            } else if (this.type === 'beast') {
                // Quadruped / multi-leg MoonRock wildlife rig (shared GraveGain
                // primitive language). legs = leg pairs, long = serpent body,
                // wings = drake whelp membranes.
                const cfg = style.beast || {};
                const pairs = cfg.legs === 0 ? 0 : (cfg.legs || 2);
                const bodyLen = cfg.long ? 26 : 15;
                const bodyH = cfg.legs === 0 ? 5 : 9;
                this.torso = new THREE.Mesh(new THREE.BoxGeometry(9, 8, bodyLen), boneMat);
                this.torso.position.y = bodyH;
                this.group3d.add(this.torso);
                this.skull = new THREE.Mesh(new THREE.BoxGeometry(6.5, 6, 7), boneMat);
                this.skull.position.set(0, bodyH + 3.5, bodyLen / 2 + 2);
                this.group3d.add(this.skull);
                const eL = new THREE.Mesh(new THREE.SphereGeometry(0.8, 6, 6), eyeMat);
                eL.position.set(-1.8, 1, 3.4);
                this.skull.add(eL);
                const eR = new THREE.Mesh(new THREE.SphereGeometry(0.8, 6, 6), eyeMat);
                eR.position.set(1.8, 1, 3.4);
                this.skull.add(eR);
                this.beastLegs = [];
                for (let p = 0; p < pairs; p++) {
                    const z = pairs === 1 ? 0 : (bodyLen / 2 - 2) - p * ((bodyLen - 4) / Math.max(1, pairs - 1));
                    [-1, 1].forEach(s => {
                        const pivot = new THREE.Group();
                        const leg = new THREE.Mesh(new THREE.BoxGeometry(2.4, 8, 2.4), boneMat);
                        leg.position.y = -4;
                        pivot.position.set(s * 5, 8, z);
                        pivot.add(leg);
                        this.group3d.add(pivot);
                        this.beastLegs.push(pivot);
                    });
                }
                if (cfg.wings) {
                    [-1, 1].forEach(s => {
                        const wing = new THREE.Mesh(new THREE.BoxGeometry(1, 10, 6), trimMat);
                        wing.position.set(s * 7, 14, -2);
                        wing.rotation.z = s * 0.6;
                        this.group3d.add(wing);
                    });
                }
                if (cfg.long) {
                    const tail = new THREE.Mesh(new THREE.ConeGeometry(2.2, 10, 6), boneMat);
                    tail.position.set(0, bodyH, -bodyLen / 2 - 4);
                    tail.rotation.x = -Math.PI / 2;
                    this.group3d.add(tail);
                    const barb = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4, 5), trimMat);
                    barb.position.set(0, bodyH + 1, -bodyLen / 2 - 9);
                    barb.rotation.x = -Math.PI / 2.4;
                    this.group3d.add(barb);
                }
                // Dorsal ridge spikes + glowing spine stripe + head fangs (decorative).
                for (let di = 0; di < 4; di++) {
                    const spike = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.4, 5), trimMat);
                    spike.position.set(0, bodyH + 4.6, bodyLen / 2 - 3 - di * (bodyLen / 4.5));
                    this.group3d.add(spike);
                }
                const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, bodyLen * 0.7), eyeMat);
                stripe.position.set(0, bodyH + 4.4, 0);
                this.group3d.add(stripe);
                this.beastStripe = stripe;
                [-1, 1].forEach(s => {
                    const fang = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.4, 0.9), trimMat);
                    fang.position.set(s * 2.2, -3.4, 3.2);
                    this.skull.add(fang);
                    const brow = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.4), trimMat);
                    brow.position.set(s * 2.4, 3.6, 2.4);
                    brow.rotation.z = s * -0.35;
                    this.skull.add(brow);
                });
            } else if (this.type === 'beast') {
                // Quadruped / multi-leg MoonRock wildlife rig (shared GraveGain
                // primitive language). legs = leg pairs, long = serpent body,
                // wings = drake whelp membranes.
                var beastCfg = style.beast || {};
                var pairs = beastCfg.legs === 0 ? 0 : (beastCfg.legs || 2);
                var bodyLen = beastCfg.long ? 26 : 15;
                var bodyH = beastCfg.legs === 0 ? 5 : 9;
                this.torso = new THREE.Mesh(new THREE.BoxGeometry(9, 8, bodyLen), boneMat);
                this.torso.position.y = bodyH;
                this.group3d.add(this.torso);
                this.skull = new THREE.Mesh(new THREE.BoxGeometry(6.5, 6, 7), boneMat);
                this.skull.position.set(0, bodyH + 3.5, bodyLen / 2 + 2);
                this.group3d.add(this.skull);
                var bLe = new THREE.Mesh(new THREE.SphereGeometry(0.8, 6, 6), eyeMat);
                bLe.position.set(-1.8, 1, 3.4);
                this.skull.add(bLe);
                var bRe = new THREE.Mesh(new THREE.SphereGeometry(0.8, 6, 6), eyeMat);
                bRe.position.set(1.8, 1, 3.4);
                this.skull.add(bRe);
                this.beastLegs = [];
                for (var bp = 0; bp < pairs; bp++) {
                    var bz = pairs === 1 ? 0 : (bodyLen / 2 - 2) - bp * ((bodyLen - 4) / Math.max(1, pairs - 1));
                    [-1, 1].forEach(function (bs) {
                        var pivot = new THREE.Group();
                        var legMesh = new THREE.Mesh(new THREE.BoxGeometry(2.4, 8, 2.4), boneMat);
                        legMesh.position.y = -4;
                        pivot.position.set(bs * 5, 8, bz);
                        pivot.add(legMesh);
                        this.group3d.add(pivot);
                        this.beastLegs.push(pivot);
                    }, this);
                }
                if (beastCfg.wings) {
                    [-1, 1].forEach(function (ws) {
                        var wingMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 10, 6), trimMat);
                        wingMesh.position.set(ws * 7, 14, -2);
                        wingMesh.rotation.z = ws * 0.6;
                        this.group3d.add(wingMesh);
                    }, this);
                }
                if (beastCfg.long) {
                    var tailMesh = new THREE.Mesh(new THREE.ConeGeometry(2.2, 10, 6), boneMat);
                    tailMesh.position.set(0, bodyH, -bodyLen / 2 - 4);
                    tailMesh.rotation.x = -Math.PI / 2;
                    this.group3d.add(tailMesh);
                }
            } else {
                // Standard humanoid skeleton structure
                this.torso = new THREE.Mesh(new THREE.BoxGeometry(8, 14, 5), boneMat);
                if (style.wide) this.torso.scale.set(1.6, 1, 1.3);
                this.torso.position.y = 16;
                this.group3d.add(this.torso);

                this.skull = new THREE.Mesh(new THREE.BoxGeometry(6, 6, 6), boneMat);
                this.skull.position.set(0, 10, 0);
                this.torso.add(this.skull);

                // Eyes
                const le = new THREE.Mesh(new THREE.SphereGeometry(0.8, 6, 6), eyeMat);
                le.position.set(-1.8, 1, 3.1);
                this.skull.add(le);
                const re = new THREE.Mesh(new THREE.SphereGeometry(0.8, 6, 6), eyeMat);
                re.position.set(1.8, 1, 3.1);
                this.skull.add(re);

                // Place the pivots at the hips and shoulders.
                const limb = (parent, x, y, width, length) => {
                    const pivot = new THREE.Group();
                    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, length, width), boneMat);
                    pivot.position.set(x, y, 0);
                    mesh.position.y = -length / 2;
                    pivot.add(mesh);
                    parent.add(pivot);
                    return pivot;
                };
                this.leftLeg = limb(this.group3d, -3, 12, 2.2, 12);
                this.rightLeg = limb(this.group3d, 3, 12, 2.2, 12);
                this.leftArm = limb(this.torso, -6, 8.5, 2, 11);
                this.rightArm = limb(this.torso, 6, 8.5, 2, 11);
                // Rib-cage ridges + glowing chest core + shoulder guards (decorative).
                this.torso.userData.baseScale = this.torso.scale.clone();
                for (let ri = 0; ri < 3; ri++) {
                    const rib = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.1, 5.4), trimMat);
                    rib.position.set(0, -3 + ri * 2.6, 0);
                    this.torso.add(rib);
                }
                const core = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), eyeMat);
                core.position.set(0, 2.5, 2.9);
                this.torso.add(core);
                this.chestCore = core;
                [-1, 1].forEach(s => {
                    const guard = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2, 4), trimMat);
                    guard.position.set(s * 6.5, 7.5, 0);
                    this.torso.add(guard);
                    const rim = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.8, 4.4), boneMat);
                    rim.position.set(s * 6.5, 8.6, 0);
                    this.torso.add(rim);
                });

                // Variant headgear / accessories (THREE r128 primitives only)
                this.applyVariantHeadgear(typeData, style, trimMat, eyeMat);

                // Extra accessories
                if (this.isBoss && !style.crown && this.skull) {
                    const crown = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.8, 3, 8), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.9 }));
                    crown.position.set(0, 4, 0);
                    this.skull.add(crown);
                } else if (typeData.armored && !style.crown && this.skull) {
                    const helm = new THREE.Mesh(new THREE.BoxGeometry(7, 4, 7), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 }));
                    helm.position.set(0, 2, 0);
                    this.skull.add(helm);
                }
            }

            // Aura halo for named variants + elites (tinted flame sprite)
            const auraHex = (typeData.elite && !this.isBoss) ? 0xffd700 : style.aura;
            if (auraHex !== undefined && ProceduralTextures && ProceduralTextures.createTorchFlameSprite) {
                const aura = ProceduralTextures.createTorchFlameSprite();
                if (aura.material && aura.material.color) aura.material.color.setHex(auraHex);
                aura.position.y = 22;
                const s = 26 * this.scale;
                aura.scale.set(s, s, 1);
                this.group3d.add(aura);
            }
        }

        // Headgear / back-piece per visual variant. style.crown selects the rig.
        applyVariantHeadgear(typeData, style, trimMat, eyeMat) {
            const key = style.crown;
            if (!key) return;
            if (key === 'scrap') {
                // Goblin Zed Leader: scrap crown + shoulder spikes
                const crown = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4, 2.4, 6), trimMat);
                crown.position.set(0, 4, 0);
                this.skull.add(crown);
                [-1, 1].forEach(s => {
                    const spike = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4, 1.6), trimMat);
                    spike.position.set(s * 7, 6, 0);
                    spike.rotation.z = s * -0.4;
                    this.torso.add(spike);
                });
            } else if (key === 'hood') {
                // Elven Necromancer: tapered hood + staff with gem
                const hood = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 4.4, 5, 6), trimMat);
                hood.position.set(0, 4, -0.5);
                this.skull.add(hood);
                const staff = new THREE.Mesh(new THREE.BoxGeometry(1.2, 18, 1.2), trimMat);
                staff.position.set(8, -2, 2);
                this.torso.add(staff);
                const gem = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 8), eyeMat);
                gem.position.set(0, 10, 0);
                staff.add(gem);
            } else if (key === 'horned') {
                // Dwarven High Thane: horned helm + beard plate
                const helm = new THREE.Mesh(new THREE.BoxGeometry(7, 4, 7), trimMat);
                helm.position.set(0, 2.5, 0);
                this.skull.add(helm);
                [-1, 1].forEach(s => {
                    const horn = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 4), trimMat);
                    horn.position.set(s * 4.5, 3.5, 0);
                    horn.rotation.y = s * 0.5;
                    this.skull.add(horn);
                });
                const beard = new THREE.Mesh(new THREE.BoxGeometry(4, 5, 1.5), trimMat);
                beard.position.set(0, -4, 3);
                this.skull.add(beard);
            } else if (key === 'mohawk') {
                // Orc Berserker: war mohawk + tusks + pauldrons
                const mohawk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.5, 6), trimMat);
                mohawk.position.set(0, 4.5, 0);
                this.skull.add(mohawk);
                [-1, 1].forEach(s => {
                    const tusk = new THREE.Mesh(new THREE.BoxGeometry(1, 2.4, 1), trimMat);
                    tusk.position.set(s * 2.2, -3.5, 2.5);
                    this.skull.add(tusk);
                    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(4, 2.5, 4.5), trimMat);
                    pauldron.position.set(s * 7, 6.5, 0);
                    this.torso.add(pauldron);
                });
            } else if (key === 'tanks') {
                // Chem-Golem: back tanks + gut glow
                [-1, 1].forEach(s => {
                    const tank = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 9, 8), trimMat);
                    tank.position.set(s * 5.5, 4, -3.5);
                    this.torso.add(tank);
                });
                const gut = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 8), eyeMat);
                gut.position.set(0, -2, 2.8);
                this.torso.add(gut);
            } else if (key === 'gold') {
                // Patriarch Clint: gold crown + tattered cape
                const crown = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.4, 2.6, 8), trimMat);
                crown.position.set(0, 4.2, 0);
                this.skull.add(crown);
                const cape = new THREE.Mesh(new THREE.BoxGeometry(9, 14, 1), new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 1 }));
                cape.position.set(0, -2, -3.5);
                this.torso.add(cape);
            } else if (key === 'warlord') {
                // Bone Goliath Warlord: war crown + shoulder plates
                const crown = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4, 3.4, 8), trimMat);
                crown.position.set(0, 4.2, 0);
                this.skull.add(crown);
                [-1, 1].forEach(s => {
                    const plate = new THREE.Mesh(new THREE.BoxGeometry(5, 2.5, 5.5), trimMat);
                    plate.position.set(s * 7.5, 6.5, 0);
                    this.torso.add(plate);
                });
            } else if (key === 'pylons') {
                // Necro-Titan: array pylons ringing the torso
                [[-7, 0], [7, 0], [0, -4], [0, 4]].forEach(o => {
                    const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.8, 16, 1.8), trimMat);
                    pylon.position.set(o[0], 0, o[1] - 1);
                    this.torso.add(pylon);
                    const tip = new THREE.Mesh(new THREE.SphereGeometry(1.2, 6, 6), eyeMat);
                    tip.position.set(0, 9, 0);
                    pylon.add(tip);
                });
            } else if (key === 'darkwings') {
                // Lucifer Hades: dark crown + halo + wings
                const crown = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.2, 3, 8), new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.4, metalness: 0.7 }));
                crown.position.set(0, 4.2, 0);
                this.skull.add(crown);
                [-1, 1].forEach(s => {
                    const wing = new THREE.Mesh(new THREE.BoxGeometry(2, 16, 8), new THREE.MeshStandardMaterial({ color: 0xede9fe, roughness: 0.9 }));
                    wing.position.set(s * 7, 2, -4);
                    wing.rotation.z = s * 0.5;
                    this.torso.add(wing);
                });
                const halo = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.6, 16), eyeMat);
                halo.position.set(0, 8.5, 0);
                this.skull.add(halo);
            }
        }

        applyStatus(name, duration) {
            if (!this.statuses) return;
            if (name === 'bleeding' && (this.type === 'skeleton' || this.type === 'skull')) return; // Skeletons can't bleed
            this.statuses[name] = Math.max(this.statuses[name] || 0, duration || 2.0);
        }

        update(dt, player, physics, tilemap, game) {
            // Dying topple: keel over with accelerating fall, then hand off
            // to destroy() for the full voxel burst.
            if (this.dying > 0) {
                if (dt <= 0) return; // turn-based: game loop eases the topple with real dt.
                this.dying -= dt;
                const p = Math.min(1, 1 - this.dying / 0.45);
                this.group3d.rotation.x = -(p * p) * (Math.PI / 2) * 0.92;
                this.group3d.position.set(this.x, (this.gy || 0) + Math.max(0, this.altY), this.y);
                if (this.dying <= 0) {
                    this.gone = true;
                    this.destroy();
                }
                return;
            }
            const dist = Math.hypot(player.x - this.x, player.y - this.y);

            // Tick status conditions (Dev Doc 2)
            if (this.statuses) {
                for (const k in this.statuses) {
                    if (this.statuses[k] > 0) this.statuses[k] = Math.max(0, this.statuses[k] - dt);
                }
                if (this.statuses.flaming > 0) this.hp -= 8 * dt;
                if (this.statuses.bleeding > 0) this.hp -= 6 * dt;
            }

            // Decay knockback through physics so enemies never clip into walls/void.
            if (Math.abs(this.kx) > 0.5 || Math.abs(this.ky) > 0.5) {
                if (physics && tilemap) {
                    physics.moveEntityWithCollision(this, this.kx * dt, this.ky * dt, tilemap);
                } else {
                    this.x += this.kx * dt;
                    this.y += this.ky * dt;
                }
            }
            this.kx -= this.kx * 8 * dt;
            this.ky -= this.ky * 8 * dt;

            // Vertical impulse physics: heavy hits launch enemies skyward;
            // gravity pulls back, landing with a squash.
            if (this.altY > 0 || this.vy !== 0) {
                this.vy -= 900 * dt;
                this.altY += this.vy * dt;
                if (this.altY <= 0) {
                    this.altY = 0;
                    if (this.vy < -170) this.squashT = 0.2;
                    this.vy = 0;
                }
            }
            if (this.squashT > 0) this.squashT = Math.max(0, this.squashT - dt);

            // Velocity lean + turn banking, spring-damped for physicality.
            {
                const vx = dt > 0 ? (this.x - this.px) / dt : 0;
                const vz = dt > 0 ? (this.y - this.pz) / dt : 0;
                this.px = this.x;
                this.pz = this.y;
                let turn = this.angle - (this.prevAngle || this.angle);
                if (turn > Math.PI) turn -= Math.PI * 2;
                if (turn < -Math.PI) turn += Math.PI * 2;
                this.prevAngle = this.angle;
                const speed = Math.hypot(vx, vz);
                const k = Math.min(1, dt * 8);
                const targetLean = Math.min(0.22, speed * 0.0009) + (this.altY > 0 ? 0.12 : 0);
                const targetBank = Math.max(-0.3, Math.min(0.3, dt > 0 ? -turn / Math.max(dt, 0.001) * 0.045 : 0));
                this.leanX += (targetLean - this.leanX) * k;
                this.leanZ += (targetBank - this.leanZ) * k;
            }

            // Attack cooldown
            if (this.attackTimer > 0) this.attackTimer -= dt;
            if (this.hitPop > 0) this.hitPop = Math.max(0, this.hitPop - dt * 6);
            if (this.strikeT > 0) this.strikeT -= dt;

            if (this.statuses && (this.statuses.staggered > 0 || this.statuses.stunned > 0)) {
                if (this.statuses.stunned > 0) this.angle += dt * 4.5;
                if (dt > 0) this.group3d.position.set(this.x, (this.gy || 0) + Math.max(0, this.altY), this.y);
                this.group3d.rotation.y = -this.angle + Math.PI / 2;
                this.group3d.scale.set(this.scale, this.scale, this.scale);
                return;
            }

            let walkDistance = 0;

            // AI states
            if (dist < 450 && this.state === 'idle') {
                this.state = 'chase';
                // Pack alert: nearby idle packmates join the hunt.
                if (game && game.enemies) {
                    for (const o of game.enemies) {
                        if (o !== this && o.hp > 0 && o.state === 'idle' &&
                            Math.hypot(o.x - this.x, o.y - this.y) < 220) {
                            o.state = 'chase';
                        }
                    }
                }
            }
            // Morale: a wounded loner breaks and shrieks, pulling the pack in.
            if (!this.broke && !this.isBoss && this.hp > 0 && this.maxHp > 0 && this.hp < this.maxHp * 0.3) {
                this.broke = true;
                let pack = 0;
                if (game && game.enemies) {
                    for (const o of game.enemies) {
                        if (o !== this && o.hp > 0 && Math.hypot(o.x - this.x, o.y - this.y) < 170) pack++;
                    }
                }
                if (pack === 0 && typeof this.applyStatus === 'function') {
                    this.applyStatus('scared', 2.5);
                    if (game && game.enemies) {
                        for (const o of game.enemies) {
                            if (o !== this && o.hp > 0 && o.state === 'idle' &&
                                Math.hypot(o.x - this.x, o.y - this.y) < 420) {
                                o.state = 'chase';
                                if (game.combatText && Math.random() < 0.4) {
                                    game.combatText.spawnText(o.x, 24, o.y, '!', 'damage');
                                }
                            }
                        }
                    }
                }
            }

            if (this.state === 'chase') {
                if (this.statuses && this.statuses.scared > 0) {
                    this.angle = Math.atan2(this.y - player.y, this.x - player.x);
                } else if (this.statuses && this.statuses.confused > 0 && game && game.enemies && game.enemies.length > 1) {
                    const other = game.enemies.find(o => o !== this && o.hp > 0);
                    this.angle = other ? Math.atan2(other.y - this.y, other.x - this.x) : (this.angle + dt * 3);
                } else {
                    this.angle = Math.atan2(player.y - this.y, player.x - this.x);
                }

                if (this.type === 'mage' && dist < 320 && dist > 140) {
                    // Ranged attacker keeps distance and casts shadow skull
                    if (this.attackTimer <= 0) {
                        this.attackTimer = 2.4;
                        const forwardX = Math.cos(this.angle);
                        const forwardY = Math.sin(this.angle);
                        const projY = (typeof this.gy === 'number' ? this.gy : 0) + 18;
                        game.spawnProjectile(this.x, projY, this.y, forwardX * 220, 0, forwardY * 220, this.dmg, false, 0x9333ea, 'magic');
                        game.audio.playSfx('spell', 0.8);
                    }
                } else {
                    // Melee pursuit with flanking: mid-range enemies circle
                    // to the sides instead of queueing up single-file.
                    if (this.flankDir === undefined) this.flankDir = Math.random() < 0.5 ? -1 : 1;
                    let mdx = Math.cos(this.angle);
                    let mdy = Math.sin(this.angle);
                    if (dist > 90 && dist < 260) {
                        mdx = Math.cos(this.angle) * 0.45 + -Math.sin(this.angle) * this.flankDir * 0.9;
                        mdy = Math.sin(this.angle) * 0.45 + Math.cos(this.angle) * this.flankDir * 0.9;
                    }
                    const vx = mdx * this.speed * dt;
                    const vy = mdy * this.speed * dt;
                    const startX = this.x;
                    const startY = this.y;
                    physics.moveEntityWithCollision(this, vx, vy, tilemap);
                    walkDistance = Math.hypot(this.x - startX, this.y - startY);

                    // Melee attack range check
                    if (dist < this.radius + player.radius + 12) {
                        if (this.attackTimer <= 0) {
                            this.attackTimer = this.attackInterval;
                            this.strikeT = 0.25;
                            player.takeDamage(this.dmg);

                            if (this.type === 'skull') {
                                // Kamikaze explosion
                                game.vfx.spawnSparks(this.x, this.y, 0xff4422, 30);
                                game.audio.playSfx('explode');
                                this.hp = 0;
                            }
                        }
                    }
                }
            }

            if (this.leftLeg) {
                this.walkPhase = ((this.walkPhase || 0) + walkDistance / 8) % (Math.PI * 2);
                const stride = Math.sin(this.walkPhase) * Math.min(1, dt > 0 ? walkDistance / (80 * dt) : 0);
                const blend = 1 - Math.exp(-18 * dt);
                this.leftLeg.rotation.x += (stride * 0.65 - this.leftLeg.rotation.x) * blend;
                this.rightLeg.rotation.x += (-stride * 0.65 - this.rightLeg.rotation.x) * blend;
                this.leftArm.rotation.x += (-stride * 0.45 - this.leftArm.rotation.x) * blend;
                this.rightArm.rotation.x += (stride * 0.45 - this.rightArm.rotation.x) * blend;
            } else if (this.beastLegs && this.beastLegs.length) {
                this.walkPhase = ((this.walkPhase || 0) + walkDistance / 10) % (Math.PI * 2);
                const stride = Math.sin(this.walkPhase) * Math.min(1, dt > 0 ? walkDistance / (80 * dt) : 0);
                const blend = 1 - Math.exp(-18 * dt);
                this.beastLegs.forEach((leg, li) => {
                    const dir = (li % 4 < 2 ? 1 : -1) * (li % 2 === 0 ? 1 : -1);
                    leg.rotation.x += ((stride * 0.8 * dir) - leg.rotation.x) * blend;
                });
            } else if (this.type === 'beast') {
                // Legless wurm/serpent slither
                this.walkPhase = ((this.walkPhase || 0) + dt * 6) % (Math.PI * 2);
                this.slitherY = Math.abs(Math.sin(this.walkPhase)) * 2.5;
            } else if (this.catalogMesh) {
                // Shared-library rigs shamble with a ground bob.
                this.walkPhase = ((this.walkPhase || 0) + dt * 5) % (Math.PI * 2);
                this.catalogMesh.position.y = Math.abs(Math.sin(this.walkPhase)) * 1.5;
            } else if (this.skull) {
                this.hoverPhase = ((this.hoverPhase || 0) + dt * 5) % (Math.PI * 2);
                this.skull.position.y = 18 + Math.sin(this.hoverPhase) * 1.6;
                this.skull.position.x = Math.sin(this.hoverPhase * 0.5) * 1.1;
                this.skull.rotation.z = Math.sin(this.hoverPhase * 0.75) * 0.12;
                if (this.jaw) this.jaw.rotation.x = Math.max(0, Math.sin(this.hoverPhase * 2)) * 0.28;
                if (this.skullHalo) this.skullHalo.rotation.z += dt * 1.6;
                if (this.rotor) {
                    this.rotor.rotation.y += dt * 18;
                    this.rotor.rotation.x = Math.sin(this.hoverPhase * 0.75) * 0.1;
                }
            }
            // Decorative breathing shimmer on the humanoid torso (visual only;
            // group scale above still owns hit-pop / strike / squash).
            if (this.torso && this.torso.userData.baseScale && !this.catalogMesh) {
                const b = this.torso.userData.baseScale;
                const br = 1 + Math.sin(((this.walkPhase || 0) * 0.5) + (this.hoverPhase || 0)) * 0.025;
                this.torso.scale.set(b.x, b.y * br, b.z);
            }

            // Strike lunge + wind-up crouch + hit-pop squash & stretch.
            const s = this.scale;
            let sx = s, sy = s, lungeX = 0, lungeZ = 0, hoverY = 0;
            const bobY = this.slitherY || 0;
            this.slitherY = 0;
            if (this.type === 'mage' && this.attackTimer > 2.0) {
                hoverY = 7;
                sy = s * 1.08;
            }
            if (this.strikeT > 0) {
                const k = Math.max(0, this.strikeT) / 0.25;
                lungeX = Math.cos(this.angle) * 15 * k;
                lungeZ = Math.sin(this.angle) * 15 * k;
                sy = s * (1 + 0.12 * k);
                sx = s * (1 - 0.06 * k);
            } else if (dist < this.radius + player.radius + 70 && this.attackTimer <= 0.2 && this.state === 'chase') {
                sy = s * 0.86;
                sx = s * 1.1;
            }
            if (this.hitPop > 0) {
                const p = this.hitPop;
                sx = s * (1 + 0.22 * p);
                sy = s * (1 - 0.12 * p);
            }
            if (this.spawnT < 1) {
                this.spawnT = Math.min(1, this.spawnT + dt * 3.5);
                const e2 = 0.2 + 0.8 * this.spawnT + Math.sin(this.spawnT * Math.PI) * 0.3;
                sx *= e2;
                sy *= e2;
            }
            if (this.squashT > 0) {
                const q = this.squashT / 0.2;
                sy *= 1 - 0.3 * q;
                sx *= 1 + 0.18 * q;
            }
            this.group3d.scale.set(sx, sy, sx);
            if (dt > 0) this.group3d.position.set(this.x + lungeX, (this.gy || 0) + hoverY + bobY + Math.max(0, this.altY), this.y + lungeZ);
            this.group3d.rotation.y = -this.angle + Math.PI / 2;
            this.group3d.rotation.x = this.leanX;
            this.group3d.rotation.z = this.leanZ;
        }

        destroy() {
            if (window.GraveGainGame) {
                const scene = window.GraveGainGame.scene;
                const game = window.GraveGainGame;
                // Kill juice: shockwave ring, camera thump, persistent blood
                // splat. Scaled by victim so elites and bosses land harder.
                if (this.hp <= 0) {
                    try {
                        const big = this.isBoss ? 3 : (this.elite ? 1.6 : 1);
                        if (game.vfx && typeof game.vfx.spawnBossAuraRing === 'function') {
                            game.vfx.spawnBossAuraRing(this.x, this.y, this.bloodColor || 0xef4444, Math.round(70 * big));
                        }
                        if (game.cameraController && typeof game.cameraController.applyShake === 'function') {
                            game.cameraController.applyShake(this.isBoss ? 14 : (this.elite ? 8 : 2.5));
                        }
                        if (this.isBoss) {
                            game.hitstop = Math.max(game.hitstop || 0, 0.2);
                            if (window.FPCombatFeel && typeof window.FPCombatFeel.triggerHitStop === 'function') {
                                window.FPCombatFeel.triggerHitStop(0.2);
                            }
                        }
                        if (game.scene && game.mapMeshes) {
                            game.bloodDecals = game.bloodDecals || [];
                            const splat = new THREE.Mesh(
                                new THREE.CircleGeometry(5 + Math.random() * 5 * big, 10),
                                new THREE.MeshBasicMaterial({ color: this.bloodColor || 0x7f1d1d, transparent: true, opacity: 0.55, depthWrite: false })
                            );
                            splat.rotation.x = -Math.PI / 2;
                            splat.rotation.z = Math.random() * Math.PI * 2;
                            splat.position.set(this.x + (Math.random() - 0.5) * 8, 0.6, this.y + (Math.random() - 0.5) * 8);
                            game.scene.add(splat);
                            game.mapMeshes.push(splat);
                            game.bloodDecals.push(splat);
                            while (game.bloodDecals.length > 48) {
                                const old = game.bloodDecals.shift();
                                try { game.scene.remove(old); } catch (_) {}
                                const mi = game.mapMeshes.indexOf(old);
                                if (mi !== -1) game.mapMeshes.splice(mi, 1);
                                try { old.geometry.dispose(); old.material.dispose(); } catch (_) {}
                            }
                        }
                    } catch (_) { /* kill juice is best-effort */ }
                }
                if (this.hp <= 0 && window.GraveGainEnemyVoxels && typeof window.GraveGainEnemyVoxels.fracture === 'function') window.GraveGainEnemyVoxels.fracture(this, scene, this.maxHp);
                scene.remove(this.group3d);
            }
            this.group3d.traverse((child) => {
                if (child.isInstancedMesh) child.dispose();
                if (child.geometry) child.geometry.dispose();
                if (child.material) {
                    if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
                    else child.material.dispose();
                }
            });
        }
    }

    class LootItem {
        constructor(x, y, type = 'gold', value = 15) {
            const ProceduralTextures = window.GraveGainProceduralTextures;
            this.x = x;
            this.y = y;
            this.type = type;
            this.value = value;
            this.radius = 12;
            this.pulse = Math.random() * Math.PI;

            this.group3d = new THREE.Group();
            const emoji = type === 'gold' ? '🪙' : (type === 'potion' ? '🧪' : '📜');
            this.sprite = ProceduralTextures.createEmojiSprite(emoji, 64);
            this.sprite.position.y = 8;
            this.group3d.add(this.sprite);
            this.pickupRing = window.LevelDecor?.pickupRing(this.type);
            if (this.pickupRing) this.group3d.add(this.pickupRing);
            this.group3d.position.set(x, 0, y);
            this.gy = 0;
            this.born = 0;
            this.group3d.scale.set(0.01, 0.01, 0.01);
        }

        canReach(player, turnBased = false) {
            const game = window.GraveGainGame;
            const dungeon = game?.dungeon;
            if (!dungeon?.grid) return true;
            const physics = window.GraveGainPhysicsController;
            const lootHeight = physics.groundHeightAt(dungeon, this.x, this.y);
            const playerHeight = turnBased
                ? physics.groundHeightAt(dungeon, player.x, player.y)
                : player.yElevation;
            if (Math.abs(playerHeight - lootHeight) > 14) return false;
            const dx = this.x - player.x;
            const dy = this.y - player.y;
            const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
            for (let i = 1; i <= steps; i++) {
                const x = player.x + dx * i / steps;
                const y = player.y + dy * i / steps;
                if (game.physics.isColliding(x, y, 2, dungeon)) return false;
                if (physics.groundHeightAt(dungeon, x, y) > Math.max(playerHeight, lootHeight) + 8) return false;
            }
            return true;
        }

        update(dt, player, range) {
            this.pulse += 5 * dt;
            // Spawn pop with overshoot, then settle.
            if (this.born < 1) {
                this.born = Math.min(1, this.born + dt * 4);
                const o = 1 + Math.sin(this.born * Math.PI) * 0.35;
                this.group3d.scale.set(o, o, o);
            }
            this.sprite.position.y = 8 + Math.sin(this.pulse) * 3;

            const dist = Math.hypot(player.x - this.x, player.y - this.y);
            if (dist < range && this.canReach(player)) {
                const angle = Math.atan2(player.y - this.y, player.x - this.x);
                const pullSpeed = Math.min(dist, 340 * dt);
                this.x += Math.cos(angle) * pullSpeed;
                this.y += Math.sin(angle) * pullSpeed;
            }
            const physics = window.GraveGainPhysicsController;
            this.gy = physics?.groundHeightAt(window.GraveGainGame?.dungeon, this.x, this.y) ?? this.gy;
            this.group3d.position.set(this.x, this.gy || 0, this.y);
        }

        destroy() {
            if (window.GraveGainGame) window.GraveGainGame.scene.remove(this.group3d);
            this.pickupRing?.geometry.dispose();
            this.pickupRing?.material.dispose();
        }
    }

    // ---- Visual variants + factory (THREE r128 primitives only) ----
    EnemyEntity.STYLES = {
        goblin:     { body: 0x4d7c0f, trim: 0x365314, eye: 0xff2222, scale: 1.3, aura: 0xfb923c, blood: 0x84cc16, crown: 'scrap' },
        necromancer:{ body: 0x0f766e, trim: 0x5eead4, eye: 0xc084fc, scale: 1.2, aura: 0x2dd4bf, blood: 0x2dd4bf, crown: 'hood' },
        thane:      { body: 0xb45309, trim: 0xfbbf24, eye: 0xfbbf24, scale: 1.6, aura: 0xf59e0b, blood: 0xf59e0b, crown: 'horned', metalness: 0.6 },
        berserker:  { body: 0x991b1b, trim: 0x450a0a, eye: 0xff2222, scale: 1.8, aura: 0xef4444, blood: 0xef4444, crown: 'mohawk' },
        drone:      { body: 0x475569, trim: 0x22d3ee, eye: 0x22d3ee, scale: 1.4, aura: 0x22d3ee, blood: 0x22d3ee, metalness: 0.8 },
        golem:      { body: 0x14532d, trim: 0x4ade80, eye: 0x4ade80, scale: 2.0, aura: 0x22c55e, blood: 0x22c55e, crown: 'tanks', wide: true },
        clint:      { body: 0xe7e5e4, trim: 0xffd700, eye: 0xffd700, scale: 1.5, aura: 0xffd700, blood: 0xffd700, crown: 'gold' },
        goliath:    { body: 0xd6d3d1, trim: 0x991b1b, eye: 0xff2222, scale: 2.5, aura: 0xef4444, blood: 0xef4444, crown: 'warlord' },
        titan:      { body: 0x4c1d95, trim: 0xa855f7, eye: 0xe9d5ff, scale: 2.8, aura: 0x8b5cf6, blood: 0x8b5cf6, crown: 'pylons' },
        lucifer:    { body: 0xede9fe, trim: 0x4c1d95, eye: 0xffffff, scale: 3.0, aura: 0xc4b5fd, blood: 0xc4b5fd, crown: 'darkwings' },
        skull:      { eye: 0xff7722, aura: 0xff7722, blood: 0xff7722 },
        // ---- GraveGain 3dE MoonRock + iconic roster (Three.js r128 builds) ----
        tombSpider: { body: 0x1c1917, trim: 0x7c2d12, eye: 0xef4444, scale: 1.2, aura: 0xef4444, blood: 0x7c2d12, beast: { legs: 4 } },
        flamingSkull:{ eye: 0xff7b00, aura: 0xff7b00, blood: 0xff7b00 },
        elfScout:   { body: 0x4d7c0f, trim: 0x5eead4, eye: 0x4ade80, scale: 1.0, aura: 0x4ade80, blood: 0x84cc16, crown: 'hood' },
        elfRanger:  { body: 0x365314, trim: 0x5eead4, eye: 0x4ade80, scale: 1.15, aura: 0x4ade80, blood: 0x84cc16, crown: 'hood' },
        dwarfOutcast:{ body: 0x78716c, trim: 0x44403c, eye: 0xfbbf24, scale: 1.0, aura: 0xfbbf24, blood: 0x92400e, crown: 'horned' },
        dwarfProspector:{ body: 0xb45309, trim: 0xfde68a, eye: 0xfde68a, scale: 1.0, aura: 0xfde68a, blood: 0x92400e, crown: 'horned' },
        orcSkirmisher:{ body: 0x7f1d1d, trim: 0x450a0a, eye: 0xff2222, scale: 1.1, aura: 0xef4444, blood: 0xef4444, crown: 'mohawk' },
        voidShade:  { body: 0x1e1b4b, trim: 0x4c1d95, eye: 0xc4b5fd, scale: 1.2, aura: 0x8b5cf6, blood: 0x4c1d95, crown: 'hood' },
        scrapScavenger:{ body: 0x57534e, trim: 0x22d3ee, eye: 0x22d3ee, scale: 1.0, aura: 0x22d3ee, blood: 0x84cc16, crown: 'scrap' },
        ashBoar:    { body: 0x57534e, trim: 0x44403c, eye: 0xf97316, scale: 1.0, aura: 0xfb923c, blood: 0x991b1b, beast: { legs: 2 } },
        graveWolf:  { body: 0x44403c, trim: 0x1c1917, eye: 0xef4444, scale: 1.1, aura: 0xef4444, blood: 0x7f1d1d, beast: { legs: 2 } },
        moonStag:   { body: 0xd6d3d1, trim: 0xa8a29e, eye: 0x67e8f9, scale: 1.2, aura: 0x67e8f9, blood: 0xdc2626, beast: { legs: 2 } },
        highlandRam:{ body: 0x78716c, trim: 0xd6d3d1, eye: 0xfbbf24, scale: 1.1, aura: 0xfbbf24, blood: 0x92400e, beast: { legs: 2 } },
        wasteHyena: { body: 0x854d0e, trim: 0x451a03, eye: 0xfde68a, scale: 1.0, aura: 0xf59e0b, blood: 0x991b1b, beast: { legs: 2 } },
        mireToad:   { body: 0x365314, trim: 0x84cc16, eye: 0xfacc15, scale: 1.1, aura: 0xa3e635, blood: 0x3f6212, beast: { legs: 2 } },
        ironBeetle: { body: 0x374151, trim: 0x9ca3af, eye: 0xef4444, scale: 1.0, aura: 0x9ca3af, blood: 0x4b5563, beast: { legs: 3 } },
        grottoCrab: { body: 0x7c2d12, trim: 0xfdba74, eye: 0x1c1917, scale: 1.0, aura: 0xfb923c, blood: 0x9a3412, beast: { legs: 3 } },
        foxgloveSerpent:{ body: 0x6d28d9, trim: 0xc4b5fd, eye: 0xf0abfc, scale: 1.3, aura: 0xa855f7, blood: 0x7e22ce, beast: { legs: 0, long: true } },
        rootWurm:   { body: 0x3f6212, trim: 0x365314, eye: 0xa3e635, scale: 1.4, aura: 0x84cc16, blood: 0x4d7c0f, beast: { legs: 0, long: true } },
        emberDrake: { body: 0x991b1b, trim: 0xf59e0b, eye: 0xfde68a, scale: 1.1, aura: 0xf97316, blood: 0xef4444, beast: { legs: 2, wings: true } },
        sporeBat:   { eye: 0x4ade80, aura: 0x22c55e, blood: 0x22c55e },
        crystalMoth:{ eye: 0x22d3ee, aura: 0x67e8f9, blood: 0x93c5fd },
        ashRaven:   { eye: 0xf97316, aura: 0xfb923c, blood: 0x44403c },
        briarSprite:{ eye: 0x4ade80, aura: 0x4ade80, blood: 0x4d7c0f },
        // ---- GiveGigsGames 3D library models (world/ggg-models.js) ----
        zombieWalker:{ model3d: 'lwz-zombie-walker', modelScale: 14, aura: 0x84cc16, blood: 0x3e6648 },
        zombieBrute:{ model3d: 'lwz-zombie-brute', modelScale: 15, aura: 0xbb00ff, blood: 0x2f4d36 },
        cyberMole:  { model3d: 'awm-cyber-mole', modelScale: 13, aura: 0x22d3ee, blood: 0x475569 },
        infernoSkull:{ model3d: 'gg3d-flaming-skull', modelScale: 9, aura: 0xff7b00, blood: 0xff7b00 },
        hoardDragon:{ model3d: 'madi-revenue-dragon', modelScale: 30, aura: 0xf59e0b, blood: 0xef4444 }
    };

    // Shared GraveGain roster: the ten iconic enemies plus the 20 MoonRock
    // creatures. Keeping this mapping in the renderer makes every matching
    // 3dA enemy use the same models already used by 3dB.
    EnemyEntity.GRAVEGAIN_MODEL_IDS = {
        goblin: 'gg-enemy-goblin-skeleton',
        necromancer: 'gg-enemy-elven-necromancer',
        thane: 'gg-enemy-dwarven-thane',
        berserker: 'gg-enemy-orc-berserker',
        drone: 'gg-enemy-flaming-skull',
        golem: 'gg-enemy-chem-golem',
        goliath: 'gg-enemy-bone-goliath',
        titan: 'gg-enemy-necro-titan',
        lucifer: 'gg-enemy-lucifer-hades',
        tombSpider: 'gg-enemy-tomb-spider',
        flamingSkull: 'gg-enemy-flaming-skull',
        elfScout: 'gg-enemy-elf-ranger',
        elfRanger: 'gg-enemy-elf-ranger',
        dwarfOutcast: 'gg-enemy-dwarf-prospector',
        dwarfProspector: 'gg-enemy-dwarf-prospector',
        orcSkirmisher: 'gg-enemy-orc-skirmisher',
        voidShade: 'gg-enemy-void-shade',
        scrapScavenger: 'gg-enemy-scrap-scavenger',
        ashBoar: 'gg-enemy-ash-boar',
        graveWolf: 'gg-enemy-grave-wolf',
        moonStag: 'gg-enemy-moon-stag',
        highlandRam: 'gg-enemy-highland-ram',
        wasteHyena: 'gg-enemy-waste-hyena',
        mireToad: 'gg-enemy-mire-toad',
        ironBeetle: 'gg-enemy-iron-beetle',
        grottoCrab: 'gg-enemy-grotto-crab',
        foxgloveSerpent: 'gg-enemy-foxglove-serpent',
        rootWurm: 'gg-enemy-root-wurm',
        emberDrake: 'gg-enemy-ember-drake',
        sporeBat: 'gg-enemy-spore-bat',
        crystalMoth: 'gg-enemy-crystal-moth',
        ashRaven: 'gg-enemy-ash-raven',
        briarSprite: 'gg-enemy-briar-sprite'
    };

    // Ordered: first regex hit wins (Lucifer before generic mage, etc.)
    EnemyEntity.VARIANT_MATCH = [
        [/lucifer|hades|consciousness overlord/, 'lucifer'],
        [/flaming skull/, 'flamingSkull'],
        [/tomb spider/, 'tombSpider'],
        [/elf ranger/, 'elfRanger'],
        [/elf scout/, 'elfScout'],
        [/dwarf prospector/, 'dwarfProspector'],
        [/dwarf outcast/, 'dwarfOutcast'],
        [/orc (skirmisher|raider)/, 'orcSkirmisher'],
        [/void shade/, 'voidShade'],
        [/scrap scavenger/, 'scrapScavenger'],
        [/ash boar/, 'ashBoar'],
        [/grave wolf/, 'graveWolf'],
        [/moon stag/, 'moonStag'],
        [/highland ram/, 'highlandRam'],
        [/waste hyena/, 'wasteHyena'],
        [/mire toad/, 'mireToad'],
        [/iron beetle/, 'ironBeetle'],
        [/grotto crab/, 'grottoCrab'],
        [/foxglove serpent/, 'foxgloveSerpent'],
        [/root wurm/, 'rootWurm'],
        [/ember drake/, 'emberDrake'],
        [/spore bat/, 'sporeBat'],
        [/crystal moth/, 'crystalMoth'],
        [/ash raven/, 'ashRaven'],
        [/briar sprite/, 'briarSprite'],
        [/necro[\s-]*array titan|necro-titan|\btitan\b/, 'titan'],
        [/chem|golem/, 'golem'],
        [/drone/, 'drone'],
        [/berserker/, 'berserker'],
        [/thane/, 'thane'],
        [/necromancer/, 'necromancer'],
        [/goblin(?! skeleton)|zed leader/, 'goblin'],
        [/clint|patriarch/, 'clint'],
        [/goliath|warlord/, 'goliath'],
        [/skull|wisp/, 'skull']
    ];

    EnemyEntity.matchVariant = function (name) {
        if (EnemyEntity.STYLES[name]) return name; // explicit variant key
        var n = String(name || '').toLowerCase();
        for (var i = 0; i < EnemyEntity.VARIANT_MATCH.length; i++) {
            if (EnemyEntity.VARIANT_MATCH[i][0].test(n)) return EnemyEntity.VARIANT_MATCH[i][1];
        }
        return '';
    };

    EnemyEntity.styleFor = function (name, typeData) {
        var key = EnemyEntity.matchVariant((typeData && typeData.variant) || name);
        var base = EnemyEntity.STYLES[key] || {};
        if (typeData && typeData.elite && !typeData.isBoss) {
            return { body: base.body, trim: 0xffd700, eye: 0xffd700, aura: 0xffd700, blood: base.blood, crown: base.crown, wide: base.wide, metalness: base.metalness };
        }
        return base;
    };

    EnemyEntity.BOSS_STATS = {
        goblin:    { name: 'GOBLIN ZED LEADER', hp: 320, dmg: 22, speed: 130, scale: 1.3, type: 'skeleton', attackInterval: 1.1 },
        necromancer:{ name: 'ELVEN NECROMANCER', hp: 520, dmg: 30, speed: 80, scale: 1.2, type: 'mage', attackInterval: 1.8 },
        thane:     { name: 'DWARVEN HIGH THANE', hp: 800, dmg: 38, speed: 70, scale: 1.6, type: 'skeleton', armored: true, attackInterval: 1.4 },
        berserker: { name: 'HUGE ORC ZED BERSERKER', hp: 950, dmg: 45, speed: 120, scale: 1.8, type: 'skeleton', attackInterval: 1.0 },
        drone:     { name: 'CORRUPTED DRONE ARRAY', hp: 600, dmg: 32, speed: 150, scale: 1.4, type: 'skeleton', attackInterval: 1.2 },
        golem:     { name: 'TOXIC CHEM-GOLEM', hp: 1100, dmg: 42, speed: 60, scale: 2.0, type: 'skeleton', attackInterval: 1.6 },
        clint:     { name: 'REANIMATED PATRIARCH CLINT', hp: 900, dmg: 40, speed: 95, scale: 1.5, type: 'skeleton', attackInterval: 1.3 },
        goliath:   { name: 'BONE GOLIATH WARLORD', hp: 1250, dmg: 48, speed: 75, scale: 2.5, type: 'skeleton', attackInterval: 1.4 },
        titan:     { name: 'NECRO-ARRAY TITAN', hp: 1500, dmg: 55, speed: 70, scale: 2.8, type: 'mage', attackInterval: 1.6 },
        lucifer:   { name: 'LUCIFER HADES', hp: 2000, dmg: 60, speed: 90, scale: 3.0, type: 'mage', attackInterval: 1.2 }
    };

    // Factory: mission bossType string -> fully-styled boss entity.
    // Unknown names fall back to the Bone Goliath Warlord (legacy behavior).
    EnemyEntity.spawnForBoss = function (bossType, x, y, diffScale, difficulty) {
        var key = EnemyEntity.matchVariant(bossType);
        if (!EnemyEntity.BOSS_STATS[key]) key = 'goliath';
        var stats = EnemyEntity.BOSS_STATS[key];
        var style = EnemyEntity.STYLES[key] || {};
        var data = {
            name: stats.name, hp: stats.hp, dmg: stats.dmg, speed: stats.speed,
            scale: stats.scale, type: stats.type, armored: stats.armored,
            variant: key, isBoss: true, attackInterval: stats.attackInterval,
            bloodColor: style.blood,
            hpMultiplier: (difficulty && difficulty.hpMultiplier) || 1,
            damageMultiplier: (difficulty && difficulty.damageMultiplier) || 1
        };
        return new EnemyEntity(data, x, y, diffScale || 1);
    };

    // Per-theme trash-mob pools. Names route through matchVariant so mobs
    // reuse the boss visual language; elite:true adds x1.35 scale + gold eyes.
    EnemyEntity.THEME_MOBS = {
        metallic_ship: [
            { name: 'Rusted Hull Husk', hp: 30, dmg: 10, speed: 110, scale: 0.9, type: 'skeleton' },
            { name: 'Sparking Wire Skull', hp: 18, dmg: 26, speed: 160, scale: 0.9, type: 'skull' },
            { name: 'Shipboard Occultist', hp: 48, dmg: 20, speed: 70, scale: 1.0, type: 'mage' },
            { name: 'Scrap Scavenger', hp: 42, dmg: 14, speed: 118, scale: 1.0, type: 'skeleton' },
            { name: 'Iron Beetle', hp: 58, dmg: 13, speed: 95, scale: 0.95, type: 'beast' },
            { name: 'Grotto Crab', hp: 50, dmg: 12, speed: 100, scale: 0.95, type: 'beast' },
            { name: 'Spore Bat', hp: 22, dmg: 16, speed: 150, scale: 0.85, type: 'flyer' }
        ],
        elven_grove: [
            { name: 'Elven Husk', hp: 28, dmg: 10, speed: 135, scale: 0.9, type: 'skeleton' },
            { name: 'Grove Wisp Skull', hp: 18, dmg: 24, speed: 165, scale: 0.9, type: 'skull' },
            { name: 'Elven Necromancer', hp: 60, dmg: 22, speed: 70, scale: 1.1, type: 'mage', elite: true },
            { name: 'Moon Stag', hp: 48, dmg: 12, speed: 128, scale: 1.05, type: 'beast' },
            { name: 'Foxglove Serpent', hp: 44, dmg: 14, speed: 112, scale: 1.0, type: 'beast' },
            { name: 'Briar Sprite', hp: 26, dmg: 15, speed: 145, scale: 0.8, type: 'flyer' },
            { name: 'Elf Ranger', hp: 55, dmg: 16, speed: 125, scale: 1.05, type: 'skeleton' }
        ],
        dwarven_vault: [
            { name: 'Dwarven Husk', hp: 70, dmg: 14, speed: 85, scale: 1.1, type: 'skeleton', armored: true },
            { name: 'Forge Skull', hp: 20, dmg: 26, speed: 155, scale: 1.0, type: 'skull' },
            { name: 'Dwarven High Thane', hp: 120, dmg: 24, speed: 70, scale: 1.3, type: 'skeleton', armored: true, elite: true },
            { name: 'Highland Ram', hp: 62, dmg: 15, speed: 108, scale: 1.1, type: 'beast' },
            { name: 'Dwarf Prospector', hp: 78, dmg: 17, speed: 88, scale: 1.1, type: 'skeleton', armored: true },
            { name: 'Ember Drake Whelp', hp: 80, dmg: 20, speed: 105, scale: 1.15, type: 'beast', elite: true },
            { name: 'Iron Beetle', hp: 58, dmg: 13, speed: 95, scale: 0.95, type: 'beast' }
        ],
        orc_wastes: [
            { name: 'Goblin Skeleton', hp: 25, dmg: 9, speed: 140, scale: 0.8, type: 'skeleton' },
            { name: 'Crimson Skull', hp: 18, dmg: 28, speed: 160, scale: 1.0, type: 'skull' },
            { name: 'Orc Berserker', hp: 110, dmg: 24, speed: 115, scale: 1.4, type: 'skeleton', elite: true },
            { name: 'Ash Boar', hp: 55, dmg: 13, speed: 112, scale: 1.05, type: 'beast' },
            { name: 'Waste Hyena', hp: 42, dmg: 14, speed: 138, scale: 0.95, type: 'beast' },
            { name: 'Grave Wolf', hp: 48, dmg: 14, speed: 142, scale: 1.0, type: 'beast' },
            { name: 'Orc Skirmisher', hp: 52, dmg: 15, speed: 125, scale: 1.05, type: 'skeleton' }
        ],
        toxic_catacombs: [
            { name: 'Chem Husk', hp: 40, dmg: 12, speed: 100, scale: 1.0, type: 'skeleton' },
            { name: 'Toxic Skull', hp: 18, dmg: 26, speed: 155, scale: 0.9, type: 'skull' },
            { name: 'Chem-Golem', hp: 140, dmg: 26, speed: 60, scale: 1.6, type: 'skeleton', elite: true },
            { name: 'Mire Toad', hp: 50, dmg: 13, speed: 95, scale: 1.0, type: 'beast' },
            { name: 'Root Wurm', hp: 72, dmg: 16, speed: 85, scale: 1.1, type: 'beast' },
            { name: 'Spore Bat', hp: 22, dmg: 16, speed: 150, scale: 0.85, type: 'flyer' },
            { name: 'Void Shade', hp: 40, dmg: 18, speed: 120, scale: 0.95, type: 'mage' }
        ],
        stone_crypt: [
            { name: 'Goblin Skeleton', hp: 25, dmg: 8, speed: 120, scale: 0.8, type: 'skeleton' },
            { name: 'Flying Fire Skull', hp: 16, dmg: 28, speed: 155, scale: 0.9, type: 'skull' },
            { name: 'Armored Skeleton', hp: 65, dmg: 14, speed: 85, scale: 1.1, type: 'skeleton', armored: true },
            { name: 'Skeleton Necromancer', hp: 45, dmg: 18, speed: 70, scale: 1.0, type: 'mage' },
            { name: 'Reanimated Patriarch Clint', hp: 130, dmg: 24, speed: 90, scale: 1.2, type: 'skeleton', elite: true },
            { name: 'Ash Raven', hp: 20, dmg: 18, speed: 158, scale: 0.85, type: 'flyer' },
            { name: 'Crystal Moth', hp: 18, dmg: 14, speed: 160, scale: 0.8, type: 'flyer' },
            { name: 'Tomb Spider', hp: 36, dmg: 12, speed: 130, scale: 0.9, type: 'beast' }
        ],
        citadel_darkness: [
            { name: 'Citadel Husk', hp: 60, dmg: 16, speed: 110, scale: 1.1, type: 'skeleton', armored: true },
            { name: 'Void Skull', hp: 24, dmg: 30, speed: 165, scale: 1.0, type: 'skull' },
            { name: 'Necro-Array Titan', hp: 180, dmg: 30, speed: 70, scale: 1.6, type: 'mage', elite: true },
            { name: 'Crystal Moth', hp: 18, dmg: 14, speed: 160, scale: 0.8, type: 'flyer' },
            { name: 'Briar Sprite', hp: 26, dmg: 15, speed: 145, scale: 0.8, type: 'flyer' },
            { name: 'Void Shade', hp: 40, dmg: 18, speed: 120, scale: 0.95, type: 'mage' },
            { name: 'Root Wurm', hp: 72, dmg: 16, speed: 85, scale: 1.1, type: 'beast' }
        ]
    };

    EnemyEntity.mobsForTheme = function (theme) {
        return EnemyEntity.THEME_MOBS[theme] || EnemyEntity.THEME_MOBS.stone_crypt;
    };

    window.GraveGainEnemyEntity = EnemyEntity;
    window.GraveGainLootItem = LootItem;
})();
