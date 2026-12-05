/* Neon Void Runner AAA - 30 parkour announcer.
   Trick/kill streak callouts, combo meter, center hitmarker flash. */
(function () {
    'use strict';

    const AAA = window.NeonVoidAAA;
    if (!AAA) return;

    AAA.loadCss('aaa/css/30-announcer.css');
    AAA.register('announcer-streaks', 'Parkour streak tier callouts');
    AAA.register('announcer-combo-meter', 'Live combo meter with decay bar');
    AAA.register('announcer-hitmarker', 'Center hitmarker flash on kills');
    AAA.register('announcer-api', 'AAA.announce(main, sub) shared callout API');
    AAA.register('announcer-trick-events', 'Trick event-driven callouts');
    AAA.register('announcer-flow-chain', 'Flow chain DOUBLE / TRIPLE tiers');
    AAA.register('announcer-kill-fallback', 'Trick-count fallback kill detection');

    const STREAKS = [
        { n: 12, main: 'GODLIKE RUNNER', sub: 'the skyline obeys you' },
        { n: 8, main: 'UNSTOPPABLE', sub: 'parkour deity' },
        { n: 6, main: 'TRIPLE CHAIN', sub: 'momentum locked' },
        { n: 4, main: 'DOUBLE FLOW', sub: 'style multiplier surging' },
        { n: 2, main: 'CLEAN LINE', sub: 'keep the chain alive' }
    ];

    const TRICK_WINDOW = 3.2;
    const KILL_WINDOW = 4.5;

    AAA.ready(() => {
        const apiRef = () => AAA.api();
        const c = AAA.container();
        if (!c) return;

        const announcer = AAA.mk('nvrAaaAnnouncer', 'nvr-aaa-announcer', c);
        announcer.innerHTML = '<div class="nvr-aaa-an-main"></div><div class="nvr-aaa-an-sub"></div>';
        const mainEl = announcer.querySelector('.nvr-aaa-an-main');
        const subEl = announcer.querySelector('.nvr-aaa-an-sub');

        const combo = AAA.mk('nvrAaaCombo', 'nvr-aaa-combo', c);
        combo.innerHTML = '<div class="nvr-aaa-combo-n"></div><div class="nvr-aaa-combo-bar"><div class="nvr-aaa-combo-fill"></div></div>';
        const comboN = combo.querySelector('.nvr-aaa-combo-n');
        const comboFill = combo.querySelector('.nvr-aaa-combo-fill');

        const marker = AAA.mk('nvrAaaHitmarker', 'nvr-aaa-hitmarker', c);
        marker.innerHTML = '<span></span><span></span><span></span><span></span>';

        let hideTimer = 0;
        AAA.announce = function (main, sub) {
            if (mainEl) mainEl.textContent = main || '';
            if (subEl) subEl.textContent = sub || '';
            announcer.classList.remove('on');
            void announcer.offsetWidth;
            announcer.classList.add('on');
            hideTimer = 2.4;
        };

        let chain = 0;
        let chainTimer = 0;
        let killStreak = 0;
        let killTimer = 0;
        let lastTricks = 0;
        let lastFlowMult = 1;

        function resetRun() {
            chain = 0;
            chainTimer = 0;
            killStreak = 0;
            killTimer = 0;
            lastTricks = getTricks();
            lastFlowMult = getFlowMult();
            combo.classList.remove('on');
        }

        function getPlayer() {
            try {
                const api = apiRef();
                return api && api.getPlayer ? api.getPlayer() : null;
            } catch (_) { return null; }
        }
        function getTricks() {
            const p = getPlayer();
            return p ? (p.tricks || 0) : 0;
        }
        function getFlowMult() {
            const p = getPlayer();
            return p ? (p.flowMult || 1) : 1;
        }

        function popMarker(kill) {
            marker.classList.remove('on', 'kill');
            if (kill) marker.classList.add('kill');
            void marker.offsetWidth;
            marker.classList.add('on');
        }

        function announceStreak(n) {
            for (const s of STREAKS) {
                if (n >= s.n) {
                    AAA.announce(s.main, s.sub);
                    AAA.emit('streak', { n, main: s.main });
                    return;
                }
            }
        }

        AAA.on('runStart', resetRun);
        AAA.on('kill', () => {
            popMarker(true);
            killStreak = killTimer > 0 ? killStreak + 1 : 1;
            killTimer = KILL_WINDOW;
            announceStreak(killStreak);
        });

        AAA.on('trick', ({ label }) => {
            chain += 1;
            chainTimer = TRICK_WINDOW;
            popMarker(false);
            if (chain >= 3) {
                comboN.innerHTML = `${chain} <small>STYLE</small>`;
                combo.classList.add('on');
            }
            const text = String(label || '').toUpperCase();
            if (text.includes('DRONE') || text.includes('SHOT') || text.includes('KICK')) {
                popMarker(true);
            }
            if (chain === 4) AAA.announce('DOUBLE FLOW', 'flow state rising');
            if (chain === 7) AAA.announce('TRIPLE CHAIN', 'parkour rhythm locked');
        });

        AAA.onTick((dt) => {
            if (hideTimer > 0) {
                hideTimer -= dt;
                if (hideTimer <= 0) announcer.classList.remove('on');
            }
            if (chainTimer > 0) {
                chainTimer -= dt;
                comboFill.style.width = `${Math.max(0, (chainTimer / TRICK_WINDOW) * 100)}%`;
                if (chainTimer <= 0) {
                    chain = 0;
                    combo.classList.remove('on');
                }
            }
            if (killTimer > 0) {
                killTimer -= dt;
                if (killTimer <= 0) killStreak = 0;
            }

            const tricks = getTricks();
            if (tricks > lastTricks) {
                const gained = tricks - lastTricks;
                for (let i = 0; i < gained; i++) AAA.emit('trick', { label: 'STYLE', bonus: '' });
                lastTricks = tricks;
            }

            const fm = getFlowMult();
            if (fm >= 3 && lastFlowMult < 3) AAA.announce('GODLIKE RUNNER', `x${fm.toFixed(1)} flow`);
            lastFlowMult = fm;

            const api = apiRef();
            const gs = api && api.getGameState ? api.getGameState() : '';
            combo.style.display = gs === 'playing' ? '' : 'none';
            announcer.style.display = gs === 'playing' ? '' : 'none';
        });
    });
})();