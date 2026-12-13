(function() {
    'use strict';

    class PlayerEntity {
        constructor(race, classType, permanentStats = {}) {
            const GameData = window.GraveGainGameData || {};
            const Race = GameData.Race || { HUMAN: 'human', ELF: 'elf', DWARF: 'dwarf', ORC: 'orc' };
            const ClassType = GameData.ClassType || { WARRIOR: 'warrior', TANK: 'tank', SUPPORT: 'support', MAGE: 'mage' };
            const RaceData = GameData.RaceData || {};
            const ClassData = GameData.ClassData || {};

            this.race = race;
            this.classType = classType;
            const rData = RaceData[race] || { maxHp: 100, hpRegen: 1.0, stamina: 100, speed: 200 };
            const cData = ClassData[classType] || {};

            this.x = 0;
            this.y = 0; // mapped to 3D z
            this.yElevation = 0;
            this.vx = 0;
            this.vy = 0;
            this.radius = 16;

            this.yaw = 0;
            this.pitch = 0;

            const bonusHp = permanentStats.health ? permanentStats.health * 25 : 0;
            const raceMult = (window.DevDocMechanics && typeof window.DevDocMechanics.getHpMult === 'function')
                ? window.DevDocMechanics.getHpMult(race) : 1.0;
            this.maxHp = Math.round((rData.maxHp + bonusHp) * raceMult);
            this.hp = this.maxHp;
            this.tempHp = 0;
            this.wounded = false;
            this.rageActiveTimer = 0;
            this.adrenalineTimer = 0;
            this.drunkTimer = 0;
            this.peakY = 0;
            this.hpRegen = rData.hpRegen;
            this.stamina = rData.stamina;
            this.maxStamina = rData.stamina;

            const speedBonus = permanentStats.speed ? (1.0 + permanentStats.speed * 0.1) : 1.0;
            this.speed = rData.speed * speedBonus;

            this.mana = race === Race.ELF ? 100 : 0;
            this.maxMana = 100;
            this.rage = 0;
            this.shieldBubble = 0;
            this.shieldCooldown = 0;
            this.stoneForm = false;
            this.stoneDuration = 0;

            // Combat & stats
            this.level = 1;
            this.xp = 0;
            this.xpNext = 60;
            this.pendingLevelUps = 0;
            this.isDead = false;
            this.isBlocking = false;
            this.isCharging = false;
            this.parryWindow = 0;
            this.downed = false;
            this.downTimer = 0;
            this.reviving = false;

            this.potions = 1 + (permanentStats.potions || 0);
            this.perks = [];

            // Movement physics
            this.grounded = true;
            this.platVy = 0;
            this.doubleJumpsLeft = 0;
            this.abilityCooldown = 0;
        }

        update(dt, input, physics, tilemap) {
            if (this.isDead) return;

            // Downed: bleed out unless the companion revives you.
            if (this.downed) {
                this.downTimer -= dt;
                this.vx = 0;
                this.vy = 0;
                if (this.downTimer <= 0) {
                    this.downed = false;
                    this.isDead = true;
                    if (window.GraveGainGame) window.GraveGainGame.gameOver(false);
                }
                return;
            }

            const GameData = window.GraveGainGameData || {};
            const Race = GameData.Race || { HUMAN: 'human', ELF: 'elf', DWARF: 'dwarf', ORC: 'orc' };

            // Health, Temp HP & stamina regeneration
            if (!this.stoneForm) {
                const cap = this.wounded ? this.maxHp * 0.75 : this.maxHp;
                if (this.hp < cap) {
                    this.hp = Math.min(cap, this.hp + this.hpRegen * dt);
                }
                if (this.wounded && this.hp >= this.maxHp * 0.75) {
                    this.wounded = false;
                    if (window.GraveGainGame?.combatText) {
                        window.GraveGainGame.combatText.spawnText(this.x, 26, this.y, 'WOUND CLEARED!', 'heal');
                    }
                }
            }
            if (this.tempHp > 0) {
                this.tempHp = Math.max(0, this.tempHp - 1.5 * dt);
            }
            if (this.adrenalineTimer > 0) this.adrenalineTimer = Math.max(0, this.adrenalineTimer - dt);
            if (this.drunkTimer > 0) this.drunkTimer = Math.max(0, this.drunkTimer - dt);
            if (this.rageActiveTimer > 0) this.rageActiveTimer = Math.max(0, this.rageActiveTimer - dt);
            if (this.race === Race.ELF) {
                this.mana = Math.min(this.maxMana, this.mana + 3.0 * dt);
            }
            if (this.race === Race.ORC) {
                this.rage = Math.max(0, this.rage - 3.0 * dt);
            }
            if (this.race === Race.HUMAN) {
                if (this.shieldCooldown > 0) this.shieldCooldown -= dt;
                else this.shieldBubble = Math.min(25.0, this.shieldBubble + 2.5 * dt);
            }

            if (this.stoneForm) {
                this.stoneDuration -= dt;
                if (this.stoneDuration <= 0) this.stoneForm = false;
            }

            if (this.parryWindow > 0) this.parryWindow -= dt;
            if (this.abilityCooldown > 0) this.abilityCooldown -= dt;

            // Movement vector relative to look yaw
            let moveX = 0;
            let moveZ = 0;

            if (input.keys['KeyW'] || input.keys['ArrowUp']) moveZ -= 1;
            if (input.keys['KeyS'] || input.keys['ArrowDown']) moveZ += 1;
            if (input.keys['KeyA'] || input.keys['ArrowLeft']) moveX -= 1;
            if (input.keys['KeyD'] || input.keys['ArrowRight']) moveX += 1;

            // Mobile virtual joystick input
            if (input.joystick && input.joystick.active) {
                moveX += input.joystick.x;
                moveZ += input.joystick.y;
            }

            let currentSpeed = this.speed;
            if (this.isCharging) currentSpeed *= 0.65;
            if (this.hasPerk('swift')) currentSpeed *= 1.25;
            if (this.adrenalineTimer > 0) currentSpeed *= 1.35;

            const isRunning = (input.keys['ShiftLeft'] || input.keys['ShiftRight']) && this.stamina > 5;
            if (isRunning) {
                currentSpeed *= 1.4;
                const cost = this.hasPerk('swift') ? 12 : 20;
                this.stamina = Math.max(0, this.stamina - cost * dt);
            } else {
                this.stamina = Math.min(this.maxStamina, this.stamina + 18 * dt);
            }

            if (this.isBlocking) {
                currentSpeed *= 0.55;
            }

            const moveLen = Math.hypot(moveX, moveZ);
            if (moveLen > 0.05) {
                const normX = moveX / Math.max(1, moveLen);
                const normZ = moveZ / Math.max(1, moveLen);

                const cosYaw = Math.cos(this.yaw);
                const sinYaw = Math.sin(this.yaw);
                this.vx = (normX * cosYaw + normZ * sinYaw) * currentSpeed;
                this.vy = (-normX * sinYaw + normZ * cosYaw) * currentSpeed;
            } else {
                this.vx = 0;
                this.vy = 0;
            }

            // Hazard floor effects
            const tx = Math.floor(this.x / 48);
            const ty = Math.floor(this.y / 48);
            if (tilemap && tilemap.grid && tilemap.grid[tx]) {
                const cell = tilemap.grid[tx][ty];
                if (cell === 2) { // Water
                    this.vx *= 0.6;
                    this.vy *= 0.6;
                } else if (cell === 3 && this.race !== Race.DWARF) { // Poison
                    this.takeDamage(10 * dt, 'poison');
                } else if (cell === 4) { // Fire
                    this.takeDamage(15 * dt, 'fire');
                }
            }

            // Horizontal movement first so vertical landing & floor contact evaluate
            // against the destination tile (prevents 1-frame floor phasing).
            const PC = window.GraveGainPhysicsController;
            if (PC && typeof PC.supportHeightAt === 'function') {
                this.gy = PC.supportHeightAt(tilemap, this.x, this.y, this.radius);
            }

            physics.moveEntityWithCollision(this, this.vx * dt, this.vy * dt, tilemap, [], 42);

            // Re-sample after the XZ move so terrace landings use destination height.
            if (PC && typeof PC.supportHeightAt === 'function') {
                this.gy = PC.supportHeightAt(tilemap, this.x, this.y, this.radius);
            }
            const groundY = (typeof this.gy === 'number')
                ? this.gy
                : (PC && PC.supportHeightAt ? PC.supportHeightAt(tilemap, this.x, this.y, this.radius) : 0);
            const ceilY = (PC && PC.ceilingHeightAt) ? PC.ceilingHeightAt(tilemap, this.x, this.y, this.radius) : (groundY + 144);
            const stepH = (tilemap && tilemap.stepH) || 24;
            const maxHeadroom = Math.max(groundY, ceilY - 42);

            // Jump & Vertical physics (humans ride a jetpack: hard launch,
            // then hold Space to burn stamina as fuel with flame + roar).
            if (input.keys['Space'] && this.grounded) {
                const isJet = this.race === Race.HUMAN;
                this.platVy = isJet ? 340 : 320;
                this.grounded = false;
                this.jetBurning = isJet;
                this.jetFxT = 0;
                this.doubleJumpsLeft = this.race === Race.DWARF ? 1 : 0;
                input.keys['Space'] = false;
                if (window.GraveGainGame) {
                    window.GraveGainGame.audio.playSfx('swing', isJet ? 0.7 : 1.4);
                    if (isJet && window.GraveGainGame.cameraController) {
                        window.GraveGainGame.cameraController.applyPunch(0.06, 0);
                    }
                }
            } else if (input.keys['Space'] && !this.grounded && this.race === Race.DWARF && this.doubleJumpsLeft > 0) {
                this.platVy = 230;
                this.doubleJumpsLeft--;
                input.keys['Space'] = false;
                if (window.GraveGainGame) window.GraveGainGame.audio.playSfx('swing', 1.7);
            } else if (input.keys['Space'] && !this.grounded && this.race === Race.HUMAN && this.stamina > 1) {
                // Jetpack burn: strong thrust, drains fuel, spits flame.
                this.jetBurning = true;
                this.platVy = Math.min(200, this.platVy + 520 * dt);
                this.stamina = Math.max(0, this.stamina - 38 * dt);
                this.jetFxT = (this.jetFxT || 0) - dt;
                if (this.jetFxT <= 0 && window.GraveGainGame) {
                    this.jetFxT = 0.06;
                    window.GraveGainGame.vfx.spawnSparks(this.x, this.y, 0xff7b00, 3);
                    if (Math.random() < 0.4) window.GraveGainGame.vfx.spawnSparks(this.x, this.y, 0x9ca3af, 2);
                    if (Math.random() < 0.25) window.GraveGainGame.audio.playSfx('hit', 1.6);
                }
                if (this.stamina <= 0) this.jetBurning = false;
            } else if (input.keys['Space'] && !this.grounded && this.race === Race.ELF && this.platVy < 0) {
                // Elf Hover-Glide
                this.platVy = Math.max(this.platVy, -65);
            } else if (input.keys['Space'] && !this.grounded && this.race === Race.ORC) {
                // Orc Stomp accelerate down
                this.platVy = Math.min(this.platVy, -420);
            }

            if (!input.keys['Space']) this.jetBurning = false;

            if (this.grounded) {
                if (this.yElevation > groundY + stepH * 1.15) {
                    // Stepped off a high ledge: fall under gravity instead of floating.
                    this.grounded = false;
                    this.platVy = 0;
                } else if (this.yElevation < groundY) {
                    // Never dip below the floor plane when stepping up a terrace.
                    this.yElevation = groundY;
                } else if (this.yElevation > groundY) {
                    // Smooth step down onto lower stairs.
                    this.yElevation = Math.max(groundY, this.yElevation + (groundY - this.yElevation) * Math.min(1, dt * 16));
                    if (Math.abs(this.yElevation - groundY) < 0.5) this.yElevation = groundY;
                }
            }

            if (!this.grounded) {
                this.peakY = Math.max(this.peakY || 0, this.yElevation - groundY);
                this.platVy -= 700 * dt;
                this.yElevation += this.platVy * dt;
                if (this.yElevation > maxHeadroom) {
                    this.yElevation = maxHeadroom;
                    this.platVy = Math.min(0, this.platVy);
                }
                if (this.yElevation <= groundY) {
                    this.yElevation = groundY;
                    this.platVy = 0;
                    this.grounded = true;
                    if (this.jetBurning && window.GraveGainGame) {
                        this.jetBurning = false;
                        window.GraveGainGame.vfx.spawnSparks(this.x, this.y, 0xff7b00, 8);
                        window.GraveGainGame.audio.playSfx('hit', 0.7);
                        window.GraveGainGame.combatText.spawnText(this.x, 22, this.y, 'TOUCHDOWN', 'block');
                    }
                    if (this.race === Race.ORC && this.peakY > 35 && window.GraveGainGame) {
                        window.GraveGainGame.dealAoEDamage(this.x, this.y, 130, 28, 'stomp');
                        window.GraveGainGame.combatText.spawnText(this.x, 22, this.y, 'ORC STOMP!', 'crit');
                    }
                    this.peakY = 0;
                }
            }

            // Hard anti-floor-phase invariant: feet never remain below destination floor.
            if (this.yElevation < groundY) {
                this.yElevation = groundY;
                if (this.platVy < 0) this.platVy = 0;
                this.grounded = true;
            }
            // Void failsafe for deep clips under terraced courtyard floors.
            if (Number.isFinite(this.yElevation) && Number.isFinite(groundY) && this.yElevation < groundY - 48) {
                this.yElevation = groundY;
                this.platVy = 0;
                this.grounded = true;
            }
        }

        addTempHp(amt) {
            if (this.isDead || amt <= 0) return;
            this.tempHp = Math.min(this.maxHp * 0.75, (this.tempHp || 0) + amt);
        }

        hasPerk(id) {
            return this.perks.some(p => p.id === id);
        }

        takeDamage(dmg, type = 'normal') {
            if (window.gameDebug?.godMode || this.stoneForm || this.isDead) return;

            // Downed players take bleed-out hits instead of HP damage.
            if (this.downed) {
                this.downTimer = Math.max(0, this.downTimer - 2);
                if (window.GraveGainGame) {
                    window.GraveGainGame.combatText.spawnText(this.x, 22, this.y, 'HOLD ON!', 'player-dmg');
                }
                return;
            }

            // Reviving forces a block: hits chew stamina instead of HP.
            // If stamina breaks, the revive is interrupted.
            if (this.reviving && !this.isBlocking) this.isBlocking = true;

            const GameData = window.GraveGainGameData || {};
            const ClassType = GameData.ClassType || { TANK: 'tank' };
            const Race = GameData.Race || { ORC: 'orc' };

            // Blocking logic (reviving forces a block that chews stamina)
            if (this.reviving) {
                this.stamina = Math.max(0, this.stamina - 14);
                if (this.stamina <= 0 && window.GraveGainGame) {
                    this.reviving = false;
                    window.GraveGainGame.combatText.spawnText(this.x, 22, this.y, 'REVIVE INTERRUPTED!', 'damage');
                }
            }
            if (this.isBlocking) {
                if (this.parryWindow > 0) {
                    // Perfect Parry!
                    if (window.GraveGainGame) {
                        window.GraveGainGame.combatText.spawnText(this.x, 20, this.y, 'PARRIED!', 'block');
                        window.GraveGainGame.audio.playSfx('block', 1.3);
                        window.GraveGainGame.vfx.spawnSparks(this.x, this.y, 0x38bdf8, 20);
                    }
                    return;
                }
                const blockPercent = this.classType === ClassType.TANK ? 0.90 : 0.75;
                dmg *= (1.0 - blockPercent);
                if (window.GraveGainGame) {
                    window.GraveGainGame.combatText.spawnText(this.x, 20, this.y, 'BLOCKED!', 'block');
                    window.GraveGainGame.audio.playSfx('block');
                }
            }

            if (this.hasPerk('ironclad')) {
                dmg *= 0.80;
            }

            if (this.race === Race.ORC) {
                this.rage = Math.min(100, this.rage + dmg * 0.8);
            }

            if (this.shieldBubble > 0) {
                const absorbed = Math.min(this.shieldBubble, dmg);
                this.shieldBubble -= absorbed;
                dmg -= absorbed;
                this.shieldCooldown = 5.0;
            }

            if (this.tempHp > 0 && dmg > 0) {
                const absorbedTemp = Math.min(this.tempHp, dmg);
                this.tempHp -= absorbedTemp;
                dmg -= absorbedTemp;
            }

            this.hp = Math.max(0, this.hp - dmg);

            if (window.GraveGainGame) {
                window.GraveGainGame.cameraController.applyShake(Math.min(14, 4 + dmg * 0.15));
                if (typeof window.GraveGainGame.buzz === 'function') window.GraveGainGame.buzz([60]);
                window.GraveGainGame.audio.playSfx('hit', 0.8);
                window.GraveGainGame.combatText.spawnText(this.x, 20, this.y, `-${Math.round(dmg)}`, 'player-dmg');
                if (typeof window.GraveGainGame.flashDamage === 'function') {
                    window.GraveGainGame.flashDamage(this.hp < this.maxHp * 0.3);
                }
            }

            if (this.hp <= 0 && !this.wounded && !this.isDead) {
                // Second Wind / Wounded State (Dev Doc 2)
                this.wounded = true;
                this.hp = Math.max(10, Math.round(this.maxHp * 0.10));
                this.tempHp = Math.round(this.maxHp * 0.40);
                if (window.GraveGainGame) {
                    window.GraveGainGame.audio.playSfx('levelup', 0.85);
                    window.GraveGainGame.combatText.showBanner('⚠️ WOUNDED! HEAL TO 75% REAL HP TO RECOVER');
                }
                return;
            }

            if (this.hp <= 0 && this.wounded && !this.isDead) {
                const allyUp = !!(window.SquadAllies && window.SquadAllies.allies[0] &&
                    window.SquadAllies.allies[0].hp > 0 && !window.SquadAllies.allies[0].downed);
                if (allyUp) {
                    // A standing companion means a second chance: go down,
                    // do not die. They will come for you.
                    this.downed = true;
                    this.downTimer = 30;
                    this.hp = 1;
                    this.reviving = false;
                    if (window.GraveGainGame) {
                        window.GraveGainGame.audio.playSfx('hit', 0.7);
                        window.GraveGainGame.combatText.showBanner('⚠️ YOU ARE DOWN! YOUR COMPANION IS COMING ⚠️');
                    }
                    return;
                }
                this.isDead = true;
                if (window.GraveGainGame) window.GraveGainGame.gameOver(false);
            }
        }

        addXp(amt) {
            this.xp += amt;
            if (window.GraveGainGame) {
                window.GraveGainGame.combatText.spawnText(this.x, 20, this.y, `+${amt} XP`, 'xp');
            }
            while (this.xp >= this.xpNext) {
                this.xp -= this.xpNext;
                this.level++;
                this.xpNext = Math.floor(this.xpNext * 1.55);
                this.pendingLevelUps = (this.pendingLevelUps || 0) + 1;
                if (window.GraveGainGame) {
                    window.GraveGainGame.combatText.showBanner('LEVEL UP · UPGRADE READY');
                    window.GraveGainGame.updateUpgradeButton();
                }
            }
        }

        triggerAbility() {
            if (this.abilityCooldown > 0) return;
            this.abilityCooldown = 7.0;

            const game = window.GraveGainGame;
            if (!game) return;

            const GameData = window.GraveGainGameData || {};
            const Race = GameData.Race || { HUMAN: 'human', ELF: 'elf', DWARF: 'dwarf', ORC: 'orc' };

            if (this.race === Race.HUMAN) {
                this.shieldBubble = 35.0;
                game.audio.playSfx('spell', 1.2);
                game.vfx.spawnSparks(this.x, this.y, 0x00d2ff, 25);
                game.combatText.spawnText(this.x, 20, this.y, 'SHIELD WALL!', 'heal');
            } else if (this.race === Race.ELF) {
                game.audio.playSfx('spell', 1.5);
                game.vfx.spawnSparks(this.x, this.y, 0x4cff7f, 35);
                game.dealAoEDamage(this.x, this.y, 160, 45, 'nature');
                game.combatText.spawnText(this.x, 20, this.y, 'NATURE BURST!', 'heal');
            } else if (this.race === Race.DWARF) {
                this.stoneForm = true;
                this.stoneDuration = 5.0;
                game.audio.playSfx('block', 0.8);
                game.vfx.spawnSparks(this.x, this.y, 0xffcc4c, 30);
                game.combatText.spawnText(this.x, 20, this.y, 'STONE FORM!', 'block');
            } else if (this.race === Race.ORC) {
                const burstDmg = 35 + this.rage * 0.75;
                this.rage = 0;
                game.audio.playSfx('explode', 1.1);
                game.cameraController.applyShake(10);
                game.vfx.spawnSparks(this.x, this.y, 0xff4c4c, 40);
                game.dealAoEDamage(this.x, this.y, 180, burstDmg, 'rage');
                game.combatText.spawnText(this.x, 20, this.y, 'RAGE BURST!', 'crit');
            }
        }
    }

    window.GraveGainPlayerEntity = PlayerEntity;
})();
