/* Neon Void Runner AAA - 40 distance milestones.
   Banner fanfare at distance thresholds + biome transition flash. */
(function () {
    'use strict';

    const AAA = window.NeonVoidAAA;
    if (!AAA) return;

    AAA.loadCss('aaa/css/40-milestones.css');
    AAA.register('milestone-100m', '100m distance banner');
    AAA.register('milestone-250m', '250m distance banner');
    AAA.register('milestone-500m', '500m distance banner');
    AAA.register('milestone-1000m', '1000m distance banner');
    AAA.register('milestone-2000m', '2000m distance banner');
    AAA.register('milestone-fanfare', 'Milestone fanfare sting hook');
    AAA.register('milestone-biome-flash', 'Biome transition color flash');

    const MARKS = [
        { m: 100, title: '100 METERS', sub: 'warm-up complete · push flow' },
        { m: 250, title: '250 METERS', sub: 'routing through the void' },
        { m: 500, title: '500 METERS', sub: 'skyline veteran' },
        { m: 1000, title: '1K METERS', sub: 'legendary pace' },
        { m: 2000, title: '2K METERS', sub: 'neon immortal' }
    ];

    AAA.ready(() => {
        const apiRef = () => AAA.api();
        const c = AAA.container();
        if (!c) return;

        const banner = AAA.mk('nvrAaaMilestone', 'nvr-aaa-milestone', c);
        banner.innerHTML = '<div class="nvr-aaa-ms-title"></div><div class="nvr-aaa-ms-sub"></div>';
        const titleEl = banner.querySelector('.nvr-aaa-ms-title');
        const subEl = banner.querySelector('.nvr-aaa-ms-sub');

        const flash = AAA.mk('nvrAaaBiomeFlash', 'nvr-aaa-biome-flash', c);

        let hideTimer = 0;
        let lastBiome = '';

        function distance() {
            try {
                const api = apiRef();
                if (api && typeof api.getDistance === 'function') return api.getDistance();
                if (api && typeof api.distance === 'number') return api.distance;
            } catch (_) { /* ignore */ }
            return 0;
        }

        function biome() {
            try {
                const api = apiRef();
                if (api && typeof api.getRouteBiome === 'function') return api.getRouteBiome() || '';
                if (api && typeof api.routeBiome === 'string') return api.routeBiome;
            } catch (_) { /* ignore */ }
            return '';
        }

        function showMark(info) {
            if (titleEl) titleEl.textContent = info.title;
            if (subEl) subEl.textContent = info.sub;
            banner.classList.remove('on');
            void banner.offsetWidth;
            banner.classList.add('on');
            hideTimer = 2.6;
            AAA.playSound('levelup', 1.0);
            if (typeof AAA.announce === 'function') {
                AAA.announce(info.title.replace(' METERS', 'M'), info.sub);
            }
            AAA.emit('milestone', { meters: info.m });
        }

        AAA.on('runStart', () => {
            AAA.state.milestonesHit = Object.create(null);
            lastBiome = biome();
            hideTimer = 0;
            banner.classList.remove('on');
        });

        AAA.onTick((dt) => {
            if (hideTimer > 0) {
                hideTimer -= dt;
                if (hideTimer <= 0) banner.classList.remove('on');
            }

            const api = apiRef();
            const gs = api && api.getGameState ? api.getGameState() : '';
            if (gs !== 'playing') return;

            const d = Math.floor(distance());
            for (const mark of MARKS) {
                const key = String(mark.m);
                if (d >= mark.m && !AAA.state.milestonesHit[key]) {
                    AAA.state.milestonesHit[key] = true;
                    showMark(mark);
                }
            }

            const b = biome();
            if (b && b !== lastBiome) {
                lastBiome = b;
                flash.classList.remove('on');
                flash.dataset.biome = b;
                void flash.offsetWidth;
                flash.classList.add('on');
                AAA.playSound('biome', 1.05);
                AAA.emit('biome', { biome: b });
                setTimeout(() => flash.classList.remove('on'), 520);
            }
        });
    });
})();