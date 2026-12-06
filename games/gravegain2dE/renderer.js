/* GraveGain2DE: Smash Slash Bash Mash — 2D Procedural Canvas Renderer */
(function () {
  'use strict';

  function drawStageBackground(ctx, stage, w, h, time, cam) {
    const t = stage.theme;
    const art = stage.art || 'spire';
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, t.skyTop);
    if (t.mid) grad.addColorStop(0.55, t.mid);
    grad.addColorStop(1, t.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Nebula wash
    if (t.fog) {
      const neb = ctx.createRadialGradient(w * 0.35, h * 0.3, 20, w * 0.4, h * 0.35, w * 0.55);
      neb.addColorStop(0, t.fog);
      neb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, w, h);
    }

    // Starfield denser + colored accents
    for (let i = 0; i < 70; i++) {
      const sx = ((i * 197 + 43 - cam.x * 0.05) % w + w) % w;
      const sy = ((i * 113 + 29 - cam.y * 0.04) % (h * 0.75) + (h * 0.75)) % (h * 0.75);
      const r = (i % 5 === 0) ? 2.2 : (i % 3 === 0) ? 1.5 : 1.0;
      const tw = 0.4 + 0.6 * Math.sin(time * 2.2 + i);
      ctx.globalAlpha = tw * 0.75;
      ctx.fillStyle = i % 7 === 0 ? t.accent : '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Giantess Gas Giant
    const gx = w * 0.78 - cam.x * 0.08;
    const gy = h * 0.22 - cam.y * 0.06;
    const gr = Math.min(w, h) * 0.18;
    const pGrad = ctx.createRadialGradient(gx - gr * 0.35, gy - gr * 0.35, gr * 0.12, gx, gy, gr);
    pGrad.addColorStop(0, t.glow || t.accent);
    pGrad.addColorStop(0.45, t.accent);
    pGrad.addColorStop(0.75, t.planet);
    pGrad.addColorStop(1, 'rgba(8, 4, 18, 0.95)');
    ctx.save();
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(gx, gy, gr * 1.6, gr * 0.28, -0.25, 0, Math.PI * 2);
    ctx.stroke();
    // Band stripes
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = t.glow || '#fff';
    ctx.lineWidth = 3;
    for (let b = -2; b <= 2; b++) {
      ctx.beginPath();
      ctx.ellipse(gx, gy + b * gr * 0.12, gr * 0.92, gr * 0.18, 0.1, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Art-specific parallax silhouettes
    ctx.fillStyle = 'rgba(4, 8, 18, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 40; x += 28) {
      const worldX = x + cam.x * 0.14;
      let ridge = h * 0.74;
      if (art === 'grove') ridge += Math.sin(worldX * 0.01) * 40 + Math.abs(Math.sin(worldX * 0.004)) * 50;
      else if (art === 'forge') ridge += Math.sin(worldX * 0.012) * 18 + ((Math.sin(worldX * 0.05) > 0.6) ? 55 : 10);
      else if (art === 'hull') ridge += Math.sin(worldX * 0.006) * 12 + ((x / 90 | 0) % 2 ? 28 : 8);
      else if (art === 'necro') ridge += Math.sin(worldX * 0.009) * 26 + Math.cos(worldX * 0.02) * 30;
      else ridge += Math.sin(worldX * 0.008) * 32 + Math.cos(worldX * 0.021) * 18;
      ctx.lineTo(x, ridge);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Secondary mid-ground accents
    ctx.fillStyle = 'rgba(8, 12, 28, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 40; x += 36) {
      const worldX = x + cam.x * 0.22;
      const ridge = h * 0.82 + Math.sin(worldX * 0.015 + 1) * 22;
      ctx.lineTo(x, ridge);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Floating atmospheric motes / ash / spores
    ctx.fillStyle = t.glow || t.accent;
    for (let i = 0; i < 28; i++) {
      const mx = ((i * 97 + time * (12 + (i % 5) * 3) - cam.x * 0.2) % w + w) % w;
      const my = ((i * 53 + Math.sin(time * 0.7 + i) * 30 + h * 0.2) % (h * 0.85));
      ctx.globalAlpha = 0.15 + 0.25 * Math.abs(Math.sin(time * 2 + i));
      ctx.beginPath();
      ctx.arc(mx, my, (i % 4 === 0) ? 2.4 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawStageProp(ctx, prop, theme, time) {
    const { kind, x, y } = prop;
    ctx.save();
    ctx.translate(x, y);
    if (kind === 'obelisk' || kind === 'pylon') {
      ctx.fillStyle = theme.ground;
      ctx.fillRect(-10, -70, 20, 70);
      ctx.fillStyle = theme.trim;
      ctx.fillRect(-12, -78, 24, 10);
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(time * 3 + x);
      ctx.fillRect(-4, -64, 8, 40);
      ctx.globalAlpha = 1;
    } else if (kind === 'altar' || kind === 'hatch') {
      ctx.fillStyle = theme.trim;
      ctx.beginPath();
      ctx.moveTo(-28, 0); ctx.lineTo(28, 0); ctx.lineTo(18, -16); ctx.lineTo(-18, -16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = theme.glow || theme.accent;
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(time * 4);
      ctx.beginPath();
      ctx.arc(0, -22, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (kind === 'tree') {
      ctx.fillStyle = '#3f2a14';
      ctx.fillRect(-14, -120, 28, 120);
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = 0.75;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc((i - 1.5) * 18, -100 - i * 8, 34 - i * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (kind === 'mushroom' || kind === 'spore') {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-4, -22, 8, 22);
      ctx.fillStyle = theme.glow || theme.accent;
      ctx.beginPath();
      ctx.ellipse(0, -28, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'antenna' || kind === 'vent') {
      ctx.fillStyle = theme.trim;
      ctx.fillRect(-3, -48, 6, 48);
      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      ctx.arc(0, -52, 5, 0, Math.PI * 2);
      ctx.fill();
      if (kind === 'vent') {
        ctx.fillStyle = 'rgba(148,163,184,0.5)';
        ctx.fillRect(-16, -8, 32, 6);
      }
    } else if (kind === 'anvil' || kind === 'bellows') {
      ctx.fillStyle = '#292524';
      ctx.fillRect(-18, -20, 36, 20);
      ctx.fillStyle = theme.accent;
      ctx.fillRect(-24, -28, 48, 10);
    } else if (kind === 'ember') {
      ctx.fillStyle = theme.glow || '#fbbf24';
      ctx.globalAlpha = 0.4 + 0.5 * Math.sin(time * 6 + x);
      ctx.beginPath();
      ctx.arc(0, -10, 10 + Math.sin(time * 8) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (kind === 'skull' || kind === 'coffin') {
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(-16, -34, 32, 34);
      ctx.fillStyle = theme.accent;
      ctx.fillRect(-10, -28, 8, 8);
      ctx.fillRect(2, -28, 8, 8);
    } else if (kind === 'runeRing' || kind === 'lantern') {
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(time * 3.5);
      ctx.beginPath();
      ctx.arc(0, -20, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawStageGeometry(ctx, stage, platforms, time) {
    const t = stage.theme;

    if (stage.lavaY !== undefined) {
      const ly = stage.lavaY;
      const lavaGrad = ctx.createLinearGradient(0, ly, 0, ly + 200);
      lavaGrad.addColorStop(0, '#fde68a');
      lavaGrad.addColorStop(0.15, '#fb923c');
      lavaGrad.addColorStop(0.45, '#ea580c');
      lavaGrad.addColorStop(1, '#7c2d12');
      ctx.fillStyle = lavaGrad;
      ctx.fillRect(-1000, ly, 2000, 280);
      for (let i = -700; i <= 700; i += 40) {
        const wave = Math.sin(time * 5 + i * 0.05) * 6;
        ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
        ctx.beginPath();
        ctx.ellipse(i, ly + wave, 22, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        if (i % 120 === 0) {
          ctx.fillStyle = 'rgba(251,146,60,0.35)';
          ctx.beginPath();
          ctx.arc(i + Math.sin(time * 3 + i) * 8, ly - 18 - (time * 40 + i) % 50, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    if (stage.props) {
      for (const prop of stage.props) drawStageProp(ctx, prop, t, time);
    }

    for (const p of platforms) {
      const style = p.style || (p.solid ? 'deck' : 'panel');
      if (p.solid) {
        ctx.fillStyle = 'rgba(6, 10, 20, 0.82)';
        ctx.fillRect(p.x + 16, p.y + p.h, p.w - 32, 240);

        const body = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
        body.addColorStop(0, t.trim);
        body.addColorStop(0.18, t.ground);
        body.addColorStop(1, '#0f172a');
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, style === 'root' ? 10 : 4);
        ctx.fill();

        ctx.fillStyle = t.accent;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(p.x + 2, p.y, p.w - 4, 5);
        ctx.globalAlpha = 1;

        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        const seam = style === 'deck' ? 56 : 44;
        for (let sx = p.x + 20; sx < p.x + p.w - 20; sx += seam) {
          ctx.fillRect(sx, p.y + 10, seam * 0.45, p.h - 16);
        }
        if (style === 'altar' || style === 'crypt') {
          ctx.strokeStyle = t.glow || t.accent;
          ctx.globalAlpha = 0.35 + 0.25 * Math.sin(time * 2.5);
          ctx.strokeRect(p.x + 24, p.y + 10, p.w - 48, p.h - 16);
          ctx.globalAlpha = 1;
        }
        if (p.ledges) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(p.x, p.y - 2, 14, 10);
          ctx.fillRect(p.x + p.w - 14, p.y - 2, 14, 10);
          ctx.fillStyle = t.accent;
          ctx.globalAlpha = 0.5 + 0.4 * Math.sin(time * 6);
          ctx.fillRect(p.x - 2, p.y - 4, 4, 14);
          ctx.fillRect(p.x + p.w - 2, p.y - 4, 4, 14);
          ctx.globalAlpha = 1;
        }
      } else {
        ctx.fillStyle = 'rgba(10, 16, 32, 0.9)';
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h + 2, 5);
        ctx.fill();
        ctx.fillStyle = t.accent;
        ctx.fillRect(p.x, p.y, p.w, 4);
        if (style === 'leaf' || style === 'branch') {
          ctx.fillStyle = t.glow || t.trim;
          ctx.globalAlpha = 0.35;
          ctx.beginPath();
          ctx.ellipse(p.x + p.w * 0.5, p.y + 2, p.w * 0.48, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else if (style === 'lift' || style === 'panel') {
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          ctx.fillRect(p.x + 8, p.y + 6, p.w - 16, 3);
          ctx.fillStyle = t.trim;
          ctx.fillRect(p.x + 4, p.y + p.h - 2, 10, 3);
          ctx.fillRect(p.x + p.w - 14, p.y + p.h - 2, 10, 3);
        } else if (style === 'bone' || style === 'pylon') {
          ctx.strokeStyle = t.trim;
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x + 3, p.y + 3, p.w - 6, p.h - 4);
        }
      }
    }
  }

  function drawTrap(ctx, tr, time) {
    ctx.save();
    ctx.translate(tr.x, tr.y);
    ctx.fillStyle = tr.color || '#67e8f9';
    ctx.globalAlpha = 0.35 + 0.25 * Math.sin(time * 5);
    ctx.beginPath();
    ctx.arc(0, -20, tr.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-10, -36, 20, 36);
    ctx.fillStyle = tr.color || '#67e8f9';
    ctx.beginPath();
    ctx.arc(0, -42, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWall(ctx, w) {
    ctx.save();
    ctx.translate(w.x, w.y);
    ctx.fillStyle = w.color || '#67e8f9';
    ctx.globalAlpha = 0.45;
    ctx.fillRect(-w.w, -w.h * 0.5, w.w * 2, w.h);
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.strokeRect(-w.w, -w.h * 0.5, w.w * 2, w.h);
    // hex pattern
    ctx.beginPath();
    ctx.moveTo(0, -w.h * 0.25); ctx.lineTo(w.w * 0.6, 0); ctx.lineTo(0, w.h * 0.25); ctx.lineTo(-w.w * 0.6, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  function drawOrbit(ctx, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.fillStyle = o.color || '#67e8f9';
    ctx.shadowColor = o.color || '#67e8f9';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, o.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPuddle(ctx, pud, time) {
    ctx.save();
    ctx.translate(pud.x, pud.y);
    ctx.fillStyle = pud.color || '#4ade80';
    ctx.globalAlpha = 0.3 + 0.15 * Math.sin(time * 4);
    ctx.beginPath();
    ctx.ellipse(0, 0, pud.r, pud.r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWeapon(ctx, weapon, pal, attackPhase) {
    ctx.save();
    const swing = attackPhase > 0 ? Math.sin(attackPhase * Math.PI) * 1.35 : 0;
    ctx.rotate(swing);
    ctx.fillStyle = pal.weapon;
    ctx.strokeStyle = pal.glow;
    ctx.lineWidth = 1.5;

    switch (weapon) {
      case 'carbine':
        ctx.fillRect(-2, -4, 22, 7);
        ctx.fillStyle = pal.glow;
        ctx.fillRect(14, -3, 7, 3);
        ctx.fillStyle = pal.accent;
        ctx.fillRect(2, -7, 4, 3);
        break;
      case 'medgun':
        ctx.fillStyle = pal.secondary;
        ctx.fillRect(-2, -5, 18, 8);
        ctx.fillStyle = pal.glow;
        ctx.fillRect(12, -3, 8, 4);
        ctx.fillRect(0, -8, 5, 3);
        break;
      case 'riotshield':
        ctx.fillStyle = pal.secondary;
        ctx.fillRect(4, -14, 9, 28);
        ctx.strokeRect(4, -14, 9, 28);
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.moveTo(8, -6);
        ctx.lineTo(13, 0);
        ctx.lineTo(8, 6);
        ctx.closePath();
        ctx.fill();
        break;
      case 'towershield':
        ctx.fillStyle = pal.primary;
        ctx.fillRect(6, -16, 10, 32);
        ctx.strokeRect(6, -16, 10, 32);
        ctx.fillStyle = pal.glow;
        ctx.fillRect(9, -8, 4, 16);
        break;
      case 'wrench':
        ctx.fillRect(0, -3, 20, 5);
        ctx.beginPath();
        ctx.arc(20, 0, 6, 0.6, Math.PI * 2 - 0.6);
        ctx.stroke();
        break;
      case 'daggers':
        ctx.fillStyle = pal.secondary;
        ctx.beginPath();
        ctx.moveTo(2, -3);
        ctx.lineTo(22, 0);
        ctx.lineTo(2, 3);
        ctx.closePath();
        ctx.fill();
        break;
      case 'lance':
        ctx.fillRect(-4, -2, 26, 4);
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.moveTo(22, -5);
        ctx.lineTo(34, 0);
        ctx.lineTo(22, 5);
        ctx.closePath();
        ctx.fill();
        break;
      case 'flask':
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(8, 2, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(6, -7, 4, 4);
        break;
      case 'staff':
      case 'totem':
      case 'hawkstaff':
      case 'hexstaff':
        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, -18, 4, 34);
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(2, -21, 6, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'axes':
      case 'cleaver':
        ctx.fillStyle = '#64748b';
        ctx.fillRect(0, -2, 18, 4);
        ctx.fillStyle = pal.secondary;
        ctx.beginPath();
        ctx.arc(17, -4, 9, -Math.PI * 0.7, Math.PI * 0.4);
        ctx.fill();
        break;
      case 'hammer':
        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, -2, 18, 4);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(14, -10, 10, 20);
        ctx.fillStyle = pal.glow;
        ctx.fillRect(17, -8, 4, 16);
        break;
      case 'orb':
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(12, -4, 7, 0, Math.PI * 2);
        ctx.fill();
        break;
      default:
        ctx.fillRect(0, -3, 18, 5);
        break;
    }
    ctx.restore();
  }

  function drawFighter(ctx, f, time) {
    const def = f.def;
    const pal = def.palette;
    const race = def.race;
    const scaleY = race === 'dwarf' ? 0.86 : race === 'orc' ? 1.12 : race === 'elf' ? 1.05 : 1.0;
    const scaleX = race === 'dwarf' ? 1.12 : race === 'orc' ? 1.15 : race === 'elf' ? 0.92 : 1.0;

    ctx.save();
    ctx.translate(f.x, f.y);

    // Ultimate ready aura
    if (f.hasUltimate) {
      ctx.save();
      const pulse = 1 + 0.18 * Math.sin(time * 10);
      const g = ctx.createRadialGradient(0, -24, 8, 0, -24, 40 * pulse);
      g.addColorStop(0, 'rgba(253,224,71,0.35)');
      g.addColorStop(1, 'rgba(253,224,71,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -24, 40 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.ellipse(0, -24, 26 * pulse, 34 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Buff / armor shimmer
    if (f.buffTimer > 0 || f.buffArmor > 0) {
      ctx.save();
      ctx.strokeStyle = pal.glow;
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(time * 8);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -24, 30 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Invulnerability blink
    if (f.invuln > 0 && Math.floor(time * 22) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    // Smash charge golden shimmer
    if (f.chargeTime > 0) {
      ctx.save();
      const pulse = 26 + Math.sin(time * 28) * 5;
      const g = ctx.createRadialGradient(0, -24, 4, 0, -24, pulse);
      g.addColorStop(0, 'rgba(253,224,71,0.55)');
      g.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -24, pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Counter / Reflect aura
    if (f.counterTimer > 0 || f.reflectTimer > 0 || f.buffReflect) {
      ctx.save();
      ctx.strokeStyle = f.reflectTimer > 0 || f.buffReflect ? '#38bdf8' : '#facc15';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.75 + 0.2 * Math.sin(time * 14);
      ctx.beginPath();
      ctx.arc(0, -24, 29 + Math.sin(time * 10) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Hitstun tumble rotation
    if (f.hitstun > 0) {
      ctx.translate(0, -22);
      ctx.rotate((f.tumbleAngle || 0) + time * 8 * Math.sign(f.vx || 1));
      ctx.translate(0, 22);
    }

    const squashY = f.landTimer > 0 ? 0.88 : (!f.onGround && f.vy < -120) ? 1.1 : 1;
    const squashX = 2 - squashY;
    ctx.scale(f.face * scaleX * squashX, scaleY * squashY);

    if (!window.GG2DE_FIGHTER_MODELS?.draw(ctx, f, time)) drawCanvasFighter(ctx, f, time);

    // Active attack slash arc (multi-layer)
    if (f.activeHitbox && f.attackTimer > 0) {
      const progress = 1 - f.attackTimer / Math.max(0.01, f.attackDur);
      const radius = Math.max(18, (f.activeHitbox.r || 26) * (0.7 + progress * 0.45));
      ctx.save();
      ctx.translate(f.activeHitbox.ox * 0.35, f.activeHitbox.oy * 0.15);
      ctx.strokeStyle = pal.glow;
      ctx.lineWidth = f.activeHitbox.smash ? 7 : 4;
      ctx.globalAlpha = 0.85 * (1 - progress * 0.35);
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(10, -20, radius, -1.15 + progress * 0.4, 1.05 + progress * 0.2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.55;
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(10, -20, radius * 0.82, -1.0 + progress * 0.35, 0.9 + progress * 0.15);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Bubble Shield
    if (f.shielding) {
      const ratio = Math.max(0.25, f.shieldHp / 100);
      ctx.save();
      const g = ctx.createRadialGradient(f.x, f.y - 24, 8, f.x, f.y - 24, 34 * ratio);
      g.addColorStop(0, f.color + '55');
      g.addColorStop(1, f.color + '10');
      ctx.fillStyle = g;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(f.x, f.y - 24, 32 * ratio, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ffffff88';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(f.x - 6, f.y - 32, 10 * ratio, -1, 1);
      ctx.stroke();
      ctx.restore();
    }

    // Dizzy shield-break stars
    if (f.dizzyTimer > 0) {
      ctx.save();
      ctx.fillStyle = '#fde047';
      for (let i = 0; i < 3; i++) {
        const a = time * 6 + (i * Math.PI * 2) / 3;
        ctx.fillText('★', f.x + Math.cos(a) * 16 - 4, f.y - 62 + Math.sin(a) * 5);
      }
      ctx.restore();
    }

    // Overhead P1 / P2 / CPU tag
    ctx.save();
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = f.color;
    ctx.fillText(f.tag, f.x, f.y - 66);
    ctx.beginPath();
    ctx.moveTo(f.x - 5, f.y - 62);
    ctx.lineTo(f.x + 5, f.y - 62);
    ctx.lineTo(f.x, f.y - 56);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawClassGear(ctx, cls, pal, race) {
    // Race×class clothing overlays matching the 3dE-rigged outfits.
    const id = (race || '') + '-' + cls;
    if (cls === 'warrior') {
      ctx.fillStyle = pal.secondary;
      ctx.fillRect(-12, -38, 24, 6);
      ctx.fillStyle = pal.glow;
      ctx.fillRect(-3, -34, 6, 14);
      [-1, 1].forEach(s => {
        ctx.fillStyle = pal.secondary;
        ctx.beginPath();
        ctx.moveTo(s * 10, -36);
        ctx.lineTo(s * 18, -42);
        ctx.lineTo(s * 14, -28);
        ctx.closePath();
        ctx.fill();
      });
      if (race === 'orc') {
        ctx.fillStyle = pal.accent;
        ctx.fillRect(-10, -28, 4, 16);
        ctx.fillRect(6, -28, 4, 16);
      } else if (race === 'elf') {
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.moveTo(-12, -20);
        ctx.lineTo(12, -20);
        ctx.lineTo(14, -12);
        ctx.lineTo(-14, -12);
        ctx.closePath();
        ctx.fill();
      } else if (race === 'dwarf') {
        ctx.fillStyle = pal.accent;
        ctx.fillRect(-4, -36, 8, 18);
      }
    } else if (cls === 'tank') {
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.roundRect(-14, -38, 28, 28, 4);
      ctx.fill();
      ctx.fillStyle = pal.glow;
      if (race === 'human') {
        // Hex core
        ctx.beginPath();
        ctx.moveTo(0, -34); ctx.lineTo(5, -30); ctx.lineTo(5, -24); ctx.lineTo(0, -20); ctx.lineTo(-5, -24); ctx.lineTo(-5, -30);
        ctx.closePath();
        ctx.fill();
      } else if (race === 'elf') {
        ctx.beginPath();
        ctx.moveTo(0, -36); ctx.lineTo(6, -28); ctx.lineTo(0, -20); ctx.lineTo(-6, -28);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-5, -32, 10, 10);
      }
      [-1, 1].forEach(s => {
        ctx.fillStyle = pal.secondary;
        ctx.fillRect(s * 12 - (s < 0 ? 9 : 0), -40, 9, 16);
      });
      ctx.fillStyle = pal.primary;
      ctx.fillRect(-12, -16, 24, 7);
    } else if (cls === 'support') {
      if (race === 'human') {
        ctx.fillStyle = pal.glow;
        ctx.fillRect(-2, -34, 4, 14);
        ctx.fillRect(-7, -29, 14, 4);
        ctx.fillStyle = pal.secondary;
        ctx.beginPath();
        ctx.moveTo(-12, -18); ctx.lineTo(12, -18); ctx.lineTo(15, -8); ctx.lineTo(-15, -8);
        ctx.closePath();
        ctx.fill();
      } else if (race === 'elf') {
        ctx.fillStyle = pal.secondary;
        ctx.beginPath();
        ctx.roundRect(-13, -36, 26, 22, 5);
        ctx.fill();
        ctx.fillStyle = pal.glow;
        for (let i = 0; i < 3; i++) ctx.fillRect(-10 + i * 8, -30, 5, 8);
      } else if (race === 'dwarf') {
        ctx.fillStyle = pal.secondary;
        ctx.beginPath();
        ctx.roundRect(-12, -36, 24, 20, 4);
        ctx.fill();
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.moveTo(0, -34); ctx.lineTo(5, -26); ctx.lineTo(0, -20); ctx.lineTo(-5, -26);
        ctx.closePath();
        ctx.fill();
      } else {
        // Orc druid moss wrap
        ctx.fillStyle = pal.secondary;
        ctx.beginPath();
        ctx.moveTo(-13, -36); ctx.lineTo(13, -36); ctx.lineTo(15, -14); ctx.lineTo(-15, -14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(-8, -28, 3.5, 0, Math.PI * 2);
        ctx.arc(8, -28, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = pal.accent;
      ctx.fillRect(-12, -22, 6, 5);
      ctx.fillRect(6, -22, 6, 5);
    } else if (cls === 'mage') {
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.moveTo(-13, -20);
      ctx.lineTo(13, -20);
      ctx.lineTo(17, -6);
      ctx.lineTo(-17, -6);
      ctx.closePath();
      ctx.fill();
      if (race === 'human') {
        // Hazard stripes
        ctx.fillStyle = pal.accent;
        ctx.fillRect(-12, -36, 24, 4);
        ctx.fillRect(-10, -30, 3, 14);
        ctx.fillRect(7, -30, 3, 14);
      } else if (race === 'dwarf') {
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(0, -28, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(-11, -34, 4, 0, Math.PI * 2);
        ctx.arc(11, -34, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.accent;
        ctx.fillRect(-3, -36, 6, 16);
      }
    }
  }

  function drawClassHeadwear(ctx, cls, pal, race) {
    if (cls === 'tank') {
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.arc(0, -2, 12, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = pal.glow;
      ctx.fillRect(-6, -4, 12, 5);
      if (race === 'elf') {
        [-1, 1].forEach(s => {
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.moveTo(s * 8, -8);
          ctx.lineTo(s * 14, -16);
          ctx.lineTo(s * 4, -6);
          ctx.closePath();
          ctx.fill();
        });
      } else if (race === 'dwarf') {
        [-1, 1].forEach(s => {
          ctx.fillStyle = pal.secondary;
          ctx.beginPath();
          ctx.moveTo(s * 6, -8);
          ctx.lineTo(s * 12, -18);
          ctx.lineTo(s * 2, -6);
          ctx.closePath();
          ctx.fill();
        });
      } else if (race !== 'human') {
        ctx.fillStyle = pal.primary;
        ctx.fillRect(-4, 4, 8, 5);
      } else {
        ctx.fillStyle = pal.primary;
        ctx.fillRect(-4, 4, 8, 5);
      }
    } else if (cls === 'mage') {
      if (race === 'human') {
        // Welding goggles
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-9, -4, 18, 6);
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(-4, -1, 3, 0, Math.PI * 2);
        ctx.arc(4, -1, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pal.secondary;
        ctx.beginPath();
        ctx.moveTo(-10, -4);
        ctx.lineTo(0, race === 'orc' ? -24 : -22);
        ctx.lineTo(10, -4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(0, race === 'orc' ? -24 : -22, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cls === 'support') {
      if (race === 'orc') {
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -4, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = pal.glow;
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 9, -4 + Math.sin(a) * 9, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = pal.secondary;
        ctx.beginPath();
        ctx.ellipse(0, -6, 11, 6, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = pal.glow;
        ctx.fillRect(-5, -2, 10, 3);
      }
    } else if (cls === 'warrior') {
      if (race === 'elf') {
        ctx.fillStyle = pal.primary;
        ctx.beginPath();
        ctx.ellipse(0, -6, 11, 7, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = pal.accent;
        ctx.fillRect(-5, -2, 10, 3);
      } else {
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.moveTo(-4, -10);
        ctx.lineTo(0, -18);
        ctx.lineTo(4, -10);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawCanvasFighter(ctx, f, time) {
    // Squash & stretch during jump/land/crouch/attack
    ctx.save();
    const { palette: pal, race, cls } = f.def;
    const def = f.def;
    const crouchY = f.crouching ? 0.76 : f.landTimer > 0 ? 0.84 : (!f.onGround && f.vy < -100) ? 1.12 : 1;
    ctx.scale(1 / Math.sqrt(crouchY), crouchY);

    const runCycle = Math.abs(f.vx) > 25 && f.onGround ? Math.sin(time * (Math.abs(f.vx) > 145 ? 20 : 14)) : 0;
    const attackPhase = f.attackTimer > 0 && f.attackDur > 0 ? 1 - f.attackTimer / f.attackDur : 0;
    const bob = f.onGround && Math.abs(f.vx) > 25 ? Math.abs(runCycle) * 2.5 : Math.sin(time * 3) * 1.2;
    ctx.translate(0, -bob);

    // Back leg
    ctx.strokeStyle = pal.secondary;
    ctx.lineWidth = cls === 'tank' ? 7 : cls === 'mage' ? 4 : 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(-5 - runCycle * 8, -2);
    ctx.stroke();

    // Front leg
    ctx.strokeStyle = pal.primary;
    ctx.beginPath();
    ctx.moveTo(4, -14);
    ctx.lineTo(5 + runCycle * 8, -2);
    ctx.stroke();

    // Jetpack for Human (warriors/tanks keep thrusters; support/mage get a smaller pack)
    if (race === 'human') {
      ctx.fillStyle = '#475569';
      const packH = cls === 'mage' || cls === 'support' ? 12 : 17;
      ctx.fillRect(-13, -34, 7, packH);
      if (!f.onGround && f.vy < 0) {
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.moveTo(-13, -17);
        ctx.lineTo(-9, -6 - Math.random() * 6);
        ctx.lineTo(-6, -17);
        ctx.fill();
      }
    }

    // Torso — tank bulkier, mage/support narrower
    const torsoW = cls === 'tank' ? 24 : cls === 'mage' || cls === 'support' ? 17 : 20;
    const torsoX = -torsoW / 2;
    ctx.fillStyle = pal.primary;
    ctx.beginPath();
    ctx.roundRect(torsoX, -36, torsoW, 23, 5);
    ctx.fill();

    // Accent chest crest / armor
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-6, -32, 12, 5);

    drawClassGear(ctx, cls, pal, race);

    // Elf filigree tasset (skip for tank plate skirt already drawn)
    if (race === 'elf' && cls !== 'tank') {
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.moveTo(-10, -16);
      ctx.lineTo(10, -16);
      ctx.lineTo(13, -6);
      ctx.lineTo(-13, -6);
      ctx.closePath();
      ctx.fill();
    }

    // Head
    ctx.save();
    ctx.translate(0, -45);
    if (race === 'human') {
      // EVA Sealed Helmet
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.glow;
      ctx.beginPath();
      ctx.roundRect(1, -5, 9, 8, 3);
      ctx.fill();
    } else if (race === 'elf') {
      // Pointed ear + glowing BrightEyes + emerald hair
      ctx.fillStyle = pal.skin;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.primary;
      ctx.beginPath();
      ctx.moveTo(-9, -4);
      ctx.lineTo(-16, -8);
      ctx.lineTo(-7, 2);
      ctx.closePath();
      ctx.fill();
      // Hair sweep
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(-2, -3, 9.5, Math.PI * 0.7, Math.PI * 2.1);
      ctx.fill();
      // BrightEyes
      ctx.fillStyle = pal.glow;
      ctx.fillRect(3, -3, 4, 3);
    } else if (race === 'dwarf') {
      ctx.fillStyle = pal.skin;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      // Iron helm + horns (base); class headwear may layer on top
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(0, -2, 10.5, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(-6, -9);
      ctx.lineTo(-12, -16);
      ctx.lineTo(-2, -10);
      ctx.fill();
      // Lush beard
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.moveTo(-7, 2);
      ctx.lineTo(8, 2);
      ctx.lineTo(4, 15);
      ctx.lineTo(-4, 15);
      ctx.closePath();
      ctx.fill();
    } else {
      // Orc skull + tusks + warpaint
      ctx.fillStyle = pal.skin;
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
      ctx.fill();
      // Tusks
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(4, 5);
      ctx.lineTo(7, -1);
      ctx.lineTo(9, 5);
      ctx.fill();
      // Glowing red/amber eye
      ctx.fillStyle = pal.glow;
      ctx.fillRect(3, -4, 4, 3);
      // Crest
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-3, -12, 6, 4);
    }
    drawClassHeadwear(ctx, cls, pal, race);
    ctx.restore();

    // Arm & Weapon
    ctx.save();
    ctx.translate(4, -29);
    drawWeapon(ctx, def.weapon, pal, attackPhase);
    ctx.restore();

    // Off-hand cue: tank shield plate
    if (cls === 'tank') {
      ctx.save();
      ctx.translate(-10, -28);
      ctx.fillStyle = pal.secondary;
      ctx.strokeStyle = pal.glow;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-6, -12, 10, 26, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.glow;
      ctx.fillRect(-3, -4, 4, 10);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawProjectile(ctx, p, time) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const col = p.color || '#38bdf8';
    const spd = Math.hypot(p.vx || 0, p.vy || 0);

    // Motion glow trail
    if (spd > 80) {
      const ang = Math.atan2(p.vy, p.vx);
      ctx.save();
      ctx.rotate(ang);
      const trail = ctx.createLinearGradient(-p.r * 4.5, 0, p.r, 0);
      trail.addColorStop(0, 'rgba(255,255,255,0)');
      trail.addColorStop(0.55, col + '55');
      trail.addColorStop(1, '#ffffffaa');
      ctx.fillStyle = trail;
      ctx.beginPath();
      ctx.ellipse(-p.r * 1.2, 0, p.r * 3.2, p.r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = col;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.shadowColor = col;
    ctx.shadowBlur = 12;

    if (p.kind === 'hatchet' || p.kind === 'saw') {
      ctx.rotate(time * 22 + (p.spin || 0));
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillRect(2, -2, p.r * 0.85, 4);
      }
    } else if (p.kind === 'fireball' || p.kind === 'homing') {
      const pulse = 1 + 0.15 * Math.sin(time * 16);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, p.r * 1.6 * pulse);
      g.addColorStop(0, '#fff7ed');
      g.addColorStop(0.4, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 1.6 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-2, -2, p.r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'boulder' || p.kind === 'grenade' || p.kind === 'flask') {
      ctx.rotate(time * 6);
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(-p.r * 0.3, -p.r * 0.3, p.r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'hawk') {
      ctx.scale(p.vx >= 0 ? 1 : -1, 1);
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, -10);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-8, 10);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();
    } else if (p.kind === 'wave' || p.kind === 'lance') {
      ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.beginPath();
      ctx.moveTo(p.r * 2.2, 0);
      ctx.lineTo(-p.r * 1.4, -p.r * 1.1);
      ctx.lineTo(-p.r * 0.6, 0);
      ctx.lineTo(-p.r * 1.4, p.r * 1.1);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.beginPath();
      ctx.roundRect(-p.r * 1.6, -p.r * 0.6, p.r * 3.2, p.r * 1.2, 5);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffffcc';
      ctx.fillRect(-p.r * 0.2, -p.r * 0.25, p.r * 1.4, p.r * 0.5);
    }
    ctx.restore();
  }

  function drawParticle(ctx, pt) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot || 0);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    if (pt.kind === 'streak') {
      ctx.fillRect(-pt.r * 2.5, -1.2, pt.r * 5, 2.4);
    } else if (pt.kind === 'spark') {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-pt.r * 0.4, -pt.r * 1.6, pt.r * 0.8, pt.r * 3.2);
      ctx.fillRect(-pt.r * 1.6, -pt.r * 0.4, pt.r * 3.2, pt.r * 0.8);
    } else if (pt.kind === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = alpha * 0.85;
      ctx.beginPath();
      ctx.arc(0, 0, pt.r * (1.2 + (1 - alpha) * 2.2), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.shadowColor = pt.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(0, 0, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLeyCore(ctx, orb, time) {
    ctx.save();
    ctx.translate(orb.x, orb.y);
    const pulse = 1 + 0.14 * Math.sin(time * 9);
    const g = ctx.createRadialGradient(0, 0, 3, 0, 0, 24 * pulse);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, '#fef08a');
    g.addColorStop(0.75, '#a855f7');
    g.addColorStop(1, 'rgba(168,85,247,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 24 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.rotate(time * 3);
    ctx.strokeRect(-11, -11, 22, 22);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = '#38bdf8';
    ctx.strokeRect(-11, -11, 22, 22);
    ctx.restore();
  }

  function drawItem(ctx, it, time) {
    ctx.save();
    ctx.translate(it.x, it.y);
    if (it.kind === 'crate') {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-16, -32, 32, 32);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(-16, -32, 32, 32);
      ctx.beginPath();
      ctx.moveTo(-16, -32);
      ctx.lineTo(16, 0);
      ctx.moveTo(16, -32);
      ctx.lineTo(-16, 0);
      ctx.stroke();
    } else {
      const def = window.GG2DE_ITEMS?.get(it.kind === 'ale' ? 'forge_ale' : it.kind === 'bomb' ? 'sparkite_bomb' : it.kind === 'surge' ? 'ley_surge' : it.kind);
      const bob = Math.sin(time * 5 + it.x) * 3;
      ctx.translate(0, -14 + bob);
      ctx.fillStyle = (def?.color || '#fff') + '33';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = def?.color || '#fde047';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.fillText(def?.icon || '✨', 0, 1);
    }
    ctx.restore();
  }

  function drawCompanion(ctx, c, time) {
    ctx.save();
    ctx.translate(c.x, c.y - (c.fly ? 10 : 0));
    const bob = Math.sin(time * 8 + c.x) * (c.fly ? 4 : 1);
    ctx.translate(0, bob);
    ctx.fillStyle = (c.color || '#a8a29e') + '55';
    ctx.beginPath();
    ctx.ellipse(0, 4, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.icon || '🐾', 0, -8);
    ctx.fillStyle = c.color || '#f8fafc';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillText(c.name || 'Ally', 0, -28);
    ctx.restore();
  }

  function drawTurret(ctx, tr) {
    ctx.save();
    ctx.translate(tr.x, tr.y);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-10, -14, 20, 14);
    ctx.fillStyle = tr.color || '#38bdf8';
    ctx.fillRect(0, -12, tr.face * 14, 5);
    ctx.restore();
  }

  function drawOffscreenIndicators(ctx, fighters, cam, w, h, scale) {
    for (const f of fighters) {
      if (f.eliminated || f.respawnTimer > 0) continue;
      const sx = (f.x - cam.x) * scale + w * 0.5;
      const sy = (f.y - 24 - cam.y) * scale + h * 0.5;
      if (sx >= 16 && sx <= w - 16 && sy >= 16 && sy <= h - 16) continue;
      const ix = Math.max(28, Math.min(w - 28, sx));
      const iy = Math.max(28, Math.min(h - 28, sy));
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ix, iy, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.floor(f.pct)}%`, ix, iy);
      ctx.restore();
    }
  }

  function drawTrainingOverlay(ctx, match) {
    const { FIGHTER_HURT_RADIUS, FIGHTER_HURT_OFFSET } = window.GG2DE_ENGINE;
    ctx.save();
    ctx.lineWidth = 1.5;
    ctx.font = 'bold 11px system-ui';
    ctx.textAlign = 'center';
    function ring(x, y, radius, color) {
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const f of match.fighters) {
      if (f.eliminated || f.respawnTimer > 0) continue;
      const guarding = f.invuln > 0 ? ' · INVULN ' + Math.ceil(f.invuln * 1000) + 'ms' : '';
      ring(f.x, f.y - FIGHTER_HURT_OFFSET, FIGHTER_HURT_RADIUS, guarding ? '#fde047' : '#67e8f9');
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(Math.round(f.pct) + '%' + guarding, f.x, f.y + 14);
      const hit = f.activeHitbox;
      if (!hit) continue;
      const x = f.x + hit.ox;
      const y = f.y + hit.oy;
      ring(x, y, hit.r, '#fb7185');
      const angle = hit.angle * Math.PI / 180;
      const direction = hit.dir ?? f.face;
      const vx = Math.cos(angle) * direction, vy = -Math.sin(angle);
      const length = Math.max(22, Math.min(56, hit.kb * 0.10));
      const tx = x + vx * length, ty = y + vy * length;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(tx, ty);
      ctx.moveTo(tx - 8 * vx + 4 * vy, ty - 8 * vy - 4 * vx);
      ctx.lineTo(tx, ty);
      ctx.lineTo(tx - 8 * vx - 4 * vy, ty - 8 * vy + 4 * vx);
      ctx.stroke();
      ctx.fillStyle = '#fecdd3';
      ctx.fillText(Math.ceil(f.attackTimer * 1000) + 'ms', x, y - hit.r - 4);
    }
    for (const p of match.projectiles) ring(p.x, p.y, p.r, '#fb7185');
    ctx.restore();
  }

  window.GG2DE_RENDER = {
    drawStageBackground,
    drawStageGeometry,
    drawFighter,
    drawProjectile,
    drawLeyCore,
    drawItem,
    drawTurret,
    drawTrap,
    drawWall,
    drawOrbit,
    drawPuddle,
    drawCompanion,
    drawParticle,
    drawOffscreenIndicators,
    drawTrainingOverlay
  };
})();
