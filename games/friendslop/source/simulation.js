Object.defineProperty(FriendSlop.prototype, "update", { configurable: true, writable: true, value: function update() {
        if (this.state !== GAME_STATE.PLAYING) return;

        const speedMul = (typeof this.speedMultiplier === 'number' && this.speedMultiplier > 0)
            ? this.speedMultiplier : 1;
        const god = !!(window.gameDebug && window.gameDebug.godMode);

        this.time++;

        // Wave progression
        this.wave = Math.floor(this.time / 300) + 1;

        // Active power timers
        if (this.chillTimer > 0) this.chillTimer--;
        if (this.scoreBoostTimer > 0) this.scoreBoostTimer--;
        if (this.comboBannerTimer > 0) this.comboBannerTimer--;
        if (this.stormTimer > 0) this.stormTimer--;

        // Update players
        this.players[0].update(speedMul, this.stickX, this.stickY);
        for (const player of this.players.slice(1)) player.update(speedMul);

        // Spawn entities (storms amp hazard rate)
        this.spawnSlop();
        this.spawnHazards();
        this.maybeStartStorm();

        // Update slop — catch to hold + score; falling slop no longer auto-feeds friends
        for (let i = this.slop.length - 1; i >= 0; i--) {
            this.slop[i].update(speedMul);

            if (this.slop[i].y > canvas.height) {
                this.slop.splice(i, 1);
                // Early waves are gentler — misses punish combo more than vibe
                const missDmg = this.wave <= 2 ? 2 : 4;
                if (!god) this.vibeMeter -= missDmg;
                this.breakCombo(1);
                continue;
            }

            let hitPlayer = false;
            for (let player of this.players) {
                if (player.collidesWith(this.slop[i])) {
                    const food = this.slop[i];
                    this.slop.splice(i, 1);
                    player.heldEmoji = food.emoji;
                    player.flash = 12;
                    this.awardPoints(10, 0.1, player.x + 20, player.y);
                    this.combo++;
                    this.vibeMeter = Math.min(100, this.vibeMeter + 2);
                    this.applyFoodEffect(food.effect, player.x + 20, player.y);
                    this.createParticles(player.x + 20, player.y, '✨');
                    playSlopSound('catch');
                    this.checkComboTier();
                    hitPlayer = true;
                    break;
                }
            }
            if (hitPlayer) continue;
        }

        // Update hazards
        for (let i = this.hazards.length - 1; i >= 0; i--) {
            const haz = this.hazards[i];
            haz.update(speedMul);

            if ((!haz.grounded && haz.y > canvas.height) || (haz.grounded && haz.lingerLeft <= 0)) {
                this.hazards.splice(i, 1);
                continue;
            }

            for (let player of this.players) {
                if (player.collidesWith(haz)) {
                    this.hazards.splice(i, 1);
                    const dmg = haz.kind === 'wide' ? 22 : haz.kind === 'linger' ? 12 : 15;
                    if (!god) this.vibeMeter -= dmg;
                    this.breakCombo(99);
                    this.createParticles(player.x + 20, player.y, '💥');
                    this.spawnFloat(player.x + 20, player.y - 20, 'CRINGE!', '#ff4466', 1.3);
                    playSlopSound('hazard');
                    this.screenShake(haz.kind === 'wide' ? 12 : 6);
                    break;
                }
            }
        }

        // Update projectiles — feeding friends is the skill shot
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const proj = this.projectiles[i];
            proj.update(speedMul);

            if (proj.cy < -40 || proj.cx < -40 || proj.cx > canvas.width + 40 || proj.cy > canvas.height + 40) {
                this.projectiles.splice(i, 1);
                continue;
            }

            for (let friend of this.friends) {
                if (friend.collidesWith(proj)) {
                    this.projectiles.splice(i, 1);
                    const matched = friend.feed(proj.emoji);
                    const base = matched ? 90 : 50;
                    const mult = matched ? 0.35 : 0.2;
                    this.awardPoints(base, mult, friend.x + 20, friend.y, matched ? 'CRAVING HIT!' : null);
                    this.combo += matched ? 5 : 3;
                    this.vibeMeter = Math.min(100, this.vibeMeter + (matched ? 14 : 8));
                    this.applyFoodEffect(proj.effect, friend.x + 20, friend.y);
                    this.createParticles(friend.x + 20, friend.y, matched ? '🎉' : '💥');
                    if (matched) {
                        playSlopSound('craving');
                        this.screenShake(4);
                    } else {
                        playSlopSound('feed');
                    }
                    // Track feeds per player if we can attribute (nearest player)
                    let nearest = this.players[0];
                    let bestD = Infinity;
                    for (const p of this.players) {
                        const d = Math.abs(p.x - friend.x);
                        if (d < bestD) { bestD = d; nearest = p; }
                    }
                    if (nearest) nearest.feeds = (nearest.feeds || 0) + 1;
                    this.checkComboTier();
                    break;
                }
            }
        }

        // Update particles + float texts
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update();
            if (this.particles[i].life <= 0) this.particles.splice(i, 1);
        }
        for (let i = this.floatTexts.length - 1; i >= 0; i--) {
            this.floatTexts[i].update();
            if (this.floatTexts[i].life <= 0) this.floatTexts.splice(i, 1);
        }

        // Friends hunger + hangry vibe drain
        let hangryCount = 0;
        for (let friend of this.friends) {
            friend.update(this.rand.bind(this));
            if (friend.mood === 'hangry') hangryCount++;
        }
        if (hangryCount > 0 && !god && this.time > 180) {
            this.vibeMeter = Math.max(0, this.vibeMeter - Math.min(3, hangryCount) * 0.05);
        }

        // Vibe meter decay (grace period, then chill can slow it)
        if (this.time > 120 && !god) {
            const drain = this.chillTimer > 0 ? 0.035 : 0.065;
            this.vibeMeter = Math.max(0, this.vibeMeter - drain);
        }

        if (this.vibeMeter <= 0) {
            this.gameOver();
        }

        if (this.score > this.highScore) {
            this.highScore = this.score;
            try { localStorage.setItem('friendslop-high-score', this.highScore); } catch (e) { /* ignore */ }
            const el = document.getElementById('friendslop-4weird-high-score');
            if (el) el.textContent = Math.floor(this.highScore);
        }
    } });

