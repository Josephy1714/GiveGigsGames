/* gg3da-content.js: DLC "Crypt & Chapel". Wraith foe, Chapel theme, daily mod, adaptive audio, 8 achievements. */
(function () {
'use strict';

var NS = 'GG3DA_DLC';
var LS_ACH = 'gg3da_dlc_ach_v1';
var LS_AUDIO = 'gg3da_dlc_audio_v1';
var LS_DAILY = 'gg3da_dlc_daily_v1';

/* utils */
function clamp(v, lo, hi) { try { v = Number(v); if (!isFinite(v)) return lo; return v < lo ? lo : (v > hi ? hi : v); } catch (e) { return lo; } }
function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
function isFn(f) { try { return typeof f === 'function'; } catch (e) { return false; } }
function hashStr(s) { try { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; } catch (e) { return 0; } }
function mulberry32(seed) {
    var a = 0;
    try {
        a = seed >>> 0;
        return function () {
            try {
                a |= 0; a = (a + 0x6D2B79F5) | 0;
                var t = Math.imul(a ^ (a >>> 15), 1 | a);
                t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
                return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
            } catch (e) { return 0.5; }
        };
    } catch (e) { return function () { return 0.5; }; }
}
function todayKey(d) {
    try {
        d = d || new Date();
        var m = d.getMonth() + 1; var day = d.getDate();
        return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
    } catch (e) { return '1970-01-01'; }
}
function loadJSON(key, fallback) {
    try {
        var raw = null;
        try { raw = window.localStorage.getItem(key); } catch (e) { raw = null; }
        if (!raw) return fallback;
        return JSON.parse(raw);
    } catch (e) { return fallback; }
}
function saveJSON(key, val) {
    try { try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} } catch (e) {}
}

/* state */
var DLC = {
    version: '1.0.0',
    pack: 'Crypt & Chapel',
    booted: false,
    hooked: false,
    daily: null,
    stats: null,
    ach: null
};

function freshStats() {
    try {
        return {
            kills: 0, wraithKills: 0, bossKills: 0, goldEarned: 0,
            maxLayer: 1, maxLevel: 1, dailyKills: 0,
            tookDamage: false, lastHp: -1, lastGold: -1, lastLayer: 1,
            prevEnemyCount: -1, prevAlive: null, prevBoss: false, runActive: false
        };
    } catch (e) { return {}; }
}

/* (a1) daily modifier */
var DAILY_MODS = [
    { id: 'blood_moon', name: 'Blood Moon', desc: '+25% foe damage, +25% XP. The crypt thirsts.',
      enemyDmg: 1.25, enemyHp: 1.0, enemySpeed: 1.0, xpMul: 1.25, goldBonus: 0 },
    { id: 'gold_rush', name: 'Gold Rush', desc: '+2 bonus gold per kill (DLC blessing). Foes +15% HP.',
      enemyDmg: 1.0, enemyHp: 1.15, enemySpeed: 1.0, xpMul: 1.0, goldBonus: 2 },
    { id: 'swift_foes', name: 'Swift Foes', desc: 'Foes +20% speed, +10% XP. Stay moving.',
      enemyDmg: 1.0, enemyHp: 1.0, enemySpeed: 1.2, xpMul: 1.1, goldBonus: 0 },
    { id: 'thin_veil', name: 'Thin Veil', desc: 'Foes +10% all stats, +30% XP. High risk, high reward.',
      enemyDmg: 1.1, enemyHp: 1.1, enemySpeed: 1.1, xpMul: 1.3, goldBonus: 0 },
    { id: 'quiet_crypt', name: 'Quiet Crypt', desc: 'Foes -15% damage. A calm day to delve deep.',
      enemyDmg: 0.85, enemyHp: 1.0, enemySpeed: 1.0, xpMul: 1.0, goldBonus: 0 }
];

function rollDaily() {
    try {
        var key = todayKey();
        var rng = mulberry32(hashStr('gg3da:' + key));
        var idx = Math.floor(rng() * DAILY_MODS.length) % DAILY_MODS.length;
        var base = DAILY_MODS[idx];
        var seen = loadJSON(LS_DAILY, {});
        if (!seen || seen.key !== key) { seen = { key: key, idx: idx }; saveJSON(LS_DAILY, seen); }
        else if (typeof seen.idx === 'number') { idx = ((seen.idx % DAILY_MODS.length) + DAILY_MODS.length) % DAILY_MODS.length; base = DAILY_MODS[idx]; }
        return { key: key, idx: idx, id: base.id, name: base.name, desc: base.desc,
            enemyDmg: base.enemyDmg, enemyHp: base.enemyHp, enemySpeed: base.enemySpeed,
            xpMul: base.xpMul, goldBonus: base.goldBonus };
    } catch (e) { return { key: '?', idx: 0, id: 'quiet_crypt', name: 'Quiet Crypt', desc: '', enemyDmg: 1, enemyHp: 1, enemySpeed: 1, xpMul: 1, goldBonus: 0 }; }
}

/* (a2) Crypt Wraith: registers into EnemyEntity tables (mage rig, hood crown). */
function registerWraith() {
    try {
        var EE = null;
        try { EE = window.GraveGainEnemyEntity; } catch (e) { EE = null; }
        if (!EE) return false;
        try {
            EE.STYLES = EE.STYLES || {};
            if (!EE.STYLES.wraith) {
                EE.STYLES.wraith = { body: 0x99f6e4, trim: 0x0f766e, eye: 0xccfbf1,
                    scale: 1.1, aura: 0x2dd4bf, blood: 0x5eead4, crown: 'hood', metalness: 0.1 };
            }
        } catch (e) {}
        try {
            EE.VARIANT_MATCH = EE.VARIANT_MATCH || [];
            var seen = false, i = 0;
            for (i = 0; i < EE.VARIANT_MATCH.length; i++) {
                try { if (EE.VARIANT_MATCH[i] && EE.VARIANT_MATCH[i][1] === 'wraith') { seen = true; break; } } catch (e) {}
            }
            if (!seen) EE.VARIANT_MATCH.unshift([/wraith|grave warden|pale husk/, 'wraith']);
        } catch (e) {}
        try {
            EE.BOSS_STATS = EE.BOSS_STATS || {};
            if (!EE.BOSS_STATS.wraith) {
                EE.BOSS_STATS.wraith = { name: 'GRAVE WARDEN WRAITH', hp: 700, dmg: 34,
                    speed: 100, scale: 1.6, type: 'mage', attackInterval: 1.5 };
            }
        } catch (e) {}
        try {
            EE.THEME_MOBS = EE.THEME_MOBS || {};
            var wraithMob = function (hp, dmg, speed, scale, elite) {
                try { return { name: 'Crypt Wraith', hp: hp, dmg: dmg, speed: speed, scale: scale, type: 'mage', elite: !!elite }; }
                catch (e) { return null; }
            };
            var put = function (theme, mob) {
                try {
                    if (!mob) return;
                    EE.THEME_MOBS[theme] = EE.THEME_MOBS[theme] || [];
                    var pool = EE.THEME_MOBS[theme], dup = false;
                    for (var k = 0; k < pool.length; k++) {
                        try { if (pool[k] && pool[k].name === mob.name) { dup = true; break; } } catch (e) {}
                    }
                    if (!dup) pool.push(mob);
                } catch (e) {}
            };
            put('stone_crypt', wraithMob(52, 20, 95, 1.0, false));
            put('citadel_darkness', wraithMob(70, 24, 105, 1.1, false));
            put('sunken_chapel', wraithMob(46, 18, 100, 1.0, false));
            put('elven_grove', wraithMob(60, 22, 100, 1.0, true));
        } catch (e) {}
        return true;
    } catch (e) { return false; }
}

/* (a3) Sunken Chapel theme: registers into DungeonGenerator.THEMES. */
function registerChapel() {
    try {
        var DG = null;
        try { DG = window.GraveGainDungeonGenerator; } catch (e) { DG = null; }
        if (!DG || !DG.THEMES) return false;
        try {
            if (!DG.THEMES.sunken_chapel) {
                DG.THEMES.sunken_chapel = {
                    roomBonus: 2,
                    roomWeights: { normal: 3, graveyard: 3, treasury: 2, lab: 1, sanctum: 1 },
                    hazards: [7, 2],
                    graveHazards: [7, 2],
                    corridorWidth: [1, 2],
                    atmosphere: { fogColor: 0x062a2e, fogDensity: 0.0036, ambientColor: 0x2dd4bf }
                };
            }
        } catch (e) {}
        try {
            var EE = null;
            try { EE = window.GraveGainEnemyEntity; } catch (e2) { EE = null; }
            if (EE) {
                EE.THEME_MOBS = EE.THEME_MOBS || {};
                try {
                    var pool = EE.THEME_MOBS.sunken_chapel || [];
                    if (pool.length < 3) {
                        var fb = null;
                        try { fb = EE.mobsForTheme ? EE.mobsForTheme('stone_crypt') : null; } catch (e2) { fb = null; }
                        if (fb && fb.length) {
                            var names = {};
                            var n = 0;
                            for (n = 0; n < pool.length; n++) { try { names[pool[n].name] = 1; } catch (e2) {} }
                            for (n = 0; n < fb.length; n++) {
                                try { if (fb[n] && !names[fb[n].name]) { pool.push(fb[n]); names[fb[n].name] = 1; } } catch (e2) {}
                            }
                        }
                        EE.THEME_MOBS.sunken_chapel = pool;
                    }
                } catch (e2) {}
            }
        } catch (e) {}
        return true;
    } catch (e) { return false; }
}

/* Apply the daily modifier to live enemies (idempotent tag per entity). */
function applyDailyToEnemies(game) {
    try {
        if (!game || !DLC.daily) return;
        var list = null;
        try { list = game.enemies; } catch (e) { return; }
        if (!list || !list.length) return;
        var d = DLC.daily;
        for (var i = 0; i < list.length; i++) {
            var en = null;
            try { en = list[i]; } catch (e) { continue; }
            if (!en) continue;
            try {
                if (en._dlcDay === d.key) continue;
                if (typeof en.dmg === 'number' && isFinite(en.dmg)) en.dmg = Math.max(1, Math.round(en.dmg * d.enemyDmg));
                if (typeof en.speed === 'number' && isFinite(en.speed)) en.speed = Math.max(20, Math.round(en.speed * d.enemySpeed));
                if (typeof en.maxHp === 'number' && isFinite(en.maxHp) && d.enemyHp !== 1) {
                    var ratio = 1;
                    try { ratio = en.maxHp > 0 ? (en.hp / en.maxHp) : 1; } catch (e2) { ratio = 1; }
                    en.maxHp = Math.max(1, Math.round(en.maxHp * d.enemyHp));
                    try { en.hp = Math.max(1, Math.round(en.maxHp * clamp(ratio, 0, 1))); } catch (e2) {}
                }
                en._dlcDay = d.key;
            } catch (e) {}
        }
    } catch (e) {}
}

/* (b) Adaptive zero-asset WebAudio: pad loop, intensity layers, stings, duck, toggle. */
var AU = {
    ctx: null, master: null, musicBus: null, duckGain: null,
    enabled: true, started: false, mode: 'menu', duckUntil: 0,
    padNodes: [], pulseTimer: 0, arpTimer: 0, arpStep: 0, chordStep: 0,
    btn: null
};
var CHORDS = [110.0, 87.31, 130.81, 98.0]; /* A2 F2 C3 G2: Am F C G */
var ARP = [220.0, 261.63, 329.63, 261.63, 293.66, 329.63, 392.0, 329.63];

function auLoadPref() { try { var v = loadJSON(LS_AUDIO, { enabled: true }); AU.enabled = !v || v.enabled !== false; } catch (e) { AU.enabled = true; } }
function auSavePref() { try { saveJSON(LS_AUDIO, { enabled: !!AU.enabled }); } catch (e) {} }

function auEnsure() {
    try {
        if (AU.ctx) { try { if (AU.ctx.state === 'suspended') AU.ctx.resume(); } catch (e) {} return true; }
        var AC = null;
        try { AC = window.AudioContext || window.webkitAudioContext; } catch (e) { AC = null; }
        if (!AC) return false;
        AU.ctx = new AC();
        AU.master = AU.ctx.createGain();
        AU.master.gain.value = 0.9;
        AU.duckGain = AU.ctx.createGain();
        AU.duckGain.gain.value = 1.0;
        AU.musicBus = AU.ctx.createGain();
        AU.musicBus.gain.value = 0.0;
        AU.musicBus.connect(AU.duckGain);
        AU.duckGain.connect(AU.master);
        AU.master.connect(AU.ctx.destination);
        try { AU.master.gain.setTargetAtTime(AU.enabled ? 0.9 : 0.0001, AU.ctx.currentTime, 0.1); } catch (e) {}
        return true;
    } catch (e) { return false; }
}

function auBlip(freq, dur, type, vol, when) {
    try {
        if (!AU.ctx || !AU.musicBus || !AU.enabled) return;
        var t = 0;
        try { t = (typeof when === 'number') ? when : AU.ctx.currentTime; } catch (e) { return; }
        var o = AU.ctx.createOscillator(), g = AU.ctx.createGain();
        o.type = type || 'sine';
        try { o.frequency.setValueAtTime(Math.max(20, freq), t); } catch (e) {}
        try {
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(vol || 0.12, t + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.3));
        } catch (e) {}
        try { o.connect(g); g.connect(AU.musicBus); } catch (e) { return; }
        try { o.start(t); o.stop(t + (dur || 0.3) + 0.05); } catch (e) {}
    } catch (e) {}
}


