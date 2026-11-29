/* GraveGain3D AAA - 80 audio director.
   Adaptive music intensity: the ambient bed swells in combat and settles
   while exploring. Voice lines are rationed to moments that earn them -
   godlike streaks and warden slays - so TTS never talks over the game.
   MUSIC DECISION (2026-11-29): the SoundEngine procedural ambient bed is the
   soundtrack - no song assets ship, so no fourweird-music song is started;
   volumes/mute are still forwarded to FourWeirdMusic when present. Dead
   TTS API-key settings rows (index.html) still need removal - out of scope
   for this module (see package notes). */
(function () {
    'use strict';

    const AAA = window.GraveGainAAA;
    if (!AAA) return;

    const COMBAT_VOLUME = 0.5;
    const EXPLORE_VOLUME = 0.22;
    const LERP = 0.06;
    const AWARE_RADIUS = 350;

    // v3.0.0 campaign: per-mission dungeonTheme base beds. Only the
    // SoundEngine musicVolume scalar is driven - no new audio assets.
    // citadel_darkness runs hot (dread bed); elven_grove stays ambient.
    const THEME_BASE = {
        elven_grove: 0.16,
        stone_crypt: 0.20,
        metallic_ship: 0.22,
        dwarven_vault: 0.24,
        toxic_catacombs: 0.26,
        orc_wastes: 0.30,
        citadel_darkness: 0.32
    };
    const BOSS_FLOOR = 0.55;
    const CITADEL_BOSS_FLOOR = 0.65;

    function themeOf(game) {
        try {
            const m = game && game.currentMission;
            if (m && typeof m.dungeonTheme === 'string') return m.dungeonTheme;
        } catch (_) { /* ignore */ }
        return null;
    }

    function sting(game, type, pitch) {
        try {
            const audio = game && game.audio;
            if (audio && typeof audio.playSfx === 'function') audio.playSfx(type, pitch || 1.0);
        } catch (_) { /* garnish, never fatal */ }
    }

    // Trusted-audio wiring: persisted mix (SaveSystem settings key, merged
    // never clobbered) + M-key mute toggle + Save Configs dual-write.
    function readStoredMix() {
        const out = {};
        try {
            const sys = window.GraveGainSaveSystem;
            let flat = null;
            if (sys && typeof sys.loadSettings === 'function') flat = sys.loadSettings();
            if (!flat) {
                try { flat = JSON.parse(localStorage.getItem('GraveGain3D_Settings_V1') || 'null'); }
                catch (_) { flat = null; }
            }
            if (flat && typeof flat === 'object') {
                if (typeof flat.muted === 'boolean') out.muted = flat.muted;
                if (typeof flat.masterVolume === 'number') out.master = flat.masterVolume;
                if (typeof flat.musicVolume === 'number') out.music = flat.musicVolume;
                if (typeof flat.sfxVolume === 'number') out.sfx = flat.sfxVolume;
            }
            if (sys && typeof sys.load === 'function') {
                const save = sys.load();
                const nested = save && save.settings;
                if (nested && typeof nested === 'object') {
                    if (out.master === undefined && typeof nested.masterVolume === 'number') out.master = nested.masterVolume;
                    if (out.music === undefined && typeof nested.musicVolume === 'number') out.music = nested.musicVolume;
                    if (out.sfx === undefined && typeof nested.sfxVolume === 'number') out.sfx = nested.sfxVolume;
                }
            }
        } catch (_) { /* defaults stand */ }
        return out;
    }

    function persistMix(game) {
        try {
            const a = game && game.audio;
            if (!a) return;
            const sys = window.GraveGainSaveSystem;
            let prev = {};
            if (sys && typeof sys.loadSettings === 'function') prev = sys.loadSettings() || {};
            else {
                try { prev = JSON.parse(localStorage.getItem('GraveGain3D_Settings_V1') || '{}') || {}; }
                catch (_) { prev = {}; }
            }
            prev.muted = !!a.muted;
            if (typeof a.masterVolume === 'number') prev.masterVolume = a.masterVolume;
            if (typeof a.musicVolume === 'number') prev.musicVolume = a.musicVolume;
            if (typeof a.sfxVolume === 'number') prev.sfxVolume = a.sfxVolume;
            if (sys && typeof sys.saveSettings === 'function') sys.saveSettings(prev);
            else {
                try { localStorage.setItem('GraveGain3D_Settings_V1', JSON.stringify(prev)); } catch (_) {}
            }
        } catch (_) { /* persistence never breaks the game */ }
    }

    function applyStoredMix(game) {
        try {
            const a = game && game.audio;
            if (!a) return;
            const mix = readStoredMix();
            if (typeof a.setVolumes === 'function') a.setVolumes(mix);
            else {
                if (typeof mix.master === 'number') a.masterVolume = mix.master;
                if (typeof mix.music === 'number') a.musicVolume = mix.music;
                if (typeof mix.sfx === 'number') a.sfxVolume = mix.sfx;
            }
            if (typeof mix.muted === 'boolean' && typeof a.setMuted === 'function') a.setMuted(mix.muted);
            else if (typeof mix.muted === 'boolean') a.muted = mix.muted;
            // Reflect the restored mix on the settings sliders.
            try {
                const slider = document.getElementById('settingsMasterVol');
                if (slider && typeof a.masterVolume === 'number') slider.value = Math.round(a.masterVolume * 100);
                const musicSlider = document.getElementById('settingsMusicVol');
                if (musicSlider && typeof a.musicVolume === 'number') musicSlider.value = Math.round(a.musicVolume * 100);
                const sfxSlider = document.getElementById('settingsSfxVol');
                if (sfxSlider && typeof a.sfxVolume === 'number') sfxSlider.value = Math.round(a.sfxVolume * 100);
            } catch (_) {}
        } catch (_) { /* defaults stand */ }
    }

    function forwardMusicLevel(audio) {
        try {
            const fw = window.FourWeirdMusic || window.FourweirdMusic;
            if (fw && typeof fw.setVolumes === 'function') fw.setVolumes({ music: audio.musicVolume });
        } catch (_) { /* garnish, never fatal */ }
    }

    AAA.ready((game) => {
        let acc = 0;
        let stepAcc = 0;
        const STEP_DIST = 60; // world units per footstep at run speed

        applyStoredMix(game);

        // Working mute toggle: K mutes/unmutes (M is already dodge),
        // persisted to Save Configs.
        document.addEventListener('keydown', (e) => {
            try {
                if (!e || e.code !== 'KeyK') return;
                const t = e.target;
                if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
                const a = game.audio;
                if (!a) return;
                if (typeof a.toggleMute === 'function') a.toggleMute();
                else if (typeof a.setMuted === 'function') a.setMuted(!a.muted);
                else a.muted = !a.muted;
                persistMix(game);
            } catch (_) { /* garnish, never fatal */ }
        });

        // Save Configs dual-write (capture phase, never touches the game's
        // own handler): master slider + current mix persist together.
        try {
            const saveBtn = document.getElementById('btnSaveSettings');
            if (saveBtn) {
                saveBtn.addEventListener('click', () => {
                    try {
                        const a = game.audio;
                        if (a) {
                            const slider = document.getElementById('settingsMasterVol');
                            if (slider) {
                                const v = Number(slider.value) / 100;
                                if (isFinite(v) && typeof a.setVolumes === 'function') a.setVolumes({ master: v });
                                else if (isFinite(v)) a.masterVolume = Math.min(1, Math.max(0, v));
                            }
                            if (typeof a.setVolumes === 'function') {
                                const mix = {};
                                const musicSlider = document.getElementById('settingsMusicVol');
                                const sfxSlider = document.getElementById('settingsSfxVol');
                                if (musicSlider) { const m = Number(musicSlider.value) / 100; if (isFinite(m)) mix.music = m; }
                                if (sfxSlider) { const s = Number(sfxSlider.value) / 100; if (isFinite(s)) mix.sfx = s; }
                                a.setVolumes(mix);
                            }
                            persistMix(game);
                        }
                    } catch (_) { /* ignore */ }
                }, true);
            }
        } catch (_) { /* UI wiring is best-effort */ }

        // One shared UI click cue, reused by every menu/HUD control.
        // Delegated once: no per-button wiring, works for dynamic buttons.
        document.addEventListener('click', (e) => {
            try {
                const t = e.target && e.target.closest
                    ? e.target.closest('button, a, select, input[type="checkbox"], [role="button"]')
                    : null;
                if (!t) return;
                AAA.sfx(game, 'ui_click');
            } catch (_) { /* garnish, never fatal */ }
        }, true);

        AAA.onTick((dt, game) => {
            // Footstep cues from locomotion (per-frame, not gated on the
            // 0.5s music tick): stride distance accumulates while grounded
            // and moving; each stride emits the footstep synth so the
            // existing cue is actually heard in-game.
            try {
                const p = game.player;
                if (p && !p.isDead && !game.isPaused && p.grounded !== false) {
                    const sp = Math.hypot(p.vx || 0, p.vy || 0);
                    if (sp > 2) {
                        stepAcc += sp * dt;
                        if (stepAcc >= STEP_DIST) {
                            stepAcc = 0;
                            sting(game, 'footstep', 0.9 + Math.random() * 0.2);
                        }
                    } else {
                        stepAcc = 0;
                    }
                } else {
                    stepAcc = 0;
                }
            } catch (_) { stepAcc = 0; }

            acc += dt;
            if (acc < 0.5) return;
            acc = 0;

            const audio = game.audio;
            if (!audio || typeof audio.musicVolume !== 'number') return;
            if (game.isPaused || !game.player || game.player.isDead) return;

            let danger = 0;
            try {
                const p = game.player;
                for (const e of game.enemies || []) {
                    if (e.hp !== undefined && e.hp <= 0) continue;
                    if (Math.hypot((e.x || 0) - p.x, (e.y || 0) - p.y) < AWARE_RADIUS) danger += 1;
                }
                if (game.activeBoss) danger += 2;
            } catch (_) { danger = 0; }

            let target = danger > 0 ? COMBAT_VOLUME : EXPLORE_VOLUME;
            // Campaign theme bed: explore volume follows the dungeon theme.
            try {
                const theme = themeOf(game);
                if (theme && THEME_BASE[theme] !== undefined) {
                    const bed = THEME_BASE[theme];
                    if (danger > 0) {
                        // Combat swells from the theme bed toward the combat peak.
                        target = Math.max(target, Math.min(COMBAT_VOLUME, bed + 0.18));
                    } else {
                        target = bed;
                    }
                    // Boss presence overrides: citadel_darkness + boss = intense.
                    if (game.activeBoss) {
                        target = theme === 'citadel_darkness'
                            ? Math.max(target, CITADEL_BOSS_FLOOR)
                            : Math.max(target, BOSS_FLOOR);
                    }
                    // elven_grove stays ambient even in combat: cap the swell.
                    if (theme === 'elven_grove' && !game.activeBoss) {
                        target = Math.min(target, 0.34);
                    }
                } else if (game.activeBoss) {
                    target = Math.max(target, BOSS_FLOOR);
                }
            } catch (_) { /* keep the danger-based target */ }
            if (game.player.maxHp > 0 && game.player.hp / game.player.maxHp < 0.32) {
                target = Math.min(0.65, target + 0.12); // low HP: the mix leans in
            }
            audio.musicVolume += (target - audio.musicVolume) * LERP;
            forwardMusicLevel(audio);
        });

        AAA.on('streak', ({ n, main }) => {
            if (n === 5) AAA.say(game, 'Rampage!');
            else if (n >= 8 && main) AAA.say(game, 'Godlike!');
        });

        AAA.on('bossDown', () => AAA.say(game, 'Warden destroyed. Well done.'));
        AAA.on('bossDown', () => { sting(game, 'boss_roar'); sting(game, 'explode'); });

        AAA.on('missionStart', () => { sting(game, 'spell', 0.9); });
        AAA.on('missionComplete', () => { sting(game, 'levelup'); });
    });
})();
