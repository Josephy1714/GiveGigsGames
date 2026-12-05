/* GraveGain2DA Native Babylon.js 9.37.0 Loader + 2D Tactical Fallback
 * Initializes BABYLON.Engine / Scene (right-handed Y-up, ACES tone mapping, GlowLayer),
 * manages DPI/resize/context loss/diagnostics, and renders a crisp 2D tactical canvas
 * fallback if WebGL is unavailable. Exports BabylonLoader and aliases ThreeLoader for
 * seamless compatibility with GraveGainEngine.
 */
(function (root) {
    'use strict';
    var renderNs = (root.GraveGainRender = root.GraveGainRender || {});

    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

    function isWebGLAvailable(canvas) {
        if (!canvas || typeof canvas.getContext !== 'function') return false;
        try {
            var gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
            return !!gl;
        } catch (_) {
            return false;
        }
    }

    var FALLBACK_BIOME_BG = {
        crypt: ['#1a2130', '#313d54'], cathedral: ['#241d2e', '#463759'], abyss: ['#191428', '#332454'],
        foundry: ['#241914', '#4d3222'], glacier: ['#132433', '#284a66'], shadowlands: ['#161622', '#2d2d45'],
        obsidian: ['#1a1722', '#372e4a'], nexus: ['#14202e', '#26425e'], astral: ['#1a1834', '#39326b'],
        bloodlands: ['#261418', '#522530'], ruins: ['#1d2129', '#3b4454'], stronghold: ['#1f242d', '#3e4759'],
        sanctum: ['#242018', '#4c422c'], mire: ['#16241b', '#2b4735'], desert: ['#2a2216', '#564528'],
        jungle: ['#142419', '#264a32'], glacier_pass: ['#172736', '#2e5170'], frostlands: ['#1a2838', '#335070'],
        marsh: ['#18261e', '#2f4b3c'], badlands: ['#2b1e16', '#583b29'], ash_wastes: ['#221d1c', '#473c3a'],
        vaults: ['#1c212b', '#384357'], canyon: ['#2c1d15', '#5a3a28'], citadel: ['#20242e', '#41495d'],
        forest: ['#14241a', '#284a35'], bog: ['#16231c', '#2b4538'], magma: ['#2b1612', '#5b281e'],
        depths: ['#131d28', '#253c52'], spire: ['#211c2d', '#44385c'], crater: ['#201f24', '#423f4b'],
        clockwork: ['#24201a', '#4a4132'], throne: ['#281822', '#522c44']
    };

    var BabylonLoader = {
        init: function (opts) {
            opts = opts || {};
            var canvas = opts.canvas;
            var container = opts.container || (canvas && canvas.parentElement);
            var bus = opts.bus || null;
            var B = root.BABYLON;

            var state = {
                ok: false,
                mode: 'fallback',
                engineName: 'fallback-2d',
                disposed: false,
                contextLost: false,
                width: Math.max(1, (container && container.clientWidth) || (canvas && canvas.clientWidth) || 960),
                height: Math.max(1, (container && container.clientHeight) || (canvas && canvas.clientHeight) || 540),
                pixelRatio: 1,
                minPixelRatio: 0.75,
                maxPixelRatio: clamp((opts.maxPixelRatio || ((typeof window !== 'undefined' && window.devicePixelRatio) || 1)), 0.75, 2.0),
                rollingMs: [],
                gpuRenderer: '',
                reason: ''
            };

            var engine = null;
            var scene = null;
            var glowLayer = null;
            var cameraRef = null;
            var fallbackCtx = null;

            if (!B || !B.Engine || !B.Scene) {
                state.reason = 'BABYLON global unavailable';
            } else if (!canvas) {
                state.reason = 'Canvas element missing';
            } else if (!isWebGLAvailable(canvas)) {
                state.reason = 'WebGL context unavailable in browser/environment';
            } else {
                try {
                    engine = new B.Engine(canvas, true, {
                        preserveDrawingBuffer: !!opts.preserveDrawingBuffer,
                        stencil: true,
                        antialias: true,
                        powerPreference: 'high-performance',
                        failIfMajorPerformanceCaveat: false
                    }, true);
                    engine.disableManifestCheck = true;

                    scene = new B.Scene(engine);
                    scene.useRightHandedSystem = true;
                    scene.clearColor = new B.Color4(0.05, 0.06, 0.09, 1);

                    if (scene.imageProcessingConfiguration && B.ImageProcessingConfiguration) {
                        scene.imageProcessingConfiguration.toneMappingEnabled = true;
                        scene.imageProcessingConfiguration.toneMappingType = B.ImageProcessingConfiguration.TONEMAPPING_ACES;
                        scene.imageProcessingConfiguration.exposure = 1.08;
                        scene.imageProcessingConfiguration.contrast = 1.06;
                    }

                    if (B.GlowLayer) {
                        try {
                            glowLayer = new B.GlowLayer('ggGlow', scene, {
                                mainTextureFixedSize: 256,
                                blurKernelSize: 24
                            });
                            glowLayer.intensity = 0.35;
                        } catch (_) {
                            glowLayer = null;
                        }
                    }

                    try {
                        var gl = engine._gl || canvas.getContext('webgl2') || canvas.getContext('webgl');
                        if (gl) {
                            var dbg = gl.getExtension('WEBGL_debug_renderer_info');
                            if (dbg) {
                                state.gpuRenderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '';
                            }
                        }
                    } catch (_) {}

                    state.ok = true;
                    state.mode = 'webgl';
                    state.engineName = 'babylon-9.37';
                } catch (err) {
                    state.reason = 'Babylon WebGL init failed: ' + (err && err.message ? err.message : String(err));
                    if (engine && typeof engine.dispose === 'function') {
                        try { engine.dispose(); } catch (_) {}
                    }
                    engine = null;
                    scene = null;
                }
            }

            if (state.mode === 'fallback' && canvas && typeof canvas.getContext === 'function') {
                try {
                    fallbackCtx = canvas.getContext('2d');
                } catch (_) {
                    fallbackCtx = null;
                }
            }

            function measureHost() {
                var w = (container && container.clientWidth) || (canvas && canvas.clientWidth) || state.width || 960;
                var h = (container && container.clientHeight) || (canvas && canvas.clientHeight) || state.height || 540;
                return {
                    w: Math.max(1, Math.floor(w)),
                    h: Math.max(1, Math.floor(h))
                };
            }

            function resize() {
                if (state.disposed) return;
                var d = measureHost();
                state.width = d.w;
                state.height = d.h;
                var nativeDpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
                var dpr = clamp(nativeDpr, state.minPixelRatio, state.maxPixelRatio);
                state.pixelRatio = dpr;

                if (canvas) {
                    canvas.width = Math.max(1, Math.round(d.w * dpr));
                    canvas.height = Math.max(1, Math.round(d.h * dpr));
                    if (canvas.style) {
                        canvas.style.width = '100%';
                        canvas.style.height = '100%';
                    }
                }
                if (engine) {
                    try {
                        engine.setHardwareScalingLevel(1 / dpr);
                        engine.resize();
                    } catch (_) {}
                }
                if (bus && typeof bus.emit === 'function') {
                    bus.emit('render:resize', { width: d.w, height: d.h, pixelRatio: dpr, mode: state.mode });
                }
            }

            function renderFallback(gameState, terrain) {
                if (state.disposed || state.mode !== 'fallback' || !fallbackCtx || !canvas) return;
                var ctx = fallbackCtx;
                var dpr = state.pixelRatio || 1;
                var w = state.width || 960;
                var h = state.height || 540;

                ctx.save();
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                ctx.fillStyle = '#090b10';
                ctx.fillRect(0, 0, w, h);

                if (!gameState || !gameState.player) {
                    ctx.fillStyle = '#cbd5e1';
                    ctx.font = '600 15px system-ui, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('GraveGain2DA Tactical Overlay Initializing...', w * 0.5, h * 0.5);
                    ctx.restore();
                    return;
                }

                var p = gameState.player;
                var cell = 24;
                var cx = w * 0.5;
                var cy = h * 0.5;
                var ox = cx - p.x * cell * 0.5;
                var oy = cy - p.z * cell * 0.5;
                var scale = cell * 0.5;

                if (terrain && terrain.grid && terrain.size) {
                    var N = terrain.size;
                    var pal = FALLBACK_BIOME_BG[terrain.biome] || ['#1e293b', '#334155'];
                    var viewMinGx = Math.max(0, Math.floor((p.x - w / (2 * scale) - 4) * 0.5 + N * 0.5));
                    var viewMaxGx = Math.min(N - 1, Math.ceil((p.x + w / (2 * scale) + 4) * 0.5 + N * 0.5));
                    var viewMinGz = Math.max(0, Math.floor((p.z - h / (2 * scale) - 4) * 0.5 + N * 0.5));
                    var viewMaxGz = Math.min(N - 1, Math.ceil((p.z + h / (2 * scale) + 4) * 0.5 + N * 0.5));

                    for (var gz = viewMinGz; gz <= viewMaxGz; gz++) {
                        for (var gx = viewMinGx; gx <= viewMaxGx; gx++) {
                            var idx = gz * N + gx;
                            var fog = terrain.fog ? terrain.fog[idx] : 2;
                            if (fog === 0) continue;
                            var cellVal = terrain.grid[idx];
                            var wx = (gx - N * 0.5) * 2;
                            var wz = (gz - N * 0.5) * 2;
                            var sx = cx + (wx - p.x) * scale;
                            var sy = cy + (wz - p.z) * scale;
                            var sz = 2 * scale;
                            if (cellVal === 1 || cellVal === 8) {
                                ctx.fillStyle = cellVal === 8 ? '#6d28d9' : '#0f172a';
                            } else if (cellVal === 7) {
                                ctx.fillStyle = '#5b21b6';
                            } else if (cellVal === 2) {
                                ctx.fillStyle = '#b45309';
                            } else if (cellVal === 3) {
                                ctx.fillStyle = '#475569';
                            } else if (cellVal === 4) {
                                ctx.fillStyle = '#7c2d12';
                            } else if (cellVal === 5) {
                                ctx.fillStyle = '#15803d';
                            } else if (cellVal === 6) {
                                ctx.fillStyle = '#0369a1';
                            } else {
                                var elevated = terrain.heights && terrain.heights[idx] > 0.5;
                                ctx.fillStyle = elevated ? pal[1] : pal[0];
                            }
                            if (fog === 1) ctx.globalAlpha = 0.42;
                            ctx.fillRect(sx - sz * 0.5, sy - sz * 0.5, sz + 0.6, sz + 0.6);
                            ctx.globalAlpha = 1;
                        }
                    }

                    // Draw treasure caches & exit portal
                    if (terrain.treasureCaches) {
                        for (var tc = 0; tc < terrain.treasureCaches.length; tc++) {
                            var cache = terrain.treasureCaches[tc];
                            var tcx = cx + (cache.x - p.x) * scale;
                            var tcy = cy + (cache.z - p.z) * scale;
                            ctx.fillStyle = cache.opened ? '#64748b' : '#facc15';
                            ctx.fillRect(tcx - 5, tcy - 5, 10, 10);
                        }
                    }
                    if (terrain.exitPortal) {
                        var ex = cx + (terrain.exitPortal.x - p.x) * scale;
                        var ey = cy + (terrain.exitPortal.z - p.z) * scale;
                        ctx.strokeStyle = '#38bdf8';
                        ctx.lineWidth = 3;
                        ctx.beginPath();
                        ctx.arc(ex, ey, scale * 1.4, 0, Math.PI * 2);
                        ctx.stroke();
                    }
                }

                // Loot & conduits
                if (gameState.loot) {
                    for (var l = 0; l < gameState.loot.length; l++) {
                        var item = gameState.loot[l];
                        if (item.collected) continue;
                        var lx = cx + (item.x - p.x) * scale;
                        var ly = cy + (item.z - p.z) * scale;
                        ctx.fillStyle = item.type === 'conduit' ? '#22d3ee'
                            : (item.type === 'shrine' ? '#c084fc'
                            : (item.type === 'weapon' ? '#f59e0b'
                            : (item.type === 'gold' ? '#facc15' : '#4ade80')));
                        ctx.beginPath();
                        ctx.arc(lx, ly, item.type === 'conduit' || item.type === 'shrine' ? 6 : 4, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }

                // Enemies & telegraphs
                if (gameState.enemies) {
                    for (var e = 0; e < gameState.enemies.length; e++) {
                        var en = gameState.enemies[e];
                        if (en.hp <= 0 || en.ambushHidden) continue;
                        var ex2 = cx + (en.x - p.x) * scale;
                        var ey2 = cy + (en.z - p.z) * scale;
                        if (en.telegraph) {
                            var tx = cx + ((typeof en.telegraph.x === 'number' ? en.telegraph.x : en.x) - p.x) * scale;
                            var ty = cy + ((typeof en.telegraph.z === 'number' ? en.telegraph.z : en.z) - p.z) * scale;
                            ctx.strokeStyle = 'rgba(239, 68, 68, 0.78)';
                            ctx.lineWidth = 2;
                            ctx.beginPath();
                            ctx.arc(tx, ty, Math.max(8, (en.telegraph.radius || 1.5) * scale), 0, Math.PI * 2);
                            ctx.stroke();
                        }
                        ctx.fillStyle = en.isBoss ? '#ef4444' : (en.elite ? '#fb923c' : '#f87171');
                        ctx.beginPath();
                        ctx.arc(ex2, ey2, en.isBoss ? 10 : (en.elite ? 7 : 5.5), 0, Math.PI * 2);
                        ctx.fill();
                    }
                }

                // Projectiles
                if (gameState.projectiles) {
                    for (var pr = 0; pr < gameState.projectiles.length; pr++) {
                        var proj = gameState.projectiles[pr];
                        var px = cx + (proj.x - p.x) * scale;
                        var py = cy + (proj.z - p.z) * scale;
                        ctx.fillStyle = proj.fromPlayer ? '#fde047' : '#f43f5e';
                        ctx.beginPath();
                        ctx.arc(px, py, 3, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }

                // Player + Aim Laser
                var aimYaw = typeof p.aimYaw === 'number' ? p.aimYaw : (p.facing || 0);
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + Math.sin(aimYaw) * 48, cy + Math.cos(aimYaw) * 48);
                ctx.stroke();

                ctx.fillStyle = p.overdriveActive ? '#f59e0b' : '#38bdf8';
                ctx.beginPath();
                ctx.arc(cx, cy, 8, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.stroke();

                // Top banner badge
                ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
                ctx.fillRect(12, 12, 230, 26);
                ctx.fillStyle = '#93c5fd';
                ctx.font = '600 12px system-ui, sans-serif';
                ctx.textAlign = 'left';
                ctx.fillText('2D TACTICAL FALLBACK MODE', 22, 29);

                ctx.restore();
                void ox; void oy;
            }

            function onContextLost(e) {
                if (e && typeof e.preventDefault === 'function') e.preventDefault();
                state.contextLost = true;
                if (bus && typeof bus.emit === 'function') bus.emit('render:contextlost');
            }
            function onContextRestored() {
                state.contextLost = false;
                resize();
                if (bus && typeof bus.emit === 'function') bus.emit('render:contextrestored');
            }

            if (canvas && typeof canvas.addEventListener === 'function') {
                canvas.addEventListener('webglcontextlost', onContextLost, false);
                canvas.addEventListener('webglcontextrestored', onContextRestored, false);
            }

            var resizeRaf = 0;
            function scheduleResize() {
                if (state.disposed) return;
                if (resizeRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(resizeRaf);
                if (typeof requestAnimationFrame === 'function') {
                    resizeRaf = requestAnimationFrame(function () { resizeRaf = 0; resize(); });
                } else {
                    resize();
                }
            }

            var resizeObserver = null;
            if (typeof ResizeObserver === 'function' && container) {
                try {
                    resizeObserver = new ResizeObserver(function () { scheduleResize(); });
                    resizeObserver.observe(container);
                } catch (_) { resizeObserver = null; }
            }

            if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
                window.addEventListener('resize', scheduleResize);
                window.addEventListener('fourweird-resize', scheduleResize);
                window.addEventListener('fourweird-fullscreen', scheduleResize);
            }
            if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
                document.addEventListener('fullscreenchange', scheduleResize);
            }

            resize();

            return {
                ok: state.ok,
                mode: state.mode,
                renderer: engine,
                engine: engine,
                scene: scene,
                glowLayer: glowLayer,
                attachCamera: function (cam) {
                    cameraRef = cam;
                    if (scene && cam) {
                        scene.activeCamera = cam;
                    }
                },
                resize: resize,
                render: function (cam) {
                    if (state.disposed || state.contextLost || state.mode !== 'webgl' || !scene) return;
                    var activeCam = cam || cameraRef;
                    if (activeCam && scene.activeCamera !== activeCam) {
                        scene.activeCamera = activeCam;
                    }
                    if (scene.activeCamera) {
                        scene.render();
                    }
                },
                renderFallback: renderFallback,
                screenToWorld: function (clientX, clientY, player) {
                    if (!canvas || !player) return null;
                    var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: state.width, height: state.height };
                    var rx = clientX - rect.left;
                    var ry = clientY - rect.top;
                    var scale = 12;
                    return {
                        x: player.x + (rx - (rect.width || state.width) * 0.5) / scale,
                        y: player.y || 0,
                        z: player.z + (ry - (rect.height || state.height) * 0.5) / scale
                    };
                },
                recordFrameTime: function (frameMs) {
                    if (state.mode !== 'webgl') return;
                    state.rollingMs.push(frameMs);
                    if (state.rollingMs.length > 90) state.rollingMs.shift();
                    if (state.rollingMs.length === 90) {
                        var sum = 0;
                        for (var i = 0; i < 90; i++) sum += state.rollingMs[i];
                        var avg = sum / 90;
                        if (avg > 28 && state.maxPixelRatio > state.minPixelRatio) {
                            state.maxPixelRatio = Math.max(state.minPixelRatio, state.maxPixelRatio - 0.25);
                            state.rollingMs.length = 0;
                            resize();
                        }
                    }
                },
                setQuality: function (nextPreset) {
                    nextPreset = nextPreset || {};
                    if (typeof nextPreset.pixelRatioMax === 'number') {
                        state.maxPixelRatio = clamp(nextPreset.pixelRatioMax, state.minPixelRatio, 2.0);
                    }
                    if (glowLayer && typeof nextPreset.shadows === 'boolean') {
                        glowLayer.intensity = nextPreset.shadows ? 0.35 : 0.15;
                    }
                    resize();
                },
                getDiagnostics: function () {
                    var activeMeshes = scene && scene.meshes ? scene.meshes.length : 0;
                    var drawCalls = engine && engine._drawCalls ? engine._drawCalls.current : 0;
                    return {
                        ok: state.ok,
                        mode: state.mode,
                        engine: state.engineName,
                        webglActive: state.mode === 'webgl' && !state.contextLost,
                        contextLost: state.contextLost,
                        width: state.width,
                        height: state.height,
                        pixelRatio: state.pixelRatio,
                        gpuRenderer: state.gpuRenderer,
                        reason: state.reason,
                        meshes: activeMeshes,
                        drawCalls: drawCalls,
                        geometries: scene && scene.geometries ? scene.geometries.length : 0,
                        textures: scene && scene.textures ? scene.textures.length : 0
                    };
                },
                dispose: function () {
                    state.disposed = true;
                    if (resizeRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(resizeRaf);
                    if (resizeObserver) { try { resizeObserver.disconnect(); } catch (_) {} }
                    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
                        window.removeEventListener('resize', scheduleResize);
                        window.removeEventListener('fourweird-resize', scheduleResize);
                        window.removeEventListener('fourweird-fullscreen', scheduleResize);
                    }
                    if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
                        document.removeEventListener('fullscreenchange', scheduleResize);
                    }
                    if (canvas && typeof canvas.removeEventListener === 'function') {
                        canvas.removeEventListener('webglcontextlost', onContextLost);
                        canvas.removeEventListener('webglcontextrestored', onContextRestored);
                    }
                    if (scene && typeof scene.dispose === 'function') {
                        try { scene.dispose(); } catch (_) {}
                    }
                    if (engine && typeof engine.dispose === 'function') {
                        try { engine.dispose(); } catch (_) {}
                    }
                }
            };
        }
    };

    renderNs.BabylonLoader = BabylonLoader;
    renderNs.ThreeLoader = BabylonLoader;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = BabylonLoader;
    }
})(typeof globalThis !== 'undefined' ? globalThis : window);