function auStartPad() {
    try {
        if (!AU.ctx || AU.started) return;
        AU.started = true;
        var t = AU.ctx.currentTime;
        var mk = function (detune, type) {
            try {
                var o = AU.ctx.createOscillator(), g = AU.ctx.createGain(), f = AU.ctx.createBiquadFilter();
                o.type = type; o.frequency.setValueAtTime(CHORDS[0], t);
                try { o.detune.setValueAtTime(detune, t); } catch (e) {}
                f.type = 'lowpass'; f.frequency.setValueAtTime(420, t);
                g.gain.setValueAtTime(0.0001, t);
                g.gain.linearRampToValueAtTime(0.05, t + 3.0);
                o.connect(f); f.connect(g); g.connect(AU.musicBus);
                o.start(t);
                AU.padNodes.push({ osc: o, gain: g, filter: f });
                return o;
            } catch (e) { return null; }
        };
        mk(-7, 'sawtooth'); mk(8, 'triangle');
        try { AU.musicBus.gain.setTargetAtTime(0.5, t, 2.0); } catch (e) {}
    } catch (e) {}
}

function auRetunePad() {
    try {
        if (!AU.ctx || !AU.started || !AU.padNodes.length) return;
        var root = CHORDS[AU.chordStep % CHORDS.length];
        var t = AU.ctx.currentTime;
        for (var i = 0; i < AU.padNodes.length; i++) {
            try { AU.padNodes[i].osc.frequency.setTargetAtTime(root, t, 1.5); } catch (e) {}
        }
        AU.chordStep++;
    } catch (e) {}
}


