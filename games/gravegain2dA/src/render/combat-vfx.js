/* GraveGain2DA Native Babylon.js Combat VFX & Reticle HUD Overlay
 * Features:
 * - 3D Babylon sparks & shockwave rings (damage, kill, perfect-block, muzzle flashes, dash rings)
 * - 2D canvas overlay (#gg-combat-vfx-overlay):
 *   - Projected 3D->2D railgun beams & jagged chain-lightning streaks via BABYLON.Vector3.Project
 *   - Twin-stick precision reticle + circular ammo arc + active reload sweetspot bar
 *   - Hitmarkers (normal / crit / kill), damage / overdrive / graze vignettes
 *   - Projected floating damage numbers (crit, execution, healing, block, dodge)
 */
(function (root) {
    'use strict';
    var renderNs = (root.GraveGainRender = root.GraveGainRender || {});

    function hexColor3(B, h) {
        return new B.Color3(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255);
    }

    function hexToCss(hex) {
        if (typeof hex === 'string') return hex;
        var h = (hex || 0xfbbf24) >>> 0;
        return '#' + ('000000' + h.toString(16)).slice(-6);
    }

    var CombatVfx = {
        create: function (opts) {
            opts = opts || {};
            var B = root.BABYLON;
            var scene = opts.scene || null;
            var camera = opts.camera || null;
            var container = opts.container || null;
            var bus = opts.bus || null;
            var cameraRig = opts.cameraRig || null;
            var getPlayer = opts.getPlayer || function () { return null; };
            var getInputState = opts.getInputState || function () { return {}; };
            var getWeaponState = opts.getWeaponState || function () { return null; };

            var particles = [];
            var rings = [];
            var beams = [];
            var chains = [];
            var floatTexts = [];
            var hitmarkerTimer = 0;
            var hitmarkerColor = '#ffffff';
            var damageFlash = 0;
            var grazeFlash = 0;
            var unsubs = [];

            // Setup 2D overlay canvas if DOM is available
            var overlay = null;
            var ctx = null;
            if (container && typeof document !== 'undefined' && typeof document.createElement === 'function') {
                overlay = document.getElementById ? document.getElementById('gg-combat-vfx-overlay') : null;
                if (!overlay) {
                    overlay = document.createElement('canvas');
                    overlay.id = 'gg-combat-vfx-overlay';
                    overlay.style.position = 'absolute';
                    overlay.style.inset = '0';
                    overlay.style.width = '100%';
                    overlay.style.height = '100%';
                    overlay.style.pointerEvents = 'none';
                    overlay.style.zIndex = '6';
                    container.appendChild(overlay);
                }
                try { ctx = overlay.getContext('2d'); } catch (_) { ctx = null; }
            }

            function spawnBurst(x, y, z, color, count, speed) {
                if (!B || !scene) return;
                count = Math.min(24, count || 8);
                speed = speed || 4.0;
                var c3 = hexColor3(B, color !== undefined ? color : 0xfbbf24);
                for (var i = 0; i < count; i++) {
                    var mat = new B.StandardMaterial('ggSparkMat', scene);
                    mat.disableLighting = true;
                    mat.emissiveColor = c3;
                    mat.alpha = 0.95;
                    var mesh = B.MeshBuilder.CreateBox('ggSpark', { size: 0.14 }, scene);
                    mesh.position.set(x || 0, y || 0.8, z || 0);
                    mesh.material = mat;
                    var ang = Math.random() * Math.PI * 2;
                    var spd = (0.4 + Math.random() * 0.8) * speed;
                    particles.push({
                        mesh: mesh,
                        mat: mat,
                        vx: Math.cos(ang) * spd,
                        vy: 1.8 + Math.random() * speed * 0.75,
                        vz: Math.sin(ang) * spd,
                        life: 0.25 + Math.random() * 0.25,
                        maxLife: 0.5
                    });
                }
            }

            function spawnRing(x, y, z, color, maxRadius) {
                if (!B || !scene) return;
                var mat = new B.StandardMaterial('ggRingMat', scene);
                mat.disableLighting = true;
                mat.emissiveColor = hexColor3(B, color !== undefined ? color : 0x38bdf8);
                mat.alpha = 0.9;
                var ring = B.MeshBuilder.CreateTorus('ggVfxRing', { diameter: 0.7, thickness: 0.08, tessellation: 20 }, scene);
                ring.position.set(x || 0, y || 0.12, z || 0);
                ring.material = mat;
                rings.push({
                    mesh: ring,
                    mat: mat,
                    life: 0.34,
                    maxLife: 0.34,
                    maxRadius: maxRadius || 2.4
                });
            }

            function pushFloatText(x, y, z, text, color, size) {
                if (floatTexts.length > 48) floatTexts.shift();
                floatTexts.push({
                    x: x || 0,
                    y: (y || 0) + 1.4,
                    z: z || 0,
                    vy: 1.6,
                    text: String(text),
                    color: color || '#ffffff',
                    size: size || 14,
                    life: 0.85,
                    maxLife: 0.85
                });
            }

            function onDamage(ev) {
                if (!ev || !ev.target) return;
                var t = ev.target;
                var amount = Math.round(ev.amount || 0);
                var isPlayerTarget = !!ev.target.isPlayer;

                if (isPlayerTarget) {
                    damageFlash = Math.min(1, damageFlash + 0.55);
                    spawnBurst(t.x, (t.y || 0) + 1.0, t.z, 0xef4444, 6, 3.8);
                } else {
                    var isCrit = !!ev.isCritical || !!ev.isHeadshot;
                    var colHex = ev.isExecution ? 0xfacc15 : (isCrit ? 0xf97316 : (ev.damageType === 'magic' || ev.damageType === 'lightning' ? 0x38bdf8 : 0xef4444));
                    spawnBurst(t.x, (t.y || 0) + 0.9, t.z, colHex, isCrit ? 9 : 5, isCrit ? 5.2 : 3.4);
                    if (amount > 0) {
                        var label = ev.isExecution ? ('EXEC ' + amount + '!') : (isCrit ? (amount + '!') : String(amount));
                        pushFloatText(t.x, t.y, t.z, label, isCrit ? '#facc15' : '#f8fafc', isCrit ? 18 : 14);
                    }
                    if (ev.attacker && ev.attacker.isPlayer) {
                        hitmarkerTimer = 0.14;
                        hitmarkerColor = isCrit ? '#facc15' : '#ffffff';
                    }
                }
            }

            function onKill(ev) {
                if (!ev || !ev.target) return;
                var t = ev.target;
                spawnBurst(t.x, (t.y || 0) + 0.9, t.z, t.isBoss ? 0xfacc15 : 0xf97316, t.isBoss ? 22 : 12, 6.0);
                spawnRing(t.x, (t.y || 0) + 0.15, t.z, t.isBoss ? 0xfacc15 : 0xf43f5e, t.isBoss ? 4.8 : 2.2);
                hitmarkerTimer = 0.2;
                hitmarkerColor = '#ef4444';
                if (ev.wasOverkill) {
                    pushFloatText(t.x, (t.y || 0) + 0.4, t.z, 'OVERKILL!', '#fb7185', 17);
                }
            }

            function onPerfectBlock(ev) {
                var t = ev && ev.target ? ev.target : getPlayer();
                if (!t) return;
                spawnRing(t.x, (t.y || 0) + 0.3, t.z, 0x38bdf8, 2.8);
                spawnBurst(t.x, (t.y || 0) + 1.0, t.z, 0xfacc15, 10, 4.8);
                pushFloatText(t.x, (t.y || 0) + 0.3, t.z, 'PARRY!', '#38bdf8', 16);
            }

            if (bus && typeof bus.on === 'function') {
                unsubs.push(bus.on('combat:damage', onDamage));
                unsubs.push(bus.on('combat:kill', onKill));
                unsubs.push(bus.on('combat:perfect-block', onPerfectBlock));
                unsubs.push(bus.on('combat:graze', function (ev) {
                    grazeFlash = Math.min(1, grazeFlash + 0.55);
                    if (ev) pushFloatText(ev.x, ev.y, ev.z, 'GRAZE +ENERGY', '#22d3ee', 13);
                }));
                unsubs.push(bus.on('combat:beam', function (ev) {
                    if (!ev) return;
                    beams.push({
                        x1: ev.x1, y1: ev.y1 || 0.9, z1: ev.z1,
                        x2: ev.x2, y2: ev.y2 || 0.9, z2: ev.z2,
                        color: hexToCss(ev.color || 0x38bdf8),
                        width: ev.width || 4,
                        life: ev.ttl || 0.18,
                        maxLife: ev.ttl || 0.18
                    });
                }));
                unsubs.push(bus.on('combat:chain-lightning', function (ev) {
                    if (!ev || !Array.isArray(ev.points) || ev.points.length < 2) return;
                    chains.push({
                        points: ev.points,
                        color: hexToCss(ev.color || 0x38bdf8),
                        life: 0.24,
                        maxLife: 0.24
                    });
                }));
            }

            function projectPoint(wx, wy, wz, w, h) {
                var activeCam = (cameraRig && cameraRig.camera) || camera || (scene && scene.activeCamera);
                if (!B || !scene || !activeCam) return null;
                try {
                    var vp = new B.Viewport(0, 0, w, h);
                    var p = B.Vector3.Project(
                        new B.Vector3(wx, wy, wz),
                        B.Matrix.Identity(),
                        scene.getTransformMatrix(),
                        vp
                    );
                    if (!p || isNaN(p.x) || isNaN(p.y) || p.z < 0 || p.z > 1) return null;
                    return { x: p.x, y: p.y };
                } catch (_) {
                    return null;
                }
            }

            function update(dt) {
                dt = Math.min(0.08, dt || 0.016);
                if (hitmarkerTimer > 0) hitmarkerTimer = Math.max(0, hitmarkerTimer - dt);
                if (damageFlash > 0) damageFlash = Math.max(0, damageFlash - dt * 2.2);
                if (grazeFlash > 0) grazeFlash = Math.max(0, grazeFlash - dt * 2.4);

                for (var i = particles.length - 1; i >= 0; i--) {
                    var pt = particles[i];
                    pt.life -= dt;
                    if (pt.life <= 0) {
                        try { pt.mesh.dispose(); pt.mat.dispose(); } catch (_) {}
                        particles.splice(i, 1);
                    } else {
                        pt.vy -= 9.5 * dt;
                        pt.mesh.position.x += pt.vx * dt;
                        pt.mesh.position.y += pt.vy * dt;
                        pt.mesh.position.z += pt.vz * dt;
                        var lr = pt.life / pt.maxLife;
                        pt.mat.alpha = lr;
                        pt.mesh.scaling.set(lr, lr, lr);
                    }
                }

                for (var r = rings.length - 1; r >= 0; r--) {
                    var rg = rings[r];
                    rg.life -= dt;
                    if (rg.life <= 0) {
                        try { rg.mesh.dispose(); rg.mat.dispose(); } catch (_) {}
                        rings.splice(r, 1);
                    } else {
                        var prog = 1 - rg.life / rg.maxLife;
                        var sc = 0.5 + prog * rg.maxRadius;
                        rg.mesh.scaling.set(sc, 1, sc);
                        rg.mat.alpha = Math.max(0, (1 - prog) * 0.9);
                    }
                }

                for (var b = beams.length - 1; b >= 0; b--) {
                    beams[b].life -= dt;
                    if (beams[b].life <= 0) beams.splice(b, 1);
                }
                for (var c = chains.length - 1; c >= 0; c--) {
                    chains[c].life -= dt;
                    if (chains[c].life <= 0) chains.splice(c, 1);
                }
                for (var f = floatTexts.length - 1; f >= 0; f--) {
                    var ft = floatTexts[f];
                    ft.life -= dt;
                    ft.y += ft.vy * dt;
                    if (ft.life <= 0) floatTexts.splice(f, 1);
                }

                // Draw 2D Overlay
                if (!overlay || !ctx) return;
                var w = container ? container.clientWidth : (overlay.clientWidth || 960);
                var h = container ? container.clientHeight : (overlay.clientHeight || 540);
                if (w < 1 || h < 1) return;
                var dpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? Math.min(2, window.devicePixelRatio) : 1;
                if (overlay.width !== Math.round(w * dpr) || overlay.height !== Math.round(h * dpr)) {
                    overlay.width = Math.round(w * dpr);
                    overlay.height = Math.round(h * dpr);
                }

                ctx.save();
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                ctx.clearRect(0, 0, w, h);

                // Damage / Overdrive / Graze vignette
                var player = getPlayer();
                if (damageFlash > 0.02 || (player && player.overdriveActive) || grazeFlash > 0.02) {
                    var grad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.3, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
                    grad.addColorStop(0, 'rgba(0,0,0,0)');
                    if (damageFlash > 0.02) {
                        grad.addColorStop(1, 'rgba(239, 68, 68, ' + (damageFlash * 0.38).toFixed(3) + ')');
                    } else if (player && player.overdriveActive) {
                        grad.addColorStop(1, 'rgba(245, 158, 11, 0.22)');
                    } else {
                        grad.addColorStop(1, 'rgba(34, 211, 238, ' + (grazeFlash * 0.24).toFixed(3) + ')');
                    }
                    ctx.fillStyle = grad;
                    ctx.fillRect(0, 0, w, h);
                }

                // Beams
                for (var bi = 0; bi < beams.length; bi++) {
                    var bm = beams[bi];
                    var p1 = projectPoint(bm.x1, bm.y1, bm.z1, w, h);
                    var p2 = projectPoint(bm.x2, bm.y2, bm.z2, w, h);
                    if (p1 && p2) {
                        ctx.globalAlpha = Math.max(0, bm.life / bm.maxLife);
                        ctx.strokeStyle = bm.color;
                        ctx.lineWidth = bm.width + 4;
                        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
                        ctx.strokeStyle = '#ffffff';
                        ctx.lineWidth = Math.max(1.5, bm.width * 0.5);
                        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
                    }
                }
                ctx.globalAlpha = 1;

                // Chain Lightning
                for (var ci = 0; ci < chains.length; ci++) {
                    var ch = chains[ci];
                    ctx.globalAlpha = Math.max(0, ch.life / ch.maxLife);
                    ctx.strokeStyle = ch.color;
                    ctx.lineWidth = 2.6;
                    ctx.beginPath();
                    var started = false;
                    for (var k = 0; k < ch.points.length; k++) {
                        var wp = ch.points[k];
                        var sp = projectPoint(wp.x, wp.y || 1.0, wp.z, w, h);
                        if (!sp) continue;
                        if (!started) { ctx.moveTo(sp.x, sp.y); started = true; }
                        else { ctx.lineTo(sp.x + (Math.random() - 0.5) * 10, sp.y + (Math.random() - 0.5) * 10); }
                    }
                    if (started) ctx.stroke();
                }
                ctx.globalAlpha = 1;

                // Floating Combat Text
                ctx.textAlign = 'center';
                for (var fi = 0; fi < floatTexts.length; fi++) {
                    var ft2 = floatTexts[fi];
                    var fp = projectPoint(ft2.x, ft2.y, ft2.z, w, h);
                    if (!fp) continue;
                    ctx.globalAlpha = Math.max(0, Math.min(1, ft2.life / ft2.maxLife));
                    ctx.font = '800 ' + ft2.size + 'px system-ui, sans-serif';
                    ctx.fillStyle = '#090b10';
                    ctx.fillText(ft2.text, fp.x + 1.5, fp.y + 1.5);
                    ctx.fillStyle = ft2.color;
                    ctx.fillText(ft2.text, fp.x, fp.y);
                }
                ctx.globalAlpha = 1;

                // Twin-stick Reticle, Ammo Arc, Active Reload & Hitmarker
                var inp = getInputState();
                var wState = getWeaponState();
                if (inp && typeof inp.mouseX === 'number' && typeof inp.mouseY === 'number') {
                    var rect = container && container.getBoundingClientRect ? container.getBoundingClientRect() : { left: 0, top: 0 };
                    var rx = inp.mouseX - rect.left;
                    var ry = inp.mouseY - rect.top;
                    if (rx >= 0 && ry >= 0 && rx <= w && ry <= h) {
                        ctx.strokeStyle = (player && player.overdriveActive) ? '#f59e0b' : '#38bdf8';
                        ctx.lineWidth = 1.6;
                        ctx.beginPath();
                        ctx.arc(rx, ry, 13, 0, Math.PI * 2);
                        ctx.stroke();

                        ctx.beginPath();
                        ctx.moveTo(rx - 18, ry); ctx.lineTo(rx - 8, ry);
                        ctx.moveTo(rx + 8, ry); ctx.lineTo(rx + 18, ry);
                        ctx.moveTo(rx, ry - 18); ctx.lineTo(rx, ry - 8);
                        ctx.moveTo(rx, ry + 8); ctx.lineTo(rx, ry + 18);
                        ctx.stroke();

                        if (wState && typeof wState.magSize === 'number' && wState.magSize > 0) {
                            var ammoFrac = Math.max(0, Math.min(1, (wState.ammo || 0) / wState.magSize));
                            ctx.strokeStyle = ammoFrac < 0.25 ? '#ef4444' : '#facc15';
                            ctx.lineWidth = 3;
                            ctx.beginPath();
                            ctx.arc(rx, ry, 18, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ammoFrac);
                            ctx.stroke();

                            if (wState.reloading) {
                                var relProg = Math.max(0, Math.min(1, wState.reloadProgress || 0));
                                ctx.fillStyle = 'rgba(15,23,42,0.85)';
                                ctx.fillRect(rx - 26, ry + 24, 52, 8);
                                ctx.fillStyle = 'rgba(250, 204, 21, 0.38)';
                                ctx.fillRect(rx - 26 + 52 * 0.42, ry + 24, 52 * 0.22, 8);
                                ctx.fillStyle = '#38bdf8';
                                ctx.fillRect(rx - 26 + 52 * relProg - 2, ry + 22, 4, 12);
                            }
                        }

                        if (hitmarkerTimer > 0) {
                            ctx.strokeStyle = hitmarkerColor;
                            ctx.lineWidth = 2.2;
                            ctx.beginPath();
                            ctx.moveTo(rx - 9, ry - 9); ctx.lineTo(rx - 4, ry - 4);
                            ctx.moveTo(rx + 9, ry - 9); ctx.lineTo(rx + 4, ry - 4);
                            ctx.moveTo(rx - 9, ry + 9); ctx.lineTo(rx - 4, ry + 4);
                            ctx.moveTo(rx + 9, ry + 9); ctx.lineTo(rx + 4, ry + 4);
                            ctx.stroke();
                        }
                    }
                }

                ctx.restore();
            }

            function dispose() {
                for (var i = 0; i < unsubs.length; i++) {
                    try { unsubs[i](); } catch (_) {}
                }
                unsubs.length = 0;
                for (var p = 0; p < particles.length; p++) {
                    try { particles[p].mesh.dispose(); particles[p].mat.dispose(); } catch (_) {}
                }
                for (var r = 0; r < rings.length; r++) {
                    try { rings[r].mesh.dispose(); rings[r].mat.dispose(); } catch (_) {}
                }
                particles.length = 0;
                rings.length = 0;
            }

            return {
                onDamage: onDamage,
                onKill: onKill,
                onPerfectBlock: onPerfectBlock,
                spawnBurst: spawnBurst,
                spawnRing: spawnRing,
                update: update,
                dispose: dispose
            };
        }
    };

    renderNs.CombatVfx = CombatVfx;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = CombatVfx;
    }
})(typeof globalThis !== 'undefined' ? globalThis : window);
