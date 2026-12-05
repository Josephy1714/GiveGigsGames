(function () {
    'use strict';

    const RACES = [
        { id: 'human', name: 'Human', skin: 0xd6bfa9, scale: 1.0,  hpBonus: 10, speedMult: 1.0,  dmgBonus: 0, stride: 'standard' },
        { id: 'elf',   name: 'Elf',   skin: 0xe6d5c3, scale: 0.96, hpBonus: 0,  speedMult: 1.15, dmgBonus: 2, stride: 'swift' },
        { id: 'dwarf', name: 'Dwarf', skin: 0xc9a88d, scale: 0.85, hpBonus: 30, speedMult: 0.9,  dmgBonus: 4, stride: 'stout' },
        { id: 'orc',   name: 'Orc',   skin: 0x5c7a4e, scale: 1.12, hpBonus: 40, speedMult: 1.0,  dmgBonus: 6, stride: 'brutal' }
    ];

    const CLASSES = [
        { id: 'dps',     name: 'DPS',     color: 0xef4444, hp: 115, dmg: 26, cd: 0.65, range: 55 },
        { id: 'tank',    name: 'Tank',    color: 0x3b82f6, hp: 175, dmg: 16, cd: 0.90, range: 52 },
        { id: 'support', name: 'Support', color: 0x22c55e, hp: 130, dmg: 15, cd: 0.80, range: 55 },
        { id: 'mage',    name: 'Mage',    color: 0xa855f7, hp: 105, dmg: 28, cd: 0.95, range: 140 }
    ];

    const SUBCLASS_TITLES = {
        human: { dps: 'Soldier',   tank: 'Warden',   support: 'Medic',  mage: 'Engineer' },
        elf:   { dps: 'Assassin',  tank: 'Guardian', support: 'Druid',  mage: 'Witch' },
        dwarf: { dps: 'Slayer',    tank: 'Paladin',  support: 'Brewer', mage: 'Tinkerer' },
        orc:   { dps: 'Berserker', tank: 'Brute',    support: 'Shaman', mage: 'Warlock' }
    };

    /**
     * Race-distinct humanoid rigs built from THREE primitives — the same
     * box/cylinder/sphere language as the shared GraveGain model builders
     * (games/html/gravegain3d-models.js: limbs(), themed palettes). Each race
     * reads at a glance: elf (tall, pointed ears), dwarf (short, bearded,
     * helmed), orc (bulky, tusked), human (standard, hooded).
     */
    function buildRaceRig(race, cls) {
        // The squad companion uses a creature from the shared GraveGain
        // model library, matching the field-companion art used by 3dB.
        const modelCatalog = Array.isArray(window.GGG_MODEL_CATALOG) ? window.GGG_MODEL_CATALOG : [];
        const graveGainModel = modelCatalog.find(entry => entry?.id === 'gg-enemy-flaming-skull' && typeof entry.build === 'function');
        if (graveGainModel) {
            try {
                const model = graveGainModel.build(THREE);
                model.scale.setScalar(15);
                model.userData.graveGainCompanionModel = true;
                return model;
            } catch (_) {}
        }
        const s = race.scale;
        const group = new THREE.Group();
        const skin = new THREE.MeshStandardMaterial({ color: race.skin, roughness: 0.8 });
        const cloth = new THREE.MeshStandardMaterial({ color: cls.color, roughness: 0.7 });
        const dark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
        const trim = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.7, roughness: 0.35 });
        const box = (w, h, d, mat, x, y, z) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
            m.position.set(x, y, z);
            group.add(m);
            return m;
        };
        const isDwarf = race.id === 'dwarf';
        const isOrc = race.id === 'orc';
        const isElf = race.id === 'elf';
        const bulk = isOrc ? 1.35 : (isDwarf ? 1.25 : 1.0);   // torso/shoulder width
        const limbW = (isOrc ? 4.2 : (isDwarf ? 4.0 : 3.0)) * s;
        const legH = (isDwarf ? 8 : 11) * s;
        const torsoH = (isDwarf ? 20 : 26) * s;
        const torsoW = 9 * bulk * s;

        // Legs + boots
        [-1, 1].forEach(side => {
            box(3.5 * s, legH, 3.5 * s, dark, side * 3 * s, legH / 2, 0);
            box(3.8 * s, 2.5 * s, 5 * s, dark, side * 3 * s, 1.2 * s, 0.8 * s);
        });
        // Torso + class sash
        const torsoBase = legH;
        box(torsoW, torsoH, 6 * s, cloth, 0, torsoBase + torsoH / 2, 0);
        box(torsoW + 1, 3 * s, 6.4 * s, trim, 0, torsoBase + torsoH - 2 * s, 0);
        // Pauldrons in class color
        [-1, 1].forEach(side => {
            const pad = new THREE.Mesh(
                new THREE.SphereGeometry(2.6 * bulk * s, 8, 6),
                cloth
            );
            pad.position.set(side * (torsoW / 2 + 1.5 * s), torsoBase + torsoH - 1 * s, 0);
            group.add(pad);
        });
        // Arms
        const shoulderY = torsoBase + torsoH - 3 * s;
        [-1, 1].forEach(side => {
            box(limbW, 12 * s, limbW, skin, side * (torsoW / 2 + limbW / 2 + 0.5 * s), shoulderY - 6 * s, 0);
            const fist = new THREE.Mesh(
                new THREE.SphereGeometry(2.1 * s, 8, 6), skin
            );
            fist.position.set(side * (torsoW / 2 + limbW / 2 + 0.5 * s), shoulderY - 12.5 * s, 0);
            group.add(fist);
        });
        // Head block
        const headY = torsoBase + torsoH + 5 * s;
        const skull = new THREE.Mesh(
            new THREE.SphereGeometry(5.2 * s, 10, 8), skin
        );
        skull.position.y = headY;
        group.add(skull);

        if (isElf) {
            // Long pointed ears + topknot
            [-1, 1].forEach(side => {
                const ear = new THREE.Mesh(new THREE.ConeGeometry(1.4 * s, 7 * s, 6), skin);
                ear.position.set(side * 6.5 * s, headY + 1.5 * s, 0);
                ear.rotation.z = side * -1.25;
                group.add(ear);
            });
            box(2.5 * s, 6 * s, 2.5 * s, dark, 0, headY + 6 * s, -1 * s);
        } else if (isDwarf) {
            // Braided beard + war helm
            box(5 * s, 7 * s, 2.5 * s, dark, 0, headY - 5 * s, 3.5 * s);
            box(3 * s, 3 * s, 1 * s, trim, 0, headY - 6 * s, 4.8 * s);
            const helm = new THREE.Mesh(
                new THREE.SphereGeometry(5.8 * s, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), trim
            );
            helm.position.y = headY + 1 * s;
            group.add(helm);
            [-1, 1].forEach(side => {
                const horn = new THREE.Mesh(new THREE.ConeGeometry(1 * s, 4 * s, 6), trim);
                horn.position.set(side * 5 * s, headY + 5 * s, 0);
                horn.rotation.z = side * -0.7;
                group.add(horn);
            });
        } else if (isOrc) {
            // Heavy brow + tusks
            box(8 * s, 2.5 * s, 2 * s, skin, 0, headY + 2.5 * s, 3.8 * s);
            [-1, 1].forEach(side => {
                const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.9 * s, 3.2 * s, 6), trim);
                tusk.position.set(side * 2.2 * s, headY - 3.5 * s, 4.2 * s);
                group.add(tusk);
                const ear = new THREE.Mesh(new THREE.ConeGeometry(1.2 * s, 3.5 * s, 6), skin);
                ear.position.set(side * 6 * s, headY + 1 * s, 0);
                ear.rotation.z = side * -1.1;
                group.add(ear);
            });
        } else {
            // Human ranger hood
            const hood = new THREE.Mesh(
                new THREE.SphereGeometry(6 * s, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), cloth
            );
            hood.position.y = headY + 0.5 * s;
            group.add(hood);
        }
        // Eyes: the dynamic face. Mood poses scale/tint them (see setFace).
        const eyeMat = new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.35 });
        const eyeGeo = new THREE.SphereGeometry(0.85 * s, 8, 6);
        const eyeL = new THREE.Mesh(eyeGeo, eyeMat.clone());
        eyeL.position.set(-2.1 * s, headY + 0.6 * s, 4.3 * s);
        const eyeR = new THREE.Mesh(eyeGeo, eyeMat.clone());
        eyeR.position.set(2.1 * s, headY + 0.6 * s, 4.3 * s);
        group.add(eyeL);
        group.add(eyeR);
        group.userData.eyes = [eyeL, eyeR];
        group.userData.eyeBaseY = headY + 0.6 * s;
        return group;
    }

    /**
     * SquadAllies: 1 choosable AI companion from 4 Races x 4 Classes (16 subclasses)
     * with role-specific combat synergies in GraveGain 3DA.
     */
    const SquadAllies = {
        allies: [],
        panelEl: null,
        scene: null,
        player: null,
        mapMeshes: null,
        selectedRace: (typeof localStorage !== 'undefined' && localStorage.getItem('gg3da_comp_race')) || 'human',
        selectedClass: (typeof localStorage !== 'undefined' && localStorage.getItem('gg3da_comp_class')) || 'dps',

        init(scene, player, mapMeshes) {
            this.scene = scene;
            this.player = player;
            this.mapMeshes = mapMeshes;
            this.spawnSelected();
        },

        spawnSelected() {
            this.clear(this.scene);
            this.ensurePanel();
            if (!this.scene || !this.player) return;

            const race = RACES.find(r => r.id === this.selectedRace) || RACES[0];
            const cls = CLASSES.find(c => c.id === this.selectedClass) || CLASSES[0];
            const subName = (SUBCLASS_TITLES[race.id] && SUBCLASS_TITLES[race.id][cls.id]) || cls.name;
            const maxHp = cls.hp + race.hpBonus;

            const group = buildRaceRig(race, cls);
            if (!group) return;

            group.position.set(this.player.x - 48, 0, this.player.y + 32);
            this.scene.add(group);
            if (this.mapMeshes) this.mapMeshes.push(group);

            const ally = {
                name: `${race.name} ${subName}`,
                raceId: race.id,
                classId: cls.id,
                hp: maxHp,
                maxHp,
                dmg: cls.dmg + (race.dmgBonus || 0),
                atkCd: cls.cd,
                range: cls.range + (race.id === 'elf' ? 12 : 0),
                speedMult: race.speedMult || 1,
                radius: 16,
                x: group.position.x,
                y: group.position.z,
                downed: false,
                reviveT: 0,
                cd: 0,
                healCd: 0,
                mesh: group,
                faceMood: 'idle',
                setFace: function (mood) {
                    // Dynamic facial expression: mood poses the eyes
                    // (scale + glow tint + lid droop). Cheap, readable.
                    try {
                        this.faceMood = mood;
                        const eyes = this.mesh && this.mesh.userData && this.mesh.userData.eyes;
                        if (!eyes) return;
                        const baseY = (this.mesh.userData.eyeBaseY !== undefined)
                            ? this.mesh.userData.eyeBaseY : eyes[0].position.y;
                        const poses = {
                            happy:    { sx: 1.1, sy: 1.3,  glow: 0x664d00, dy: 0 },
                            angry:    { sx: 1.2, sy: 0.45, glow: 0x7f1d1d, dy: 0.5 },
                            sad:      { sx: 1.0, sy: 0.8,  glow: 0x1e3a5f, dy: -0.9 },
                            damaged:  { sx: 1.0, sy: 0.35, glow: 0x7f1d1d, dy: -0.3 },
                            combat:   { sx: 1.15, sy: 0.9, glow: 0x7c2d12, dy: 0.2 },
                            bored:    { sx: 1.0, sy: 0.5,  glow: 0x000000, dy: -0.2 },
                            following:{ sx: 1.0, sy: 1.0,  glow: 0x000000, dy: 0 },
                            idle:     { sx: 1.0, sy: 1.0,  glow: 0x000000, dy: 0 }
                        };
                        const pose = poses[mood] || poses.idle;
                        for (const eye of eyes) {
                            eye.scale.set(pose.sx, pose.sy, 1);
                            eye.position.y = baseY + pose.dy;
                            if (eye.material && eye.material.emissive) {
                                eye.material.emissive.setHex(pose.glow);
                                eye.material.emissiveIntensity = pose.glow ? 1.2 : 0;
                            }
                        }
                    } catch (_) {}
                },
                takeDamage: function (dmg) {
                    if (this.downed || this.hp <= 0) return;
                    this.hp = Math.max(0, this.hp - dmg);
                    const game = window.GraveGainGame;
                    if (game) {
                        game.combatText.spawnText(this.x, 20, this.y, `-${Math.round(dmg)}`, 'damage');
                        game.vfx.spawnSparks(this.x, this.y, 0xff4444, 8);
                    }
                    if (this.hp <= 0) {
                        this.downed = true;
                        this.reviveT = 0;
                        this.mesh.rotation.x = -1.25;
                        if (game) {
                            game.combatText.showBanner(`⚠️ ${this.name} IS DOWN! HOLD [E] NEARBY TO REVIVE ⚠️`);
                            game.audio.playSfx('hit', 0.9);
                        }
                        const player = game && game.player;
                        if (player && (player.downed || player.isDead)) {
                            game.gameOver(false);
                        }
                    }
                }
            };
            this.allies.push(ally);

            this.renderPanel();
        },

        ensurePanel() {
            if (this.panelEl) {
                // Re-home the panel if the touch layout changed since boot.
                const wantSlot = !document.body.classList.contains('touch-enabled');
                const inSlot = this.panelEl.parentElement && this.panelEl.parentElement.id === 'ggSquadSlot';
                if (wantSlot !== inSlot) {
                    this.panelEl.remove();
                    this.panelEl = null;
                } else {
                    return;
                }
            }
            const el = document.createElement('div');
            el.id = 'gg-squad-panel';
            const slot = document.getElementById('ggSquadSlot');
            if (slot && !document.body.classList.contains('touch-enabled')) {
                // Docked in the HUD bar: flows with the layout, never overlaps.
                el.style.cssText = 'display:flex;flex-direction:column;gap:6px;min-width:0;';
                slot.appendChild(el);
            } else {
                // Touch layout (HUD bar hidden): float clear of the minimap.
                el.style.cssText = [
                    'position:fixed', 'left:10px', 'top:150px', 'display:flex',
                    'flex-direction:column', 'gap:6px', 'z-index:15', 'max-width:190px'
                ].join(';');
                document.body.appendChild(el);
            }
            this.panelEl = el;
        },

        renderPanel() {
            if (!this.panelEl || !this.allies.length) return;
            const a = this.allies[0];
            const raceOpts = RACES.map(r => `<option value="${r.id}" ${r.id === this.selectedRace ? 'selected' : ''}>${r.name}</option>`).join('');
            const classOpts = CLASSES.map(c => `<option value="${c.id}" ${c.id === this.selectedClass ? 'selected' : ''}>${c.name}</option>`).join('');

            this.panelEl.innerHTML = `
                <div style="width:205px;background:linear-gradient(90deg,rgba(14,12,18,0.9),rgba(14,12,18,0.55));
                    border:1px solid #4a3f31;border-left:3px solid #d97706;padding:6px 8px;
                    font-family:Georgia,serif;color:#e5dfd3;box-shadow:0 3px 10px rgba(0,0,0,0.6);">
                    <div style="font-size:11px;margin-bottom:2px;font-weight:bold;">${a.name}</div>
                    <div style="font-size:10px;color:#c9b896;margin-bottom:4px;">${a.raceId === 'elf' ? 'Swift · +12 range' : a.raceId === 'dwarf' ? 'Stout · +4 dmg' : a.raceId === 'orc' ? 'Brutal · +6 dmg' : 'Steady · +10 HP'} · DMG ${a.dmg}</div>
                    <div style="width:100%;height:6px;background:#1a161b;border:1px solid #3a3028;margin-bottom:6px;">
                        <div id="gg-ally-hp-0" style="height:100%;width:100%;background:linear-gradient(90deg,#7f1d1d,#dc2626);"></div>
                    </div>
                    <div style="display:flex;gap:4px;">
                        <select id="gg-comp-race" style="flex:1;background:#1a161b;color:#e5dfd3;border:1px solid #4a3f31;font-size:10px;padding:2px;">${raceOpts}</select>
                        <select id="gg-comp-class" style="flex:1;background:#1a161b;color:#e5dfd3;border:1px solid #4a3f31;font-size:10px;padding:2px;">${classOpts}</select>
                    </div>
                </div>
            `;

            document.getElementById('gg-comp-race').onchange = (e) => {
                this.selectedRace = e.target.value;
                try { localStorage.setItem('gg3da_comp_race', this.selectedRace); } catch (_) {}
                this.spawnSelected();
            };
            document.getElementById('gg-comp-class').onchange = (e) => {
                this.selectedClass = e.target.value;
                try { localStorage.setItem('gg3da_comp_class', this.selectedClass); } catch (_) {}
                this.spawnSelected();
            };
        },

        update(dt, player, enemies) {
            if (!this.allies.length || !player) return;
            const a = this.allies[0];
            if (a.cd > 0) a.cd -= dt;
            if (a.healCd > 0) a.healCd -= dt;
            const ax = a.mesh.position.x;
            const az = a.mesh.position.z;
            a.x = ax;
            a.y = az;
            let agy = 0;
            try {
                const tilemap = window.GraveGainGame && window.GraveGainGame.dungeon;
                const PC = window.GraveGainPhysicsController;
                if (tilemap && PC && PC.groundHeightAt) agy = PC.groundHeightAt(tilemap, ax, az) || 0;
            } catch (_) { agy = 0; }
            a.gy = agy;

            // Support synergy: grant +8 Temp HP every 5s when nearby
            if (a.classId === 'support' && a.healCd <= 0 && Math.hypot(player.x - ax, player.y - az) < 160) {
                a.healCd = 5.0;
                if (typeof player.addTempHp === 'function') player.addTempHp(8);
            }

            // Priority one: a downed player gets rescued. Channel 3s at
            // their side (interrupted by distance); fighting can wait.
            const needRescue = !!(player.downed && !player.isDead && !a.downed && a.hp > 0);
            if (needRescue) {
                const pd = Math.hypot(player.x - ax, player.y - az);
                if (pd <= 55) {
                    a.revivePlayerChan = (a.revivePlayerChan || 0) + dt;
                    if (Math.floor(a.revivePlayerChan * 2) !== a._lastRescueMsg) {
                        a._lastRescueMsg = Math.floor(a.revivePlayerChan * 2);
                        const game = window.GraveGainGame;
                        if (game && game.combatText) game.combatText.spawnText(ax, 22, az, 'REVIVING YOU...', 'heal');
                    }
                    if (a.revivePlayerChan >= 3) {
                        a.revivePlayerChan = 0;
                        player.downed = false;
                        player.downTimer = 0;
                        player.hp = Math.max(player.hp, Math.round(player.maxHp * 0.3));
                        const game2 = window.GraveGainGame;
                        if (game2) {
                            if (game2.combatText) game2.combatText.showBanner('✅ YOUR COMPANION GOT YOU UP!');
                            if (game2.audio) game2.audio.playSfx('levelup', 0.8);
                        }
                    }
                    return;
                }
                a.revivePlayerChan = Math.max(0, (a.revivePlayerChan || 0) - dt);
            }

            let target = null;
            let bestD = 280;
            if (enemies && enemies.length) {
                for (let i = 0; i < enemies.length; i++) {
                    const en = enemies[i];
                    if (!en || en.hp <= 0) continue;
                    const d = Math.hypot(en.x - ax, en.y - az);
                    if (d < bestD) { bestD = d; target = en; }
                }
            }

            const destX = needRescue ? player.x : (target ? target.x : (player.x - 48));
            const destZ = needRescue ? player.y : (target ? target.y : (player.y + 32));
            const dx = destX - ax;
            const dz = destZ - az;
            const dist = Math.hypot(dx, dz);

            const game = window.GraveGainGame;
            if (dist > Math.max(34, a.range * 0.7)) {
                const spd = 128 * (a.speedMult || 1) * dt;
                const mvx = (dx / dist) * spd;
                const mvz = (dz / dist) * spd;
                if (game && game.physics && game.dungeon) {
                    game.physics.moveEntityWithCollision(a, mvx, mvz, game.dungeon);
                    a.mesh.position.x = a.x;
                    a.mesh.position.z = a.y;
                    a.gy = a.gy || 0;
                } else {
                    a.mesh.position.x += mvx;
                    a.mesh.position.z += mvz;
                    a.x = a.mesh.position.x;
                    a.y = a.mesh.position.z;
                }
                a.mesh.rotation.y = Math.atan2(dx, dz);
            }

            // Idle battle-bob + strike lunge toward the victim.
            a.bobT = (a.bobT || 0) + dt * (dist > 40 ? 9 : 4);
            if (a.mesh) {
                if (a.mesh.userData.graveGainCompanionModel) {
                    a.mesh.userData.animate?.(a.bobT / 4, a.strikeT > 0 ? 'attack' : 'idle');
                }
                a.mesh.position.y = (a.gy || 0) + Math.abs(Math.sin(a.bobT)) * (dist > 40 ? 2.2 : 1.0);
                if (a.strikeT > 0) {
                    a.strikeT -= dt;
                    const k = Math.max(0, a.strikeT) / 0.22;
                    const lx = Math.sin(a.mesh.rotation.y) * 14 * k * dt;
                    const lz = Math.cos(a.mesh.rotation.y) * 14 * k * dt;
                    if (game && game.physics && game.dungeon) {
                        game.physics.moveEntityWithCollision(a, lx, lz, game.dungeon);
                        a.mesh.position.x = a.x;
                        a.mesh.position.z = a.y;
                    } else {
                        a.mesh.position.x += lx;
                        a.mesh.position.z += lz;
                    }
                }
            }

            if (target && bestD <= a.range && a.cd <= 0) {
                a.cd = a.atkCd;
                a.strikeT = 0.22;
                target.hp -= a.dmg;
                if (typeof target.hitPop !== 'undefined') target.hitPop = 1;
                if (typeof target.applyStatus === 'function') {
                    if (a.classId === 'dps') target.applyStatus('bleeding', 3.0);
                    else if (a.classId === 'tank') target.applyStatus('staggered', 0.8);
                    else if (a.classId === 'mage') target.applyStatus(Math.random() < 0.5 ? 'flaming' : 'confused', 3.0);
                }
            }

            const bar = document.getElementById('gg-ally-hp-0');
            if (bar) bar.style.width = `${Math.max(0, (a.hp / a.maxHp) * 100)}%`;
        },

        takeTurn(game) {
            // Turn-based ally turn: runs inside the enemy phase so the mode
            // keeps its 2-person feel. Moves logic discretely; the game
            // loop eases the mesh toward it like any other turnbased mover.
            if (!this.allies.length || !game || !game.player) return;
            const a = this.allies[0];
            const player = game.player;
            if (player.isDead) return;
            // Revive: stand next to the downed ally for 2 turns.
            if (a.downed || a.hp <= 0) {
                const pd = Math.hypot(player.x - a.x, player.y - a.y);
                if (pd < 70) {
                    a.reviveT = (a.reviveT || 0) + 1;
                    if (game.combatText) game.combatText.spawnText(a.x, 22, a.y, `REVIVING ${a.reviveT}/2`, 'heal');
                    if (a.reviveT >= 2) {
                        a.downed = false;
                        a.hp = Math.round(a.maxHp * 0.5);
                        a.reviveT = 0;
                        if (a.mesh) a.mesh.rotation.x = 0;
                        if (game.combatText) game.combatText.showBanner(`✅ ${a.name} IS BACK UP!`);
                    }
                } else {
                    a.reviveT = 0;
                }
                return;
            }
            // Downed player rescue: come to their side, 2 adjacent turns
            // to get them up (bleed-out ticks 5/turn below, so hurry).
            if (player.downed && !player.isDead && !a.downed && a.hp > 0) {
                const pdx = player.x - a.x;
                const pdz = player.y - a.y;
                const pdist = Math.hypot(pdx, pdz);
                if (pdist > 60 && pdist > 0.001) {
                    const step = Math.min(110, pdist);
                    const mvx = (pdx / pdist) * step;
                    const mvz = (pdz / pdist) * step;
                    if (game.physics && game.dungeon) {
                        game.physics.moveEntityWithCollision(a, mvx, mvz, game.dungeon);
                    } else {
                        a.x += mvx;
                        a.y += mvz;
                    }
                    try {
                        const PC = window.GraveGainPhysicsController;
                        if (game.dungeon && PC && PC.groundHeightAt) a.gy = PC.groundHeightAt(game.dungeon, a.x, a.y) || 0;
                    } catch (_) {}
                    a.bobT = (a.bobT || 0) + 2.2;
                    if (a.mesh) a.mesh.rotation.y = Math.atan2(pdx, pdz);
                    return;
                }
                a.revivePlayerT = (a.revivePlayerT || 0) + 1;
                if (game.combatText) game.combatText.spawnText(a.x, 22, a.y, `REVIVING YOU ${a.revivePlayerT}/2`, 'heal');
                if (a.revivePlayerT >= 2) {
                    a.revivePlayerT = 0;
                    player.downed = false;
                    player.downTimer = 0;
                    player.hp = Math.max(player.hp, Math.round(player.maxHp * 0.3));
                    if (game.combatText) game.combatText.showBanner('✅ YOUR COMPANION GOT YOU UP!');
                    if (game.audio) game.audio.playSfx('levelup', 0.8);
                }
                return;
            }
            // Support synergy every turn when nearby.
            if (a.classId === 'support' && Math.hypot(player.x - a.x, player.y - a.y) < 160) {
                if (typeof player.addTempHp === 'function') player.addTempHp(8);
            }
            let target = null;
            let bestD = 280;
            const enemies = game.enemies || [];
            for (let i = 0; i < enemies.length; i++) {
                const en = enemies[i];
                if (!en || en.hp <= 0) continue;
                const d = Math.hypot(en.x - a.x, en.y - a.y);
                if (d < bestD) { bestD = d; target = en; }
            }
            const destX = target ? target.x : (player.x - 48);
            const destZ = target ? target.y : (player.y + 32);
            const dx = destX - a.x;
            const dz = destZ - a.y;
            const dist = Math.hypot(dx, dz);
            const stride = 110;
            let stepped = 0;
            if (dist > Math.max(34, a.range * 0.7) && dist > 0.001) {
                const step = Math.min(stride, dist);
                const mvx = (dx / dist) * step;
                const mvz = (dz / dist) * step;
                if (game.physics && game.dungeon) {
                    game.physics.moveEntityWithCollision(a, mvx, mvz, game.dungeon);
                } else {
                    a.x += mvx;
                    a.y += mvz;
                }
                stepped = step;
            }
            a.bobT = (a.bobT || 0) + (stepped > 1 ? 2.2 : 0.9);
            if (a.mesh) a.mesh.rotation.y = Math.atan2(dx, dz);
            try {
                const PC = window.GraveGainPhysicsController;
                if (game.dungeon && PC && PC.groundHeightAt) a.gy = PC.groundHeightAt(game.dungeon, a.x, a.y) || 0;
            } catch (_) {}
            if (target && target.hp > 0 && Math.hypot(target.x - a.x, target.y - a.y) <= a.range) {
                a.strikeT = 0.22;
                target.hp -= a.dmg;
                if (typeof target.hitPop !== 'undefined') target.hitPop = 1;
                if (typeof target.applyStatus === 'function') {
                    if (a.classId === 'dps') target.applyStatus('bleeding', 3.0);
                    else if (a.classId === 'tank') target.applyStatus('staggered', 0.8);
                    else if (a.classId === 'mage') target.applyStatus(Math.random() < 0.5 ? 'flaming' : 'confused', 3.0);
                }
                if (game.combatText) game.combatText.spawnText(a.x, 22, a.y, `${a.name} HITS ${Math.round(a.dmg)}`, 'damage');
            }
            a.cd = 0;
            // Voice tick in turn mode (realtime drives it via the patched
            // update; physics is paused here). Three "seconds" a turn keeps
            // barks and moods alive without chattering every turn.
            try {
                if (window.CompanionVoice && typeof window.CompanionVoice.tick === 'function') {
                    window.CompanionVoice.tick(3, game.player, game.enemies);
                }
            } catch (_) {}
        },

        clear(scene) {
            this.allies.forEach((a) => {
                if (a.mesh && scene) scene.remove(a.mesh);
                if (a.mesh) a.mesh.traverse((child) => {
                    if (child.isMesh) {
                        child.geometry?.dispose?.();
                        const mats = Array.isArray(child.material) ? child.material : [child.material];
                        mats.forEach((m) => m?.dispose?.());
                    }
                });
            });
            this.allies = [];
        }
    };

    window.SquadAllies = SquadAllies;
})();