function auSenseMode(game) {
    try {
        var foes = 0, boss = false, hpFrac = 1;
        try { foes = (game && game.enemies && game.enemies.length) || 0; } catch (e) { foes = 0; }
        try { boss = !!(game && game.activeBoss); } catch (e) { boss = false; }
        try {
            if (game && game.player && typeof game.player.hp === 'number' && typeof game.player.maxHp === 'number' && game.player.maxHp > 0) {
                hpFrac = game.player.hp / game.player.maxHp;
            }
        } catch (e) {}
        var menuVisible = false;
        try { var m = $('mainMenuScreen'); menuVisible = !!(m && !m.classList.contains('hidden')); } catch (e) {}
        if (!game || !game.player || menuVisible) return 'menu';
        if (boss) return 'boss';
        if (hpFrac < 0.3 && foes > 0) return 'lowhp';
        if (foes >= 3) return 'combat';
        return 'explore';
    } catch (e) { return 'menu'; }
}

function auTick(game, nowMs) {
    try {
        if (!AU.ctx || !AU.started || !AU.enabled) return;
        var mode = auSenseMode(game);
        AU.mode = mode;
        
        try {
            var t = AU.ctx.currentTime;
            var target = (nowMs < AU.duckUntil) ? 0.18 : 0.5;
            AU.duckGain.gain.setTargetAtTime(target, t, 0.06);
        } catch (e) {}
        if (mode === 'menu' || mode === 'explore') {
            if (nowMs - AU.pulseTimer > 8000) { AU.pulseTimer = nowMs; auRetunePad(); }
            if (mode === 'explore' && nowMs - AU.arpTimer > 1400) {
                AU.arpTimer = nowMs;
                auBlip(ARP[AU.arpStep % ARP.length], 0.5, 'sine', 0.05);
                AU.arpStep++;
            }
        } else if (mode === 'combat') {
            if (nowMs - AU.pulseTimer > 500) {
                AU.pulseTimer = nowMs;
                auBlip(55, 0.22, 'triangle', 0.16); 
                if (AU.chordStep % 2 === 0) auRetunePad();
            }
            if (nowMs - AU.arpTimer > 700) {
                AU.arpTimer = nowMs;
                auBlip(ARP[(AU.arpStep * 2) % ARP.length] * 2, 0.25, 'square', 0.025);
                AU.arpStep++;
            }
        } else if (mode === 'boss') {
            if (nowMs - AU.pulseTimer > 420) {
                AU.pulseTimer = nowMs;
                auBlip(49, 0.3, 'sawtooth', 0.10);
                auBlip(98, 0.2, 'square', 0.03);
            }
            if (nowMs - AU.arpTimer > 9000) { AU.arpTimer = nowMs; auRetunePad(); }
        } else if (mode === 'lowhp') {
            if (nowMs - AU.pulseTimer > 900) { 
                AU.pulseTimer = nowMs;
                auBlip(60, 0.12, 'sine', 0.18);
                auBlip(60, 0.1, 'sine', 0.14, AU.ctx.currentTime + 0.22);
            }
        }
    } catch (e) {}
}


