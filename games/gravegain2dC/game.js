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
        var pad = { up: false, down: false, left: false, right: false };
        var touchInput = { dash: false, ultimate: false };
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
                var shell = document.querySelector('.mrs-shell');
                if (shell) shell.focus();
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
            if (keys['KeyW'] || keys['ArrowUp'] || pad.up) my -= 1;
            if (keys['KeyS'] || keys['ArrowDown'] || pad.down) my += 1;
            if (keys['KeyA'] || keys['ArrowLeft'] || pad.left) mx -= 1;
            if (keys['KeyD'] || keys['ArrowRight'] || pad.right) mx += 1;
            var dash = !!(keys['Space'] || keys['ShiftLeft'] || keys['ShiftRight'] || touchInput.dash);
            var ultimate = !!(keys['KeyE'] || keys['KeyF'] || touchInput.ultimate);
            touchInput.dash = false;
            touchInput.ultimate = false;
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
            if (state && state.phase === 'playing' && (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'Space')) {
                e.preventDefault();
            }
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

        root.addEventListener('blur', function () {
            for (var code in keys) keys[code] = false;
            pad.up = pad.down = pad.left = pad.right = false;
        });

        root.addEventListener('resize', function () {
            renderer.resize();
        });

        // Arrow pad + action buttons. Pointer events cover touch, pen, and mouse.
        function bindHold(button, apply) {
            if (!button) return;
            var release = function () { apply(false); };
            button.addEventListener('pointerdown', function (e) {
                if (e.button != null && e.button > 0) return;
                e.preventDefault();
                try { button.setPointerCapture(e.pointerId); } catch (err) { /* already captured */ }
                apply(true);
            });
            button.addEventListener('pointerup', release);
            button.addEventListener('pointercancel', release);
            button.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        }

        var padButtons = document.querySelectorAll('.mrs-pad-btn');
        for (var pi = 0; pi < padButtons.length; pi++) {
            (function (button) {
                var dir = button.getAttribute('data-dir');
                bindHold(button, function (held) {
                    pad[dir] = held;
                    button.classList.toggle('is-held', held);
                });
            })(padButtons[pi]);
        }

        bindHold(document.getElementById('mrsTouchDash'), function (held) {
            if (held) touchInput.dash = true;
        });
        bindHold(document.getElementById('mrsTouchUlt'), function (held) {
            if (held) touchInput.ultimate = true;
        });

        var shell = document.querySelector('.mrs-shell');
        if (shell) {
            shell.addEventListener('pointerdown', function (e) {
                var state = engine.getState();
                if (!state || state.phase !== 'playing') return;
                if (e.target && e.target.closest && e.target.closest('button, select, input, textarea, a')) return;
                shell.focus();
            });
        }

        var fpsSamples = [];
        function frame(ts) {
            try {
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
            } catch (error) {
                console.error(error);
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
        root.__MRS_DEBUG__ = { engine: engine, ui: ui, renderer: renderer, pad: pad, keys: keys };
        void rafId;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})(window);
