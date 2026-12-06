// BattleSharks 3D — Articulated Creatures, Enemies & Bosses
window.BSCreatures = (() => {
    'use strict';

    // three r128 has no CapsuleGeometry — approximate with a lathed cylinder
    if (typeof THREE !== 'undefined' && !THREE.CapsuleGeometry) {
        THREE.CapsuleGeometry = class CapsuleGeometry extends THREE.CylinderGeometry {
            constructor(radius = 0.5, length = 1, capSegments = 4, radialSegments = 8) {
                super(radius, radius, length + radius * 2, radialSegments, 1, false);
            }
        };
    }

    function buildPlushieCompanion(scene) {
        const g = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
        const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x020617 });

        const body = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 12), bodyMat);
        body.scale.set(0.95, 0.9, 1.5);
        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 10), bellyMat);
        belly.scale.set(0.85, 0.5, 1.3);
        belly.position.y = -0.22;
        const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.65, 6), bodyMat);
        dorsal.position.set(0, 0.65, 0.1);
        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), eyeMat);
        eyeL.position.set(-0.35, 0.15, -0.65);
        const eyeR = eyeL.clone();
        eyeR.position.x = 0.35;

        g.add(body, belly, dorsal, eyeL, eyeR);
        g.visible = false;
        scene.add(g);
        return g;
    }

    function attachWeakPointRing(parentMesh, radius = 1.8, zOffset = -2.0) {
        const ring = new THREE.Mesh(
            new THREE.RingGeometry(radius * 0.75, radius, 24),
            new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
        );
        ring.position.set(0, 0.4, zOffset);
        parentMesh.add(ring);
        return ring;
    }

    function makeMat(color, opts = {}) {
        return new THREE.MeshStandardMaterial({
            color,
            metalness: opts.metalness ?? 0.55,
            roughness: opts.roughness ?? 0.35,
            emissive: opts.emissive ?? 0x000000,
            emissiveIntensity: opts.emissiveIntensity ?? 0
        });
    }

    function makeGlow(color) {
        return new THREE.MeshBasicMaterial({ color });
    }

    /** Build a fully articulated enemy mesh + anim part refs. */
    function buildEnemyMesh(type) {
        const group = new THREE.Group();
        const anim = {
            rotors: [],
            thrusters: [],
            claws: [],
            tentacles: [],
            limbs: [],
            jaw: null,
            eye: null,
            core: null,
            ring: null,
            tail: null,
            wings: [],
            telegraph: null
        };

        const id = type.id;
        const s = type.size;

        // Shared attack telegraph disc (hidden until charging)
        const tele = new THREE.Mesh(
            new THREE.RingGeometry(s * 0.9, s * 1.35, 28),
            new THREE.MeshBasicMaterial({ color: 0xff3355, side: THREE.DoubleSide, transparent: true, opacity: 0 })
        );
        tele.rotation.x = Math.PI / 2;
        tele.position.y = 0.2;
        group.add(tele);
        anim.telegraph = tele;

        if (id === 'mine') {
            const shell = new THREE.Mesh(new THREE.SphereGeometry(s * 0.72, 20, 16), makeMat(0x334155, { metalness: 0.88, roughness: 0.22 }));
            const core = new THREE.Mesh(new THREE.SphereGeometry(s * 0.32, 12, 10), makeGlow(0xff0033));
            anim.core = core;
            group.add(shell, core);
            const spikeMat = makeMat(0x94a3b8, { metalness: 0.9, roughness: 0.2 });
            for (let i = 0; i < 14; i++) {
                const spike = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.05, 6), spikeMat);
                const phi = Math.acos(1 - 2 * (i + 0.5) / 14);
                const theta = Math.PI * (1 + Math.sqrt(5)) * i;
                spike.position.setFromSphericalCoords(s * 0.78, phi, theta);
                spike.lookAt(0, 0, 0);
                spike.rotateX(Math.PI);
                group.add(spike);
                anim.limbs.push(spike);
            }
        } else if (id === 'toxic') {
            const barrel = new THREE.Mesh(
                new THREE.CylinderGeometry(s * 0.55, s * 0.58, s * 1.45, 18),
                makeMat(0x84cc16, { metalness: 0.35, roughness: 0.4, emissive: 0x3f6212, emissiveIntensity: 0.35 })
            );
            anim.core = barrel;
            const skull = new THREE.Mesh(new THREE.SphereGeometry(s * 0.22, 10, 8), makeGlow(0xfef08a));
            skull.position.set(0, s * 0.15, s * 0.52);
            const rimMat = makeMat(0x1e293b, { metalness: 0.85 });
            [-0.55, 0, 0.55].forEach((y) => {
                const rim = new THREE.Mesh(new THREE.TorusGeometry(s * 0.57, 0.09, 8, 20), rimMat);
                rim.rotation.x = Math.PI / 2;
                rim.position.y = y * s;
                group.add(rim);
            });
            // Leak drip nodes
            for (let i = 0; i < 3; i++) {
                const drip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), makeGlow(0xa3e635));
                drip.position.set((i - 1) * 0.35, -s * 0.7, 0);
                group.add(drip);
                anim.limbs.push(drip);
            }
            group.add(barrel, skull);
        } else if (id === 'diver') {
            const suit = makeMat(0x0f172a, { metalness: 0.45, roughness: 0.45 });
            const armor = makeMat(0x0ea5e9, { metalness: 0.75, roughness: 0.22 });
            const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 0.85, 6, 12), suit);
            const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 14), armor);
            helmet.position.y = 1.05;
            const visor = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.28, 0.22), makeGlow(0xff0055));
            visor.position.set(0, 1.08, -0.38);
            anim.eye = visor;
            [-0.28, 0.28].forEach((x) => {
                const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.15, 10), armor);
                tank.position.set(x, 0.15, 0.48);
                group.add(tank);
            });
            // Articulated arms + gun
            const armL = new THREE.Group();
            armL.position.set(-0.75, 0.35, 0);
            const upperL = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.45, 4, 8), suit);
            upperL.rotation.z = 0.4;
            armL.add(upperL);
            anim.limbs.push(armL);

            const armR = new THREE.Group();
            armR.position.set(0.75, 0.25, -0.1);
            const upperR = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.5, 4, 8), suit);
            const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.55, 8), armor);
            gun.rotation.x = Math.PI / 2;
            gun.position.set(0, -0.15, -0.85);
            armR.add(upperR, gun);
            anim.limbs.push(armR);
            anim.claws.push(armR);

            // Jet thruster boots
            [-0.28, 0.28].forEach((x) => {
                const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.55, 8), armor);
                boot.position.set(x, -1.05, 0.1);
                const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 8), makeGlow(0x38bdf8));
                flame.rotation.x = Math.PI;
                flame.position.set(x, -1.45, 0.1);
                group.add(boot, flame);
                anim.thrusters.push(flame);
            });

            // Propeller pack
            const prop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.18), armor);
            prop.position.set(0, 0.2, 0.75);
            anim.rotors.push(prop);
            group.add(torso, helmet, visor, armL, armR, prop);
        } else if (id === 'sentinel') {
            const hull = makeMat(0xf43f5e, { metalness: 0.8, roughness: 0.22 });
            const dark = makeMat(0x0f172a, { metalness: 0.9, roughness: 0.25 });
            const core = new THREE.Mesh(new THREE.IcosahedronGeometry(s * 0.55, 1), hull);
            anim.core = core;
            const ring = new THREE.Mesh(new THREE.TorusGeometry(s * 0.85, 0.12, 10, 32), dark);
            anim.ring = ring;
            const eye = new THREE.Mesh(new THREE.SphereGeometry(s * 0.28, 12, 10), makeGlow(0xff0055));
            eye.position.z = -s * 0.55;
            anim.eye = eye;
            [-1, 1].forEach((side) => {
                const pod = new THREE.Group();
                const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 2.0, 10), dark);
                barrel.rotation.x = Math.PI / 2;
                const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), makeGlow(0xff6688));
                muzzle.position.z = -1.15;
                pod.add(barrel, muzzle);
                pod.position.set(side * s * 0.9, 0, 0);
                group.add(pod);
                anim.thrusters.push(muzzle);
                anim.limbs.push(pod);
            });
            // Hover vanes
            for (let i = 0; i < 4; i++) {
                const vane = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, s * 1.1), dark);
                vane.rotation.y = (i / 4) * Math.PI * 2;
                anim.rotors.push(vane);
                group.add(vane);
            }
            group.add(core, ring, eye);
        } else if (id === 'scorpion') {
            const carapace = makeMat(0x854d0e, { metalness: 0.35, roughness: 0.55 });
            const clawMat = makeMat(0xa16207, { metalness: 0.4, roughness: 0.45 });
            const body = new THREE.Mesh(new THREE.SphereGeometry(s * 0.55, 16, 12), carapace);
            body.scale.set(1.1, 0.7, 1.6);
            const head = new THREE.Mesh(new THREE.SphereGeometry(s * 0.35, 12, 10), carapace);
            head.position.set(0, 0.15, -s * 0.85);
            // Claws
            [-1, 1].forEach((side) => {
                const claw = new THREE.Group();
                claw.position.set(side * s * 0.75, -0.1, -s * 0.4);
                const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.9, 4, 8), clawMat);
                arm.rotation.z = -side * 0.7;
                const pincer = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 6), clawMat);
                pincer.rotation.z = -side * 1.2;
                pincer.position.set(side * 0.55, -0.15, -0.55);
                claw.add(arm, pincer);
                group.add(claw);
                anim.claws.push(claw);
            });
            // Segmented stinger tail
            const tail = new THREE.Group();
            tail.position.set(0, 0.4, s * 0.7);
            let prev = tail;
            for (let i = 0; i < 5; i++) {
                const seg = new THREE.Mesh(new THREE.SphereGeometry(0.28 - i * 0.03, 10, 8), carapace);
                seg.position.set(0, 0.35 + i * 0.15, 0.45);
                prev.add(seg);
                prev = seg;
                anim.limbs.push(seg);
            }
            const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.85, 6), makeGlow(0xf97316));
            stinger.rotation.x = -1.1;
            stinger.position.set(0, 0.5, 0.35);
            prev.add(stinger);
            anim.tail = tail;
            group.add(body, head, tail);
        } else if (id === 'jawfish') {
            const bone = makeMat(0x94a3b8, { metalness: 0.55, roughness: 0.4 });
            const dark = makeMat(0x334155, { metalness: 0.5, roughness: 0.45 });
            const torso = new THREE.Mesh(new THREE.SphereGeometry(s * 0.55, 18, 14), bone);
            torso.scale.set(0.85, 0.75, 1.7);
            const jaw = new THREE.Group();
            jaw.position.set(0, -0.35, -s * 0.9);
            const lower = new THREE.Mesh(new THREE.BoxGeometry(s * 0.9, 0.35, s * 0.7), dark);
            for (let t = 0; t < 6; t++) {
                const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 5), makeGlow(0xf8fafc));
                tooth.position.set((t - 2.5) * 0.22, 0.25, -0.15);
                lower.add(tooth);
            }
            jaw.add(lower);
            anim.jaw = jaw;
            const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 6), bone);
            dorsal.scale.set(0.2, 1, 1.2);
            dorsal.position.set(0, s * 0.55, 0);
            const tail = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 6), bone);
            tail.scale.set(0.18, 1, 1);
            tail.rotation.x = Math.PI / 2;
            tail.position.z = s * 1.05;
            anim.tail = tail;
            [-1, 1].forEach((side) => {
                const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), makeGlow(0xef4444));
                eye.position.set(side * 0.55, 0.25, -s * 0.7);
                group.add(eye);
                if (side > 0) anim.eye = eye;
            });
            group.add(torso, jaw, dorsal, tail);
        } else if (id === 'cyclops') {
            const relic = makeMat(0x3b0764, { metalness: 0.55, roughness: 0.35, emissive: 0x2e1065, emissiveIntensity: 0.25 });
            const body = new THREE.Mesh(new THREE.SphereGeometry(s * 0.65, 20, 16), relic);
            body.scale.set(1, 0.85, 1.55);
            anim.core = body;
            const eye = new THREE.Mesh(new THREE.SphereGeometry(s * 0.38, 16, 14), makeGlow(0xf97316));
            eye.position.set(0, 0.25, -s * 0.9);
            anim.eye = eye;
            const iris = new THREE.Mesh(new THREE.SphereGeometry(s * 0.16, 10, 8), makeGlow(0x020617));
            iris.position.set(0, 0.25, -s * 1.15);
            [-1, 1].forEach((side) => {
                const wing = new THREE.Group();
                wing.position.set(side * s * 0.3, 0.3, 0.2);
                const membrane = new THREE.Mesh(new THREE.ConeGeometry(s * 1.0, s * 2.4, 5), relic);
                membrane.scale.set(0.12, 1, 1.15);
                membrane.rotation.z = -side * 1.25;
                wing.add(membrane);
                group.add(wing);
                anim.wings.push(wing);
            });
            // Tendril trail
            for (let i = 0; i < 4; i++) {
                const tend = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 1.4 + i * 0.2, 4, 8), relic);
                tend.position.set((i - 1.5) * 0.35, -0.6, s * 0.9);
                group.add(tend);
                anim.tentacles.push(tend);
            }
            group.add(body, eye, iris);
        } else {
            const body = new THREE.Mesh(
                new THREE.SphereGeometry(s * 0.65, 16, 12),
                makeMat(type.color, { metalness: 0.6, roughness: 0.3 })
            );
            body.scale.set(0.85, 0.75, 1.8);
            const visor = new THREE.Mesh(new THREE.SphereGeometry(s * 0.32, 10, 10), makeGlow(0xff0055));
            visor.position.z = -s * 0.95;
            anim.eye = visor;
            group.add(body, visor);
        }

        return { group, anim };
    }

    /** Build a roster-indexed boss with rich articulated parts. */
    function buildBossMesh(roster, index = 0) {
        const entry = roster[index % roster.length];
        const group = new THREE.Group();
        const anim = {
            eye: null,
            jaw: null,
            fins: [],
            pods: [],
            tentacles: [],
            rotors: [],
            ribs: [],
            weakRing: null,
            glowParts: [],
            phaseAura: null
        };

        const hullMat = makeMat(entry.color, { metalness: 0.85, roughness: 0.22 });
        const ribMat = makeMat(0x475569, { metalness: 0.9, roughness: 0.18 });
        const glowMat = makeGlow(entry.glow);

        const kind = index % 6;

        if (kind === 0) {
            // Leviathan Mecha-Sub
            const hull = new THREE.Mesh(new THREE.SphereGeometry(5.5, 32, 22), hullMat);
            hull.scale.set(1.15, 0.88, 2.7);
            for (let r = -8; r <= 8; r += 3.2) {
                const rib = new THREE.Mesh(new THREE.TorusGeometry(5.4, 0.32, 8, 28), ribMat);
                rib.position.z = r;
                group.add(rib);
                anim.ribs.push(rib);
            }
            const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.2, 3.5), ribMat);
            bridge.position.set(0, 3.8, -4);
            const eye = new THREE.Mesh(new THREE.SphereGeometry(1.7, 18, 16), glowMat);
            eye.position.set(0, 0.5, -13.5);
            anim.eye = eye;
            const fin = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7, 8), hullMat);
            fin.scale.set(0.18, 1, 1.4);
            fin.position.set(0, 6.2, 1);
            anim.fins.push(fin);
            [-1, 1].forEach((side) => {
                const pod = new THREE.Group();
                const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.2, 6.2, 14), ribMat);
                cyl.rotation.x = Math.PI / 2;
                const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), glowMat);
                muzzle.position.z = -3.4;
                pod.add(cyl, muzzle);
                pod.position.set(side * 6.8, -0.4, 0);
                group.add(pod);
                anim.pods.push(pod);
                anim.glowParts.push(muzzle);
            });
            // Rear propellers
            for (let i = 0; i < 3; i++) {
                const prop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 0.35), ribMat);
                prop.position.set(0, (i - 1) * 1.2, 13);
                anim.rotors.push(prop);
                group.add(prop);
            }
            group.add(hull, bridge, eye, fin);
        } else if (kind === 1) {
            // Kraken
            const mantle = new THREE.Mesh(new THREE.SphereGeometry(6.2, 28, 20), hullMat);
            mantle.scale.set(1.2, 1.1, 1.4);
            const beak = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.8, 8), glowMat);
            beak.rotation.x = Math.PI;
            beak.position.set(0, -1.2, -6.5);
            anim.jaw = beak;
            const eye = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 14), glowMat);
            eye.position.set(1.8, 1.5, -4.5);
            anim.eye = eye;
            for (let i = 0; i < 8; i++) {
                const tent = new THREE.Group();
                const ang = (i / 8) * Math.PI * 2;
                tent.position.set(Math.cos(ang) * 3.5, -2.5, Math.sin(ang) * 2.5);
                let parent = tent;
                for (let s = 0; s < 6; s++) {
                    const seg = new THREE.Mesh(
                        new THREE.CapsuleGeometry(0.55 - s * 0.06, 1.6, 4, 8),
                        hullMat
                    );
                    seg.position.set(0, -1.4, 0.15);
                    parent.add(seg);
                    parent = seg;
                }
                group.add(tent);
                anim.tentacles.push(tent);
            }
            group.add(mantle, beak, eye);
        } else if (kind === 2) {
            // Megalodon cyber
            const body = new THREE.Mesh(new THREE.SphereGeometry(5.8, 28, 20), hullMat);
            body.scale.set(0.95, 0.8, 2.8);
            const jaw = new THREE.Group();
            jaw.position.set(0, -1.8, -12);
            const lower = new THREE.Mesh(new THREE.BoxGeometry(7, 1.4, 5), ribMat);
            for (let t = 0; t < 10; t++) {
                const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 5), makeGlow(0xf8fafc));
                tooth.position.set((t - 4.5) * 0.55, 0.9, -1.2);
                lower.add(tooth);
            }
            jaw.add(lower);
            anim.jaw = jaw;
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10), glowMat);
            eye.position.set(2.2, 1.2, -10);
            anim.eye = eye;
            const dorsal = new THREE.Mesh(new THREE.ConeGeometry(2.2, 7.5, 8), hullMat);
            dorsal.scale.set(0.18, 1, 1.3);
            dorsal.position.set(0, 6.5, 0);
            anim.fins.push(dorsal);
            const tail = new THREE.Mesh(new THREE.ConeGeometry(3.5, 8, 8), hullMat);
            tail.scale.set(0.15, 1, 1);
            tail.rotation.x = Math.PI / 2;
            tail.position.z = 14;
            anim.fins.push(tail);
            group.add(body, jaw, eye, dorsal, tail);
        } else if (kind === 3) {
            // Mosasaur
            const body = new THREE.Mesh(new THREE.CapsuleGeometry(3.2, 14, 8, 16), hullMat);
            body.rotation.x = Math.PI / 2;
            const head = new THREE.Mesh(new THREE.SphereGeometry(3.4, 18, 14), hullMat);
            head.scale.set(0.9, 0.75, 1.5);
            head.position.z = -10;
            const jaw = new THREE.Group();
            jaw.position.set(0, -1.2, -13);
            jaw.add(new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.1, 4), ribMat));
            anim.jaw = jaw;
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), glowMat);
            eye.position.set(1.6, 0.8, -12);
            anim.eye = eye;
            [-1, 1].forEach((side) => {
                const flipper = new THREE.Mesh(new THREE.ConeGeometry(1.8, 5.5, 6), hullMat);
                flipper.scale.set(0.15, 1, 1.2);
                flipper.position.set(side * 4.5, -1, -2);
                flipper.rotation.z = -side * 1.1;
                group.add(flipper);
                anim.fins.push(flipper);
            });
            group.add(body, head, jaw, eye);
        } else if (kind === 4) {
            // Colossus behemoth mech
            const chassis = new THREE.Mesh(new THREE.BoxGeometry(10, 7, 16), hullMat);
            const dome = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 12), ribMat);
            dome.position.set(0, 5.5, -2);
            const eye = new THREE.Mesh(new THREE.SphereGeometry(1.8, 14, 12), glowMat);
            eye.position.set(0, 5.2, -5);
            anim.eye = eye;
            for (let i = 0; i < 4; i++) {
                const leg = new THREE.Group();
                const ang = (i / 4) * Math.PI * 2 + 0.4;
                leg.position.set(Math.cos(ang) * 5, -2, Math.sin(ang) * 5);
                const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 3.5, 4, 8), ribMat);
                thigh.rotation.z = Math.cos(ang) * 0.5;
                leg.add(thigh);
                group.add(leg);
                anim.limbs = anim.limbs || [];
                anim.fins.push(leg);
            }
            [-1, 1].forEach((side) => {
                const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 4, 10), ribMat);
                turret.rotation.x = Math.PI / 2;
                turret.position.set(side * 5.5, 2, -6);
                group.add(turret);
                anim.pods.push(turret);
            });
            const aura = new THREE.Mesh(
                new THREE.TorusGeometry(9, 0.25, 8, 40),
                new THREE.MeshBasicMaterial({ color: entry.glow, transparent: true, opacity: 0.45 })
            );
            aura.rotation.x = Math.PI / 2;
            anim.phaseAura = aura;
            group.add(chassis, dome, eye, aura);
        } else {
            // Scourge destroyer
            const hull = new THREE.Mesh(new THREE.ConeGeometry(5.5, 22, 6), hullMat);
            hull.rotation.x = Math.PI / 2;
            const eye = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 14), glowMat);
            eye.position.set(0, 0, -10);
            anim.eye = eye;
            for (let i = 0; i < 6; i++) {
                const blade = new THREE.Mesh(new THREE.BoxGeometry(0.4, 8, 1.2), ribMat);
                blade.rotation.z = (i / 6) * Math.PI * 2;
                blade.position.z = 2;
                group.add(blade);
                anim.rotors.push(blade);
            }
            for (let i = 0; i < 5; i++) {
                const tend = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 4, 4, 8), hullMat);
                tend.position.set((i - 2) * 1.4, -3, 8);
                group.add(tend);
                anim.tentacles.push(tend);
            }
            group.add(hull, eye);
        }

        anim.weakRing = attachWeakPointRing(group, 3.2, kind === 1 ? -5 : -11);
        anim.glowParts.push(anim.eye);

        group.userData.bossName = entry.name;
        group.userData.bossGlow = entry.glow;
        group.userData.bossColor = entry.color;
        return { group, anim, entry };
    }

    /** Per-frame idle / combat animation for enemies. */
    function animateEnemyParts(anim, dt, t, stateName, telegraphT) {
        if (!anim) return;
        if (anim.rotors) {
            for (const r of anim.rotors) {
                r.rotation.z = (r.rotation.z || 0) + dt * (stateName === 'chase' ? 14 : 6);
                r.rotation.y = (r.rotation.y || 0) + dt * 3;
            }
        }
        if (anim.ring) anim.ring.rotation.x += dt * 2.4;
        if (anim.ring) anim.ring.rotation.y += dt * 1.6;
        if (anim.core && anim.core.material && anim.core.material.emissiveIntensity !== undefined) {
            anim.core.material.emissiveIntensity = 0.2 + Math.sin(t * 6) * 0.15;
        }
        if (anim.eye && anim.eye.scale) {
            const pulse = 1 + Math.sin(t * 8) * 0.08;
            anim.eye.scale.setScalar(pulse);
        }
        if (anim.jaw) {
            anim.jaw.rotation.x = stateName === 'attack' || stateName === 'charge'
                ? Math.sin(t * 14) * 0.55
                : Math.sin(t * 3) * 0.12;
        }
        if (anim.tail) {
            anim.tail.rotation.y = Math.sin(t * 5) * 0.35;
            anim.tail.rotation.x = Math.sin(t * 3.5) * 0.15;
        }
        if (anim.claws) {
            anim.claws.forEach((c, i) => {
                c.rotation.y = Math.sin(t * 4 + i) * (stateName === 'attack' ? 0.7 : 0.25);
                c.rotation.z = Math.sin(t * 3 + i * 1.3) * 0.2;
            });
        }
        if (anim.wings) {
            anim.wings.forEach((w, i) => {
                w.rotation.z = Math.sin(t * 5 + i * Math.PI) * 0.45;
            });
        }
        if (anim.tentacles) {
            anim.tentacles.forEach((ten, i) => {
                ten.rotation.x = Math.sin(t * 3 + i) * 0.4;
                ten.rotation.z = Math.cos(t * 2.5 + i * 0.7) * 0.35;
            });
        }
        if (anim.thrusters) {
            anim.thrusters.forEach((th, i) => {
                const boost = stateName === 'chase' || stateName === 'charge' ? 1.4 : 0.7;
                th.scale.setScalar(boost + Math.sin(t * 20 + i) * 0.25);
            });
        }
        if (anim.limbs && anim.limbs.length && !anim.claws?.length) {
            anim.limbs.forEach((l, i) => {
                if (l.rotation) l.rotation.z = Math.sin(t * 4 + i * 0.8) * 0.2;
            });
        }
        if (anim.telegraph) {
            const show = telegraphT > 0;
            anim.telegraph.material.opacity = show ? Math.min(0.85, telegraphT * 1.4) : 0;
            if (show) {
                const s = 1 + (1 - Math.min(1, telegraphT)) * 1.8;
                anim.telegraph.scale.set(s, s, s);
                anim.telegraph.rotation.z += dt * 4;
            }
        }
    }

    /** Per-frame boss body animation by phase. */
    function animateBossParts(anim, dt, t, phase, attackName) {
        if (!anim) return;
        if (anim.rotors) {
            anim.rotors.forEach((r) => {
                r.rotation.z += dt * (4 + phase * 3);
            });
        }
        if (anim.ribs) {
            anim.ribs.forEach((r, i) => {
                r.rotation.z = Math.sin(t * 2 + i) * 0.08;
            });
        }
        if (anim.eye) {
            const pulse = 1 + Math.sin(t * (6 + phase * 2)) * (0.1 + phase * 0.05);
            anim.eye.scale.setScalar(pulse);
        }
        if (anim.jaw) {
            const chomp = attackName === 'bite' || attackName === 'charge'
                ? Math.sin(t * 12) * 0.7
                : Math.sin(t * 2.2) * 0.15;
            anim.jaw.rotation.x = chomp;
        }
        if (anim.fins) {
            anim.fins.forEach((f, i) => {
                f.rotation.y = Math.sin(t * 3 + i) * 0.2;
                if (f.rotation.z !== undefined) f.rotation.z += Math.sin(t * 2 + i) * 0.01;
            });
        }
        if (anim.pods) {
            anim.pods.forEach((p, i) => {
                p.rotation.y = Math.sin(t * 1.5 + i) * 0.25;
            });
        }
        if (anim.tentacles) {
            anim.tentacles.forEach((ten, i) => {
                ten.rotation.x = Math.sin(t * (2.5 + phase * 0.5) + i * 0.9) * (0.55 + phase * 0.15);
                ten.rotation.z = Math.cos(t * 2 + i) * 0.45;
            });
        }
        if (anim.weakRing) {
            anim.weakRing.rotation.z += dt * 2;
            anim.weakRing.material.opacity = 0.55 + Math.sin(t * 5) * 0.3;
        }
        if (anim.phaseAura) {
            anim.phaseAura.rotation.z += dt * (1 + phase);
            anim.phaseAura.material.opacity = 0.25 + phase * 0.2 + Math.sin(t * 4) * 0.1;
            const sc = 1 + phase * 0.15 + Math.sin(t * 3) * 0.05;
            anim.phaseAura.scale.set(sc, sc, sc);
        }
    }

    return {
        buildPlushieCompanion,
        attachWeakPointRing,
        buildEnemyMesh,
        buildBossMesh,
        animateEnemyParts,
        animateBossParts
    };
})();