function auSting(kind) {
    try {
        if (!AU.ctx || !AU.started || !AU.enabled) return;
        var t = AU.ctx.currentTime;
        if (kind === 'levelup') {
            auBlip(523.25, 0.3, 'triangle', 0.10, t);
            auBlip(659.25, 0.3, 'triangle', 0.10, t + 0.09);
            auBlip(783.99, 0.5, 'triangle', 0.12, t + 0.18);
        } else if (kind === 'boss') {
            auBlip(65.41, 0.8, 'sawtooth', 0.14, t);
            auBlip(130.81, 0.6, 'square', 0.05, t + 0.05);
        } else if (kind === 'crit') {
            auBlip(1567.98, 0.2, 'sine', 0.05, t);
        } else if (kind === 'achieve') {
            auBlip(392.0, 0.25, 'triangle', 0.10, t);
            auBlip(523.25, 0.25, 'triangle', 0.10, t + 0.08);
            auBlip(659.25, 0.4, 'triangle', 0.12, t + 0.16);
            auBlip(783.99, 0.6, 'sine', 0.10, t + 0.24);
        }
    } catch (e) {}
}

function auSetEnabled(on) {
    try {
        AU.enabled = !!on;
        auSavePref();
        try {
            if (AU.ctx && AU.master) AU.master.gain.setTargetAtTime(AU.enabled ? 0.9 : 0.0001, AU.ctx.currentTime, 0.15);
        } catch (e) {}
        try { if (AU.btn) AU.btn.textContent = AU.enabled ? 'DLC ♪ ON' : 'DLC ♪ OFF'; } catch (e) {}
        return AU.enabled;
    } catch (e) { return AU.enabled; }
}

