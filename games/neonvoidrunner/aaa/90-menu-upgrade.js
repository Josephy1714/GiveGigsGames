/* Neon Void Runner AAA - 90 menu upgrades.
   Pause: mute, assist, high score, controls. Game-over new-best badge.
   Start-screen tip rotator. */
(function () {
    'use strict';

    const AAA = window.NeonVoidAAA;
    if (!AAA) return;

    AAA.loadCss('aaa/css/60-menu.css');
    AAA.register('menu-mute-toggle', 'Pause menu mute toggle');
    AAA.register('menu-assist-mode', 'Assist mode (softer damage / wider near-miss)');
    AAA.register('menu-high-score', 'Pause high score display');
    AAA.register('menu-controls-reminder', 'Controls reminder panel');
    AAA.register('menu-new-best-badge', 'Game over New Best badge');
    AAA.register('menu-start-tip-rotator', 'Start screen tip rotator');

    const TIPS = [
        'Chain vaults and wallruns to spike flow multiplier.',
        'Focus slow-mo routes tight gaps — watch the cyan meter.',
        'Kick drones sideways for trick-shot bonus meters.',
        'Shields overwrite one hit — grab orbs before drone alleys.',
        'Near-miss blocks for style without taking damage.'
    ];

    const ASSIST_KEY = 'neonVoidRunnerAssist';

    AAA.ready(() => {
        const apiRef = () => AAA.api();
        try {
            AAA.state.assistMode = localStorage.getItem(ASSIST_KEY) === '1';
        } catch (_) { AAA.state.assistMode = false; }

        const api = apiRef();
        if (api && typeof api.setAssistMode === 'function') {
            try { api.setAssistMode(AAA.state.assistMode); } catch (_) { /* ignore */ }
        }

        const pause = document.getElementById('TEMPLATE-4weird-pause-screen');
        const start = document.getElementById('TEMPLATE-4weird-start-screen');
        const over = document.getElementById('TEMPLATE-4weird-game-over-screen');

        function panel(parent, id) {
            if (!parent) return null;
            let el = parent.querySelector(id);
            if (el) return el;
            el = document.createElement('div');
            el.className = 'nvr-aaa-menu-panel';
            const card = parent.querySelector('.nvr-overlay-card, .TEMPLATE-4weird-overlay-content');
            if (card) card.appendChild(el);
            return el;
        }

        if (pause) {
            const box = panel(pause, '.nvr-aaa-pause-extras') || document.createElement('div');
            if (!box.parentElement) {
                box.className = 'nvr-aaa-menu-panel nvr-aaa-pause-extras';
                const card = pause.querySelector('.nvr-overlay-card, .TEMPLATE-4weird-overlay-content');
                if (card) card.appendChild(box);
            }

            box.innerHTML = '';

            const hs = document.createElement('div');
            hs.className = 'nvr-aaa-pause-hs';
            hs.textContent = 'Best: —';
            box.appendChild(hs);

            const muteBtn = document.createElement('button');
            muteBtn.type = 'button';
            muteBtn.className = 'nvr-aaa-menu-btn';
            muteBtn.textContent = 'Mute: OFF';
            muteBtn.addEventListener('click', () => {
                try {
                    const a = apiRef();
                    if (a && typeof a.toggleMuted === 'function') a.toggleMuted();
                    else if (a && typeof a.setMuted === 'function') a.setMuted(!readMuted());
                } catch (_) { /* ignore */ }
                muteBtn.textContent = readMuted() ? 'Mute: ON' : 'Mute: OFF';
            });
            box.appendChild(muteBtn);

            const assistBtn = document.createElement('button');
            assistBtn.type = 'button';
            assistBtn.className = 'nvr-aaa-menu-btn';
            function syncAssistLabel() {
                assistBtn.textContent = AAA.state.assistMode ? 'Assist: ON' : 'Assist: OFF';
            }
            syncAssistLabel();
            assistBtn.addEventListener('click', () => {
                AAA.state.assistMode = !AAA.state.assistMode;
                try { localStorage.setItem(ASSIST_KEY, AAA.state.assistMode ? '1' : '0'); } catch (_) { /* ignore */ }
                try {
                    const a = apiRef();
                    if (a && typeof a.setAssistMode === 'function') a.setAssistMode(AAA.state.assistMode);
                } catch (_) { /* ignore */ }
                syncAssistLabel();
            });
            box.appendChild(assistBtn);

            const ctrl = document.createElement('div');
            ctrl.className = 'nvr-aaa-controls-reminder';
            ctrl.innerHTML = '<kbd>WASD</kbd> move · <kbd>SPACE</kbd> vault · <kbd>Q</kbd> focus · <kbd>CLICK</kbd> shoot';
            box.appendChild(ctrl);

            AAA.on('pause', () => {
                hs.textContent = `Best: ${readHighScore()}m`;
                muteBtn.textContent = readMuted() ? 'Mute: ON' : 'Mute: OFF';
            });
        }

        if (start) {
            const tip = document.createElement('div');
            tip.className = 'nvr-aaa-tip-rotator';
            tip.textContent = TIPS[0];
            const card = start.querySelector('.nvr-overlay-card, .TEMPLATE-4weird-overlay-content');
            if (card) card.appendChild(tip);
            let tipIdx = 0;
            setInterval(() => {
                if (start.classList.contains('hidden')) return;
                tipIdx = (tipIdx + 1) % TIPS.length;
                tip.classList.remove('on');
                void tip.offsetWidth;
                tip.textContent = TIPS[tipIdx];
                tip.classList.add('on');
            }, 4200);
        }

        if (over) {
            const badge = document.createElement('div');
            badge.className = 'nvr-aaa-new-best hidden';
            badge.textContent = 'NEW BEST';
            const card = over.querySelector('.nvr-overlay-card, .TEMPLATE-4weird-overlay-content');
            if (card) card.prepend(badge);

            AAA.on('runEnd', () => {
                try {
                    const a = apiRef();
                    const dist = a && a.getDistance ? Math.floor(a.getDistance()) : 0;
                    const hs = readHighScore();
                    const isNew = dist >= hs && dist > 0;
                    badge.classList.toggle('hidden', !isNew);
                } catch (_) {
                    badge.classList.add('hidden');
                }
            });
        }

        function readHighScore() {
            try {
                const a = apiRef();
                if (a && typeof a.getHighScore === 'function') return a.getHighScore();
                const el = document.getElementById('TEMPLATE-4weird-high-score');
                if (el && el.textContent) return parseInt(el.textContent, 10) || 0;
            } catch (_) { /* ignore */ }
            return 0;
        }

        function readMuted() {
            try {
                const a = apiRef();
                if (a && typeof a.getMuted === 'function') return !!a.getMuted();
                if (a && typeof a.muted === 'boolean') return a.muted;
            } catch (_) { /* ignore */ }
            return false;
        }
    });
})();