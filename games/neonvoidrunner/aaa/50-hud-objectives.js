/* Neon Void Runner AAA - 50 rotating micro-objectives.
   Vault / near-miss / drone kills with bonus via addBonus. */
(function () {
    'use strict';

    const AAA = window.NeonVoidAAA;
    if (!AAA) return;

    AAA.loadCss('aaa/css/50-hud.css');
    AAA.register('objectives-card', 'Rotating micro-objective HUD card');
    AAA.register('objectives-rotate', 'Objective pool rotation each run');
    AAA.register('objectives-vault', 'Vault rails objective tracking');
    AAA.register('objectives-nearmiss', 'Near-miss blocks objective tracking');
    AAA.register('objectives-kills', 'Drone kill objective tracking');
    AAA.register('objectives-reward', 'Bonus meters on objective complete');

    const POOL = [
        { id: 'vault', title: 'Vault 3 rails', type: 'vault', goal: 3, reward: 45 },
        { id: 'near', title: 'Near-miss 2 blocks', type: 'near', goal: 2, reward: 35 },
        { id: 'kill', title: 'Kill 2 drones', type: 'kill', goal: 2, reward: 55 },
        { id: 'flow', title: 'Hit x2.5 flow', type: 'flow', goal: 25, reward: 40 },
        { id: 'wall', title: 'Wallrun 2s total', type: 'wall', goal: 2, reward: 30 }
    ];

    AAA.ready(() => {
        const apiRef = () => AAA.api();
        const c = AAA.container();
        if (!c) return;

        const card = AAA.mk('nvrAaaObjective', 'nvr-aaa-objective', c);
        card.innerHTML =
            '<div class="nvr-aaa-obj-label">MICRO RUN</div>' +
            '<div class="nvr-aaa-obj-title"></div>' +
            '<div class="nvr-aaa-obj-progress"><div class="nvr-aaa-obj-fill"></div></div>' +
            '<div class="nvr-aaa-obj-count"></div>';

        const titleEl = card.querySelector('.nvr-aaa-obj-title');
        const fillEl = card.querySelector('.nvr-aaa-obj-fill');
        const countEl = card.querySelector('.nvr-aaa-obj-count');

        let active = null;
        let progress = 0;
        let done = false;
        let wallAccum = 0;
        let lastTricks = 0;

        function pickObjective() {
            const idx = Math.floor(Math.random() * POOL.length);
            active = { ...POOL[idx] };
            progress = 0;
            done = false;
            wallAccum = 0;
            lastTricks = getTricks();
            render();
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

        function render() {
            if (!active) return;
            if (titleEl) titleEl.textContent = active.title;
            const pct = Math.min(100, (progress / active.goal) * 100);
            if (fillEl) fillEl.style.width = `${pct}%`;
            if (countEl) countEl.textContent = done ? 'COMPLETE' : `${Math.min(progress, active.goal)} / ${active.goal}`;
            card.classList.toggle('done', done);
        }

        function complete() {
            if (done || !active) return;
            done = true;
            render();
            try {
                const api = apiRef();
                if (api && typeof api.addBonus === 'function') api.addBonus(active.reward);
            } catch (_) { /* ignore */ }
            AAA.state.objectivesDone += 1;
            if (typeof AAA.announce === 'function') {
                AAA.announce('OBJECTIVE CLEAR', `+${active.reward}m bonus`);
            }
            AAA.emit('objective', { id: active.id, reward: active.reward });
            setTimeout(pickObjective, 2400);
        }

        AAA.on('runStart', () => {
            pickObjective();
            card.style.display = '';
        });
        AAA.on('runEnd', () => { card.style.display = 'none'; });

        AAA.on('trick', ({ label }) => {
            if (!active || done) return;
            const t = String(label || '').toUpperCase();
            if (active.type === 'vault' && t.includes('VAULT')) {
                progress += 1;
                if (progress >= active.goal) complete();
                else render();
            }
            if (active.type === 'near' && (t.includes('NEAR') || t.includes('CLOSE'))) {
                progress += 1;
                if (progress >= active.goal) complete();
                else render();
            }
        });

        AAA.on('kill', () => {
            if (!active || done || active.type !== 'kill') return;
            progress += 1;
            if (progress >= active.goal) complete();
            else render();
        });

        AAA.onTick((dt) => {
            const api = apiRef();
            const gs = api && api.getGameState ? api.getGameState() : '';
            card.style.display = gs === 'playing' ? '' : 'none';
            if (gs !== 'playing' || !active || done) return;

            const p = getPlayer();
            if (!p) return;

            if (active.type === 'flow') {
                progress = Math.max(progress, Math.floor((p.flowMult || 1) * 10));
                if ((p.flowMult || 1) >= 2.5 || progress >= active.goal) {
                    progress = active.goal;
                    complete();
                } else render();
            }

            if (active.type === 'wall' && p.moveState === 'wallrun') {
                wallAccum += dt;
                progress = Math.floor(wallAccum);
                if (wallAccum >= active.goal) complete();
                else render();
            }

            const tricks = getTricks();
            if (active.type === 'kill' && tricks > lastTricks) {
                lastTricks = tricks;
            }
        });
    });
})();