function auMountButton() {
    try {
        if (AU.btn || !document.body) return;
        var b = document.createElement('button');
        b.id = 'gg3daDlcAudioBtn';
        b.textContent = AU.enabled ? 'DLC ♪ ON' : 'DLC ♪ OFF';
        b.title = 'Toggle Crypt & Chapel music (M)';
        b.setAttribute('style', 'position:fixed;right:10px;bottom:10px;z-index:99999;' +
            'font:12px/1.4 system-ui,sans-serif;color:#e9d5ff;background:rgba(20,10,40,.85);' +
            'border:1px solid #8b5cf6;border-radius:8px;padding:6px 10px;cursor:pointer;opacity:.9;');
        b.addEventListener('click', function () { try { auEnsure(); auStartPad(); auSetEnabled(!AU.enabled); } catch (e) {} });
        document.body.appendChild(b);
        AU.btn = b;
    } catch (e) {}
}


function auArmGesture() {
    try {
        var kick = function () {
            try { if (auEnsure()) auStartPad(); } catch (e) {}
        };
        var opts = { once: true, capture: true };
        try {
            document.addEventListener('pointerdown', kick, opts);
            document.addEventListener('keydown', kick, opts);
        } catch (e) {
            try { document.addEventListener('pointerdown', kick); } catch (e2) {}
        }
        try {
            document.addEventListener('keydown', function (ev) {
                try {
                    if (!ev || (ev.key !== 'm' && ev.key !== 'M')) return;
                    var tag = '';
                    try { tag = (ev.target && ev.target.tagName) || ''; } catch (e2) {}
                    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
                    auEnsure(); auStartPad(); auSetEnabled(!AU.enabled);
                } catch (e2) {}
            });
        } catch (e) {}
    } catch (e) {}
}

