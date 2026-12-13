Object.defineProperty(FriendSlop.prototype, "initPlayers", { configurable: true, writable: true, value: function initPlayers() {
        this.players = [];
        // Leave a clear play lane above the thumb controls on phones.
        const playerY = canvas.height - (document.body.classList.contains('is-touch') ? 205 : 130);
        if (this.isCoop) {
            this.players.push(new Player(canvas.width / 3 - 20, playerY, '🤖', { left: ['ArrowLeft'], right: ['ArrowRight'], throw: [' '] }));
            this.players.push(new Player((canvas.width * 2) / 3 - 20, playerY, '🦊', { left: ['a', 'A'], right: ['d', 'D'], throw: ['w', 'W', 'Shift'] }));
        } else {
            this.players.push(new Player(canvas.width / 2 - 20, playerY, '🤖', { left: ['ArrowLeft', 'a', 'A'], right: ['ArrowRight', 'd', 'D'], throw: [' ', 'w', 'W'] }));
        }
    } });
Object.defineProperty(FriendSlop.prototype, "setupEventListeners", { configurable: true, writable: true, value: function setupEventListeners() {
        document.getElementById('friendslop-4weird-start-btn').addEventListener('click', () => this.start(false));
        const coopBtn = document.getElementById('friendslop-4weird-coop-btn');
        if (coopBtn) {
            coopBtn.addEventListener('click', () => this.start(true));
        }
        document.getElementById('friendslop-4weird-resume-btn').addEventListener('click', () => this.resume());
        document.getElementById('friendslop-4weird-restart-btn').addEventListener('click', () => this.restart());
        document.getElementById('friendslop-4weird-play-again-btn').addEventListener('click', () => this.restart());
        document.getElementById('friendslop-4weird-share-btn').addEventListener('click', () => this.shareScore());
        
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));
        canvas.addEventListener('click', () => this.handleClick());
        // Let players drag across the open playfield to steer the robot directly.
        canvas.addEventListener('touchstart', (e) => this.handleTouch(e), { passive: false });
        canvas.addEventListener('touchmove', (e) => this.handleTouchMove(e), { passive: false });
        canvas.addEventListener('touchend', (e) => this.handleTouchEnd(e));
        canvas.addEventListener('touchcancel', (e) => this.handleTouchEnd(e));
        this.setupMobileControls(); // Slop-stick + SLOP/YEET + tap rhythm
    } });
Object.defineProperty(FriendSlop.prototype, "setupMobileControls", { configurable: true, writable: true, value: function setupMobileControls() {
        const markTouch = () => {
            document.body.classList.add('is-touch');
            const frame = canvas.closest('.friendslop-4weird-game-frame');
            if (frame) frame.classList.add('is-touch');
        };
        window.addEventListener('touchstart', markTouch, { once: true, passive: true });
        window.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'touch') markTouch();
        }, { passive: true });

        const stickZone = document.getElementById('friendslop-stick-zone');
        const stickBase = document.getElementById('friendslop-stick-base');
        const slopBtn = document.getElementById('friendslop-slop-btn');
        const yeetBtn = document.getElementById('friendslop-yeet-btn');
        if (!stickZone || !stickBase || !slopBtn || !yeetBtn) return;

        this.stickTouchId = null;
        this.stickCenterX = 0;
        this.stickRadius = 40;

        const beginStick = (clientX, clientY) => {
            const rect = stickBase.getBoundingClientRect();
            this.stickCenterX = rect.left + rect.width / 2;
            this.stickCenterY = rect.top + rect.height / 2;
            this.stickRadius = Math.max(28, rect.width / 2 - 8);
            this.applyStick(clientX, clientY);
        };

        stickZone.addEventListener('touchstart', (e) => {
            e.preventDefault();
            markTouch();
            const t = e.changedTouches[0];
            if (this.state !== GAME_STATE.PLAYING || this.stickTouchId !== null) return;
            this.stickTouchId = t.identifier;
            beginStick(t.clientX, t.clientY);
        }, { passive: false });

        stickZone.addEventListener('touchmove', (e) => {
            e.preventDefault();
            for (const t of e.changedTouches) {
                if (t.identifier === this.stickTouchId) this.applyStick(t.clientX, t.clientY);
            }
        }, { passive: false });

        const releaseStick = (e) => {
            for (const t of e.changedTouches) {
                if (t.identifier === this.stickTouchId) {
                    this.stickTouchId = null;
                    this.applyStick(this.stickCenterX, this.stickCenterY);
                }
            }
        };
        stickZone.addEventListener('touchend', releaseStick);
        stickZone.addEventListener('touchcancel', releaseStick);

        // Pointer fallback (mouse / pen drag on the stick)
        this.stickPointerId = null;
        stickZone.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'touch' || e.button !== 0 || this.state !== GAME_STATE.PLAYING) return;
            this.stickPointerId = e.pointerId;
            beginStick(e.clientX, e.clientY);
        });
        window.addEventListener('pointermove', (e) => {
            if (e.pointerId === this.stickPointerId) this.applyStick(e.clientX, e.clientY);
        });
        const releasePointer = (e) => {
            if (e.pointerId === this.stickPointerId) {
                this.stickPointerId = null;
                this.applyStick(this.stickCenterX, this.stickCenterY);
            }
        };
        window.addEventListener('pointerup', releasePointer);
        window.addEventListener('pointercancel', releasePointer);

        // SLOP = normal throw; YEET = 3-way spread with cooldown
        slopBtn.addEventListener('touchstart', (e) => { e.preventDefault(); markTouch(); this.pressSlop(); }, { passive: false });
        yeetBtn.addEventListener('touchstart', (e) => { e.preventDefault(); markTouch(); this.pressYeet(); }, { passive: false });
        slopBtn.addEventListener('click', (e) => { e.preventDefault(); this.pressSlop(); });
        yeetBtn.addEventListener('click', (e) => { e.preventDefault(); this.pressYeet(); });
    } });

function initAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
        if (!audioCtx) audioCtx = new Audio();
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    } catch {
        // Audio is optional for gameplay.
    }
}
