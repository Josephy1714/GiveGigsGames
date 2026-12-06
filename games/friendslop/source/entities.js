
// Shared food / hazard catalogs (used by spawn + craving logic)
const SLOP_FOODS = [
    { emoji: '🍝', effect: 'normal' },
    { emoji: '🍔', effect: 'burst' },
    { emoji: '🌮', effect: 'normal' },
    { emoji: '🍕', effect: 'combo' },
    { emoji: '🥗', effect: 'chill' },
    { emoji: '🍜', effect: 'normal' },
    { emoji: '🍱', effect: 'score' }
];

const HAZARD_KINDS = [
    { emoji: '😬', kind: 'basic', width: 35 },
    { emoji: '🤢', kind: 'linger', width: 40 },
    { emoji: '💩', kind: 'drift', width: 35 },
    { emoji: '🚫', kind: 'wide', width: 52 }
];

const FRIEND_EMOJIS = ['😂', '🤪', '🎉', '🔥', '💀'];
const THROW_COOLDOWN_MS = 160;
const YEET_COOLDOWN_MS = 800;

function foodEffect(emoji) {
    const found = SLOP_FOODS.find(f => f.emoji === emoji);
    return found ? found.effect : 'normal';
}

function aabbOverlap(a, b) {
    return a.x < b.x + b.width &&
           a.x + a.width > b.x &&
           a.y < b.y + b.height &&
           a.y + a.height > b.y;
}


// Player class
class Player {
    constructor(x, y, emoji, controls) {
        this.x = x;
        this.y = y;
        this.emoji = emoji;
        this.controls = controls;
        this.width = 40;
        this.height = 40;
        this.speed = 5;
        this.moveLeft = false;
        this.moveRight = false;
        this.heldEmoji = '🍝';
        this.lastThrowAt = 0;
        this.feeds = 0;
        this.flash = 0;
    }

    update(speedMul = 1) {
        const spd = this.speed * speedMul;
        if (this.moveLeft && this.x > 0) this.x -= spd;
        if (this.moveRight && this.x < canvas.width - this.width) this.x += spd;
        // Slop-stick feed/move: analog drift from the left joystick (-1..1)
        const stick = (game && typeof game.stickX === 'number') ? game.stickX : 0;
        if (stick) {
            this.x += stick * spd * 1.2;
            if (this.x < 0) this.x = 0;
            if (this.x > canvas.width - this.width) this.x = canvas.width - this.width;
        }
        if (this.flash > 0) this.flash--;
    }

    canThrow() {
        return performance.now() - this.lastThrowAt >= THROW_COOLDOWN_MS;
    }

    throw(vx = 0) {
        if (!this.canThrow()) return false;
        this.lastThrowAt = performance.now();
        const emoji = this.heldEmoji || '🍝';
        const projectile = new Projectile(this.x + this.width / 2, this.y, vx, -10, emoji);
        game.projectiles.push(projectile);
        playSlopSound('throw');
        return true;
    }

    yeet() {
        const now = performance.now();
        if (now < (game.yeetCooldownUntil || 0)) return false;
        game.yeetCooldownUntil = now + YEET_COOLDOWN_MS;
        const cx = this.x + this.width / 2;
        const emoji = this.heldEmoji || '🍝';
        game.projectiles.push(new Projectile(cx, this.y, -3.5, -11, emoji));
        game.projectiles.push(new Projectile(cx, this.y, 0, -13, emoji));
        game.projectiles.push(new Projectile(cx, this.y, 3.5, -11, emoji));
        playSlopSound('throw');
        playSlopSound('yeet');
        game.shakeAmount = Math.max(game.shakeAmount || 0, 10);
        const yeetBtn = document.getElementById('friendslop-yeet-btn');
        if (yeetBtn) {
            yeetBtn.classList.add('friendslop-cooldown');
            setTimeout(() => yeetBtn.classList.remove('friendslop-cooldown'), YEET_COOLDOWN_MS);
        }
        return true;
    }

    lobAt(tx, ty, emoji) {
        if (!this.canThrow()) return false;
        this.lastThrowAt = performance.now();
        const cx = this.x + this.width / 2;
        const cy = this.y;
        const dx = tx - cx;
        const dy = ty - cy;
        // Solve under gravity 0.2 for a ~0.45s lob
        const frames = 26;
        const g = 0.2;
        const vx = dx / frames;
        const vy = (dy - 0.5 * g * frames * frames) / frames;
        const proj = new Projectile(cx, cy, vx, vy, emoji || this.heldEmoji || '🍝');
        proj.width = 28;
        proj.height = 28;
        game.projectiles.push(proj);
        playSlopSound('throw');
        return true;
    }