/* (c) Achievements */
var ACH_DEFS = [
    { id: 'first_blood', name: 'First Blood', desc: 'Slay your first foe of the run.' },
    { id: 'wraithbane', name: 'Wraithbane', desc: 'Destroy 3 Crypt Wraiths (DLC foe).' },
    { id: 'delver', name: 'Layer Delver', desc: 'Descend to Layer 3.' },
    { id: 'boss_slayer', name: 'Boss Slayer', desc: 'Defeat a boss.' },
    { id: 'gold_hoarder', name: 'Gold Hoarder', desc: 'Earn 500 gold in a single run.' },
    { id: 'flawless', name: 'Untouched Descent', desc: 'Descend a layer without taking damage.' },
    { id: 'paragon', name: 'Paragon', desc: 'Reach level 5.' },
    { id: 'daily_devotee', name: 'Daily Devotee', desc: "Slay 10 foes under today's modifier." }
];

function achLoad() {
    try {
        var v = loadJSON(LS_ACH, {});
        if (!v || typeof v !== 'object') v = {};
        DLC.ach = v;
    } catch (e) { DLC.ach = {}; }
}
function achUnlock(id) {
    try {
        if (!DLC.ach) achLoad();
        if (DLC.ach[id]) return false;
        DLC.ach[id] = { t: Date.now() };
        saveJSON(LS_ACH, DLC.ach);
        var def = null, i = 0;
        for (i = 0; i < ACH_DEFS.length; i++) { try { if (ACH_DEFS[i].id === id) { def = ACH_DEFS[i]; break; } } catch (e) {} }
        var label = def ? ('Achievement: ' + def.name) : ('Achievement: ' + id);
        try {
            var g = null;
            try { g = window.GraveGainGame; } catch (e) {}
            if (g && g.combatText && isFn(g.combatText.showBanner)) g.combatText.showBanner('🏆 ' + label);
        } catch (e) {}
        achToast(label, def ? def.desc : '');
        try { auSting('achieve'); } catch (e) {}
        return true;
    } catch (e) { return false; }
}
function achToast(title, sub) {
    try {
        if (!document.body) return;
        var d = document.createElement('div');
        d.setAttribute('style', 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:99999;' +
            'font:13px/1.5 system-ui,sans-serif;color:#fff;background:rgba(30,12,60,.92);' +
            'border:1px solid #c084fc;border-radius:10px;padding:8px 16px;text-align:center;' +
            'box-shadow:0 4px 24px rgba(139,92,246,.5);pointer-events:none;');
        var t = document.createElement('div');
        t.textContent = '🏆 ' + title;
        t.setAttribute('style', 'font-weight:700;');
        d.appendChild(t);
        if (sub) { var s = document.createElement('div'); s.textContent = sub; s.setAttribute('style', 'opacity:.8;font-size:12px;'); d.appendChild(s); }
        document.body.appendChild(d);
        setTimeout(function () { try { if (d.parentNode) d.parentNode.removeChild(d); } catch (e) {} }, 4200);
    } catch (e) {}
}

