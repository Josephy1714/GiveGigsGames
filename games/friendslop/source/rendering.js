Object.defineProperty(FriendSlop.prototype, "draw", { configurable: true, writable: true, value: function draw() {
        ctx.save();

        // Atmosphere background (not flat black)
        const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
        g.addColorStop(0, '#0a1628');
        g.addColorStop(0.45, '#071018');
        g.addColorStop(1, '#120818');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Combo heat wash
        if (this.combo >= 10) {
            const heat = Math.min(0.22, (this.combo - 10) * 0.012);
            ctx.fillStyle = `rgba(255, 40, 120, ${heat})`;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        if (this.chillTimer > 0) {
            ctx.fillStyle = 'rgba(60, 255, 180, 0.06)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        if (this.stormTimer > 0) {
            ctx.fillStyle = `rgba(255, 60, 80, ${0.05 + (this.stormTimer % 20) * 0.004})`;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        // Screen shake (scoped — no transform leak)
        if (this.shakeAmount) {
            const shakeX = (Math.random() * 2 - 1) * this.shakeAmount;
            const shakeY = (Math.random() * 2 - 1) * this.shakeAmount * 0.45;
            ctx.translate(shakeX, shakeY);
            this.shakeAmount *= 0.88;
            if (this.shakeAmount < 0.4) this.shakeAmount = 0;
        }

        // Soft neon grid
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.06)';
        ctx.lineWidth = 1;
        for (let i = 0; i < canvas.width; i += 50) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, canvas.height);
            ctx.stroke();
        }
        for (let i = 0; i < canvas.height; i += 50) {
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(canvas.width, i);
            ctx.stroke();
        }

        // Friend stage platform glow
        ctx.fillStyle = 'rgba(255, 120, 200, 0.08)';
        ctx.fillRect(0, 55, canvas.width, 70);
        ctx.strokeStyle = 'rgba(255, 120, 200, 0.25)';
        ctx.beginPath();
        ctx.moveTo(40, 125);
        ctx.lineTo(canvas.width - 40, 125);
        ctx.stroke();

        for (let friend of this.friends) friend.draw(ctx);
        for (let slop of this.slop) slop.draw(ctx);
        for (let hazard of this.hazards) hazard.draw(ctx);
        for (let projectile of this.projectiles) projectile.draw(ctx);
        for (let particle of this.particles) particle.draw(ctx);
        for (let player of this.players) player.draw(ctx);
        if (this.floatTexts) {
            for (let ft of this.floatTexts) ft.draw(ctx);
        }

        this.drawHUD();
        ctx.restore();
    } });

Object.defineProperty(FriendSlop.prototype, "drawHUD", { configurable: true, writable: true, value: function drawHUD() {
        ctx.fillStyle = '#00ffff';
        const compact = canvas.clientWidth <= 480;
        const rowGap = compact ? 40 : 30;
        const top = compact ? 38 : 30;
        ctx.font = `bold ${compact ? 26 : 20}px Orbitron, sans-serif`;
        ctx.textAlign = 'left';
        ctx.shadowColor = '#00ffff';
        ctx.shadowBlur = 6;

        ctx.fillText(`Score: ${Math.floor(this.score)}`, 20, top);
        ctx.fillText(`Wave: ${this.wave}`, 20, top + rowGap);

        const comboColor = this.combo >= 15 ? '#ff66cc' : this.combo >= 8 ? '#ffaa44' : '#00ffff';
        ctx.fillStyle = comboColor;
        ctx.shadowColor = comboColor;
        ctx.fillText(`Combo: ${this.combo}x`, 20, top + rowGap * 2);
        ctx.shadowBlur = 0;

        // Power-up chips
        let chipY = top + rowGap * 2 + 28;
        ctx.font = 'bold 12px Orbitron, sans-serif';
        if (this.chillTimer > 0) {
            ctx.fillStyle = '#66ffaa';
            ctx.fillText(`CHILL ${Math.ceil(this.chillTimer / 60)}s`, 20, chipY);
            chipY += 16;
        }
        if (this.scoreBoostTimer > 0) {
            ctx.fillStyle = '#ffee55';
            ctx.fillText(`2x SCORE ${Math.ceil(this.scoreBoostTimer / 60)}s`, 20, chipY);
        }

        // Vibe meter
        const meterWidth = 200;
        const meterHeight = 20;
        const meterX = canvas.width - meterWidth - 20;
        const meterY = 20;

        ctx.fillStyle = '#00ffff';
        ctx.font = 'bold 12px Orbitron, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('VIBE', meterX - 10, meterY + 15);

        ctx.strokeStyle = '#00ffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(meterX, meterY, meterWidth, meterHeight);

        const fillColor = this.vibeMeter > 50 ? '#00ff00' : this.vibeMeter > 25 ? '#ffff00' : '#ff0000';
        ctx.fillStyle = fillColor;
        ctx.fillRect(meterX + 2, meterY + 2, (meterWidth - 4) * (this.vibeMeter / 100), meterHeight - 4);

        // Seed + held food hint
        ctx.fillStyle = 'rgba(200,230,255,0.55)';
        ctx.font = '11px Orbitron, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`Daily ${this.dailySeed}`, canvas.width - 20, 56);

        // Combo banner
        if (this.comboBannerTimer > 0 && this.comboBanner) {
            const a = Math.min(1, this.comboBannerTimer / 30);
            ctx.save();
            ctx.globalAlpha = a;
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 28px Orbitron, sans-serif';
            ctx.shadowColor = '#ff00aa';
            ctx.shadowBlur = 18;
            ctx.fillText(this.comboBanner, canvas.width / 2, 200);
            ctx.restore();
        }

        // Storm warning
        if (this.stormTimer > 90) {
            ctx.save();
            ctx.globalAlpha = 0.85;
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ff6688';
            ctx.font = 'bold 22px Orbitron, sans-serif';
            ctx.fillText('⚠ CRINGE STORM', canvas.width / 2, 70);
            ctx.restore();
        }

        // Co-op feed tally
        if (this.isCoop && this.players.length > 1) {
            ctx.textAlign = 'left';
            ctx.font = '12px Orbitron, sans-serif';
            ctx.fillStyle = '#88ddff';
            ctx.fillText(`🤖 feeds ${this.players[0].feeds || 0}`, 20, canvas.height - 24);
            ctx.fillStyle = '#ff88cc';
            ctx.fillText(`🦊 feeds ${this.players[1].feeds || 0}`, 160, canvas.height - 24);
        }
    } });

Object.defineProperty(FriendSlop.prototype, "gameLoop", { configurable: true, writable: true, value: function gameLoop(timestamp = performance.now()) {
        if (this.state === GAME_STATE.PLAYING) neonClock.advance(timestamp, () => this.update(), () => this.state === GAME_STATE.PLAYING);
        else neonClock.reset();
        this.draw();
        requestAnimationFrame(next => this.gameLoop(next));
    } });
