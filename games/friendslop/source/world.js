function mulberry32(a) {
        return function () {
            let t = a += 0x6D2B79F5;
            t = Math.imul(t ^ t >>> 15, t | 1);
            t ^= t + Math.imul(t ^ t >>> 7, t | 61);
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }

Object.defineProperty(FriendSlop.prototype, "rand", { configurable: true, writable: true, value: function rand() {
        if (!this._rng) this._rng = mulberry32((this.dailySeed || 1) + 1);
        return this._rng();
    } });

Object.defineProperty(FriendSlop.prototype, "getDailySeed", { configurable: true, writable: true, value: function getDailySeed() {
        const today = new Date();
        const dateStr = today.getFullYear() + '' + (today.getMonth() + 1) + '' + today.getDate();
        const seed = Math.abs(parseInt(dateStr, 10)) % 10000;
        const el = document.getElementById('friendslop-4weird-daily-seed');
        if (el) el.textContent = `Seed: ${seed}`;
        return seed;
    } });

Object.defineProperty(FriendSlop.prototype, "resetDailyRng", { configurable: true, writable: true, value: function resetDailyRng() {
        // Mix daily seed with a run salt so consecutive runs diverge but stay shareable by day
        const salt = (this.runSalt = ((this.runSalt || 0) + 1));
        this._rng = mulberry32(((this.dailySeed || 1) * 9973 + salt * 7919) >>> 0);
    } });

Object.defineProperty(FriendSlop.prototype, "applyStick", { configurable: true, writable: true, value: function applyStick(clientX, clientY) {
        const dx = clientX - this.stickCenterX;
        const dy = clientY - this.stickCenterY;
        const r = this.stickRadius;
        const distance = Math.max(r, Math.hypot(dx, dy));
        this.stickX = dx / distance;
        this.stickY = dy / distance;
        const knob = document.getElementById('friendslop-stick-knob');
        if (knob) knob.style.transform = `translate(${this.stickX * r}px, ${this.stickY * r}px)`;
    } });

Object.defineProperty(FriendSlop.prototype, "pressSlop", { configurable: true, writable: true, value: function pressSlop() {
        if (this.state !== GAME_STATE.PLAYING) return;
        initAudio();
        const p1 = this.players[0];
        if (p1) p1.throw(this.stickX * 3);
    } });

Object.defineProperty(FriendSlop.prototype, "pressYeet", { configurable: true, writable: true, value: function pressYeet() {
        if (this.state !== GAME_STATE.PLAYING) return;
        initAudio();
        const p1 = this.players[0];
        if (p1) p1.yeet();
    } });

Object.defineProperty(FriendSlop.prototype, "registerTapRhythm", { configurable: true, writable: true, value: function registerTapRhythm() {
        const now = performance.now();
        const dt = now - (this.lastTapAt || 0);
        if (dt > 0 && dt < 450) {
            this.tapStreak = Math.min((this.tapStreak || 0) + 1, 12);
        } else {
            this.tapStreak = 1;
        }
        this.lastTapAt = now;
        const bonus = Math.min(3 + this.tapStreak * 2, 12);
        this.shakeAmount = Math.max(this.shakeAmount || 0, bonus);
        if (this.tapStreak >= 3) {
            this.combo += 1;
            this.createParticles(canvas.width / 2, 140, '🔥');
            this.spawnFloat(canvas.width / 2, 150, 'RHYTHM!', '#ffaa44', 1.2);
        }
        return this.tapStreak;
    } });

Object.defineProperty(FriendSlop.prototype, "canvasPoint", { configurable: true, writable: true, value: function canvasPoint(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        return {
            x: (clientX - rect.left) * (canvas.width / rect.width),
            y: (clientY - rect.top) * (canvas.height / rect.height)
        };
    } });

Object.defineProperty(FriendSlop.prototype, "tapFeedAt", { configurable: true, writable: true, value: function tapFeedAt(clientX, clientY) {
        const pt = this.canvasPoint(clientX, clientY);
        // Tap a friend = lob a real projectile (aim assist), not free points
        for (let friend of this.friends) {
            const cx = friend.x + friend.width / 2;
            const cy = friend.y + friend.height / 2;
            if (Math.abs(pt.x - cx) < 55 && Math.abs(pt.y - cy) < 70) {
                const p1 = this.players[0];
                if (!p1) return false;
                this.registerTapRhythm();
                const lobbed = p1.lobAt(cx, cy, p1.heldEmoji || '🍝');
                return lobbed;
            }
        }
        return false;
    } });

Object.defineProperty(FriendSlop.prototype, "spawnFriends", { configurable: true, writable: true, value: function spawnFriends() {
        const spacing = canvas.width / 6;
        const rng = this.rand.bind(this);
        for (let i = 0; i < 5; i++) {
            const x = spacing + i * spacing - 20;
            const emoji = FRIEND_EMOJIS[i % FRIEND_EMOJIS.length];
            this.friends.push(new Friend(x, 80, emoji, rng));
        }
    } });

Object.defineProperty(FriendSlop.prototype, "spawnSlop", { configurable: true, writable: true, value: function spawnSlop() {
        const rate = 0.02 + this.wave * 0.005;
        if (this.rand() < rate) {
            // Bias spawns toward friend lanes so catching/throwing reads clearly
            const lane = Math.floor(this.rand() * 6);
            const x = (lane / 6) * canvas.width + this.rand() * (canvas.width / 6 - 30);
            const food = SLOP_FOODS[Math.floor(this.rand() * SLOP_FOODS.length)];
            // Special foods a bit rarer
            let pick = food;
            if (food.effect !== 'normal' && this.rand() > 0.55) {
                pick = SLOP_FOODS[Math.floor(this.rand() * SLOP_FOODS.length)];
            }
            this.slop.push(new Slop(Math.max(0, Math.min(canvas.width - 30, x)), -30, pick.emoji, this.rand.bind(this)));
        }
    } });

Object.defineProperty(FriendSlop.prototype, "spawnHazards", { configurable: true, writable: true, value: function spawnHazards() {
        const stormAmp = this.stormTimer > 0 ? 3.2 : 1;
        const rate = (0.008 + this.wave * 0.002) * stormAmp;
        if (this.rand() < rate) {
            let x;
            if (this.stormTimer > 0 && this.players[0]) {
                // Aimed drops during storms
                x = this.players[0].x + (this.rand() - 0.5) * 120;
            } else {
                x = this.rand() * (canvas.width - 40);
            }
            const kind = HAZARD_KINDS[Math.floor(this.rand() * HAZARD_KINDS.length)];
            this.hazards.push(new Hazard(Math.max(0, Math.min(canvas.width - kind.width, x)), -30, kind, this.rand.bind(this)));
        }
    } });

Object.defineProperty(FriendSlop.prototype, "createParticles", { configurable: true, writable: true, value: function createParticles(x, y, emoji) {
        const n = 5 + Math.min(4, Math.floor((this.combo || 0) / 8));
        for (let i = 0; i < n; i++) {
            const vx = (this.rand() - 0.5) * 8;
            const vy = (this.rand() - 0.5) * 8 - 2;
            this.particles.push(new Particle(x, y, vx, vy, emoji));
        }
    } });

Object.defineProperty(FriendSlop.prototype, "screenShake", { configurable: true, writable: true, value: function screenShake(amount = 5) {
        this.shakeAmount = Math.max(this.shakeAmount || 0, amount);
    } });

Object.defineProperty(FriendSlop.prototype, "shareScore", { configurable: true, writable: true, value: function shareScore() {
        const text = `I scored ${Math.floor(this.score)} in FriendSlop (seed ${this.dailySeed}, wave ${this.wave})! 🍝 Beat my vibe: https://4weird.com/games/friendslop`;

        if (navigator.share) {
            navigator.share({
                title: 'FriendSlop',
                text: text,
                url: window.location.href
            }).catch(err => console.log('Share failed:', err));
        } else {
            const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
            window.open(url, '_blank');
        }
    } });