/* Player is replaced every initRun (game-runtime.js:418), so the XP wrapper
 * must follow the instance, not the game object. */
function wrapPlayerXp(game) {
    try {
        if (!game || !game.player || !isFn(game.player.addXp)) return false;
        if (game.player._dlcXpWrapped) return true;
        var origXp = game.player.addXp.bind(game.player);
        game.player._dlcXpWrapped = true;
        game.player.addXp = function (x) {
            try {
                if (DLC.daily && DLC.daily.xpMul && DLC.daily.xpMul !== 1 && typeof x === 'number' && isFinite(x) && x > 0) {
                    x = Math.max(1, Math.round(x * DLC.daily.xpMul));
                }
            } catch (e) {}
            try { return origXp(x); } catch (e) { return null; }
        };
        return true;
    } catch (e) { return false; }
}

/* hooks (wrap, never replace) */
function hookGame(game) {
    try {
        if (!game || game._dlcHooked) return true;

        try {
            if (game.audio && isFn(game.audio.playSfx) && !game.audio._dlcWrapped) {
                var origSfx = game.audio.playSfx.bind(game.audio);
                game.audio._dlcWrapped = true;
                game.audio.playSfx = function (type, pitch) {
                    var r = null;
                    try { r = origSfx(type, pitch); } catch (e) {}
                    try {
                        try { AU.duckUntil = Date.now() + 280; } catch (e2) {}
                        if (type === 'levelup') auSting('levelup');
                        else if (type === 'boss_roar') auSting('boss');
                        else if (type === 'crit') auSting('crit');
                    } catch (e2) {}
                    return r;
                };
            }
        } catch (e) {}
        
        try { wrapPlayerXp(game); } catch (e) {}
        try { game._dlcHooked = true; } catch (e) {}
        return true;
    } catch (e) { return false; }
}

/* stat tracking + achievement checks */
function trackStats(game) {
    try {
        if (!game) return;
        var S = DLC.stats;
        var inRun = false;
        try { inRun = !!(game.player && typeof game.player.hp === 'number' && game.player.hp > 0); } catch (e) {}
        if (!inRun) { try { S.runActive = false; S.prevAlive = null; S.prevBoss = false; } catch (e) {} return; }
        if (!S.runActive) {
            try {
                S.runActive = true; S.kills = 0; S.wraithKills = 0; S.bossKills = 0;
                S.goldEarned = 0; S.dailyKills = 0; S.tookDamage = false;
                S.lastHp = game.player.hp; S.lastGold = game.gold || 0;
                S.lastLayer = game.floorIndex || 1; S.prevAlive = null; S.prevBoss = !!game.activeBoss;
            } catch (e) {}
        }
        /* kills: diff by object reference (removals = kills). Refs are stable
         * across movement; x/y/hp keys would false-fire every tick. */
        try {
            var list = game.enemies || [], i = 0, foe = null;
            if (S.prevAlive) {
                for (i = 0; i < S.prevAlive.length; i++) {
                    try {
                        foe = S.prevAlive[i];
                        if (!foe) continue;
                        var gone = true, j = 0;
                        for (j = 0; j < list.length; j++) { try { if (list[j] === foe) { gone = false; break; } } catch (e2) {} }
                        if (gone) {
                            S.kills++;
                            try {
                                if (foe && (foe.variantKey === 'wraith' || /wraith/i.test(foe.name || ''))) S.wraithKills++;
                            } catch (e2) {}
                            try {
                                if (DLC.daily && typeof DLC.daily.goldBonus === 'number' && DLC.daily.goldBonus > 0 && typeof game.gold === 'number') {
                                    game.gold += DLC.daily.goldBonus;
                                }
                            } catch (e2) {}
                        }
                    } catch (e2) {}
                }
            }
            var snap = [];
            for (i = 0; i < list.length; i++) { try { if (list[i]) snap.push(list[i]); } catch (e2) {} }
            S.prevAlive = snap;
            S.prevEnemyCount = snap.length;
        } catch (e) {}
        
        try {
            var hasBoss = !!game.activeBoss;
            if (S.prevBoss && !hasBoss) S.bossKills++;
            S.prevBoss = hasBoss;
        } catch (e) {}
        
        try {
            if (typeof game.gold === 'number') {
                if (S.lastGold >= 0 && game.gold > S.lastGold) S.goldEarned += (game.gold - S.lastGold);
                S.lastGold = game.gold;
            }
        } catch (e) {}
        
        try {
            if (typeof game.player.hp === 'number') {
                if (S.lastHp >= 0 && game.player.hp < S.lastHp - 1) S.tookDamage = true;
                S.lastHp = game.player.hp;
            }
            var layer = game.floorIndex || 1;
            if (layer > S.maxLayer) S.maxLayer = layer;
            if (layer !== S.lastLayer) {
                if (layer > S.lastLayer && !S.tookDamage && S.runActive) { try { achUnlock('flawless'); } catch (e2) {} }
                S.tookDamage = false;
                S.lastLayer = layer;
            }
            if (typeof game.player.level === 'number' && game.player.level > S.maxLevel) S.maxLevel = game.player.level;
        } catch (e) {}
        try { if (DLC.daily) S.dailyKills = S.kills; } catch (e) {}
        /* checks. */
        try {
            if (S.kills >= 1) achUnlock('first_blood');
            if (S.wraithKills >= 3) achUnlock('wraithbane');
            if (S.maxLayer >= 3) achUnlock('delver');
            if (S.bossKills >= 1) achUnlock('boss_slayer');
            if (S.goldEarned >= 500) achUnlock('gold_hoarder');
            if (S.maxLevel >= 5) achUnlock('paragon');
            if (S.dailyKills >= 10) achUnlock('daily_devotee');
        } catch (e) {}
    } catch (e) {}
}

