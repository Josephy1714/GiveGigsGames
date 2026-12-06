(function() {
    'use strict';

    // Visual-only trim helpers: edge highlights, glowing runes, kill-wear.
    // These only add decorative meshes/materials; they never move the rig.
    function edgeHighlightMat(hex) {
        return new THREE.MeshStandardMaterial({
            color: hex, emissive: hex, emissiveIntensity: 0.9,
            metalness: 0.4, roughness: 0.25
        });
    }
    function runeMat(hex) {
        return new THREE.MeshStandardMaterial({
            color: hex, emissive: hex, emissiveIntensity: 1.2,
            metalness: 0.2, roughness: 0.3
        });
    }
    // Thin bright strip along a blade edge (+Y length).
    function addEdgeStrip(parent, hex, len, xOff, zOff) {
        const strip = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, len, 0.34),
            edgeHighlightMat(hex)
        );
        strip.position.set(xOff, len * 0.5, zOff || 0);
        parent.add(strip);
        return strip;
    }
    // Small glowing rune stud / inlay.
    function addRuneStud(parent, hex, x, y, z, s) {
        const stud = new THREE.Mesh(
            new THREE.OctahedronGeometry(s || 0.45, 0),
            runeMat(hex)
        );
        stud.position.set(x, y, z);
        parent.add(stud);
        return stud;
    }
    // Dark scuffed nicks near the edge: static kill-wear look.
    var wearMat = null;
    function addWearNicks(parent, spots) {
        if (!wearMat) {
            wearMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.5, roughness: 0.9 });
        }
        for (const sp of spots) {
            const nick = new THREE.Mesh(new THREE.BoxGeometry(0.2, sp[3] || 1.1, 0.36), wearMat);
            nick.position.set(sp[0], sp[1], sp[2] || 0);
            nick.rotation.z = 0.12;
            parent.add(nick);
        }
    }

    class WeaponFactory {
        static buildWeapon(classType) {
            const ClassType = window.GraveGainGameData?.ClassType || {
                WARRIOR: 'warrior',
                TANK: 'tank',
                SUPPORT: 'support',
                MAGE: 'mage'
            };
            const group = new THREE.Group();

            if (classType === ClassType.WARRIOR) {
                // Steel Longsword
                const swordGroup = new THREE.Group();
                const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 4.0, 8), new THREE.MeshStandardMaterial({ color: 0x3d271d, roughness: 0.8 }));
                hilt.position.set(0, -2.0, 0);
                swordGroup.add(hilt);

                const guard = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.8, 1.2), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 }));
                swordGroup.add(guard);

                const blade = new THREE.Mesh(new THREE.BoxGeometry(1.0, 14.0, 0.3), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.15 }));
                blade.position.set(0, 7.0, 0);
                swordGroup.add(blade);
                // Visual trim: bright cutting edge, guard rune, scuffed kill-wear.
                addEdgeStrip(swordGroup, 0xf8fafc, 13.0, 0.52, 0);
                addRuneStud(swordGroup, 0x7c3aed, 0, 0, 0.75, 0.42);
                addWearNicks(swordGroup, [[-0.42, 4.5, 0, 1.2], [-0.42, 9.5, 0, 0.9]]);

                swordGroup.position.set(2.8, -2.8, -6.5);
                swordGroup.rotation.set(-Math.PI / 4, 0, -Math.PI / 7);
                group.add(swordGroup);
                group.mainHand = swordGroup;

                // Shield in Offhand
                const shieldGroup = new THREE.Group();
                const shieldPlate = new THREE.Mesh(new THREE.BoxGeometry(4.5, 7.0, 0.6), new THREE.MeshStandardMaterial({ color: 0x801020, metalness: 0.4, roughness: 0.5 }));
                const shieldRim = new THREE.Mesh(new THREE.BoxGeometry(4.9, 7.4, 0.4), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.2 }));
                shieldRim.position.z = -0.1;
                shieldGroup.add(shieldPlate);
                shieldGroup.add(shieldRim);

                shieldGroup.position.set(-3.2, -3.2, -6.0);
                shieldGroup.rotation.set(0, Math.PI / 6, 0);
                group.add(shieldGroup);
                group.offHand = shieldGroup;

            } else if (classType === ClassType.MAGE) {
                // Astral Staff
                const staffGroup = new THREE.Group();
                const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 18.0, 8), new THREE.MeshStandardMaterial({ color: 0x2d1a38, roughness: 0.7 }));
                staffGroup.add(shaft);

                const tip = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 0.8, roughness: 0.1 }));
                tip.position.set(0, 9.5, 0);
                staffGroup.add(tip);
                // Visual trim: orbiting rune halo + shaft inlay studs.
                const halo = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.16, 8, 24), runeMat(0xa855f7));
                halo.position.set(0, 9.5, 0);
                halo.rotation.x = Math.PI / 2.4;
                staffGroup.add(halo);
                addRuneStud(staffGroup, 0x22d3ee, 0, 4.5, 0.55, 0.38);
                addRuneStud(staffGroup, 0x22d3ee, 0, 0.5, 0.55, 0.38);

                staffGroup.position.set(2.6, -3.0, -7.0);
                staffGroup.rotation.set(-Math.PI / 5, 0, -Math.PI / 9);
                group.add(staffGroup);
                group.mainHand = staffGroup;
                group.gemTip = tip;

            } else if (classType === ClassType.TANK) {
                // Spiked Warhammer
                const hammerGroup = new THREE.Group();
                const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 12.0, 8), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 }));
                handle.position.set(0, -3.0, 0);
                hammerGroup.add(handle);

                const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(4.0, 4.0, 6.0), new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.85, roughness: 0.3 }));
                hammerHead.position.set(0, 4.0, 0);
                hammerGroup.add(hammerHead);
                // Visual trim: hot striking-face rims, rune stud, battered wear.
                const rimT = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 6.2), edgeHighlightMat(0xfdba74));
                rimT.position.set(0, 6.0, 0);
                hammerGroup.add(rimT);
                const rimB = rimT.clone();
                rimB.position.set(0, 2.0, 0);
                hammerGroup.add(rimB);
                addRuneStud(hammerGroup, 0xef4444, 0, 4.0, 3.1, 0.5);
                addWearNicks(hammerGroup, [[-1.6, 4.8, 2.9, 1.0], [1.4, 3.2, 2.9, 1.3]]);

                hammerGroup.position.set(2.9, -2.9, -6.8);
                hammerGroup.rotation.set(-Math.PI / 4.2, 0, -Math.PI / 6);
                group.add(hammerGroup);
                group.mainHand = hammerGroup;

                // Tower Shield
                const shieldGroup = new THREE.Group();
                const plate = new THREE.Mesh(new THREE.BoxGeometry(5.5, 9.5, 0.8), new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.9, roughness: 0.2 }));
                shieldGroup.add(plate);
                shieldGroup.position.set(-3.5, -3.2, -6.0);
                shieldGroup.rotation.set(0, Math.PI / 5, 0);
                group.add(shieldGroup);
                group.offHand = shieldGroup;

            } else {
                // Support Magitech Chem-Gun
                const gunGroup = new THREE.Group();
                const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 10.0, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 }));
                barrel.rotation.x = Math.PI / 2;
                gunGroup.add(barrel);

                const flask = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 4.0, 8), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.7, transparent: true, opacity: 0.8 }));
                flask.position.set(0, 1.2, -1.0);
                gunGroup.add(flask);
                // Visual trim: glowing barrel rails + rune sight + worn grip patch.
                const railL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 9.0), edgeHighlightMat(0x4ade80));
                railL.position.set(0.95, 0.55, -0.5);
                gunGroup.add(railL);
                const railR = railL.clone();
                railR.position.x = -0.95;
                gunGroup.add(railR);
                addRuneStud(gunGroup, 0xa3e635, 0, 1.35, -3.2, 0.36);
                addWearNicks(gunGroup, [[0, -1.4, 2.2, 1.4]]);

                gunGroup.position.set(2.4, -2.5, -6.5);
                group.add(gunGroup);
                group.mainHand = gunGroup;
            }

            return group;
        }

        static buildLootWeapon(weaponData) {
            const group = new THREE.Group();
            const mainHand = new THREE.Group();
            const tint = weaponData?.tintHex || 0xe2e8f0;
            const rarityHex = weaponData?.rarityHex || 0xffffff;
            const arch = weaponData?.archetype || 'katana';
            const emissiveInt = weaponData?.rarity === 'legendary' ? 0.55 : (weaponData?.rarity === 'epic' ? 0.35 : 0.18);

            const finish = () => {
                addRuneStud(mainHand, rarityHex, 0, -0.6, 0.8, 0.4);
                mainHand.position.set(2.8, -2.8, -6.5);
                mainHand.rotation.set(-Math.PI / 4, 0, -Math.PI / 7);
                group.add(mainHand);
                group.mainHand = mainHand;
                return group;
            };
            const entry = window.GGG_MODEL_CATALOG?.find(model => model.id === `gg3d-wpn-${arch}`);
            if (entry) {
                try {
                    const model = entry.build(THREE);
                    const ranged = arch === 'railgun' || arch === 'crossbow';
                    if (ranged) model.rotation.y = Math.PI / 2;
                    const bounds = new THREE.Box3().setFromObject(model);
                    const size = bounds.getSize(new THREE.Vector3());
                    const longest = Math.max(size.x, size.y, size.z);
                    if (longest > 0 && Number.isFinite(longest)) {
                        const length = arch === 'dagger' || arch === 'wand' ? 9 : ranged ? 12 : 17;
                        model.scale.setScalar(length / longest);
                        if (!ranged) model.position.y = -bounds.min.y * model.scale.y - 3;
                        mainHand.add(model);
                        return finish();
                    }
                } catch (_) { /* use the built-in mesh when the catalog model cannot load */ }
            }

            const metalMat = new THREE.MeshStandardMaterial({ color: tint, metalness: 0.85, roughness: 0.22, emissive: rarityHex, emissiveIntensity: emissiveInt });
            const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
            const glowMat = new THREE.MeshStandardMaterial({ color: rarityHex, emissive: rarityHex, emissiveIntensity: 0.85, roughness: 0.15 });

            if (arch === 'katana') {
                const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 3.6, 8), darkMat);
                hilt.position.y = -2;
                const blade = new THREE.Mesh(new THREE.BoxGeometry(0.45, 15.5, 0.22), metalMat);
                blade.position.y = 7.2;
                mainHand.add(hilt, blade);
            } else if (arch === 'greatsword') {
                const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 4.5, 8), darkMat);
                hilt.position.y = -2.5;
                const guard = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.0, 1.2), glowMat);
                const blade = new THREE.Mesh(new THREE.BoxGeometry(1.8, 17.0, 0.45), metalMat);
                blade.position.y = 8.5;
                mainHand.add(hilt, guard, blade);
            } else if (arch === 'battleaxe') {
                const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 14, 8), darkMat);
                const head = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.2, 0.7), metalMat);
                head.position.y = 5.0;
                mainHand.add(haft, head);
            } else if (arch === 'scythe') {
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 17, 8), darkMat);
                const blade = new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.4, 0.35), glowMat);
                blade.position.set(2.8, 7.6, 0);
                blade.rotation.z = -0.35;
                mainHand.add(pole, blade);
            } else if (arch === 'twinblade') {
                const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 5, 8), darkMat);
                const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.5, 0.25), metalMat);
                b1.position.y = 6.5;
                const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.5, 0.25), glowMat);
                b2.position.y = -6.5;
                mainHand.add(grip, b1, b2);
            } else if (arch === 'warhammer') {
                const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 13, 8), darkMat);
                const head = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.8, 5.5), metalMat);
                head.position.y = 5.2;
                mainHand.add(handle, head);
            } else if (arch === 'dagger') {
                const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 2.5, 8), darkMat);
                const blade = new THREE.Mesh(new THREE.ConeGeometry(0.7, 7.5, 4), metalMat);
                blade.position.y = 4.5;
                mainHand.add(hilt, blade);
            } else if (arch === 'halberd') {
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 18, 8), darkMat);
                const tip = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.5, 4), metalMat);
                tip.position.y = 10.5;
                const axe = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 0.4), glowMat);
                axe.position.set(1.5, 7.5, 0);
                mainHand.add(pole, tip, axe);
            } else if (arch === 'flail') {
                const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 9, 8), darkMat);
                const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 0), glowMat);
                orb.position.y = 6.2;
                mainHand.add(handle, orb);
            } else if (arch === 'wand' || arch === 'staff') {
                const len = arch === 'staff' ? 18 : 10;
                const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, len, 8), darkMat);
                const gem = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), glowMat);
                gem.position.y = len * 0.5 + 1.0;
                mainHand.add(shaft, gem);
            } else if (arch === 'claymore') {
                const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 4.5, 8), darkMat);
                hilt.position.y = -2.5;
                const guard = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.9, 1.0), glowMat);
                guard.rotation.z = 0.15;
                const blade = new THREE.Mesh(new THREE.BoxGeometry(1.5, 18.0, 0.4), metalMat);
                blade.position.y = 9.0;
                mainHand.add(hilt, guard, blade);
            } else if (arch === 'rapier') {
                const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 3.0, 8), darkMat);
                hilt.position.y = -2.0;
                const cup = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), glowMat);
                const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 16.0, 6), metalMat);
                blade.position.y = 8.0;
                mainHand.add(hilt, cup, blade);
            } else if (arch === 'spear') {
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 20, 8), darkMat);
                const tip = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.0, 4), glowMat);
                tip.position.y = 12.0;
                mainHand.add(pole, tip);
            } else if (arch === 'glaive') {
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 17, 8), darkMat);
                const blade = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.5, 0.35), glowMat);
                blade.position.set(0.3, 10.5, 0);
                blade.rotation.z = -0.18;
                mainHand.add(pole, blade);
            } else if (arch === 'crossbow') {
                const stock = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 10), darkMat);
                const bow = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.5, 0.8), glowMat);
                bow.position.z = -3.8;
                mainHand.add(stock, bow);
            } else if (arch === 'chakram') {
                const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.45, 8, 20), glowMat);
                const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 0), metalMat);
                mainHand.add(ring, core);
            } else if (arch === 'trident') {
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 18, 8), darkMat);
                const bar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.6, 0.6), glowMat);
                bar.position.y = 9.0;
                const p1 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 4.0, 4), metalMat);
                p1.position.set(0, 11.2, 0);
                const p2 = p1.clone(); p2.position.set(-1.8, 10.8, 0);
                const p3 = p1.clone(); p3.position.set(1.8, 10.8, 0);
                mainHand.add(pole, bar, p1, p2, p3);
            } else if (arch === 'grimoire') {
                const cover = new THREE.Mesh(new THREE.BoxGeometry(4.5, 5.8, 1.4), darkMat);
                const rune = new THREE.Mesh(new THREE.OctahedronGeometry(1.3, 0), glowMat);
                rune.position.z = 1.0;
                mainHand.add(cover, rune);
            } else {
                // railgun
                const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 12), darkMat);
                const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 10, 8), glowMat);
                coil.rotation.x = Math.PI / 2;
                coil.position.y = 0.6;
                mainHand.add(body, coil);
            }

            // Visual trim (no rig/layout change): rarity edge glow, hilt rune,
            // and scuffed kill-wear nicks on bladed archetypes.
            const bladeArches = ['katana', 'greatsword', 'battleaxe', 'scythe', 'twinblade', 'warhammer', 'dagger', 'halberd', 'claymore', 'rapier', 'spear', 'glaive'];
            if (bladeArches.indexOf(arch) !== -1) {
                addEdgeStrip(mainHand, rarityHex, 11.0, 0.55, 0);
                addWearNicks(mainHand, [[-0.5, 3.5, 0, 1.1], [-0.5, 8.0, 0, 0.85]]);
            } else {
                const haloTrim = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.14, 8, 24), runeMat(rarityHex));
                haloTrim.position.y = 6.2;
                haloTrim.rotation.x = Math.PI / 2.2;
                mainHand.add(haloTrim);
            }
            return finish();
        }
    }

    window.GraveGainWeaponFactory = WeaponFactory;
})();