    collidesWith(entity) {
        return aabbOverlap(this, entity);
    }

    draw(ctx) {
        ctx.font = '40px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (this.flash > 0) {
            ctx.save();
            ctx.shadowColor = '#00ffcc';
            ctx.shadowBlur = 18;
            ctx.fillText(this.emoji, this.x + this.width / 2, this.y + this.height / 2);
            ctx.restore();
        } else {
            ctx.fillText(this.emoji, this.x + this.width / 2, this.y + this.height / 2);
        }
        // Held food badge above head
        if (this.heldEmoji) {
            ctx.font = '18px Arial';
            ctx.fillText(this.heldEmoji, this.x + this.width / 2, this.y - 6);
        }
    }
}


// Friend class — hungry, craving-specific goals
class Friend {
    constructor(x, y, emoji, rng = Math.random) {
        this.x = x;
        this.y = y;
        this.emoji = emoji;
        this.width = 40;
        this.height = 40;
        this.bounceAmount = 0;
        this.hunger = 8 + rng() * 18;
        this.craving = SLOP_FOODS[Math.floor(rng() * SLOP_FOODS.length)].emoji;
        this.cravingTimer = 220 + Math.floor(rng() * 200);
        this.hangryPulse = 0;
        this.mood = 'chill';
        this.wobble = rng() * Math.PI * 2;
    }

    update(rng = Math.random) {
        if (this.bounceAmount > 0) this.bounceAmount -= 2;
        this.wobble += 0.04;
        this.hunger = Math.min(100, this.hunger + 0.028);
        this.cravingTimer--;
        if (this.cravingTimer <= 0) {
            this.craving = SLOP_FOODS[Math.floor(rng() * SLOP_FOODS.length)].emoji;
            this.cravingTimer = 200 + Math.floor(rng() * 220);
        }
        if (this.hunger > 75) {
            this.mood = 'hangry';
            this.hangryPulse = (this.hangryPulse + 1) % 40;
        } else if (this.hunger > 45) {
            this.mood = 'hungry';
        } else {
            this.mood = 'chill';
        }
    }

    feed(foodEmoji) {
        const matched = foodEmoji === this.craving;
        this.hunger = Math.max(0, this.hunger - (matched ? 55 : 28));
        this.bounceAmount = matched ? 28 : 16;
        if (matched) {
            const r = (game && typeof game.rand === 'function') ? game.rand() : Math.random();
            const r2 = (game && typeof game.rand === 'function') ? game.rand() : Math.random();
            this.craving = SLOP_FOODS[Math.floor(r * SLOP_FOODS.length)].emoji;
            this.cravingTimer = 160 + Math.floor(r2 * 160);
        }
        return matched;
    }

    bounce() {
        this.bounceAmount = 20;
    }

    collidesWith(entity) {
        return aabbOverlap(this, entity);
    }

    draw(ctx) {
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2 - this.bounceAmount + Math.sin(this.wobble) * 2;
        if (this.mood === 'hangry') {
            ctx.save();
            ctx.shadowColor = '#ff3355';
            ctx.shadowBlur = 12 + (this.hangryPulse % 20);
            ctx.fillStyle = 'rgba(255,40,60,0.18)';
            ctx.beginPath();
            ctx.arc(cx, cy, 28, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        ctx.font = '40px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.emoji, cx, cy);
        // Craving bubble
        ctx.font = '16px Arial';
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(cx - 14, cy - 42, 28, 22);
        ctx.strokeStyle = this.mood === 'hangry' ? '#ff4466' : '#ffcc66';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - 14, cy - 42, 28, 22);
        ctx.fillStyle = '#fff';
        ctx.fillText(this.craving, cx, cy - 31);
        // Hunger pip
        const hw = 30;
        const hh = 4;
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fillRect(cx - hw / 2, cy + 24, hw, hh);
        const hColor = this.hunger > 75 ? '#ff3355' : this.hunger > 45 ? '#ffcc00' : '#44ff88';
        ctx.fillStyle = hColor;
        ctx.fillRect(cx - hw / 2, cy + 24, hw * (this.hunger / 100), hh);
    }
}


// Slop class
class Slop {
    constructor(x, y, emoji, rng = Math.random) {
        this.x = x;
        this.y = y;
        this.emoji = emoji;
        this.effect = foodEffect(emoji);
        this.width = 30;
        this.height = 30;
        this.speed = 2 + rng() * 2.4;
        this.vx = (rng() - 0.5) * 0.6;
        this.rotation = rng() * Math.PI * 2;
        this.rotationSpeed = (rng() - 0.5) * 0.12;
        this.glow = this.effect !== 'normal' ? 1 : 0;
    }