/* boot */
function tick() {
    try {
        var game = null;
        try { game = window.GraveGainGame; } catch (e) { game = null; }
        var nowMs = Date.now();
        try { if (game && !game._dlcHooked) hookGame(game); } catch (e) {}
        try { if (game && game._dlcHooked) wrapPlayerXp(game); } catch (e) {}
        try { if (game && game._dlcHooked) { applyDailyToEnemies(game); trackStats(game); } } catch (e) {}
        try { auTick(game, nowMs); } catch (e) {}
    } catch (e) {}
}

function boot() {
    try {
        if (DLC.booted) return;
        DLC.booted = true;
        DLC.stats = freshStats();
        try { DLC.daily = rollDaily(); } catch (e) { DLC.daily = null; }
        try { achLoad(); } catch (e) {}
        try { auLoadPref(); } catch (e) {}
        try { registerWraith(); } catch (e) {}
        try { registerChapel(); } catch (e) {}
        try { auArmGesture(); } catch (e) {}
        try { auMountButton(); } catch (e) {}
        
        try {
            var tries = 0;
            var late = setInterval(function () {
                try {
                    tries++;
                    try { registerWraith(); } catch (e) {}
                    try { registerChapel(); } catch (e) {}
                    if (tries >= 10) { try { clearInterval(late); } catch (e) {} }
                } catch (e) { try { clearInterval(late); } catch (e2) {} }
            }, 1500);
        } catch (e) {}
        try { setInterval(tick, 500); } catch (e) {}
        try {
            window[NS] = {
                version: DLC.version, pack: DLC.pack,
                daily: function () { try { return DLC.daily; } catch (e) { return null; } },
                stats: function () { try { return DLC.stats; } catch (e) { return null; } },
                achievements: function () { try { return ACH_DEFS.slice(); } catch (e) { return []; } },
                unlocked: function () { try { return DLC.ach || {}; } catch (e) { return {}; } },
                audioMode: function () { try { return AU.mode; } catch (e) { return 'menu'; } },
                audioEnabled: function () { try { return !!AU.enabled; } catch (e) { return false; } },
                toggleAudio: function () { try { auEnsure(); auStartPad(); return auSetEnabled(!AU.enabled); } catch (e) { return false; } },
                unlock: function (id) { try { return achUnlock(id); } catch (e) { return false; } }
            };
        } catch (e) {}
    } catch (e) {}
}

try { boot(); } catch (e) {}

})();





