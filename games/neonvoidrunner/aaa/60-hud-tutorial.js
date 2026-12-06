/* Neon Void Runner AAA - 60 first-run coach.
   Sequential vault / slide / wallrun / focus / shield tips (localStorage). */
(function () {
    'use strict';

    const AAA = window.NeonVoidAAA;
    if (!AAA) return;

    AAA.loadCss('aaa/css/50-hud.css');
    AAA.register('tutorial-first-run', 'First-run coach tip chain');
    AAA.register('tutorial-vault-tip', 'Vault mechanic tip');
    AAA.register('tutorial-slide-tip', 'Slide mechanic tip');
    AAA.register('tutorial-wallrun-tip', 'Wallrun mechanic tip');
    AAA.register('tutorial-focus-tip', 'Focus slow-mo tip');
    AAA.register('tutorial-shield-tip', 'Shield pickup tip');
    AAA.register('tutorial-dismiss', 'Dismissible tutorial toasts');

    const FLAG = 'neonVoidRunnerTutorSeen';

    AAA.ready(() => {
        let seen = false;
        try { seen = localStorage.getItem(FLAG) === '1'; } catch (_) { seen = true; }
        if (seen) return;

        const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 1;
        const steps = touch
            ? [
                { key: 'vault', html: '<b>SWIPE UP</b> on vault rails to chain momentum' },
                { key: 'slide', html: '<b>SWIPE DOWN</b> to slide under barriers' },
                { key: 'wallrun', html: 'Hold toward a wall in air to <b>WALLRUN</b>' },
                { key: 'focus', html: 'Tap <b>FOCUS</b> (or Q) for slow-mo trick routes' },
                { key: 'shield', html: 'Grab cyan bubbles — <b>SHIELD</b> eats one hit' }
            ]
            : [
                { key: 'vault', html: '<kbd>SPACE</kbd> / <kbd>W</kbd> at rails to <b>VAULT</b>' },
                { key: 'slide', html: '<kbd>S</kbd> / <kbd>CTRL</kbd> to <b>SLIDE</b> under blocks' },
                { key: 'wallrun', html: 'Strafe into walls mid-air to <b>WALLRUN</b>' },
                { key: 'focus', html: 'Hold <kbd>Q</kbd> for <b>FOCUS</b> slow-mo routing' },
                { key: 'shield', html: 'Cyan orbs grant a one-hit <b>SHIELD</b>' }
            ];

        const toast = AAA.mk('nvrAaaTutor', 'nvr-aaa-toast', AAA.container());
        const inner = document.createElement('div');
        inner.className = 'nvr-aaa-toast-inner';
        toast.appendChild(inner);

        const dismiss = document.createElement('button');
        dismiss.type = 'button';
        dismiss.className = 'nvr-aaa-toast-dismiss';
        dismiss.textContent = 'Got it';
        toast.appendChild(dismiss);

        let idx = 0;
        let timer = 0;
        let started = false;
        let finished = false;

        function markSeen() {
            finished = true;
            toast.classList.remove('on');
            clearTimeout(timer);
            try { localStorage.setItem(FLAG, '1'); } catch (_) { /* private */ }
        }

        function show(i) {
            if (finished || i >= steps.length) { markSeen(); return; }
            idx = i;
            inner.innerHTML = steps[i].html;
            toast.classList.add('on');
            clearTimeout(timer);
            timer = setTimeout(() => {
                toast.classList.remove('on');
                timer = setTimeout(() => show(i + 1), 320);
            }, 3400);
        }

        dismiss.addEventListener('click', (e) => {
            e.stopPropagation();
            markSeen();
        });

        AAA.on('runStart', () => {
            if (started || finished) return;
            started = true;
            setTimeout(() => show(0), 2200);
        });

        AAA.on('trick', ({ label }) => {
            if (!started || finished) return;
            const t = String(label || '').toUpperCase();
            const step = steps[idx];
            if (!step) return;
            if (step.key === 'vault' && t.includes('VAULT')) show(idx + 1);
            if (step.key === 'slide' && t.includes('SLIDE')) show(idx + 1);
            if (step.key === 'wallrun' && (t.includes('WALL') || t.includes('KICK'))) show(idx + 1);
        });

        AAA.on('powerup', () => {
            if (started && !finished && steps[idx] && steps[idx].key === 'shield') show(idx + 1);
        });

        AAA.on('runEnd', () => { if (!finished) markSeen(); });
    });
})();