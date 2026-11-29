/* gg3db-audio.js — GraveGain 3dB adaptive zero-asset WebAudio DLC (classic script).
 *
 * WHAT: an independent, zero-asset adaptive music/SFX layer for
 *   games/gravegain3dB. 100% synthesized WebAudio (no mp3/wav/ogg shipped).
 *   Menu loop + gameplay layer that follows hp / floor / boss state by
 *   polling public hooks, plus hit/explosion stings, boss fanfare, and
 *   victory/defeat stingers.
 *
 * COEXIST: the base game already ships audio/sound-engine.js (class
 *   window.GraveGainSoundEngine, instance at window.GraveGainGame.audio)
 *   and aaa/80-audio-director.js (drives the base ambient bed). This DLC
 *   never touches those: it reads state read-only, respects the base mute
 *   flag (window.GraveGainGame.audio.muted), keeps gains modest, and owns
 *   an independent toggle (window.GG3DBAudio.toggle(), key "9", corner btn).
 *
 * STATE HOOKS POLLED (all optional, all guarded):
 *   window.GraveGainGame { player:{hp,maxHp,isDead}, floorIndex, kills,
 *     gold, activeBoss:{hp,maxHp}, isPaused, audio:{muted}, gameOver(v) }
 *   DOM: #mainMenuScreen, #gameMain, #pauseScreen, #gameOverScreen,
 *     #gameOverTitle, #bossBarContainer, #bossHpBar, #hudHpBar.
 *
 * WIRING: <script src="dlc-gg3db-audio.js" defer></script> after game-runtime (index.html).
 * DESIGN: IIFE, 'use strict', classic script, guarded edges, silent bail.
 */
