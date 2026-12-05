/* GraveGain2DC: MoonRock Survivors — Canvas 2D Tactical Renderer */
(function (root) {
    'use strict';
    var DATA = root.MoonRockSurvivorsData;

    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

    function createRenderer(canvas) {
        var ctx = canvas ? canvas.getContext('2d') : null;
        var width = 960;
        var height = 540;
        var dpr = 1;

        function resize() {
            if (!canvas) return;
            var parent = canvas.parentElement;
            width = Math.max(320, (parent && parent.clientWidth) || root.innerWidth || 960);
            height = Math.max(240, (parent && parent.clientHeight) || root.innerHeight || 540);
            dpr = Math.min(2, (root.devicePixelRatio || 1));
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            canvas.style.width = width + 'px';
            canvas.style.height = height + 'px';
        }

        resize();

        function drawEdgeIndicator(tx, ty, camX, camY, label, color) {
            var dx = tx - camX;
            var dy = ty - camY;
            var halfW = width * 0.5 - 38;
            var halfH = height * 0.5 - 48;
            if (Math.abs(dx) <= halfW && Math.abs(dy) <= halfH) return;

            var ang = Math.atan2(dy, dx);
            var scale = Math.min(
                halfW / Math.max(1, Math.abs(Math.cos(ang))),
                halfH / Math.max(1, Math.abs(Math.sin(ang)))
            );
            var ix = width * 0.5 + Math.cos(ang) * scale;
            var iy = height * 0.5 + Math.sin(ang) * scale;

            ctx.save();
            ctx.translate(ix, iy);
            ctx.rotate(ang);
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(12, 0);
            ctx.lineTo(-8, -8);
            ctx.lineTo(-4, 0);
            ctx.lineTo(-8, 8);
            ctx.closePath();
            ctx.fill();
            ctx.rotate(-ang);
            ctx.font = '700 11px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = color;
            ctx.fillText(label, 0, -14);
            ctx.restore();
        }

        function drawMinimap(state) {
            var mw = 128;
            var mh = 128;
            var mx = width - mw - 16;
            var my = 68;
            var scale = 0.085;

            ctx.save();
            ctx.fillStyle = 'rgba(9, 13, 22, 0.78)';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.rect(mx, my, mw, mh);
            ctx.fill();
            ctx.stroke();
            ctx.clip();

            var cx = mx + mw * 0.5;
            var cy = my + mh * 0.5;

            // Ores
            for (var o = 0; o < state.ores.length; o++) {
                var ore = state.ores[o];
                ctx.fillStyle = ore.color;
                ctx.fillRect(cx + (ore.x - state.x) * scale - 2, cy + (ore.y - state.y) * scale - 2, 4, 4);
            }
            // Cryo & Supply Pods
            for (var c = 0; c < state.cryoPods.length; c++) {
                var cp = state.cryoPods[c];
                ctx.fillStyle = '#4ade80';
                ctx.beginPath();
                ctx.arc(cx + (cp.x - state.x) * scale, cy + (cp.y - state.y) * scale, 4, 0, Math.PI * 2);
                ctx.fill();
            }
            for (var s = 0; s < state.supplyPods.length; s++) {
                var sp = state.supplyPods[s];
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath();
                ctx.arc(cx + (sp.x - state.x) * scale, cy + (sp.y - state.y) * scale, 4, 0, Math.PI * 2);
                ctx.fill();
            }
            if (state.extractionPod) {
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                ctx.arc(cx + (state.extractionPod.x - state.x) * scale, cy + (state.extractionPod.y - state.y) * scale, 5.5, 0, Math.PI * 2);
                ctx.fill();
            }
            // Enemies
            for (var e = 0; e < state.enemies.length; e++) {
                var en = state.enemies[e];
                ctx.fillStyle = en.isBoss ? '#facc15' : '#ef4444';
                ctx.fillRect(cx + (en.x - state.x) * scale - 1, cy + (en.y - state.y) * scale - 1, en.isBoss ? 4 : 2, en.isBoss ? 4 : 2);
            }
            // Player
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        function render(state) {
            if (!ctx || !state) return;
            var stage = state.stage;

            var shake = state.screenShake || 0;
            var sx = shake > 0.2 ? (Math.random() - 0.5) * shake : 0;
            var sy = shake > 0.2 ? (Math.random() - 0.5) * shake : 0;

            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            // Background
            ctx.fillStyle = stage.bgColor || '#131722';
            ctx.fillRect(0, 0, width, height);

            var camX = state.x + sx;
            var camY = state.y + sy;
            var ox = width * 0.5 - camX;
            var oy = height * 0.5 - camY;

            // Tiled MoonRock grid + subtle terrain markers
            var tile = 96;
            var startX = Math.floor((camX - width * 0.5) / tile) * tile;
            var endX = camX + width * 0.5 + tile;
            var startY = Math.floor((camY - height * 0.5) / tile) * tile;
            var endY = camY + height * 0.5 + tile;

            ctx.strokeStyle = stage.gridColor || '#1f2738';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (var gx = startX; gx <= endX; gx += tile) {
                ctx.moveTo(gx + ox, 0);
                ctx.lineTo(gx + ox, height);
            }
            for (var gy = startY; gy <= endY; gy += tile) {
                ctx.moveTo(0, gy + oy);
                ctx.lineTo(width, gy + oy);
            }
            ctx.stroke();

            // Deterministic MoonRock crater specks per tile
            ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
            for (var tx = startX; tx <= endX; tx += tile) {
                for (var ty = startY; ty <= endY; ty += tile) {
                    var h = Math.abs(Math.sin(tx * 12.9898 + ty * 78.233)) % 1;
                    if (h > 0.45) {
                        ctx.beginPath();
                        ctx.arc(tx + ox + h * 68, ty + oy + ((h * 137) % 1) * 68, 8 + h * 14, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }

            ctx.save();
            ctx.translate(ox, oy);

            // Ground Hazards
            for (var hi = 0; hi < state.hazards.length; hi++) {
                var hz = state.hazards[hi];
                ctx.fillStyle = hz.kind === 'magma' ? 'rgba(239, 68, 68, 0.16)'
                    : (hz.kind === 'spore' ? 'rgba(74, 222, 128, 0.14)' : 'rgba(148, 163, 184, 0.12)');
                ctx.beginPath();
                ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
                ctx.fill();
            }

            // Ore Veins (DRG:S style)
            for (var oi = 0; oi < state.ores.length; oi++) {
                var ore = state.ores[oi];
                ctx.strokeStyle = 'rgba(255,255,255,0.16)';
                ctx.setLineDash([5, 5]);
                ctx.beginPath();
                ctx.arc(ore.x, ore.y, ore.mineRadius, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);

                ctx.fillStyle = ore.color;
                ctx.beginPath();
                ctx.moveTo(ore.x, ore.y - ore.radius);
                ctx.lineTo(ore.x + ore.radius * 0.85, ore.y);
                ctx.lineTo(ore.x, ore.y + ore.radius * 0.9);
                ctx.lineTo(ore.x - ore.radius * 0.85, ore.y);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = ore.glow;
                ctx.lineWidth = 2;
                ctx.stroke();

                if (ore.progress > 0) {
                    var frac = clamp(ore.progress / ore.duration, 0, 1);
                    ctx.strokeStyle = ore.glow;
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.arc(ore.x, ore.y, ore.mineRadius * 0.72, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
                    ctx.stroke();
                }
            }

            // Cryo-Pods
            for (var ci = 0; ci < state.cryoPods.length; ci++) {
                var cp = state.cryoPods[ci];
                ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(cp.x, cp.y, cp.radius, 0, Math.PI * 2);
                ctx.stroke();

                ctx.fillStyle = cp.hero.color;
                ctx.fillRect(cp.x - 14, cp.y - 20, 28, 40);
                ctx.strokeStyle = '#ffffff';
                ctx.strokeRect(cp.x - 14, cp.y - 20, 28, 40);

                ctx.fillStyle = '#dcfce7';
                ctx.font = '700 11px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('RESCUE ' + cp.hero.name.split(' ')[0].toUpperCase(), cp.x, cp.y - 28);

                if (cp.progress > 0) {
                    ctx.strokeStyle = '#4ade80';
                    ctx.lineWidth = 5;
                    ctx.beginPath();
                    ctx.arc(cp.x, cp.y, cp.radius - 6, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * (cp.progress / cp.duration));
                    ctx.stroke();
                }
            }

            // Supply Pods
            for (var si = 0; si < state.supplyPods.length; si++) {
                var sp = state.supplyPods[si];
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
                ctx.stroke();

                ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
                ctx.fill();
                ctx.fillStyle = '#e0f2fe';
                ctx.font = '700 12px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('SUPPLY POD ZONE', sp.x, sp.y + 4);

                if (sp.charge > 0) {
                    ctx.strokeStyle = '#facc15';
                    ctx.lineWidth = 5;
                    ctx.beginPath();
                    ctx.arc(sp.x, sp.y, sp.radius - 6, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * (sp.charge / sp.duration));
                    ctx.stroke();
                }
            }

            // Extraction Drop-Pod
            if (state.extractionPod && !state.endlessMode) {
                var ep = state.extractionPod;
                var pulse = 0.55 + 0.45 * Math.sin(state.elapsed * 7);
                ctx.strokeStyle = 'rgba(250, 204, 21, ' + pulse.toFixed(2) + ')';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(ep.x, ep.y, ep.radius, 0, Math.PI * 2);
                ctx.stroke();

                ctx.fillStyle = '#f59e0b';
                ctx.beginPath();
                ctx.arc(ep.x, ep.y, 20, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fef08a';
                ctx.font = '800 12px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('EXTRACT (' + Math.ceil(ep.timer) + 's)', ep.x, ep.y - ep.radius - 8);
            }

            // Pickups
            for (var pk = 0; pk < state.pickups.length; pk++) {
                var item = state.pickups[pk];
                ctx.fillStyle = item.color;
                if (item.kind === 'chest') {
                    ctx.fillRect(item.x - 12, item.y - 10, 24, 20);
                    ctx.strokeStyle = '#fef08a';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(item.x - 12, item.y - 10, 24, 20);
                } else {
                    ctx.beginPath();
                    ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // Rotary Saw Aura visual
            if (state.weapons['rotary_saw'] || state.evolved['magma_grinder']) {
                var sawEv = !!state.evolved['magma_grinder'];
                var sawR = sawEv ? 108 : 78;
                ctx.strokeStyle = sawEv ? 'rgba(251, 146, 60, 0.55)' : 'rgba(245, 158, 11, 0.4)';
                ctx.lineWidth = 3;
                ctx.setLineDash([12, 10]);
                ctx.beginPath();
                ctx.arc(state.x, state.y, sawR, state.elapsed * 9, state.elapsed * 9 + Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            // Orbiting Thorn Orbs / Astral Briar Halo
            if (state.weapons['thorn_orbs'] || state.evolved['astral_briar_halo']) {
                var evoOrbs = state.evolved['astral_briar_halo'] ? DATA.getEvolution('astral_briar_halo') : null;
                var wOrbs = evoOrbs || DATA.getWeapon('thorn_orbs');
                var oRank = state.weapons['thorn_orbs'] || 5;
                var oCount = evoOrbs ? evoOrbs.stats.count : (wOrbs.stats.count + Math.floor(oRank * 0.8));
                var oRad = wOrbs.stats.range;
                for (var ob = 0; ob < oCount; ob++) {
                    var oAng = state.elapsed * wOrbs.stats.speed + (Math.PI * 2 * ob) / oCount;
                    var ox2 = state.x + Math.cos(oAng) * oRad;
                    var oy2 = state.y + Math.sin(oAng) * oRad;
                    ctx.fillStyle = wOrbs.color;
                    ctx.beginPath();
                    ctx.arc(ox2, oy2, evoOrbs ? 11 : 8, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                }
            }

            // Dash Afterimages
            for (var dg = 0; dg < state.dashGhosts.length; dg++) {
                var gh = state.dashGhosts[dg];
                ctx.globalAlpha = clamp(gh.life * 2, 0, 0.5);
                ctx.fillStyle = gh.color;
                ctx.beginPath();
                ctx.arc(gh.x, gh.y, 14, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;

            // Squad Formation (Leader + up to 2 teammates)
            var offsets = [[0, 0], [-24, 18], [24, 18]];
            for (var sq = state.squad.length - 1; sq >= 0; sq--) {
                var member = state.squad[sq];
                var hx = state.x + offsets[sq][0];
                var hy = state.y + offsets[sq][1];
                var r = sq === 0 ? 15 : 12;

                ctx.fillStyle = 'rgba(0,0,0,0.4)';
                ctx.beginPath();
                ctx.ellipse(hx, hy + r, r, r * 0.45, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = state.invulnTimer > 0 && Math.floor(state.elapsed * 18) % 2 === 0 ? '#ffffff' : member.color;
                ctx.beginPath();
                ctx.arc(hx, hy, r, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = member.trim || '#ffffff';
                ctx.lineWidth = 2.5;
                ctx.stroke();

                // Facing visor
                ctx.fillStyle = '#0f172a';
                ctx.beginPath();
                ctx.arc(hx + state.facingX * (r * 0.48), hy + state.facingY * (r * 0.48), 4.5, 0, Math.PI * 2);
                ctx.fill();
            }

            // Squad world-space HP bar
            var hpPct = clamp(state.hp / Math.max(1, state.maxHp), 0, 1);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fillRect(state.x - 24, state.y + 22, 48, 6);
            ctx.fillStyle = hpPct > 0.35 ? '#4ade80' : '#ef4444';
            ctx.fillRect(state.x - 24, state.y + 22, 48 * hpPct, 6);

            // Enemies
            for (var ei = 0; ei < state.enemies.length; ei++) {
                var en = state.enemies[ei];
                ctx.fillStyle = en.hitFlash > 0 ? '#ffffff' : (en.slowTimer > 0 ? '#7dd3fc' : en.color);
                ctx.beginPath();
                ctx.arc(en.x, en.y, en.radius, 0, Math.PI * 2);
                ctx.fill();
                if (en.isBoss || en.elite) {
                    ctx.strokeStyle = '#facc15';
                    ctx.lineWidth = en.isBoss ? 4 : 2.5;
                    ctx.stroke();
                    var eRatio = clamp(en.hp / Math.max(1, en.maxHp), 0, 1);
                    ctx.fillStyle = '#0f172a';
                    ctx.fillRect(en.x - en.radius, en.y - en.radius - 10, en.radius * 2, 5);
                    ctx.fillStyle = '#ef4444';
                    ctx.fillRect(en.x - en.radius, en.y - en.radius - 10, en.radius * 2 * eRatio, 5);
                }
            }

            // Projectiles
            for (var pi = 0; pi < state.projectiles.length; pi++) {
                var pr = state.projectiles[pi];
                ctx.fillStyle = pr.color;
                if (pr.kind === 'boomerang') {
                    ctx.save();
                    ctx.translate(pr.x, pr.y);
                    ctx.rotate(state.elapsed * 14);
                    ctx.fillRect(-10, -4, 20, 8);
                    ctx.restore();
                } else {
                    ctx.beginPath();
                    ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // Beams & Lightning Chains
            for (var bi = 0; bi < state.beams.length; bi++) {
                var bm = state.beams[bi];
                if (!bm.points || bm.points.length < 2) continue;
                ctx.globalAlpha = clamp(bm.life / bm.maxLife, 0, 1);
                ctx.strokeStyle = bm.color;
                ctx.lineWidth = bm.width;
                ctx.beginPath();
                ctx.moveTo(bm.points[0].x, bm.points[0].y);
                for (var pt = 1; pt < bm.points.length; pt++) {
                    ctx.lineTo(bm.points[pt].x, bm.points[pt].y);
                }
                ctx.stroke();
            }
            ctx.globalAlpha = 1;

            // Explosions
            for (var ex = 0; ex < state.explosions.length; ex++) {
                var bo = state.explosions[ex];
                var prog = 1 - clamp(bo.life / bo.maxLife, 0, 1);
                ctx.globalAlpha = 1 - prog;
                ctx.strokeStyle = bo.color;
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(bo.x, bo.y, bo.radius * (0.35 + prog * 0.75), 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.globalAlpha = 1;

            // Floating Combat Numbers
            ctx.textAlign = 'center';
            for (var ft = 0; ft < state.floatTexts.length; ft++) {
                var txt = state.floatTexts[ft];
                ctx.globalAlpha = clamp(txt.life / txt.maxLife, 0, 1);
                ctx.font = (txt.big ? '800 15px' : '700 12px') + ' system-ui, sans-serif';
                ctx.fillStyle = '#090b10';
                ctx.fillText(txt.text, txt.x + 1, txt.y + 1);
                ctx.fillStyle = txt.color;
                ctx.fillText(txt.text, txt.x, txt.y);
            }
            ctx.globalAlpha = 1;

            ctx.restore(); // world translate

            // Off-screen directional markers
            if (state.extractionPod && !state.endlessMode) {
                drawEdgeIndicator(state.extractionPod.x, state.extractionPod.y, camX, camY, 'DROP POD', '#facc15');
            }
            for (var c2 = 0; c2 < state.cryoPods.length; c2++) {
                drawEdgeIndicator(state.cryoPods[c2].x, state.cryoPods[c2].y, camX, camY, 'CRYO-POD', '#4ade80');
            }
            for (var s2 = 0; s2 < state.supplyPods.length; s2++) {
                drawEdgeIndicator(state.supplyPods[s2].x, state.supplyPods[s2].y, camX, camY, 'SUPPLY POD', '#38bdf8');
            }

            drawMinimap(state);
            ctx.restore();
        }

        return {
            resize: resize,
            render: render,
            getSize: function () { return { width: width, height: height }; }
        };
    }

    root.MoonRockSurvivorsRenderer = { create: createRenderer };
})(typeof globalThis !== 'undefined' ? globalThis : window);