    update(speedMul = 1) {
        this.y += this.speed * speedMul;
        this.x += this.vx * speedMul;
        if (this.x < 0 || this.x > canvas.width - this.width) this.vx *= -1;
        this.rotation += this.rotationSpeed;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.rotation);
        if (this.glow) {
            ctx.shadowColor = this.effect === 'chill' ? '#66ffaa' :
                              this.effect === 'burst' ? '#ff8844' :
                              this.effect === 'combo' ? '#ff66cc' : '#ffee55';
            ctx.shadowBlur = 14;
        }
        ctx.font = '30px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.emoji, 0, 0);
        ctx.restore();
    }
}


// Hazard class
class Hazard {
    constructor(x, y, kindDef, rng = Math.random) {
        this.x = x;
        this.y = y;
        this.emoji = kindDef.emoji;
        this.kind = kindDef.kind;
        this.width = kindDef.width;
        this.height = kindDef.width;
        this.speed = 1.4 + rng() * 1.8;
        this.vx = this.kind === 'drift' ? (rng() < 0.5 ? -1.4 : 1.4) : (rng() - 0.5) * 0.4;
        this.wobble = rng() * Math.PI * 2;
        this.lingerLeft = this.kind === 'linger' ? 0 : 0;
        this.grounded = false;
    }

    update(speedMul = 1) {
        if (this.grounded) {
            this.lingerLeft--;
            return;
        }
        this.y += this.speed * speedMul;
        this.x += this.vx * speedMul;
        this.wobble += 0.08;
        if (this.kind === 'drift') {
            this.x += Math.sin(this.wobble) * 1.2 * speedMul;
        }
        if (this.x < 0) { this.x = 0; this.vx = Math.abs(this.vx); }
        if (this.x > canvas.width - this.width) { this.x = canvas.width - this.width; this.vx = -Math.abs(this.vx); }
        if (this.kind === 'linger' && this.y >= canvas.height - 90) {
            this.grounded = true;
            this.y = canvas.height - 90;
            this.lingerLeft = 90;
        }
    }

    draw(ctx) {
        const pulse = this.kind === 'wide' ? 1 + Math.sin(this.wobble * 2) * 0.08 : 1;
        ctx.save();
        if (this.grounded) ctx.globalAlpha = 0.75;
        ctx.font = `${Math.floor(this.width * pulse)}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.emoji, this.x + this.width / 2, this.y + this.height / 2);
        ctx.restore();
    }
}


// Projectile class — position is center; AABB derived from half-size
class Projectile {
    constructor(x, y, vx, vy, emoji = '🍝') {
        this.cx = x;
        this.cy = y;
        this.vx = vx;
        this.vy = vy;
        this.emoji = emoji;
        this.effect = foodEffect(emoji);
        this.width = 22;
        this.height = 22;
        this.trail = 0;
    }

    get x() { return this.cx - this.width / 2; }
    set x(v) { this.cx = v + this.width / 2; }
    get y() { return this.cy - this.height / 2; }
    set y(v) { this.cy = v + this.height / 2; }

    update(speedMul = 1) {
        this.cx += this.vx * speedMul;
        this.cy += this.vy * speedMul;
        this.vy += 0.2 * speedMul;
        this.trail = (this.trail + 1) % 6;
    }

    draw(ctx) {
        if (this.trail < 3) {
            ctx.globalAlpha = 0.35;
            ctx.font = '16px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.emoji, this.cx - this.vx * 2, this.cy - this.vy * 2);
            ctx.globalAlpha = 1;
        }
        ctx.font = '22px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.emoji, this.cx, this.cy);
    }
}


// Particle class
class Particle {
    constructor(x, y, vx, vy, emoji) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.emoji = emoji;
        this.life = 30;
        this.size = 20;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.3;
        this.life--;
    }

    draw(ctx) {
        ctx.globalAlpha = this.life / 30;
        ctx.font = `${this.size}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.emoji, this.x, this.y);
        ctx.globalAlpha = 1;
    }
}


// Floating score / callout juice
class FloatText {
    constructor(x, y, text, color = '#fff', scale = 1) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.life = 48;
        this.maxLife = 48;
        this.vy = -1.35;
        this.scale = scale;
    }

    update() {
        this.y += this.vy;
        this.vy *= 0.98;
        this.life--;
    }

    draw(ctx) {
        const a = Math.max(0, this.life / this.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = this.color;
        ctx.font = `bold ${Math.floor(16 * this.scale)}px Orbitron, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 8;
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}
