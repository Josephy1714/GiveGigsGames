Object.defineProperty(FriendSlop.prototype, "handleKeyDown", { configurable: true, writable: true, value: function handleKeyDown(e) {
        if (e.target?.matches?.('input, textarea, select, [contenteditable="true"]')) return;
        if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
            if (e.repeat) return;
            this.togglePause();
            return;
        }
        // Keyboard YEET — E / Q / Y (desktop parity with mobile YEET)
        if (this.state === GAME_STATE.PLAYING && !e.repeat &&
            (e.key === 'e' || e.key === 'E' || e.key === 'q' || e.key === 'Q' || e.key === 'y' || e.key === 'Y')) {
            e.preventDefault();
            initAudio();
            const p1 = this.players[0];
            if (p1) p1.yeet();
            return;
        }
        if (this.state === GAME_STATE.PLAYING) {
            for (let player of this.players) {
                if (player.controls.left.includes(e.key)) player.moveLeft = true;
                if (player.controls.right.includes(e.key)) player.moveRight = true;
                if (player.controls.throw.includes(e.key)) {
                    if (e.key === ' ') e.preventDefault();
                    if (e.repeat) return;
                    player.throw();
                }
            }
        }
    } });
Object.defineProperty(FriendSlop.prototype, "handleKeyUp", { configurable: true, writable: true, value: function handleKeyUp(e) {
        if (this.state === GAME_STATE.PLAYING) {
            for (let player of this.players) {
                if (player.controls.left.includes(e.key)) player.moveLeft = false;
                if (player.controls.right.includes(e.key)) player.moveRight = false;
            }
        }
    } });
Object.defineProperty(FriendSlop.prototype, "handleClick", { configurable: true, writable: true, value: function handleClick() {
        // Mobile browsers synthesize a click after touchend; the touch already acted.
        if (this.lastTouchAt && performance.now() - this.lastTouchAt < 700) return;
        if (this.state === GAME_STATE.PLAYING) {
            const p1 = this.players[0];
            if (p1) p1.throw();
        }
    } });
Object.defineProperty(FriendSlop.prototype, "handleTouch", { configurable: true, writable: true, value: function handleTouch(e) {
        e.preventDefault();
        document.body.classList.add('is-touch');
        if (this.state !== GAME_STATE.PLAYING) return;
        // Ignore touches that began on the Slop-stick / buttons (they have own handlers)
        const t = e.changedTouches[0];
        if (t && t.target && t.target.closest &&
            t.target.closest('.friendslop-touch-ui, .friendslop-touch-btn, .friendslop-stick-zone')) {
            return;
        }
        const touch = e.changedTouches[0];
        if (!touch) return;
        this.canvasTouchId = touch.identifier;
        this.canvasTouchStartX = touch.clientX;
        this.canvasTouchStartY = touch.clientY;
        this.canvasTouchMoved = false;
    } });
Object.defineProperty(FriendSlop.prototype, "handleTouchMove", { configurable: true, writable: true, value: function handleTouchMove(e) {
        e.preventDefault();
        if (this.state !== GAME_STATE.PLAYING || this.canvasTouchId == null) return;
        for (const touch of e.changedTouches) {
            if (touch.identifier !== this.canvasTouchId) continue;
            if (Math.abs(touch.clientX - this.canvasTouchStartX) > 12 || Math.abs(touch.clientY - this.canvasTouchStartY) > 18) {
                this.canvasTouchMoved = true;
            }
            if (this.canvasTouchMoved) {
                const point = this.canvasPoint(touch.clientX, touch.clientY);
                const player = this.players[0];
                if (player) player.x = Math.max(0, Math.min(canvas.width - player.width, point.x - player.width / 2));
                this.stickX = 0;
            }
        }
    } });
Object.defineProperty(FriendSlop.prototype, "handleTouchEnd", { configurable: true, writable: true, value: function handleTouchEnd(e) {
        for (const touch of e.changedTouches) {
            if (touch.identifier !== this.canvasTouchId) continue;
            this.lastTouchAt = performance.now();
            if (e.type !== 'touchcancel' && !this.canvasTouchMoved && this.state === GAME_STATE.PLAYING) {
                // Tap a friend for an aim-assisted lob; tap the playfield to throw.
                if (!this.tapFeedAt(touch.clientX, touch.clientY)) this.pressSlop();
            }
            this.canvasTouchId = null;
            this.canvasTouchMoved = false;
        }
    } });
