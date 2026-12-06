(function () {
    'use strict';

    /**
     * FPCombatFeel: Procedural first-person camera mechanics (breathing,
     * head-bob, stamina sway, hit-stop) and multi-combo weapon animations
     * (overhead, horizontal L/R, diagonal cleave, power slam, block/parry)
     * for GraveGain 3DA.
     */
    const FPCombatFeel = {
        time: 0,
        comboStep: 0,
        swingTimer: 0,
        swingDuration: 0.28,
        swingType: 'slashR',
        hitStopTimer: 0,
        recoilTimer: 0,
        blocking: false,
        viewmodel: null,
        bladeMesh: null,
        trailMesh: null,

        homePos: null,
        homeRot: null,

        init(camera) {
            if (!camera) return;
            this.baseFov = camera.fov || 68;
            this.adoptViewmodel(camera);
        },

        // Single-viewmodel rule: the animator never builds its own weapon.
        // It adopts the WeaponFactory rig already parented to the camera
        // (flagged userData.isViewmodel by game-runtime), so only ONE set of
        // weapons is ever visible in first person.
        adoptViewmodel(camera) {
            if (!camera) return;
            let adopted = null;
            try {
                adopted = (camera.children || []).find(function (c) {
                    return c && c.userData && c.userData.isViewmodel;
                }) || null;
            } catch (_) { adopted = null; }
            if (!adopted) {
                adopted = new THREE.Group();
                adopted.visible = false;
            }
            if (this.trailMesh && this.trailMesh.parent) {
                try { this.trailMesh.parent.remove(this.trailMesh); } catch (_) {}
            }
            if (this.trailCore && this.trailCore.parent) {
                try { this.trailCore.parent.remove(this.trailCore); } catch (_) {}
            }
            if (this.impactFlash && this.impactFlash.parent) {
                try { this.impactFlash.parent.remove(this.impactFlash); } catch (_) {}
            }
            // Layered swing trail: narrow steel-blue sheet + thin hot core
            // streak. Kept small and dim so additive blending reads as a
            // glint, not a white flag.
            const trail = new THREE.Mesh(
                new THREE.PlaneGeometry(0.55, 2.6),
                new THREE.MeshBasicMaterial({
                    color: 0x2563eb, transparent: true, opacity: 0,
                    side: THREE.DoubleSide, depthWrite: false,
                    blending: THREE.AdditiveBlending
                })
            );
            trail.position.set(1.6, -0.9, -8.5);
            trail.rotation.set(0.15, -0.25, 0.9);
            adopted.add(trail);
            this.trailMesh = trail;
            const core = new THREE.Mesh(
                new THREE.PlaneGeometry(0.32, 2.0),
                new THREE.MeshBasicMaterial({
                    color: 0xbae6fd, transparent: true, opacity: 0,
                    side: THREE.DoubleSide, depthWrite: false,
                    blending: THREE.AdditiveBlending
                })
            );
            core.position.set(1.7, -0.85, -8.6);
            core.rotation.set(0.15, -0.25, 0.9);
            adopted.add(core);
            this.trailCore = core;
            // Impact flash: hot radial pop shown on hit-stop / recoil.
            const flash = new THREE.Mesh(
                new THREE.PlaneGeometry(6.5, 6.5),
                new THREE.MeshBasicMaterial({
                    color: 0xfde68a, transparent: true, opacity: 0,
                    side: THREE.DoubleSide, depthWrite: false,
                    blending: THREE.AdditiveBlending
                })
            );
            flash.position.set(1.6, -0.4, -9.5);
            adopted.add(flash);
            this.impactFlash = flash;
            this.viewmodel = adopted;
            this.homePos = (adopted.position || new THREE.Vector3()).clone();
            this.homeRot = new THREE.Euler().setFromQuaternion(
                adopted.quaternion || new THREE.Quaternion()
            );
            this.swingTimer = 0;
            this.recoilTimer = 0;
            // Drop previous hands with their old rig (avoids GPU leaks).
            if (this.hands) {
                for (const h of this.hands) {
                    try { if (h.group.parent) h.group.parent.remove(h.group); } catch (_) {}
                    h.group.traverse(o => {
                        if (o.isMesh) {
                            try { o.geometry.dispose(); } catch (_) {}
                            try { Array.isArray(o.material) ? o.material.forEach(m => m.dispose && m.dispose()) : o.material.dispose && o.material.dispose(); } catch (_) {}
                        }
                    });
                }
            }
            this.handKey = null;
            this.hands = null;
            this.handCurl = 0.35;
            this._prevRot = null;
            this.buildHands();
        },

        // First-person hands that grip the weapon. Humans get 5 digits
        // (4 fingers + thumb); elves, dwarves and orcs get 4 (3 + thumb).
        // Armor follows progression: bare skin -> gloves/mitts ->
        // gauntlets -> runed gauntlets (armory health ranks + tank bulk +
        // ironclad perk). Hands are children of the viewmodel, so every
        // swing, recoil and block moves weapon AND hands together.
        handTier() {
            let tier = 0;
            let cls = null;
            let race = 'human';
            try {
                const g = window.GraveGainGame;
                const p = g && g.player;
                cls = p && p.classType;
                const ranks = (g && g.armoryRanks && g.armoryRanks.health) || 0;
                const iron = !!(p && typeof p.hasPerk === 'function' && p.hasPerk('ironclad'));
                race = (p && p.race) || 'human';
                let score = ranks + (cls === 'tank' ? 2 : 0) + (iron ? 2 : 0);
                if (score <= 0) tier = 0;
                else if (score <= 2) tier = 1;
                else if (score <= 4) tier = 2;
                else tier = 3;
            } catch (_) { tier = 0; }
            return { tier, cls, race, key: race + '|' + cls + '|' + tier };
        },

        buildHands() {
            if (!this.viewmodel || typeof THREE === 'undefined') return;
            const info = this.handTier();
            if (this.hands && this.handKey === info.key) return;
            this.handKey = info.key;
            // Tear down previous hands.
            if (this.hands) {
                for (const h of this.hands) {
                    try { this.viewmodel.remove(h.group); } catch (_) {}
                    h.group.traverse(o => {
                        if (o.isMesh) {
                            try { o.geometry.dispose(); } catch (_) {}
                            // Materials are rebuilt per tier; dispose to avoid leaks.
                            try { Array.isArray(o.material) ? o.material.forEach(m => m.dispose && m.dispose()) : o.material.dispose && o.material.dispose(); } catch (_) {}
                        }
                    });
                }
            }
            const human = info.race === 'human';
            const fingerCount = human ? 4 : 3;
            const skinTones = { human: 0xd6bfa9, elf: 0xe6d5c3, dwarf: 0xc9a88d, orc: 0x5c7a4e };
            const skinMat = new THREE.MeshStandardMaterial({ color: skinTones[info.race] || 0xd6bfa9, roughness: 0.75 });
            const leatherMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.9 });
            const clothMat = new THREE.MeshStandardMaterial({ color: info.cls === 'mage' ? 0x4c1d95 : 0x0f766e, roughness: 0.85 });
            const steelMat = new THREE.MeshStandardMaterial({ color: info.cls === 'tank' ? 0x52525b : 0x9ca3af, metalness: 0.8, roughness: 0.35 });
            const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.7, roughness: 0.35 });
            const runeMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, emissive: 0x8b5cf6, emissiveIntensity: 0.9, roughness: 0.4 });
            const isMitt = (info.cls === 'support' || info.cls === 'mage') && info.tier === 1;

            const mkHand = (side) => {
                // side: -1 left, +1 right. Right hand takes the main grip.
                const gx = side < 0 ? -2.4 : 2.4;
                const group = new THREE.Group();
                group.position.set(gx, -4.6, -5.6);
                group.rotation.set(0.25, side * -0.3, side * 0.12);
                group.scale.setScalar(1.3);
                group.userData.isHand = true;
                const gloveMat = info.tier === 0 ? skinMat : (info.tier === 1 && !isMitt ? leatherMat : (info.tier === 1 ? clothMat : steelMat));
                // Palm / mitt body
                const palm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.3, 1.5), gloveMat);
                palm.position.y = -0.6;
                group.add(palm);
                if (isMitt) {
                    // Cloth mitt: one padded shell over the fingers.
                    const shell = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 1.7), clothMat);
                    shell.position.set(0, 1.6, 0.15);
                    shell.rotation.x = 0.25;
                    group.add(shell);
                }
                // Gauntlet cuff + knuckle plate / rune inlay
                if (info.tier >= 2) {
                    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 1.6, 8), steelMat);
                    cuff.position.y = -2.2;
                    group.add(cuff);
                    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 1.6), info.tier >= 3 ? goldMat : steelMat);
                    plate.position.set(0, 0.75, 0.1);
                    group.add(plate);
                    if (info.tier >= 3) {
                        const rune = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.0, 0.2), runeMat);
                        rune.position.set(0, -0.6, 0.85);
                        group.add(rune);
                    }
                }
                const digits = [];
                if (!isMitt) {
                    const fw = human ? 0.34 : 0.42;
                    for (let f = 0; f < fingerCount; f++) {
                        const fx = (f - (fingerCount - 1) / 2) * 0.45;
                        const base = new THREE.Group();
                        base.position.set(fx, 0.55, 0.35);
                        const seg1 = new THREE.Mesh(new THREE.BoxGeometry(fw, 1.1, 0.5), gloveMat);
                        seg1.position.y = 0.55;
                        base.add(seg1);
                        const tipJoint = new THREE.Group();
                        tipJoint.position.y = 1.1;
                        const seg2 = new THREE.Mesh(new THREE.BoxGeometry(fw * 0.9, 0.9, 0.45), gloveMat);
                        seg2.position.y = 0.45;
                        tipJoint.add(seg2);
                        base.add(tipJoint);
                        base.rotation.x = 0.5;
                        group.add(base);
                        digits.push({ base, tip: tipJoint });
                    }
                }
                // Thumb (all races get one; humans get a longer, limber thumb)
                const thumbBase = new THREE.Group();
                thumbBase.position.set(side * -0.95, -0.5, 0.4);
                const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, human ? 1.2 : 1.0, 0.5), gloveMat);
                t1.position.y = 0.5;
                thumbBase.add(t1);
                const t2 = new THREE.Group();
                t2.position.y = human ? 1.1 : 0.9;
                const tTip = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.8, 0.45), gloveMat);
                tTip.position.y = 0.4;
                t2.add(tTip);
                thumbBase.add(t2);
                thumbBase.rotation.set(0.5, 0, side * 0.7);
                group.add(thumbBase);
                digits.push({ base: thumbBase, tip: t2, thumb: true });
                this.viewmodel.add(group);
                return { group, digits, baseRot: group.rotation.clone() };
            };
            this.hands = [mkHand(-1), mkHand(1)];
        },

        swingPhase(t) {
            // Real swing anatomy: slow coil (wind-up), accelerating strike
            // through contact, springy follow-through home. Returns the stage
            // (0 wind, 1 strike, 2 settle) and an eased 0..1 blend; the settle
            // blend overshoots past 1 so the blade follows through.
            const clamp01 = (v) => Math.max(0, Math.min(1, v));
            if (t < 0.30) {
                const u = clamp01(t / 0.30);
                return { stage: 0, k: u * u * (3 - 2 * u) };
            }
            if (t < 0.62) {
                const u = clamp01((t - 0.30) / 0.32);
                return { stage: 1, k: u * u };
            }
            const u = clamp01((t - 0.62) / 0.38);
            const c1 = 1.2, c3 = c1 + 1;
            return { stage: 2, k: 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2) };
        },

        triggerSwing(isPower, lowStamina, forceType) {
            const types = isPower
                ? ['overhead', 'powerLateral']
                : ['slashR', 'slashL', 'diagonal', 'thrust'];
            this.swingType = forceType || (isPower ? types[this.comboStep % 2] : types[this.comboStep % 4]);
            this.swingPower = isPower ? 1.35 : 1.0;
            this.comboStep++;
            this.swingDuration = lowStamina ? 0.44 : (isPower ? 0.38 : 0.25);
            this.swingTimer = this.swingDuration;
        },

        triggerHitStop(duration) {
            this.hitStopTimer = Math.max(this.hitStopTimer, duration || 0.045);
            // Visual only: pop the impact flash on a connected hit.
            if (this.impactFlash) {
                this.impactFlash.material.opacity = 0.85;
                this.impactFlash.scale.set(1, 1, 1);
            }
        },

        triggerRecoil() {
            this.recoilTimer = 0.14;
        },

        setBlocking(active) {
            this.blocking = !!active;
        },

        setCharging(amount) {
            // amount 0..1 while the player holds attack; false on release.
            this.charging = (amount === false || amount === null || amount === undefined) ? false : Math.max(0, Math.min(1, amount));
        },

        update(dt, camera, isMoving, lowStamina) {
            if (!camera) return;
            if (this.hitStopTimer > 0) {
                this.hitStopTimer -= dt;
                return;
            }
            this.time += dt;

            // 1. Procedural Camera Breathing + Head Bob + Stamina Sway
            const breathY = Math.sin(this.time * 1.8) * 0.25;
            const bobAmp = isMoving ? 0.85 : 0.0;
            const bobY = Math.sin(this.time * 10.5) * bobAmp;
            const sway = lowStamina ? Math.sin(this.time * 4.2) * 0.6 : 0;
            camera.position.y += breathY + bobY + sway;

            // 2. Viewmodel Animation (home-relative so ANY adopted
            // WeaponFactory rig swings correctly, no magic coordinates).
            if (!this.viewmodel) return;
            const home = this.homePos || { x: 0, y: 0, z: 0 };
            const homeR = this.homeRot || { x: 0, y: 0, z: 0 };
            let rx = homeR.x || 0, ry = homeR.y || 0, rz = homeR.z || 0;
            let px = home.x || 0, py = home.y || 0, pz = home.z || 0;

            if (this.recoilTimer > 0) {
                // Impact bite: the blade bites and drags THROUGH along the
                // swing's own direction, then springs back. Heavies bite harder.
                const k = this.recoilTimer / 0.14;
                this.recoilTimer -= dt;
                const pw = this.swingPower || 1.0;
                let drx = 0.3 * pw, dry = 0, drz = 0, dpy = 0.35 * pw, dpz = 0.6 * pw;
                if (this.swingType === 'overhead' || this.swingType === 'powerLateral') {
                    drx = -0.30 * pw; dry = 0; drz = 0; dpy = -0.15 * pw; dpz = 0.25 * pw;
                } else if (this.swingType === 'slashR') {
                    drx = 0.10 * pw; dry = 0.55 * pw; drz = 0.25 * pw; dpy = 0.15 * pw; dpz = 0.30 * pw;
                } else if (this.swingType === 'slashL') {
                    drx = 0.10 * pw; dry = -0.55 * pw; drz = -0.25 * pw; dpy = 0.15 * pw; dpz = 0.30 * pw;
                } else if (this.swingType === 'diagonal') {
                    drx = -0.20 * pw; dry = 0; drz = 0.35 * pw; dpy = 0; dpz = 0.30 * pw;
                } else {
                    drx = 0; dry = 0; drz = 0; dpy = 0; dpz = -0.60 * pw;
                }
                rx += drx * k;
                ry += dry * k;
                rz += drz * k;
                py += dpy * k;
                pz += dpz * k;
                if (this.trailMesh) this.trailMesh.material.opacity = Math.min(1, 0.32 * k);
                if (this.trailCore) this.trailCore.material.opacity = Math.min(1, 0.45 * k);
                if (this.impactFlash) {
                    this.impactFlash.material.opacity = Math.min(1, 0.9 * k);
                    const fs = 1 + (1 - k) * 0.6;
                    this.impactFlash.scale.set(fs, fs, 1);
                }
            } else if (this.charging !== false && this.charging !== undefined && this.charging !== null) {
                // Charged wind-up: weapon drawn back, coiling harder the
                // longer the hold (smoothstep), wrists shaking near full.
                const c = this.charging;
                const coil = c * c * (3 - 2 * c);
                rx = rx + 0.55 * coil;
                ry = ry - 0.35 * coil;
                rz = rz - 0.25 * coil;
                px = px - 0.35 * coil;
                py = py + 0.5 * coil;
                pz = pz + 0.6 * coil;
                if (c > 0.7) {
                    const j = (c - 0.7) * 3.3;
                    const wob = Math.sin(this.time * 47) * 0.035 * j * j;
                    rz += wob;
                    rx += Math.sin(this.time * 39 + 1.3) * 0.028 * j * j;
                    px += (Math.random() - 0.5) * 0.22 * j;
                    py += (Math.random() - 0.5) * 0.22 * j;
                }
                if (this.trailMesh) this.trailMesh.material.opacity = 0.22 * c;
                if (this.trailCore) this.trailCore.material.opacity = 0.3 * c * c;
                if (this.impactFlash) this.impactFlash.material.opacity = 0;
            } else if (this.swingTimer > 0) {
                this.swingTimer -= dt;
                const t = 1 - (this.swingTimer / this.swingDuration);
                // Keyframed swing anatomy: coil back, whip through contact,
                // spring home with follow-through. 0 = rest pose.
                const KEYS = {
                    overhead:     { w: [0.55, 0, 0, 0, 0.30, 0.50], h: [-0.90, 0, 0, 0, -0.50, -1.20] },
                    powerLateral: { w: [0, -0.70, -0.40, -0.60, 0, 0], h: [0, 0.90, 0.60, 0.70, 0, 0] },
                    slashR:       { w: [0, -0.50, -0.35, -0.35, 0, 0], h: [0, 0.75, 0.50, 0.45, 0, 0] },
                    slashL:       { w: [0, 0.50, 0.35, 0.35, 0, 0], h: [0, -0.75, -0.50, -0.45, 0, 0] },
                    diagonal:     { w: [0.40, -0.40, -0.30, 0, 0, 0], h: [-0.65, 0, 0.55, 0, -0.30, 0] },
                    thrust:       { w: [0.12, 0, 0, 0, -0.10, 0.70], h: [-0.12, 0, 0, 0, 0, -2.20] }
                };
                const kk = KEYS[this.swingType] || KEYS.thrust;
                const ph = this.swingPhase(t);
                const L = (a, b) => a + (b - a) * ph.k;
                let qx, qy, qz, qpx, qpy, qpz;
                if (ph.stage === 0) {
                    qx = L(0, kk.w[0]); qy = L(0, kk.w[1]); qz = L(0, kk.w[2]);
                    qpx = L(0, kk.w[3]); qpy = L(0, kk.w[4]); qpz = L(0, kk.w[5]);
                } else if (ph.stage === 1) {
                    qx = L(kk.w[0], kk.h[0]); qy = L(kk.w[1], kk.h[1]); qz = L(kk.w[2], kk.h[2]);
                    qpx = L(kk.w[3], kk.h[3]); qpy = L(kk.w[4], kk.h[4]); qpz = L(kk.w[5], kk.h[5]);
                } else {
                    qx = L(kk.h[0], 0); qy = L(kk.h[1], 0); qz = L(kk.h[2], 0);
                    qpx = L(kk.h[3], 0); qpy = L(kk.h[4], 0); qpz = L(kk.h[5], 0);
                }
                const pw = this.swingPower || 1.0;
                rx += qx * pw; ry += qy * pw; rz += qz * pw;
                px += qpx * pw; py += qpy * pw; pz += qpz * pw;
                // Trail only lives around the strike, not the coil or settle.
                const gate = Math.max(0, Math.min(1, (t - 0.26) / 0.12)) * (1 - Math.max(0, Math.min(1, (t - 0.60) / 0.25)));
                const arc = gate * gate;
                if (this.trailMesh) {
                    this.trailMesh.material.opacity = Math.min(1, arc * 0.5);
                    const ss = 0.7 + arc * 0.5;
                    this.trailMesh.scale.set(ss, 0.7 + arc * 0.6, 1);
                }
                if (this.trailCore) {
                    this.trailCore.material.opacity = Math.min(1, arc * 0.6);
                    const cs = 0.6 + arc * 0.7;
                    this.trailCore.scale.set(cs, 0.65 + arc * 0.7, 1);
                }
                if (this.impactFlash) this.impactFlash.material.opacity = 0;
            } else {
                if (this.trailMesh) this.trailMesh.material.opacity = 0;
                if (this.trailCore) this.trailCore.material.opacity = 0;
                if (this.impactFlash && this.hitStopTimer <= 0) this.impactFlash.material.opacity = 0;
                // Guard raises smoothly instead of popping: blend toward the
                // blocking pose fast, ease back down on release.
                const bTarget = this.blocking ? 1 : 0;
                this.blockBlend = (this.blockBlend === undefined ? bTarget : this.blockBlend) + (bTarget - (this.blockBlend === undefined ? bTarget : this.blockBlend)) * Math.min(1, dt * 12);
                const bb = this.blockBlend * this.blockBlend * (3 - 2 * this.blockBlend);
                px += -0.9 * bb; py += 0.65 * bb; pz += 0.5 * bb;
                ry += 0.55 * bb; rz += 0.85 * bb;
                if (bb < 0.5) {
                    // Idle: breathe + sway, weight shifts side to side.
                    const idleK = 1 - bb * 2;
                    py += Math.sin(this.time * 2.2) * 0.22 * idleK;
                    px += Math.sin(this.time * 1.1) * 0.12 * idleK;
                    rz += Math.sin(this.time * 1.7) * 0.03 * idleK;
                }
            }

            // Weapon lags the body a touch: dip against the head-bob so the
            // arms feel weighted instead of welded to the camera.
            py -= bobY * 0.08;

            // Off-hand lag: the guide hand trails fast swings a fraction of
            // a frame behind the weapon, like a real two-handed grip.
            const pv = this._prevRot;
            if (pv && dt > 0 && this.hands && this.hands.length > 1) {
                const vx = (rx - pv.x) / dt, vy = (ry - pv.y) / dt, vz = (rz - pv.z) / dt;
                const off = this.hands[0];
                if (off && off.group && off.baseRot) {
                    off.group.rotation.x = off.baseRot.x - Math.max(-1, Math.min(1, vx * 0.012));
                    off.group.rotation.y = off.baseRot.y - Math.max(-1, Math.min(1, vy * 0.012));
                    off.group.rotation.z = off.baseRot.z - Math.max(-1, Math.min(1, vz * 0.012));
                }
            }
            this._prevRot = { x: rx, y: ry, z: rz };

            this.viewmodel.position.set(px, py, pz);
            this.viewmodel.rotation.set(rx, ry, rz);

            // Weapon-trail master switch (pause menu > graphics).
            try {
                const t = document.getElementById('pauseWeaponTrails');
                if (t && !t.checked) {
                    if (this.trailMesh) this.trailMesh.material.opacity = 0;
                    if (this.trailCore) this.trailCore.material.opacity = 0;
                    if (this.impactFlash) this.impactFlash.material.opacity = 0;
                }
            } catch (_) {}

            // Hands: rebuild on race/class/armor change, then pose the grip.
            // Grip tightens through swings, recoils and charged holds.
            if (!this.hands || !this.handKey) {
                this.buildHands();
            } else {
                try {
                    const g = window.GraveGainGame;
                    const p = g && g.player;
                    const ranks = (g && g.armoryRanks && g.armoryRanks.health) || 0;
                    const iron = !!(p && typeof p.hasPerk === 'function' && p.hasPerk('ironclad'));
                    const race = (p && p.race) || 'human';
                    const cls = p && p.classType;
                    let sc = ranks + (cls === 'tank' ? 2 : 0) + (iron ? 2 : 0);
                    const tier = sc <= 0 ? 0 : (sc <= 2 ? 1 : (sc <= 4 ? 2 : 3));
                    if (this.handKey !== race + '|' + cls + '|' + tier) this.buildHands();
                } catch (_) {}
            }
            if (this.hands) {
                let grip = 0.35 + Math.sin(this.time * 2.1) * 0.06;
                if (this.recoilTimer > 0) grip = 1.0;
                else if (this.swingTimer > 0) grip = 0.95;
                else if (this.charging) grip = 0.45 + 0.55 * this.charging;
                else if (this.blocking) grip = 0.8;
                this.handCurl += (grip - (this.handCurl || 0.35)) * Math.min(1, dt * 14);
                const c = this.handCurl;
                for (const h of this.hands) {
                    // Micro-sway so the hands feel alive at rest.
                    h.group.rotation.z += Math.sin(this.time * 1.7 + (h.group.position.x > 0 ? 1.3 : 0)) * 0.0006;
                    for (const d of h.digits) {
                        const bend = d.thumb ? 0.7 : 1.0;
                        d.base.rotation.x = 0.5 + c * 0.85 * bend;
                        if (d.tip) d.tip.rotation.x = c * 0.7 * bend;
                    }
                }
            }

            // Impact FOV kick: every connected swing punches the lens out and
            // lets it settle back, so hits feel like they land.
            if (camera && camera.fov !== undefined) {
                const target = (this.recoilTimer > 0 ? this.baseFov + 2.5 * (this.recoilTimer / 0.14) : this.baseFov) || this.baseFov;
                if (Math.abs(camera.fov - target) > 0.01) {
                    camera.fov += (target - camera.fov) * Math.min(1, dt * 18);
                    if (typeof camera.updateProjectionMatrix === 'function') camera.updateProjectionMatrix();
                }
            }
        }
    };

    window.FPCombatFeel = FPCombatFeel;
})();
