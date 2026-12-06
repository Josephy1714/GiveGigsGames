/* Neon Void Runner AAA - 10 film treatment.
   Letterbox during focus / wallrun, scanlines, vignette, chromatic edges
   at high flow, speed-driven grain. */
(function () {
    'use strict';

    const AAA = window.NeonVoidAAA;
    if (!AAA) return;

    AAA.loadCss('aaa/css/10-film.css');
    AAA.register('film-vignette', 'Cinematic edge vignette overlay');
    AAA.register('film-scanlines', 'Subtle CRT scanline pass');
    AAA.register('film-grain', 'Speed-reactive film grain');
    AAA.register('film-chromatic', 'Chromatic aberration at high flow');
    AAA.register('film-letterbox-focus', 'Letterbox bars during focus slow-mo');
    AAA.register('film-letterbox-wallrun', 'Letterbox bars during wallrun');
    AAA.register('film-grade-shift', 'Warm/cool grade shift by flow tier');
    AAA.register('film-damage-pulse', 'Damage-linked red edge pulse');

    AAA.ready(() => {
        const apiRef = () => AAA.api();
        const c = AAA.container();
        if (!c) return;

        const vignette = AAA.mk('nvrAaaVignette', 'nvr-aaa-vignette', c);
        const scan = AAA.mk('nvrAaaScan', 'nvr-aaa-scanlines', c);
        const grain = AAA.mk('nvrAaaGrain', 'nvr-aaa-grain', c);
        const chroma = AAA.mk('nvrAaaChroma', 'nvr-aaa-chroma', c);
        const barTop = AAA.mk('nvrAaaBarTop', 'nvr-aaa-bar nvr-aaa-bar-top', c);
        const barBot = AAA.mk('nvrAaaBarBot', 'nvr-aaa-bar nvr-aaa-bar-bottom', c);
        const dmg = AAA.mk('nvrAaaDmgEdge', 'nvr-aaa-dmg-edge', c);
        void vignette; void scan; void barTop; void barBot;

        let letterboxTimer = 0;
        let dmgTimer = 0;
        let lastLives = -1;
        let skipFilmGrain = false;

        // NVR2+11 skip speed-reactive grain when reduced motion is on
        AAA.on('a11y', (data) => {
            skipFilmGrain = !!(data && data.reducedMotion);
            if (skipFilmGrain) grain.style.opacity = '0';
        });

        AAA.on('hurt', () => {
            dmgTimer = 0.45;
            dmg.classList.add('on');
        });

        function player() {
            try {
                const api = apiRef();
                return api && typeof api.getPlayer === 'function' ? api.getPlayer() : null;
            } catch (_) { return null; }
        }

        function gameState() {
            try {
                const api = apiRef();
                return api && typeof api.getGameState === 'function' ? api.getGameState() : '';
            } catch (_) { return ''; }
        }

        AAA.onTick((dt) => {
            const p = player();
            const playing = gameState() === 'playing';
            if (!playing || !p) {
                c.classList.remove('nvr-aaa-cine', 'nvr-aaa-flow-high', 'nvr-aaa-flow-max');
                barTop.classList.remove('on');
                barBot.classList.remove('on');
                return;
            }

            const speed = p.forwardSpeed || 0;
            const flow = p.flow || 0;
            const flowHigh = flow >= 55;
            const flowMax = flow >= 85;

            c.classList.toggle('nvr-aaa-flow-high', flowHigh);
            c.classList.toggle('nvr-aaa-flow-max', flowMax);
            chroma.classList.toggle('on', flowHigh);

            if (skipFilmGrain) {
                grain.style.opacity = '0';
            } else {
                const grainOp = Math.min(0.14, 0.04 + (speed - 14) * 0.004);
                grain.style.opacity = String(grainOp);
            }

            const wantCine = !!(p.focusActive || p.moveState === 'wallrun' || p.slowMoTimer > 0);
            if (wantCine) letterboxTimer = 0.35;
            else letterboxTimer = Math.max(0, letterboxTimer - dt);

            const barsOn = letterboxTimer > 0;
            barTop.classList.toggle('on', barsOn);
            barBot.classList.toggle('on', barsOn);
            c.classList.toggle('nvr-aaa-cine', barsOn);

            if (p.lives !== lastLives) {
                if (lastLives >= 0 && p.lives < lastLives) dmgTimer = 0.55;
                lastLives = p.lives;
            }
            if (dmgTimer > 0) {
                dmgTimer -= dt;
                dmg.classList.toggle('on', dmgTimer > 0);
            } else {
                dmg.classList.remove('on');
            }

            const tier = flowMax ? 'max' : flowHigh ? 'high' : 'calm';
            c.dataset.nvrFlow = tier;
        });
    });
})();