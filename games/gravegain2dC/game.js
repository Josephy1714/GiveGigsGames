/* GraveGain2DC: MoonRock Survivors — Browser Bootstrap & Input Loop */
(function (root) {
    'use strict';

    var DATA = root.MoonRockSurvivorsData;
    var AudioMod = root.MoonRockSurvivorsAudio;
    var EngineMod = root.MoonRockSurvivorsEngine;
    var RendererMod = root.MoonRockSurvivorsRenderer;
    var UIMod = root.MoonRockSurvivorsUI;

    function boot() {
        var canvas = document.getElementById('mrsCanvas');
        var audio = AudioMod.create();
        var engine = EngineMod.create({ data: DATA, audio: audio });
        var renderer;
        var graphicsError = document.getElementById('mrsGraphicsError');
        try {
            renderer = RendererMod.create(canvas, document.getElementById('mrsTactical'));
        } catch (error) {
            console.error(error);
            graphicsError.textContent = 'MoonRock Survivors requires WebGL. Enable hardware acceleration and reload to deploy.';
            graphicsError.classList.remove('hidden');
            return;
        }
        canvas.addEventListener('webglcontextlost', function () {
            if (engine.getState()?.phase === 'playing') engine.setPaused(true);
            graphicsError.textContent = 'The 3D graphics context was lost. Waiting for the browser to restore it.';
            graphicsError.classList.remove('hidden');
        });
        canvas.addEventListener('webglcontextrestored', function () {
            graphicsError.classList.add('hidden');
        });

        var lastPhase = 'menu';
        var keys = Object.create(null);
        var touchInput = { active: false, dx: 0, dy: 0, dash: false, ultimate: false };
        var rafId = 0;
        var lastTs = 0;

        var ui = UIMod.create({
            engine: engine,
            audio: audio,
            onStartRun: function (opts) {
                engine.startRun(opts);
                lastPhase = 'playing';
                ui.showScreen('playing');
                renderer.resize();
            },
            onResume: function () {
                engine.setPaused(false);
                lastPhase = 'playing';
                ui.showScreen('playing');
            },
            onReturnMenu: function () {
                lastPhase = 'menu';
                ui.showScreen('menu');
            }
        });

        function readGamepadInput() {
            if (!navigator || typeof navigator.getGamepads !== 'function') return null;
            var pads = navigator.getGamepads();
            if (!pads) return null;
            for (var i = 0; i < pads.length; i++) {
                var gp = pads[i];
                if (!gp || !gp.connected) continue;
                var lx = Math.abs(gp.axes[0] || 0) > 0.16 ? gp.axes[0] : 0;
                var ly = Math.abs(gp.axes[1] || 0) > 0.16 ? gp.axes[1] : 0;
                var rx = Math.abs(gp.axes[2] || 0) > 0.2 ? gp.axes[2] : 0;
                var ry = Math.abs(gp.axes[3] || 0) > 0.2 ? gp.axes[3] : 0;
                if (gp.buttons[12] && gp.buttons[12].pressed) ly -= 1;
                if (gp.buttons[13] && gp.buttons[13].pressed) ly += 1;
                if (gp.buttons[14] && gp.buttons[14].pressed) lx -= 1;
                if (gp.buttons[15] && gp.buttons[15].pressed) lx += 1;
                return {
                    mx: lx,
                    my: ly,
                    rx: rx,
                    ry: ry,
                    dash: !!(gp.buttons[0] && gp.buttons[0].pressed) || !!(gp.buttons[4] && gp.buttons[4].pressed),
                    ult: !!(gp.buttons[2] && gp.buttons[2].pressed) || !!(gp.buttons[5] && gp.buttons[5].pressed)
                };
            }
            return null;
        }

        function sampleInput() {
            var mx = 0, my = 0;
            if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
            if (keys['KeyS'] || keys['ArrowDown']) my += 1;
            if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
            if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
            var dash = !!(keys['Space'] || keys['ShiftLeft'] || keys['ShiftRight'] || touchInput.dash);
            var ultimate = !!(keys['KeyE'] || keys['KeyF'] || touchInput.ultimate);
            touchInput.dash = false;
            touchInput.ultimate = false;

            if (touchInput.active) {
                mx += touchInput.dx;
                my += touchInput.dy;
            }
            var aimX = 0, aimY = 0;
            var gp = readGamepadInput();
            if (gp) {
                mx += gp.mx;
                my += gp.my;
                aimX = gp.rx;
                aimY = gp.ry;
                if (gp.dash) dash = true;
                if (gp.ult) ultimate = true;
            }
            return { moveX: mx, moveY: my, aimX: aimX, aimY: aimY, dash: dash, ultimate: ultimate };
        }

        root.addEventListener('keydown', function (e) {
            keys[e.code] = true;
            var state = engine.getState();
            if (e.code === 'KeyM') {
                var m = audio.toggleMute();
                engine.updateSettings({ muted: m });
                var mb = document.getElementById('mrsMuteBtn');
                if (mb) mb.textContent = m ? 'Sound: OFF [M]' : 'Sound: ON [M]';
            }
            if (!state) return;

            if (state.phase === 'levelup') {
                if (e.code === 'Digit1' || e.code === 'Numpad1') { engine.selectUpgrade(0); ui.showScreen('playing'); }
                else if (e.code === 'Digit2' || e.code === 'Numpad2') { engine.selectUpgrade(1); ui.showScreen('playing'); }
                else if (e.code === 'Digit3' || e.code === 'Numpad3') { engine.selectUpgrade(2); ui.showScreen('playing'); }
            } else if (state.phase === 'chest' && (e.code === 'Space' || e.code === 'Enter')) {
                engine.closeChest();
                ui.showScreen('playing');
            } else if ((e.code === 'Escape' || e.code === 'KeyP') && (state.phase === 'playing' || state.phase === 'paused')) {
                if (state.phase === 'playing') {
                    engine.setPaused(true);
                    ui.showScreen('paused');
                } else {
                    engine.setPaused(false);
                    ui.showScreen('playing');
                }
            }
        });

        root.addEventListener('keyup', function (e) {
            keys[e.code] = false;
        });

        root.addEventListener('resize', function () {
            renderer.resize();
        });

        // Mobile touch joystick + action buttons
        var touchZone = document.getElementById('mrsTouchZone');
        var touchOrigin = null;
        if (touchZone) {
            touchZone.addEventListener('touchstart', function (e) {
                var t = e.changedTouches[0];
                if (!t) return;
                touchOrigin = { id: t.identifier, x: t.clientX, y: t.clientY };
                touchInput.active = true;
                touchInput.dx = 0;
                touchInput.dy = 0;
            }, { passive: true });
            touchZone.addEventListener('touchmove', function (e) {
                if (!touchOrigin) return;
                for (var i = 0; i < e.changedTouches.length; i++) {
                    var t = e.changedTouches[i];
                    if (t.identifier === touchOrigin.id) {
                        var dx = t.clientX - touchOrigin.x;
                        var dy = t.clientY - touchOrigin.y;
                        var maxR = 48;
                        var dist = Math.hypot(dx, dy) || 1;
                        var cl = Math.min(maxR, dist) / maxR;
                        touchInput.dx = (dx / dist) * cl;
                        touchInput.dy = (dy / dist) * cl;
                    }
                }
            }, { passive: true });
            var clearTouch = function () {
                touchOrigin = null;
                touchInput.active = false;
                touchInput.dx = 0;
                touchInput.dy = 0;
            };
            touchZone.addEventListener('touchend', clearTouch, { passive: true });
            touchZone.addEventListener('touchcancel', clearTouch, { passive: true });
        }

        var touchDashBtn = document.getElementById('mrsTouchDash');
        if (touchDashBtn) {
            touchDashBtn.addEventListener('click', function () { touchInput.dash = true; });
        }
        var touchUltBtn = document.getElementById('mrsTouchUlt');
        if (touchUltBtn) {
            touchUltBtn.addEventListener('click', function () { touchInput.ultimate = true; });
        }

        var fpsSamples = [];
        function frame(ts) {
            if (!lastTs) lastTs = ts;
            var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts;
            fpsSamples.push(ts);
            while (fpsSamples.length && ts - fpsSamples[0] > 1000) fpsSamples.shift();
            var fpsEl = document.getElementById('mrsFpsMeter');
            if (fpsEl && engine.getMeta().settings && engine.getMeta().settings.fpsMeter) {
                fpsEl.textContent = 'FPS ' + Math.max(1, fpsSamples.length - 1);
            }

            var state = engine.getState();
            if (state && lastPhase !== 'menu') {
                if (state.phase === 'playing') {
                    engine.step(dt, sampleInput());
                }
                if (state.phase !== lastPhase) {
                    lastPhase = state.phase;
                    ui.showScreen(state.phase);
                }
                renderer.render(state);
                ui.syncHud();
            }
            rafId = requestAnimationFrame(frame);
        }

        root.addEventListener('blur', function () {
            var state = engine.getState();
            var settings = engine.getMeta().settings || {};
            if (settings.autoPauseBlur !== false && state && state.phase === 'playing') {
                engine.setPaused(true);
                ui.showScreen('paused');
            }
        });

        if (engine.getMeta().settings && engine.getMeta().settings.muted) {
            audio.setMuted(true);
            var muteBtn = document.getElementById('mrsMuteBtn');
            if (muteBtn) muteBtn.textContent = 'Sound: OFF [M]';
        }

        ui.showScreen('menu');
        rafId = requestAnimationFrame(frame);
        root.__MRS_DEBUG__ = { engine: engine, ui: ui, renderer: renderer };
        void rafId;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})(window);