Object.defineProperty(FriendSlop.prototype, "awardPoints", { configurable: true, writable: true, value: function awardPoints(base, comboFactor, x, y, label) {
        const boost = this.scoreBoostTimer > 0 ? 2 : 1;
        const pts = base * (1 + this.combo * comboFactor) * boost;
        this.score += pts;
        const color = boost > 1 ? '#ffe066' : (this.combo >= 10 ? '#ff66cc' : '#7dffb3');
        const text = label && /[A-Z!]/.test(label) && !label.startsWith('+')
            ? label
            : `+${Math.floor(pts)}`;
        this.spawnFloat(x, y - 10, text, color, this.combo >= 10 ? 1.25 : 1);
        return pts;
    } });

Object.defineProperty(FriendSlop.prototype, "breakCombo", { configurable: true, writable: true, value: function breakCombo(tiersLost) {
        if (tiersLost >= 99) {
            if (this.combo > 0) this.spawnFloat(canvas.width / 2, 160, 'COMBO BREAK', '#ff4466', 1.4);
            this.combo = 0;
            return;
        }
        // Soft break: drop a few combo ticks on miss
        this.combo = Math.max(0, this.combo - Math.max(1, Math.floor(this.combo * 0.35)));
    } });

Object.defineProperty(FriendSlop.prototype, "applyFoodEffect", { configurable: true, writable: true, value: function applyFoodEffect(effect, x, y) {
        switch (effect) {
            case 'burst':
                this.vibeMeter = Math.min(100, this.vibeMeter + 6);
                this.spawnFloat(x, y - 28, 'VIBE BURST', '#ff8844', 1.15);
                break;
            case 'combo':
                this.combo += 2;
                this.spawnFloat(x, y - 28, 'COMBO+', '#ff66cc', 1.15);
                break;
            case 'chill':
                this.chillTimer = Math.max(this.chillTimer, 180);
                this.spawnFloat(x, y - 28, 'CHILL', '#66ffaa', 1.15);
                break;
            case 'score':
                this.scoreBoostTimer = Math.max(this.scoreBoostTimer, 200);
                this.spawnFloat(x, y - 28, '2x SCORE', '#ffee55', 1.2);
                break;
        }
    } });

Object.defineProperty(FriendSlop.prototype, "checkComboTier", { configurable: true, writable: true, value: function checkComboTier() {
        const tiers = [5, 10, 15, 25, 40];
        for (const t of tiers) {
            if (this.combo === t) {
                this.comboBanner = t >= 25 ? 'SLOP GOD' : t >= 15 ? 'MAIN CHARACTER' : t >= 10 ? 'ON FIRE' : 'NICE';
                this.comboBannerTimer = 90;
                this.spawnFloat(canvas.width / 2, 120, `${this.comboBanner} ${t}x`, '#00ffff', 1.6);
                playSlopSound('combo');
                this.screenShake(3 + Math.floor(t / 10));
                this.createParticles(canvas.width / 2, 140, '🔥');
            }
        }
    } });

Object.defineProperty(FriendSlop.prototype, "spawnFloat", { configurable: true, writable: true, value: function spawnFloat(x, y, text, color, scale) {
        if (!this.floatTexts) this.floatTexts = [];
        this.floatTexts.push(new FloatText(x, y, text, color, scale || 1));
        if (this.floatTexts.length > 24) this.floatTexts.shift();
    } });

Object.defineProperty(FriendSlop.prototype, "maybeStartStorm", { configurable: true, writable: true, value: function maybeStartStorm() {
        // Brief cringe storms every ~18s after wave 2
        if (this.wave < 2) return;
        if (this.stormTimer > 0) return;
        if (this.time > 0 && this.time % 1080 === 0) {
            this.stormTimer = 120;
            this.spawnFloat(canvas.width / 2, 100, 'CRINGE STORM!', '#ff6688', 1.5);
            playSlopSound('hazard');
            this.screenShake(8);
        }
    } });