(function () {
    'use strict';

    var NAME = 'gg3db-audio';
    var VERSION = '1.0.0';

    /* ---------------- config (modest by design) ---------------- */
    var CFG = {
        masterGain: 0.35,     // overall ceiling; base game stays dominant
        musicGain: 0.50,      // scalar inside master (menu/game layers)
        sfxGain: 0.55,        // scalar inside master (stings)
        duckHidden: 0.15,     // hidden-tab scalar (multiplies master)
        pollMs: 200,          // state poll cadence
        musicStepMs: 240,     // sequencer step cadence
        hitCooldownMs: 120,   // hit sting throttle
        explodeCooldownMs: 700,
        fanfareCooldownMs: 4000,
        heartbeatMs: 900,     // low-hp pulse cadence
        storageKey: 'gg3db_audio_on_v1',
        toggleKey: '9'        // independent of base "M" mute
    };

    /* ---------------- mutable state ---------------- */
    var S = {
        booted: false,
        enabled: true,        // independent toggle (persisted)
        ctx: null,
        master: null,
        musicBus: null,
        sfxBus: null,
        ducked: false,
        gestureArmed: false,
        menuStep: 0,
        gameStep: 0,
        intensity: 0,          // 0..1 smoothed gameplay intensity
        lastHp: -1,
        lastKills: -1,
        lastGold: -1,
        lastFloor: -1,
        bossWas: false,
        overWas: false,       // gameOverScreen was visible
        lastHitAt: 0,
        lastExplodeAt: 0,
        lastFanfareAt: 0,
        lastHeartAt: 0,
        lastMode: '',          // 'menu' | 'game' | 'over' | 'idle'
        pollTimer: 0,
        musicTimer: 0,
        reportLogged: false
    };

    /* ---------------- tiny utils (never throw) ---------------- */
    function safe(fn, fallback) {
        try { return fn(); } catch (_) { return fallback; }
    }
    function $(id) {
        return safe(function () { return document.getElementById(id); }, null);
    }
    function clampNum(v, lo, hi, dflt) {
        v = Number(v);
        if (!isFinite(v)) return dflt;
        if (v < lo) return lo;
        if (v > hi) return hi;
        return v;
    }
    function elVisible(el) {
        if (!el || !el.classList) return false;
        try { return !el.classList.contains('hidden'); } catch (_) { return false; }
    }
    function nowMs() {
        try {
            if (typeof performance !== 'undefined' && performance.now) return performance.now();
        } catch (_) { /* fall through */ }
        return Date.now();
    }

    /* Base-game mute flag: read-only. Covers SoundEngine.setMuted(true),
       M-key handler, and Save Configs dual-write in the audio director. */
    function baseMuted() {
        try {
            var g = window.GraveGainGame;
            if (g && g.audio && g.audio.muted === true) return true;
        } catch (_) { /* ignore */ }
        try {
            var fw = window.FourWeirdMusic || window.FourweirdMusic;
            if (fw && fw.muted === true) return true;
        } catch (_) { /* ignore */ }
        return false;
    }
    function gameRef() {
        try {
            var g = window.GraveGainGame;
            return (g && typeof g === 'object') ? g : null;
        } catch (_) { return null; }
    }
    /* Screen census: which overlay currently owns the player's eyes. */
    function currentMode() {
        try {
            if (elVisible($('gameOverScreen'))) return 'over';
            if (elVisible($('pauseScreen'))) return 'paused';
            var gm = $('gameMain');
            if (gm && !elVisible(gm)) return 'menu'; // gameMain hidden => menu/hub
            if (elVisible(gm)) return 'game';
            if (elVisible($('mainMenuScreen'))) return 'menu';
        } catch (_) { /* ignore */ }
        return 'idle';
    }
    function bossInfo() {
        var out = { active: false, frac: 0, name: '' };
        try {
            var g = gameRef();
            var b = g && g.activeBoss;
            if (b && isFinite(Number(b.hp)) && isFinite(Number(b.maxHp)) && Number(b.maxHp) > 0) {
                out.active = Number(b.hp) > 0;
                out.frac = clampNum(Number(b.hp) / Number(b.maxHp), 0, 1, 0);
            }
        } catch (_) { /* ignore */ }
        try {
            if (!out.active && elVisible($('bossBarContainer'))) out.active = true;
            var nm = $('bossName');
            if (nm && nm.textContent) out.name = String(nm.textContent).slice(0, 48);
        } catch (_) { /* ignore */ }
        return out;
    }
    function hpFrac() {
        try {
            var g = gameRef();
            var p = g && g.player;
            if (p && isFinite(Number(p.hp)) && isFinite(Number(p.maxHp)) && Number(p.maxHp) > 0) {
                return clampNum(Number(p.hp) / Number(p.maxHp), 0, 1, 1);
            }
        } catch (_) { /* ignore */ }
        return 1;
    }

    /* ---------------- audio graph (lazy, gesture-gated) ---------------- */
    function ensureCtx() {
        try {
            if (S.ctx) {
                if (S.ctx.state === 'suspended') safe(function () { S.ctx.resume(); });
                return true;
            }
            var AC = null;
            try { AC = window.AudioContext || window.webkitAudioContext; } catch (_) { AC = null; }
            if (!AC) return false; // silent bail: no WebAudio
            var ctx = new AC();
            var master = ctx.createGain();
            master.gain.value = CFG.masterGain;
            master.connect(ctx.destination);
            var music = ctx.createGain();
            music.gain.value = CFG.musicGain;
            music.connect(master);
            var sfx = ctx.createGain();
            sfx.gain.value = CFG.sfxGain;
            sfx.connect(master);
            S.ctx = ctx;
            S.master = master;
            S.musicBus = music;
            S.sfxBus = sfx;
            applyDuck();
            if (ctx.state === 'suspended') safe(function () { ctx.resume(); });
            return true;
        } catch (_) { return false; }
    }
    /* Hidden-tab duck (keeps sequencer phase, avoids resume clicks). */
    function applyDuck() {
        try {
            if (!S.ctx || !S.master) return;
            var target = CFG.masterGain * (S.ducked ? CFG.duckHidden : 1);
            safe(function () {
                S.master.gain.setTargetAtTime(target, S.ctx.currentTime, 0.25);
            });
        } catch (_) { /* ignore */ }
    }
    function audible() {
        // Sound only when: toggled on, ctx live, base game not muted.
        if (!S.enabled) return false;
        if (!S.ctx || !S.musicBus || !S.sfxBus) return false;
        if (baseMuted()) return false;
        return true;
    }
    function armGestureGate() {
        if (S.gestureArmed) return;
        S.gestureArmed = true;
        try {
            var kick = function () {
                try {
                    if (!S.enabled) return;
                    if (ensureCtx()) reportOnce();
                } catch (_) { /* ignore */ }
            };
            var opts = { passive: true };
            document.addEventListener('pointerdown', kick, opts);
            document.addEventListener('keydown', kick, opts);
            document.addEventListener('touchend', kick, opts);
        } catch (_) { /* ignore */ }
        try {
            document.addEventListener('visibilitychange', function () {
                try {
                    S.ducked = (document.hidden === true);
                    applyDuck();
                } catch (_) { /* ignore */ }
            });
        } catch (_) { /* ignore */ }
    }

    /* ---------------- instruments (all synthesized) ---------------- */
    function tone(o) {
        // o: {freq, freqEnd, type, at, dur, vol, bus}
        try {
            if (!S.ctx) return;
            var ctx = S.ctx;
            var t0 = o.at || ctx.currentTime;
            var osc = ctx.createOscillator();
            var g = ctx.createGain();
            osc.type = o.type || 'sine';
            osc.frequency.setValueAtTime(Math.max(20, o.freq || 440), t0);
            if (o.freqEnd && o.freqEnd > 0) {
                safe(function () {
                    osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.freqEnd), t0 + (o.dur || 0.3));
                });
            }
            var v = clampNum(o.vol == null ? 0.2 : o.vol, 0, 1, 0.2);
            g.gain.setValueAtTime(0.0001, t0);
            safe(function () {
                g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + 0.015);
                g.gain.exponentialRampToValueAtTime(0.0001, t0 + (o.dur || 0.3));
            });
            osc.connect(g);
            g.connect(o.bus || S.musicBus);
            safe(function () { osc.start(t0); osc.stop(t0 + (o.dur || 0.3) + 0.05); });
        } catch (_) { /* ignore */ }
    }
    function noiseHit(o) {
        // o: {dur, vol, freq, q, type, at, bus} — percussive filtered noise
        try {
            if (!S.ctx) return;
            var ctx = S.ctx;
            var t0 = o.at || ctx.currentTime;
            var dur = clampNum(o.dur || 0.2, 0.02, 1.5, 0.2);
            var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
            var buf = ctx.createBuffer(1, len, ctx.sampleRate);
            var ch = buf.getChannelData(0);
            for (var i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
            var src = ctx.createBufferSource();
            src.buffer = buf;
            var f = ctx.createBiquadFilter();
            f.type = o.type || 'lowpass';
            f.frequency.setValueAtTime(clampNum(o.freq || 800, 40, 12000, 800), t0);
            f.Q.value = clampNum(o.q || 0.8, 0.1, 12, 0.8);
            var g = ctx.createGain();
            var v = clampNum(o.vol == null ? 0.25 : o.vol, 0, 1, 0.25);
            g.gain.setValueAtTime(v, t0);
            safe(function () { g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); });
            src.connect(f);
            f.connect(g);
            g.connect(o.bus || S.sfxBus);
            safe(function () { src.start(t0); src.stop(t0 + dur + 0.05); });
        } catch (_) { /* ignore */ }
    }
    function st(n) {
        return 110 * Math.pow(2, n / 12); // n semitones above A2
    }

    /* ---------------- menu loop: slow minor pad cycle ----------------
       Am - F - C - G roots (A1/F1/C2/G1 drones) with a sparse pentatonic
       bell. 8 steps per bar, one chord per 2 bars. Quiet on purpose. */
    var MENU_ROOTS = [-12, -16, -9, -14]; // semitone offsets from A2
    var MENU_BELL = [12, 15, 19, 15, 12, 10, 7, 10];
    function menuStep() {
        try {
            if (!audible()) return;
            var mode = S.lastMode;
            if (mode !== 'menu' && mode !== 'idle' && mode !== 'paused') return;
            var step = S.menuStep % 32;
            var chord = MENU_ROOTS[Math.floor(step / 8) % MENU_ROOTS.length];
            if (step % 8 === 0) {
                // root drone + fifth, soft triangle bed
                tone({ freq: st(chord), type: 'triangle', dur: 1.9, vol: 0.16 });
                tone({ freq: st(chord + 7), type: 'sine', dur: 1.9, vol: 0.10 });
            }
            if (step % 4 === 2) {
                var bell = MENU_BELL[(S.menuStep >> 2) % MENU_BELL.length] + chord + 12;
                tone({ freq: st(bell), type: 'sine', dur: 0.9, vol: 0.07 });
            }
            S.menuStep++;
        } catch (_) { /* ignore */ }
    }

    /* ---------------- gameplay layer: drone + arp + pulse ----------------
       Intensity 0..1 comes from the poll loop (boss, hp loss, kill rate,
       floor depth). Drone root darkens as intensity rises; arp density and
       a war-drum pulse fade in with it. */
    var GAME_ROOTS = [-12, -12, -10, -14]; // per-floor rotation base
    var ARP = [0, 3, 7, 12, 7, 3, 10, 7];
    function gameStep() {
        try {
            if (!audible()) return;
            if (S.lastMode !== 'game') return;
            var step = S.gameStep % 64;
            var g = gameRef();
            var depth = 0;
            try { depth = clampNum(((g && g.floorIndex) || 1) - 1, 0, 8, 0); } catch (_) { depth = 0; }
            var root = GAME_ROOTS[depth % GAME_ROOTS.length] - Math.round(S.intensity * 2);
            var t = S.ctx.currentTime;
            var inten = S.intensity;
            // Drone: re-articulated every 16 steps, darker under pressure.
            if (step % 16 === 0) {
                tone({ freq: st(root - 12), type: 'sawtooth', dur: 3.6, vol: 0.05 + inten * 0.04 });
                tone({ freq: st(root - 12 + 7), type: 'triangle', dur: 3.6, vol: 0.08 });
            }
            // Arp: sparse while exploring, busy in combat/boss.
            var gate = inten > 0.66 ? 2 : (inten > 0.33 ? 4 : 8);
            if (step % gate === 0) {
                var n = ARP[(step + (depth * 3)) % ARP.length] + root + 12;
                tone({ freq: st(n), type: inten > 0.66 ? 'square' : 'sine', dur: 0.32, vol: 0.05 + inten * 0.06 });
            }
            // War-drum pulse only when things are hot.
            if (inten > 0.55 && step % 8 === 4) {
                noiseHit({ dur: 0.22, vol: 0.10 + inten * 0.12, freq: 140, q: 1.2, type: 'lowpass', at: t });
                tone({ freq: 62, freqEnd: 38, type: 'sine', dur: 0.25, vol: 0.14, bus: S.sfxBus });
            }
            // Boss sub-swell: slow beating fifth under the boss.
            if (S.bossWas && step % 32 === 24) {
                tone({ freq: st(root - 24), type: 'sine', dur: 2.4, vol: 0.12 });
            }
            S.gameStep++;
        } catch (_) { /* ignore */ }
    }

    /* ---------------- one-shot stings ---------------- */
    function stingHit(hard) {
        try {
            if (!audible()) return;
            var t = nowMs();
            if (t - S.lastHitAt < CFG.hitCooldownMs) return;
            S.lastHitAt = t;
            var n = S.ctx.currentTime;
            noiseHit({ dur: 0.12, vol: hard ? 0.22 : 0.14, freq: hard ? 2400 : 3200, q: 1.5, type: 'bandpass', at: n });
            tone({ freq: hard ? 190 : 260, freqEnd: 90, type: 'square', dur: 0.1, vol: 0.08, bus: S.sfxBus, at: n });
        } catch (_) { /* ignore */ }
    }
    function stingExplosion(big) {
        try {
            if (!audible()) return;
            var t = nowMs();
            if (t - S.lastExplodeAt < CFG.explodeCooldownMs) return;
            S.lastExplodeAt = t;
            var n = S.ctx.currentTime;
            noiseHit({ dur: big ? 0.9 : 0.55, vol: big ? 0.30 : 0.22, freq: 320, q: 0.6, type: 'lowpass', at: n });
            tone({ freq: big ? 96 : 120, freqEnd: 30, type: 'sine', dur: big ? 0.8 : 0.5, vol: 0.24, bus: S.sfxBus, at: n });
            tone({ freq: 1400, freqEnd: 220, type: 'sawtooth', dur: 0.18, vol: 0.06, bus: S.sfxBus, at: n });
            if (big) {
                tone({ freq: 58, freqEnd: 26, type: 'sine', dur: 1.1, vol: 0.20, bus: S.sfxBus, at: n + 0.08 });
            }
        } catch (_) { /* ignore */ }
    }
    function stingBossFanfare() {
        try {
            if (!audible()) return;
            var t = nowMs();
            if (t - S.lastFanfareAt < CFG.fanfareCooldownMs) return;
            S.lastFanfareAt = t;
            var n = S.ctx.currentTime;
            // Tritone alarm: Bb + E, three blasts, then low root slam.
            var i, at;
            for (i = 0; i < 3; i++) {
                at = n + i * 0.28;
                tone({ freq: st(-2), type: 'sawtooth', dur: 0.24, vol: 0.10, bus: S.sfxBus, at: at });
                tone({ freq: st(4), type: 'sawtooth', dur: 0.24, vol: 0.10, bus: S.sfxBus, at: at });
                noiseHit({ dur: 0.2, vol: 0.10, freq: 500, q: 1, type: 'highpass', at: at });
            }
            tone({ freq: st(-24), freqEnd: st(-24), type: 'sine', dur: 1.2, vol: 0.24, bus: S.sfxBus, at: n + 0.9 });
            noiseHit({ dur: 0.7, vol: 0.16, freq: 160, q: 0.7, type: 'lowpass', at: n + 0.9 });
        } catch (_) { /* ignore */ }
    }
    function stingHeartbeat() {
        try {
            if (!audible()) return;
            var t = nowMs();
            if (t - S.lastHeartAt < CFG.heartbeatMs) return;
            S.lastHeartAt = t;
            var n = S.ctx.currentTime;
            tone({ freq: 58, freqEnd: 44, type: 'sine', dur: 0.14, vol: 0.22, bus: S.sfxBus, at: n });
            tone({ freq: 52, freqEnd: 40, type: 'sine', dur: 0.12, vol: 0.16, bus: S.sfxBus, at: n + 0.18 });
        } catch (_) { /* ignore */ }
    }
    function stingVictory() {
        try {
            if (!audible()) return;
            var n = S.ctx.currentTime;
            // Rising major: C E G C up, bright triad stack.
            var seq = [0, 4, 7, 12, 16, 19];
            for (var i = 0; i < seq.length; i++) {
                tone({ freq: st(seq[i]), type: 'triangle', dur: 0.5, vol: 0.14, bus: S.sfxBus, at: n + i * 0.16 });
            }
            tone({ freq: st(12), type: 'sine', dur: 1.6, vol: 0.12, bus: S.sfxBus, at: n + seq.length * 0.16 });
            tone({ freq: st(16), type: 'sine', dur: 1.6, vol: 0.10, bus: S.sfxBus, at: n + seq.length * 0.16 });
            tone({ freq: st(19), type: 'sine', dur: 1.6, vol: 0.10, bus: S.sfxBus, at: n + seq.length * 0.16 });
        } catch (_) { /* ignore */ }
    }
    function stingDefeat() {
        try {
            if (!audible()) return;
            var n = S.ctx.currentTime;
            // Falling minor: A F D low, ending on a hollow fifth.
            var seq = [0, -4, -9, -14];
            for (var i = 0; i < seq.length; i++) {
                tone({ freq: st(seq[i]), type: 'triangle', dur: 0.7, vol: 0.15, bus: S.sfxBus, at: n + i * 0.3 });
            }
            var end = n + seq.length * 0.3;
            tone({ freq: st(-26), type: 'sine', dur: 2.0, vol: 0.16, bus: S.sfxBus, at: end });
            tone({ freq: st(-19), type: 'sine', dur: 2.0, vol: 0.08, bus: S.sfxBus, at: end });
        } catch (_) { /* ignore */ }
    }

    /* ---------------- state poll: derive everything from hooks ---------------- */
    function readCounters() {
        var out = { hp: -1, maxHp: -1, kills: -1, gold: -1, floor: -1, paused: false, dead: false };
        try {
            var g = gameRef();
            if (!g) return out;
            if (g.player) {
                if (isFinite(Number(g.player.hp))) out.hp = Number(g.player.hp);
                if (isFinite(Number(g.player.maxHp))) out.maxHp = Number(g.player.maxHp);
                out.dead = (g.player.isDead === true);
            }
            if (isFinite(Number(g.kills))) out.kills = Number(g.kills);
            if (isFinite(Number(g.gold))) out.gold = Number(g.gold);
            if (isFinite(Number(g.floorIndex))) out.floor = Number(g.floorIndex);
            out.paused = (g.isPaused === true);
        } catch (_) { /* ignore */ }
        return out;
    }
    function poll() {
        try {
            var mode = currentMode();
            S.lastMode = mode;
            var c = readCounters();
            var boss = bossInfo();
            var hp = hpFrac();

            // --- intensity model (smoothed, boss-dominant) ---
            var target = 0.15; // base explore hum
            try {
                if (boss.active) target = 0.9;
                else if (c.hp >= 0 && S.lastHp >= 0 && c.hp < S.lastHp - 0.5) target = Math.max(target, 0.75);
                else if (c.kills >= 0 && S.lastKills >= 0 && c.kills > S.lastKills) target = Math.max(target, 0.6);
                if (hp < 0.3) target = Math.max(target, 0.7);
                else if (hp < 0.55) target = Math.max(target, 0.45);
                if (c.floor >= 3) target = Math.max(target, 0.3);
            } catch (_) { /* ignore */ }
            S.intensity = clampNum(S.intensity + (target - S.intensity) * 0.25, 0, 1, 0.15);

            // --- event edges (only in game mode) ---
            if (mode === 'game' && audible()) {
                try {
                    // kill edge: single kill -> hit tick; multi-kill burst -> explosion
                    if (c.kills >= 0 && S.lastKills >= 0 && c.kills > S.lastKills) {
                        var dk = c.kills - S.lastKills;
                        if (dk >= 3) stingExplosion(false);
                        else stingHit(false);
                    }
                    // hp drop edge: sharp loss -> hard hit + explosion bed
                    if (c.hp >= 0 && S.lastHp >= 0 && c.hp < S.lastHp) {
                        var dhp = S.lastHp - c.hp;
                        var scale = (c.maxHp > 0) ? dhp / c.maxHp : 0;
                        if (scale >= 0.15) { stingHit(true); stingExplosion(false); }
                        else if (scale >= 0.02) stingHit(true);
                    }
                    // boss rising edge -> fanfare
                    if (boss.active && !S.bossWas) stingBossFanfare();
                    // boss fall edge -> kill-confirmed explosion
                    if (!boss.active && S.bossWas) stingExplosion(true);
                    // low-hp heartbeat (independent of other stings)
                    if (hp <= 0.3 && hp > 0 && !c.dead) stingHeartbeat();
                } catch (_) { /* ignore */ }
            }
            if (boss.active) S.bossWas = true; else S.bossWas = false;

            // --- run-end edge: gameOverScreen just appeared ---
            try {
                var overNow = (mode === 'over');
                if (overNow && !S.overWas) {
                    var title = '';
                    try { var gt = $('gameOverTitle'); if (gt && gt.textContent) title = String(gt.textContent); } catch (_) { title = ''; }
                    var won = /COMPLETED|VICTORY|EXTRACT|WIN/i.test(title);
                    if (!won) {
                        // fall back to player-alive heuristic when title is generic
                        try { if (c.dead === false && c.hp > 0) won = true; } catch (_) { /* keep */ }
                    }
                    if (won) { stingVictory(); } else { stingDefeat(); }
                }
                S.overWas = overNow;
            } catch (_) { /* ignore */ }

            // --- latch counters for next edges ---
            if (c.hp >= 0) S.lastHp = c.hp;
            if (c.kills >= 0) S.lastKills = c.kills;
            if (c.gold >= 0) S.lastGold = c.gold;
            if (c.floor >= 0) S.lastFloor = c.floor;
        } catch (_) { /* ignore */ }
    }

    /* ---------------- schedulers ---------------- */
    function startTimers() {
        try {
            if (S.pollTimer) { try { clearInterval(S.pollTimer); } catch (_) { /* ignore */ } }
            if (S.musicTimer) { try { clearInterval(S.musicTimer); } catch (_) { /* ignore */ } }
            S.pollTimer = setInterval(function () {
                try { poll(); } catch (_) { /* ignore */ }
            }, CFG.pollMs);
            S.musicTimer = setInterval(function () {
                try {
                    if (!audible()) return;
                    if (S.lastMode === 'game') gameStep();
                    else menuStep();
                } catch (_) { /* ignore */ }
            }, CFG.musicStepMs);
        } catch (_) { /* ignore */ }
    }

    /* ---------------- independent toggle + report line ---------------- */
    function loadPersisted() {
        try {
            var raw = null;
            try { raw = window.localStorage.getItem(CFG.storageKey); } catch (_) { raw = null; }
            if (raw === '0' || raw === 'off') S.enabled = false;
            else if (raw === '1' || raw === 'on') S.enabled = true;
        } catch (_) { /* ignore */ }
    }
    function persist() {
        try { window.localStorage.setItem(CFG.storageKey, S.enabled ? '1' : '0'); } catch (_) { /* ignore */ }
    }
    // Single-line status report: the DLC's "report line".
    function statusLine() {
        try {
            return '[' + NAME + ' v' + VERSION + '] ' +
                (S.enabled ? 'ON' : 'OFF') +
                ' mode=' + (S.lastMode || '?') +
                ' inten=' + S.intensity.toFixed(2) +
                ' boss=' + (S.bossWas ? 'yes' : 'no') +
                ' baseMuted=' + (baseMuted() ? 'yes' : 'no') +
                ' ctx=' + (S.ctx ? S.ctx.state : 'none');
        } catch (_) { return '[' + NAME + '] status unavailable'; }
    }
    function reportOnce() {
        try {
            if (S.reportLogged) return;
            S.reportLogged = true;
            try { if (window.console && console.info) console.info(statusLine()); } catch (_) { /* ignore */ }
        } catch (_) { /* ignore */ }
    }
    function setEnabled(on) {
        try {
            S.enabled = (on === true);
            persist();
            paintButton();
            if (S.enabled) {
                if (ensureCtx()) reportOnce();
                S.reportLogged = false;
                reportOnce();
            }
            return S.enabled;
        } catch (_) { return S.enabled; }
    }
    function paintButton() {
        try {
            var b = $('gg3dbAudioBtn');
            if (!b) return;
            b.textContent = S.enabled ? '\u266A DLC audio ON' : '\u266A DLC audio OFF';
            b.setAttribute('aria-pressed', S.enabled ? 'true' : 'false');
            b.style.opacity = S.enabled ? '0.9' : '0.45';
        } catch (_) { /* ignore */ }
    }
    function mountButton() {
        try {
            if ($('gg3dbAudioBtn')) { paintButton(); return; }
            if (!document.body) return;
            var b = document.createElement('button');
            b.id = 'gg3dbAudioBtn';
            b.type = 'button';
            b.title = 'Toggle adaptive DLC audio (key ' + CFG.toggleKey + ')';
            b.setAttribute('aria-pressed', 'true');
            try {
                b.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:99999;' +
                    'font-size:11px;padding:5px 9px;border-radius:8px;cursor:pointer;' +
                    'background:rgba(10,6,20,.82);color:#e8dcff;border:1px solid #6b4fd8;opacity:.9;';
            } catch (_) { /* ignore */ }
            b.addEventListener('click', function () {
                try { setEnabled(!S.enabled); } catch (_) { /* ignore */ }
            });
            document.body.appendChild(b);
            paintButton();
        } catch (_) { /* ignore */ }
    }
    function armToggleKey() {
        try {
            document.addEventListener('keydown', function (ev) {
                try {
                    if (!ev || ev.key !== CFG.toggleKey) return;
                    // Do not steal the key while typing in inputs.
                    var t = ev.target;
                    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
                    setEnabled(!S.enabled);
                } catch (_) { /* ignore */ }
            });
        } catch (_) { /* ignore */ }
    }

    /* ---------------- boot (read-only wrt base game) ---------------- */
    function boot() {
        if (S.booted) return;
        S.booted = true;
        try {
            loadPersisted();
            armGestureGate();
            armToggleKey();
            // No audio before first gesture (polling only until then).
            try { poll(); } catch (_) { /* ignore */ }
            startTimers();
            // Buttons need body; retry for a few seconds if boot ran early.
            try {
                mountButton();
                var tries = 0;
                var h = setInterval(function () {
                    try {
                        tries++;
                        if ($('gg3dbAudioBtn') || tries > 25) { clearInterval(h); return; }
                        mountButton();
                    } catch (_) { try { clearInterval(h); } catch (_) { /* ignore */ } }
                }, 400);
            } catch (_) { /* ignore */ }
            // Public API: namespace only, never touches base globals.
            try {
                window.GG3DBAudio = {
                    version: VERSION,
                    toggle: function () { return setEnabled(!S.enabled); },
                    enable: function () { return setEnabled(true); },
                    disable: function () { return setEnabled(false); },
                    isOn: function () { return S.enabled; },
                    status: statusLine,
                    sting: function (kind) {
                        try {
                            if (!ensureCtx()) return false;
                            if (kind === 'hit') stingHit(true);
                            else if (kind === 'explosion') stingExplosion(false);
                            else if (kind === 'boss') stingBossFanfare();
                            else if (kind === 'victory') stingVictory();
                            else if (kind === 'defeat') stingDefeat();
                            else return false;
                            return true;
                        } catch (_) { return false; }
                    }
                };
            } catch (_) { /* ignore */ }
        } catch (_) { /* silent bail: DLC never breaks the base game */ }
    }

    try {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', boot);
        } else {
            boot();
        }
    } catch (_) {
        try { boot(); } catch (_) { /* silent bail */ }
    }
})();
