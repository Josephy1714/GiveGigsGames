/* Neon Void Runner AAA - 20 start title card.
   Glitched sector readout + RUN THE SKYLINE stinger on the start screen;
   fades when a run begins. */
(function () {
    'use strict';

    const AAA = window.NeonVoidAAA;
    if (!AAA) return;

    AAA.loadCss('aaa/css/20-titlecard.css');
    AAA.register('titlecard-start', 'Animated start-screen title card');
    AAA.register('titlecard-glitch', 'Sector glitch text animation');
    AAA.register('titlecard-stinger', 'RUN THE SKYLINE stinger line');
    AAA.register('titlecard-fade-run', 'Title card fades when run starts');

    const GLITCH_CHARS = '▓░▒█╳╱╲01';
    const SECTORS = ['SKYLINE-7', 'VOID-GRID', 'NEON-CORE', 'ROOF-RUN', 'ABYSS-LINK'];

    AAA.ready(() => {
        const start = document.getElementById('TEMPLATE-4weird-start-screen');
        if (!start) return;

        const card = AAA.mk('nvrAaaStartCard', 'nvr-aaa-start-card', start);
        card.innerHTML =
            '<div class="nvr-aaa-tc-kicker">NEON VOID RUNNER</div>' +
            '<div class="nvr-aaa-tc-sector" aria-hidden="true"></div>' +
            '<div class="nvr-aaa-tc-stinger">RUN THE SKYLINE</div>' +
            '<div class="nvr-aaa-tc-rule"></div>';

        const sectorEl = card.querySelector('.nvr-aaa-tc-sector');
        let sectorIdx = 0;
        let glitchTimer = 0;
        let visible = true;

        function setSectorText(final) {
            if (!sectorEl) return;
            const name = SECTORS[sectorIdx % SECTORS.length];
            if (final) {
                sectorEl.textContent = `SECTOR · ${name}`;
                sectorEl.classList.remove('glitch');
                return;
            }
            let out = 'SECTOR · ';
            for (let i = 0; i < name.length; i++) {
                out += Math.random() < 0.35 ? GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)] : name[i];
            }
            sectorEl.textContent = out;
            sectorEl.classList.add('glitch');
        }

        function showCard() {
            visible = true;
            card.classList.add('on');
            card.classList.remove('out');
            sectorIdx = Math.floor(Math.random() * SECTORS.length);
            setSectorText(true);
        }

        function hideCard() {
            if (!visible) return;
            visible = false;
            card.classList.add('out');
            card.classList.remove('on');
        }

        showCard();

        AAA.on('runStart', hideCard);

        const startBtn = document.getElementById('TEMPLATE-4weird-start-btn');
        if (startBtn) startBtn.addEventListener('click', () => setTimeout(hideCard, 80), { passive: true });

        const obs = new MutationObserver(() => {
            if (start.classList.contains('hidden')) hideCard();
            else if (gameStateIdle()) showCard();
        });
        obs.observe(start, { attributes: true, attributeFilter: ['class', 'style'] });

        function gameStateIdle() {
            try {
                const api = AAA.api();
                if (api && typeof api.getGameState === 'function') {
                    return api.getGameState() === 'start';
                }
            } catch (_) { /* ignore */ }
            return !start.classList.contains('hidden');
        }

        AAA.onTick((dt) => {
            if (!visible || start.classList.contains('hidden')) return;
            glitchTimer -= dt;
            if (glitchTimer <= 0) {
                glitchTimer = 0.08 + Math.random() * 0.12;
                setSectorText(Math.random() < 0.55);
                if (Math.random() < 0.12) {
                    glitchTimer = 0.02;
                    setSectorText(false);
                }
            }
        });

        AAA.on('runEnd', () => setTimeout(showCard, 600));
    });
})();