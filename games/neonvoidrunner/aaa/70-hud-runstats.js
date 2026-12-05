/* Neon Void Runner AAA - 70 run stats ribbon.
   Tracks run time, tricks, peak flow, biomes, kills, shards; game-over ribbon
   + best-ever localStorage. */
(function () {
    'use strict';

    const AAA = window.NeonVoidAAA;
    if (!AAA) return;

    AAA.loadCss('aaa/css/50-hud.css');
    AAA.register('runstats-clock', 'Run time tracker');
    AAA.register('runstats-tricks', 'Trick counter tracking');
    AAA.register('runstats-peak-flow', 'Peak flow multiplier capture');
    AAA.register('runstats-biomes', 'Biomes visited counter');
    AAA.register('runstats-kills', 'Drone kill estimation');
    AAA.register('runstats-shards', 'Shard pickup tracking');
    AAA.register('runstats-ribbon', 'Rich stats ribbon on game over');
    AAA.register('runstats-best-ever', 'Best-ever stats in localStorage');

    const LS_KEY = 'neonVoidRunnerAaaBest';

    function fmtTime(ms) {
        const s = Math.max(0, Math.floor(ms / 1000));
        const m = Math.floor(s / 60);
        return `${m}:${String(s % 60).padStart(2, '0')}`;
    }

    function readBest() {
        try {
            const raw = localStorage.getItem(LS_KEY);
            return raw ? JSON.parse(raw) : {};
        } catch (_) { return {}; }
    }

    function writeBest(patch) {
        try {
            const prev = readBest();
            localStorage.setItem(LS_KEY, JSON.stringify({ ...prev, ...patch }));
        } catch (_) { /* private */ }
    }

    AAA.ready(() => {
        const apiRef = () => AAA.api();
        const stats = {
            tricks: 0,
            peakFlow: 1,
            biomes: Object.create(null),
            kills: 0,
            shards: 0
        };

        function player() {
            try {
                const api = apiRef();
                return api && api.getPlayer ? api.getPlayer() : null;
            } catch (_) { return null; }
        }

        function reset() {
            AAA.state.runStart = Date.now();
            stats.tricks = 0;
            stats.peakFlow = 1;
            stats.biomes = Object.create(null);
            stats.kills = 0;
            stats.shards = 0;
            const old = document.querySelector('#TEMPLATE-4weird-game-over-screen .nvr-aaa-runstats');
            if (old) old.remove();
        }

        AAA.on('runStart', reset);

        AAA.on('biome', ({ biome }) => {
            if (biome) stats.biomes[biome] = true;
        });

        AAA.on('kill', () => { stats.kills += 1; });

        AAA.on('trick', ({ label }) => {
            stats.tricks += 1;
            const t = String(label || '').toUpperCase();
            if (t.includes('SHARD')) stats.shards += 1;
            if (t.includes('DRONE')) stats.kills += 1;
        });

        AAA.onTick(() => {
            const p = player();
            if (!p) return;
            stats.tricks = Math.max(stats.tricks, p.tricks || 0);
            stats.peakFlow = Math.max(stats.peakFlow, p.peakFlow || p.flowMult || 1);
            try {
                const api = apiRef();
                const b = api && api.getRouteBiome ? api.getRouteBiome() : '';
                if (b) stats.biomes[b] = true;
            } catch (_) { /* ignore */ }
        });

        AAA.on('runEnd', () => {
            try {
                const screen = document.getElementById('TEMPLATE-4weird-game-over-screen');
                const card = screen && screen.querySelector('.nvr-overlay-card, .TEMPLATE-4weird-overlay-content');
                if (!screen || !card || card.querySelector('.nvr-aaa-runstats')) return;

                const ms = Date.now() - (AAA.state.runStart || Date.now());
                const biomeCount = Object.keys(stats.biomes).length;
                const api = apiRef();
                const dist = api && api.getDistance ? Math.floor(api.getDistance()) : 0;

                const ribbon = document.createElement('div');
                ribbon.className = 'nvr-aaa-runstats';
                const cells = [
                    [fmtTime(ms), 'Run time'],
                    [String(stats.tricks), 'Tricks'],
                    [`x${stats.peakFlow}`, 'Peak flow'],
                    [String(biomeCount), 'Biomes'],
                    [String(stats.kills), 'Drones'],
                    [String(stats.shards), 'Shards']
                ];
                ribbon.innerHTML = cells
                    .map(([v, k]) => `<div class="nvr-aaa-rs-cell"><div class="v">${v}</div><div class="k">${k}</div></div>`)
                    .join('');
                card.appendChild(ribbon);

                const best = readBest();
                const improved = !best.distance || dist > best.distance;
                writeBest({
                    distance: improved ? dist : best.distance,
                    tricks: Math.max(best.tricks || 0, stats.tricks),
                    peakFlow: Math.max(best.peakFlow || 1, stats.peakFlow),
                    biomes: Math.max(best.biomes || 0, biomeCount),
                    kills: Math.max(best.kills || 0, stats.kills)
                });
            } catch (e) { console.warn('[NVR-AAA] run stats failed', e); }
        });
    });
})();