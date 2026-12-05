/* GraveGain2DC: MoonRock Survivors — WebAudio Procedural Synth SFX */
(function (root) {
    'use strict';

    function createAudio() {
        var ctx = null;
        var muted = false;
        var lastSfx = Object.create(null);

        function ensureCtx() {
            if (muted) return null;
            if (!ctx && typeof root.AudioContext === 'function') {
                try { ctx = new root.AudioContext(); } catch (_) { ctx = null; }
            } else if (!ctx && typeof root.webkitAudioContext === 'function') {
                try { ctx = new root.webkitAudioContext(); } catch (_) { ctx = null; }
            }
            if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
                try { ctx.resume(); } catch (_) {}
            }
            return ctx;
        }

        function tone(type, freqStart, freqEnd, dur, vol, tag, minGapMs) {
            var nowMs = Date.now();
            if (tag && lastSfx[tag] && nowMs - lastSfx[tag] < (minGapMs || 45)) return;
            if (tag) lastSfx[tag] = nowMs;

            var c = ensureCtx();
            if (!c) return;
            try {
                var t0 = c.currentTime;
                var osc = c.createOscillator();
                var gain = c.createGain();
                osc.type = type || 'triangle';
                osc.frequency.setValueAtTime(freqStart, t0);
                if (freqEnd && freqEnd !== freqStart) {
                    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
                }
                gain.gain.setValueAtTime(vol || 0.08, t0);
                gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
                osc.connect(gain);
                gain.connect(c.destination);
                osc.start(t0);
                osc.stop(t0 + dur + 0.01);
            } catch (_) {}
        }

        return {
            isMuted: function () { return muted; },
            setMuted: function (v) { muted = !!v; },
            toggleMute: function () { muted = !muted; return muted; },
            playShoot: function () { tone('square', 460, 170, 0.06, 0.035, 'shoot', 65); },
            playLaser: function () { tone('sawtooth', 780, 210, 0.14, 0.055, 'laser', 110); },
            playHit: function () { tone('triangle', 190, 90, 0.05, 0.03, 'hit', 55); },
            playExplosion: function () { tone('sawtooth', 140, 38, 0.22, 0.085, 'boom', 95); },
            playXp: function () { tone('sine', 740, 1020, 0.07, 0.035, 'xp', 50); },
            playOreMine: function () { tone('triangle', 520, 880, 0.11, 0.06, 'ore', 90); },
            playLevelUp: function () {
                tone('triangle', 523, 659, 0.14, 0.09, 'lvl1', 0);
                setTimeout(function () { tone('triangle', 784, 1046, 0.24, 0.09, 'lvl2', 0); }, 90);
            },
            playChest: function () {
                tone('sine', 440, 880, 0.22, 0.09, 'chest', 0);
                setTimeout(function () { tone('triangle', 660, 1320, 0.3, 0.09, 'chest2', 0); }, 110);
            },
            playRecruit: function () { tone('sine', 392, 784, 0.26, 0.09, 'recruit', 0); },
            playDropPod: function () { tone('sawtooth', 310, 180, 0.35, 0.09, 'pod', 0); },
            playDash: function () { tone('sine', 320, 680, 0.11, 0.06, 'dash', 80); },
            playHurt: function () { tone('sawtooth', 160, 72, 0.14, 0.08, 'hurt', 140); },
            playBossSting: function () {
                tone('sawtooth', 90, 180, 0.18, 0.1, 'boss1', 0);
                setTimeout(function () { tone('square', 220, 110, 0.28, 0.09, 'boss2', 0); }, 90);
            },
            playAchieve: function () {
                tone('sine', 523, 784, 0.12, 0.08, 'ach1', 0);
                setTimeout(function () { tone('triangle', 659, 1046, 0.22, 0.08, 'ach2', 0); }, 80);
            },
            playCombo: function () { tone('square', 880, 1320, 0.05, 0.03, 'combo', 70); },
            playShieldBreak: function () { tone('triangle', 240, 60, 0.18, 0.07, 'shield', 120); },
            playRareOre: function () {
                tone('sine', 660, 990, 0.1, 0.06, 'rare1', 0);
                setTimeout(function () { tone('sine', 990, 1320, 0.14, 0.05, 'rare2', 0); }, 70);
            },
            playExtractBeep: function () { tone('square', 640, 480, 0.07, 0.045, 'extract', 40); },
            playUiBlip: function () { tone('sine', 520, 520, 0.04, 0.025, 'ui', 30); },
            setSfxVolume: function (v) { /* gain baked into tone calls; reserved for settings bridge */ void v; }
        };
    }

    root.MoonRockSurvivorsAudio = { create: createAudio };
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { create: createAudio };
    }
})(typeof globalThis !== 'undefined' ? globalThis : window);
