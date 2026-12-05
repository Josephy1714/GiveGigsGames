/* Neon Void Runner AAA - 80 adaptive audio director.
   Procedural drone/pulse modulated by flow + speed; mute-aware stingers. */
(function () {
    'use strict';

    const AAA = window.NeonVoidAAA;
    if (!AAA) return;

    AAA.register('audio-web-drone', 'Procedural Web Audio drone bed');
    AAA.register('audio-flow-mod', 'Flow-driven intensity modulation');
    AAA.register('audio-speed-pulse', 'Speed-synced pulse undertone');
    AAA.register('audio-mute-aware', 'Respects game mute flag');
    AAA.register('audio-milestone-sting', 'Milestone sting hook');
    AAA.register('audio-biome-sting', 'Biome change sting layer');
    AAA.register('audio-foot-cadence', 'Optional footstep tick cadence');

    AAA.ready(() => {
        const apiRef = () => AAA.api();
        let ctx = null;
        let master = null;
        let droneOsc = null;
        let droneGain = null;
        let pulseOsc = null;
        let pulseGain = null;
        let stepTimer = 0;
        let started = false;

        function muted() {
            try {
                const api = apiRef();
                if (api && typeof api.getMuted === 'function') return !!api.getMuted();
                if (api && typeof api.muted === 'boolean') return api.muted;
            } catch (_) { /* ignore */ }
            return false;
        }

        function ensureCtx() {
            if (ctx) return ctx;
            try {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                ctx = new AC();
                master = ctx.createGain();
                master.gain.value = 0.08;
                master.connect(ctx.destination);
                droneOsc = ctx.createOscillator();
                droneGain = ctx.createGain();
                droneOsc.type = 'sawtooth';
                droneOsc.frequency.value = 52;
                droneGain.gain.value = 0.0001;
                droneOsc.connect(droneGain);
                droneGain.connect(master);
                droneOsc.start();

                pulseOsc = ctx.createOscillator();
                pulseGain = ctx.createGain();
                pulseOsc.type = 'square';
                pulseOsc.frequency.value = 1.8;
                pulseGain.gain.value = 0.0001;
                pulseOsc.connect(pulseGain);
                pulseGain.connect(master);
                pulseOsc.start();
                return ctx;
            } catch (_) { return null; }
        }

        function resumeCtx() {
            const c = ensureCtx();
            if (c && c.state === 'suspended') c.resume().catch(() => {});
        }

        function sting(freq, dur) {
            if (muted()) return;
            resumeCtx();
            if (!ctx || !master) return;
            try {
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.type = 'triangle';
                o.frequency.value = freq;
                g.gain.value = 0.0001;
                o.connect(g);
                g.connect(master);
                const t = ctx.currentTime;
                g.gain.exponentialRampToValueAtTime(0.05, t + 0.02);
                g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.18));
                o.start(t);
                o.stop(t + (dur || 0.2));
            } catch (_) { /* garnish */ }
        }

        function player() {
            try {
                const api = apiRef();
                return api && api.getPlayer ? api.getPlayer() : null;
            } catch (_) { return null; }
        }

        AAA.on('runStart', () => { started = true; resumeCtx(); });
        AAA.on('runEnd', () => { started = false; });

        AAA.on('milestone', () => sting(440, 0.22));
        AAA.on('biome', () => sting(330, 0.28));

        AAA.onTick((dt) => {
            if (!started) return;
            resumeCtx();
            if (!ctx || !droneGain || !pulseGain) return;

            const mute = muted();
            const targetMaster = mute ? 0 : 0.09;
            master.gain.value += (targetMaster - master.gain.value) * 0.1;

            const api = apiRef();
            const gs = api && api.getGameState ? api.getGameState() : '';
            if (gs !== 'playing') {
                droneGain.gain.value += (0.0001 - droneGain.gain.value) * 0.2;
                pulseGain.gain.value += (0.0001 - pulseGain.gain.value) * 0.2;
                return;
            }

            const p = player();
            if (!p) return;
            const flow = p.flow || 0;
            const speed = p.forwardSpeed || 0;
            const intensity = Math.min(1, flow / 100 + (speed - 15) * 0.03);

            const droneTarget = mute ? 0.0001 : 0.015 + intensity * 0.04;
            const pulseTarget = mute ? 0.0001 : 0.008 + intensity * 0.025;
            droneGain.gain.value += (droneTarget - droneGain.gain.value) * 0.08;
            pulseGain.gain.value += (pulseTarget - pulseGain.gain.value) * 0.12;

            droneOsc.frequency.value = 48 + intensity * 28;
            pulseOsc.frequency.value = 1.2 + intensity * 2.5;

            stepTimer -= dt;
            if (stepTimer <= 0 && p.grounded && p.moveState === 'run') {
                stepTimer = Math.max(0.22, 0.42 - intensity * 0.12);
                if (!mute && intensity > 0.2) sting(90 + Math.random() * 20, 0.04);
            }
        });
    });
})();