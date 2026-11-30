Object.defineProperty(FriendSlop.prototype, "start", { configurable: true, writable: true, value: function start(coop = false) {
        neonClock.reset();
        console.log("FriendSlop game started. Coop mode:", coop);
        this.bestAtRunStart = Math.floor(this.highScore);
        this.isCoop = coop;
        this.state = GAME_STATE.PLAYING;
        this.resetRunState();
        document.getElementById('friendslop-4weird-start-screen').classList.add('hidden');
        this.initPlayers();
    } });
Object.defineProperty(FriendSlop.prototype, "togglePause", { configurable: true, writable: true, value: function togglePause() {
        if (this.state === GAME_STATE.PLAYING) {
            this.stickX = 0;
            this.players.forEach(player => { player.moveLeft = false; player.moveRight = false; });
            this.state = GAME_STATE.PAUSED;
            document.getElementById('friendslop-4weird-pause-screen').classList.remove('hidden');
        } else if (this.state === GAME_STATE.PAUSED) {
            this.resume();
        }
    } });
Object.defineProperty(FriendSlop.prototype, "resume", { configurable: true, writable: true, value: function resume() {
        if (this.state !== GAME_STATE.PAUSED) return;
        neonClock.reset();
        this.state = GAME_STATE.PLAYING;
        document.getElementById('friendslop-4weird-pause-screen').classList.add('hidden');
    } });
Object.defineProperty(FriendSlop.prototype, "resetRunState", { configurable: true, writable: true, value: function resetRunState() {
        this.score = 0;
        this.combo = 0;
        this.vibeMeter = 100;
        this.time = 0;
        this.wave = 1;
        this.stickX = 0;
        this.stickTouchId = null;
        this.yeetCooldownUntil = 0;
        this.lastTapAt = 0;
        this.tapStreak = 0;
        this.chillTimer = 0;
        this.scoreBoostTimer = 0;
        this.comboBanner = '';
        this.comboBannerTimer = 0;
        this.stormTimer = 0;
        this.shakeAmount = 0;
        this.friends = [];
        this.slop = [];
        this.hazards = [];
        this.particles = [];
        this.projectiles = [];
        this.floatTexts = [];
        this.resetDailyRng();
        this.spawnFriends();
    } });
Object.defineProperty(FriendSlop.prototype, "restart", { configurable: true, writable: true, value: function restart() {
        neonClock.reset();
        console.log("FriendSlop game restarted.");
        this.bestAtRunStart = Math.floor(this.highScore);
        this.state = GAME_STATE.PLAYING;
        this.resetRunState();
        this.initPlayers();
        document.getElementById('friendslop-4weird-game-over-screen').classList.add('hidden');
        document.getElementById('friendslop-4weird-pause-screen').classList.add('hidden');
    } });
Object.defineProperty(FriendSlop.prototype, "gameOver", { configurable: true, writable: true, value: function gameOver() {
        this.state = GAME_STATE.GAME_OVER;
        const best = Math.floor(this.highScore);
        const label = best > (this.bestAtRunStart || 0) ? 'New personal best' : 'Personal best';
        const bestEl = document.getElementById('friendslop-4weird-final-best');
        if (bestEl) bestEl.textContent = `${label}: ${best}`;
        playSlopSound('gameover');
        document.getElementById('friendslop-4weird-final-score').textContent = Math.floor(this.score);
        let rankText = `Wave: ${this.wave} · Seed ${this.dailySeed}`;
        if (this.isCoop && this.players.length > 1) {
            rankText += ` · 🤖${this.players[0].feeds || 0} / 🦊${this.players[1].feeds || 0} feeds`;
        }
        document.getElementById('friendslop-4weird-daily-rank').textContent = rankText;
        document.getElementById('friendslop-4weird-game-over-screen').classList.remove('hidden');
    } });
