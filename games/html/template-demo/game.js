/**
 * Template Demo - 4weird Games
 * A minimal example showing the standardized game structure.
 * Copy this pattern for your own games.
 */

(function() {
    'use strict';
    
    // ===== SETUP =====
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas && canvas.getContext('2d');
    function showLoadError() {
        const box = document.getElementById('template-load-error');
        if (box) box.classList.remove('hidden');
    }
    if (!canvas || !ctx) {
        showLoadError();
        return;
    }
    const background = document.createElement('canvas');
    const backgroundCtx = background.getContext('2d');
    const glows = new Map();
    
    // ===== GAME STATE =====
    const state = {
        score: 0,
        highScore: parseInt(localStorage.getItem('template-demo_highScore') || '0'),
        isPlaying: false,
        isPaused: false,
        frames: 0
    };
    
    // ===== PLAYER =====
    function worldSize() {
        return {
            w: Math.max(320, canvas.clientWidth || window.innerWidth || 360),
            h: Math.max(480, canvas.clientHeight || window.innerHeight || 640)
        };
    }

    const player = {
        x: 180,
        y: 360,
        radius: 20,
        color: '#8b5cf6',
        speed: 200,
        vx: 0,
        vy: 0
    };
    
    const colors = ['#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'];
    let colorIndex = 0;
    
    // ===== INPUT =====
    const keys = {};
    const touch = { active: false, x: 0, y: 0, startX: 0, startY: 0 };
    
    document.addEventListener('keydown', (e) => {
        keys[e.code] = true;
        
        if (e.code === 'KeyP' || e.code === 'Escape') {
            if (state.isPlaying) togglePause();
        }
        
        if (e.code === 'Space' && state.isPlaying && !state.isPaused) {
            e.preventDefault();
            colorIndex = (colorIndex + 1) % colors.length;
            player.color = colors[colorIndex];
            state.score += 10;
        }
    });
    
    document.addEventListener('keyup', (e) => {
        keys[e.code] = false;
    });
    
    // Touch handling for mobile
    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        touch.active = true;
        const t = e.touches[0];
        touch.startX = t.clientX;
        touch.startY = t.clientY;
        touch.x = t.clientX;
        touch.y = t.clientY;
    }, { passive: false });
    
    canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        if (!touch.active) return;
        const t = e.touches[0];
        touch.x = t.clientX;
        touch.y = t.clientY;
    }, { passive: false });
    
    canvas.addEventListener('touchend', () => {
        if (touch.active) {
            // Tap to change color
            if (state.isPlaying && !state.isPaused) {
                colorIndex = (colorIndex + 1) % colors.length;
                player.color = colors[colorIndex];
                state.score += 10;
            }
        }
        touch.active = false;
    });
    
    // ===== RESIZE =====
    function resizeCanvas() {
        const rect = canvas.parentElement.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = Math.max(320, Math.floor(rect.width) || window.innerWidth || 360);
        const cssH = Math.max(480, Math.floor(rect.height) || window.innerHeight || 640);
        const width = Math.floor(cssW * dpr);
        const height = Math.floor(cssH * dpr);
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        canvas.style.width = cssW + 'px';
        canvas.style.height = cssH + 'px';
        
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (background.width !== Math.ceil(cssW * dpr) || background.height !== Math.ceil(cssH * dpr) || backgroundRatio !== dpr) {
            prepareBackground(dpr);
        }
        if (state.isPlaying && state.isPaused) render();
    }
    
    // ===== GAME LOOP =====
    let lastTime = 0;
    let frameId = null;
    let backgroundRatio;
    
    function scheduleFrame() {
        if (frameId === null) frameId = requestAnimationFrame(gameLoop);
    }

    function gameLoop(timestamp) {
        frameId = null;
        if (!state.isPlaying || state.isPaused) return;
        
        const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
        lastTime = timestamp;
        
        update(dt);
        render();
        
        state.frames++;
        scheduleFrame();
    }
    
    function update(dt) {
        // Movement
        let dx = 0;
        let dy = 0;
        
        // Keyboard
        if (keys['ArrowUp'] || keys['KeyW']) dy -= 1;
        if (keys['ArrowDown'] || keys['KeyS']) dy += 1;
        if (keys['ArrowLeft'] || keys['KeyA']) dx -= 1;
        if (keys['ArrowRight'] || keys['KeyD']) dx += 1;
        
        // Touch - relative movement
        if (touch.active) {
            const rect = canvas.getBoundingClientRect();
            const scaleX = worldSize().w / rect.width;
            const scaleY = worldSize().h / rect.height;
            dx = (touch.x - touch.startX) * scaleX * 0.01;
            dy = (touch.y - touch.startY) * scaleY * 0.01;
        }
        
        // Normalize and apply
        if (dx !== 0 || dy !== 0) {
            const len = Math.sqrt(dx * dx + dy * dy);
            if (len > 1) {
                dx /= len;
                dy /= len;
            }
            player.x += dx * player.speed * dt;
            player.y += dy * player.speed * dt;
        }
        
        // Boundaries
        const margin = player.radius;
        const world = worldSize();
        player.x = Math.max(margin, Math.min(world.w - margin, player.x));
        player.y = Math.max(margin, Math.min(world.h - margin, player.y));
        
        // Score for staying alive
        if (state.frames % (window.gameDebug?.godMode ? 1 : 60) === 0) {
            state.score += 1;
        }
    }
    
    function prepareBackground(dpr) {
        backgroundRatio = dpr;
        const world = worldSize();
        background.width = Math.ceil(world.w * dpr);
        background.height = Math.ceil(world.h * dpr);
        const layer = backgroundCtx;
        layer.setTransform(dpr, 0, 0, dpr, 0, 0);
        layer.fillStyle = '#1a1a25';
        layer.fillRect(0, 0, world.w, world.h);
        layer.strokeStyle = 'rgba(139, 92, 246, 0.1)';
        layer.lineWidth = 1;
        for (let x = 0; x <= world.w; x += 50) {
            layer.beginPath();
            layer.moveTo(x, 0);
            layer.lineTo(x, world.h);
            layer.stroke();
        }
        for (let y = 0; y <= world.h; y += 50) {
            layer.beginPath();
            layer.moveTo(0, y);
            layer.lineTo(world.w, y);
            layer.stroke();
        }
        glows.clear();
    }

    function playerGlow() {
        let glow = glows.get(player.color);
        if (glow) return glow;
        const radius = player.radius * 2;
        const size = radius * 2;
        glow = document.createElement('canvas');
        glow.width = glow.height = Math.ceil(size * backgroundRatio);
        const layer = glow.getContext('2d');
        layer.scale(backgroundRatio, backgroundRatio);
        const gradient = layer.createRadialGradient(radius, radius, 0, radius, radius, radius);
        gradient.addColorStop(0, player.color);
        gradient.addColorStop(1, 'transparent');
        layer.fillStyle = gradient;
        layer.fillRect(0, 0, size, size);
        glows.set(player.color, glow);
        return glow;
    }

    function render() {
        const radius = player.radius * 2;
        const world = worldSize();
        ctx.drawImage(background, 0, 0, world.w, world.h);
        ctx.drawImage(playerGlow(), player.x - radius, player.y - radius, radius * 2, radius * 2);

        // Player
        ctx.fillStyle = player.color;
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // UI text
        ctx.fillStyle = '#f5f5f5';
        ctx.font = '20px Orbitron';
        ctx.textAlign = 'left';
        ctx.fillText('Score: ' + state.score, 20, 30);
        ctx.fillText('High: ' + state.highScore, 20, 55);
        
        // Touch indicator
        if (touch.active) {
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.5)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(touch.startX, touch.startY, 30, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    
    // ===== CONTROLS =====
    function togglePause() {
        state.isPaused = !state.isPaused;
        const overlay = document.getElementById('pause-screen');
        
        if (state.isPaused) {
            overlay.classList.remove('hidden');
            if (frameId !== null) cancelAnimationFrame(frameId);
            frameId = null;
        } else {
            overlay.classList.add('hidden');
            lastTime = performance.now();
            scheduleFrame();
        }
    }
    
    function startGame() {
        state.isPlaying = true;
        state.isPaused = false;
        state.score = 0;
        state.frames = 0;
        const world = worldSize();
        player.x = world.w / 2;
        player.y = world.h / 2;
        player.color = colors[0];
        colorIndex = 0;
        
        document.getElementById('start-screen').classList.add('hidden');
        document.getElementById('game-over-screen').classList.add('hidden');
        document.getElementById('pause-screen').classList.add('hidden');
        
        resizeCanvas();
        lastTime = performance.now();
        scheduleFrame();
    }
    
    function endGame() {
        state.isPlaying = false;
        if (frameId !== null) cancelAnimationFrame(frameId);
        frameId = null;
        // e.g. requestAutosave('level-complete') here — on-request save after cutscene/level-complete (see AUTOSAVE section below; comment-only, no logic change).
        
        if (state.score > state.highScore) {
            state.highScore = state.score;
            localStorage.setItem('template-demo_highScore', state.highScore);
        }
        
        document.getElementById('final-score').textContent = state.score;
        document.getElementById('game-over-screen').classList.remove('hidden');
    }
    
    // ===== EVENT WIRING =====
    document.getElementById('start-btn').addEventListener('click', startGame);
    
    document.getElementById('play-again-btn').addEventListener('click', () => {
        document.getElementById('game-over-screen').classList.add('hidden');
        startGame();
    });
    
    document.getElementById('resume-btn').addEventListener('click', () => {
        if (state.isPaused) togglePause();
    });
    
    document.getElementById('restart-btn').addEventListener('click', () => {
        startGame();
    });
    
    window.addEventListener('resize', resizeCanvas);
    
    // ===== INIT =====
    document.getElementById('high-score').textContent = state.highScore;
    resizeCanvas();
    document.getElementById('btn-color')?.addEventListener('click', () => {
        if (state.isPlaying && !state.isPaused) {
            colorIndex = (colorIndex + 1) % colors.length;
            player.color = colors[colorIndex];
            state.score += 10;
        }
    });
    document.getElementById('btn-pause')?.addEventListener('click', () => {
        if (state.isPlaying) togglePause();
    });
    document.getElementById('template-retry-btn')?.addEventListener('click', () => location.reload());
    window.dispatchEvent(new CustomEvent('givegigsgames:game-ready'));
    
    console.log('[Template Demo] 4weird Games - Initialized');

    // ===== AUTOSAVE: default ON — periodic every 60s handled by shell+bridge; games request extra saves via window.__fourweirdRequestSave(reason) or window.dispatchEvent(new CustomEvent('fourweird-request-save',{detail:{reason}})) =====
    // The shell autosaves on its own every 60s. Call requestAutosave(reason)
    // at meaningful moments for an extra on-request save. Fail-open: safe to
    // call even when the shell bridge is absent (no-op, never throws).
    function requestAutosave(reason) {
        try {
            if (typeof window.__fourweirdRequestSave === 'function') {
                window.__fourweirdRequestSave(reason);
                return;
            }
            window.dispatchEvent(new CustomEvent('fourweird-request-save', { detail: { reason: reason } }));
        } catch (err) {
            // Fail-open: autosave must never break gameplay.
        }
    }
    // e.g. call requestAutosave('cutscene-end') after your cutscene/level-complete handler.

    // ===== DEVELOPER DEBUGGING API =====
    window.gameDebug = {
        name: "Template Demo",
        getScore: () => state.score,
        setScore: (s) => { state.score = s; },
        getHealth: () => 100,
        setHealth: () => {},
        win: () => { endGame(); },
        lose: () => { endGame(); },
        godMode: false,
        toggleGodMode: function() {
            this.godMode = !this.godMode;
            return this.godMode;
        }
    };
})();
