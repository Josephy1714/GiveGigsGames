(function () {
    'use strict';
    var DLC_VERSION = '1.0.0';
    var STORE_KEY = 'gg3db.dlc.tithe.v1';
    var POLL_MS = 1000;
    function isFn(v) { return typeof v === 'function'; }
    function isObj(v) { return v !== null && typeof v === 'object'; }
    function isNum(v) { return typeof v === 'number' && isFinite(v); }
    function $(id) {
        try { return document.getElementById(id); } catch (e) { return null; }
    }
    function clone(o) {
        var c = {};
        try { for (var k in o) { if (Object.prototype.hasOwnProperty.call(o, k)) c[k] = o[k]; } } catch (e) { }
        return c;
    }
    function pick(arr, rnd) {
        try {
            if (!arr || !arr.length) return null;
            var i = Math.floor((rnd || Math.random)() * arr.length) % arr.length;
            return arr[i];
        } catch (e) { return null; }
    }
    function hashStr(s) {
        var h = 2166136261 >>> 0;
        var str = String(s === undefined || s === null ? '' : s);
        for (var i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }
    function mulberry(seed) {
        var a = seed >>> 0;
        return function () {
            a |= 0; a = (a + 0x6D2B79F5) | 0;
            var t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    function todayKey(d) {
        try {
            d = d || new Date();
            return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
        } catch (e) { return '1970-01-01'; }
    }
    function loadStore() {
        var store = { kills: {}, ach: {}, runs: {} };
        try {
            var raw = null;
            try { raw = window.localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
            if (raw) {
                var parsed = JSON.parse(raw);
                if (isObj(parsed)) {
                    if (isObj(parsed.kills)) store.kills = parsed.kills;
                    if (isObj(parsed.ach)) store.ach = parsed.ach;
                    if (isObj(parsed.runs)) store.runs = parsed.runs;
                }
            }
        } catch (e) {  }
        return store;
    }
    function saveStore(store) {
        try {
            try { window.localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {  }
        } catch (e) {  }
    }
    function notifyMinor(text) {
        try {
            var el = $('hudNotification');
            if (el && 'textContent' in el) {
                el.textContent = String(text);
                try { el.classList.remove('hidden'); } catch (e) {  }
                try {
                    window.setTimeout(function () {
                        try { el.classList.add('hidden'); } catch (e2) {  }
                    }, 5200);
                } catch (e) {  }
                return true;
            }
        } catch (e) {  }
        return false;
    }
    function notifyMajor(main, sub) {
        var done = false;
        try {
            var AAA = null;
            try { AAA = window.GraveGainAAA; } catch (e) { AAA = null; }
            if (AAA && isFn(AAA.announce)) {
                try { AAA.announce(String(main), String(sub || '')); done = true; } catch (e) {  }
            }
        } catch (e) {  }
        try { if (!done) done = banner(String(main)); } catch (e) {  }
        try { notifyMinor(String(main) + (sub ? ' — ' + sub : '')); } catch (e) {  }
        return done;
    }
    function banner(text) {
        try {
            var game = gameInstance();
            if (game && game.combatText && isFn(game.combatText.showBanner)) {
                try { game.combatText.showBanner(String(text)); return true; } catch (e) { return false; }
            }
        } catch (e) {  }
        return false;
    }
    function floatText(x, y, text, kind) {
        try {
            var game = gameInstance();
            if (game && game.combatText && isFn(game.combatText.spawnText)) {
                try { game.combatText.spawnText(x, 24, y, String(text), kind || 'loot'); return true; }
                catch (e) { return false; }
            }
        } catch (e) {  }
        return false;
    }
    function gameInstance() {
        try { return window.GraveGainGame || null; } catch (e) { return null; }
    }
    function enemyClass() {
        try { return window.GraveGainEnemyEntity || null; } catch (e) { return null; }
    }
    var DAILIES = [
        { id: 'greed_tide', name: 'Greed Tide', desc: 'Gold x2, but the dead hunger: enemy HP +25%.',
          goldMul: 2.0, xpMul: 1.0, hpMul: 1.25, dmgMul: 1.0, heraldWeight: 2, trickleSecs: 75, minibossKills: 30 },
        { id: 'blood_moon', name: 'Blood Moon', desc: 'Enemies hit +30% harder; XP +50% for the bold.',
          goldMul: 1.0, xpMul: 1.5, hpMul: 1.0, dmgMul: 1.3, heraldWeight: 2, trickleSecs: 70, minibossKills: 40 },
        { id: 'thin_veil', name: 'Thin Veil', desc: 'The veil thins: restless dead trickle in faster.',
          goldMul: 1.0, xpMul: 1.25, hpMul: 1.0, dmgMul: 1.0, heraldWeight: 3, trickleSecs: 40, minibossKills: 35 },
        { id: 'iron_rite', name: 'Iron Rite', desc: 'Iron-clad dead: enemy HP +40%. Kills pay +25% XP.',
          goldMul: 1.0, xpMul: 1.25, hpMul: 1.4, dmgMul: 1.1, heraldWeight: 1, trickleSecs: 80, minibossKills: 45 },
        { id: 'quiet_graves', name: 'Quiet Graves', desc: 'Weak dead (-20% HP) but thin pickings: gold -25%. Heralds stir.',
          goldMul: 0.75, xpMul: 1.0, hpMul: 0.8, dmgMul: 0.9, heraldWeight: 3, trickleSecs: 60, minibossKills: 30 }
    ];
    function dailyFor(key) {
        try {
            var seed = hashStr('gg3db-tithe|' + String(key));
            var rnd = mulberry(seed);
            var idx = Math.floor(rnd() * DAILIES.length) % DAILIES.length;
            var base = DAILIES[idx] || DAILIES[0];
            var out = clone(base);
            out.key = String(key);
            out.seed = seed;
            return out;
        } catch (e) {
            return { id: 'greed_tide', name: 'Greed Tide', desc: '', goldMul: 1, xpMul: 1,
                hpMul: 1, dmgMul: 1, heraldWeight: 1, trickleSecs: 75, minibossKills: 40,
                key: String(key), seed: 0 };
        }
    }
    var DAILY = dailyFor(todayKey());
    var ACH_DEFS = [
        { id: 'herald_slayer', name: 'Horn-Cutter', desc: 'Slay a Grave Herald.',
          hint: 'Heralds shield their allies — burn them first.' },
        { id: 'herald_host', name: 'Silencer of the Choir', desc: 'Slay 25 Grave Heralds (all time).',
          goal: 25, countKey: 'heralds' },
        { id: 'tithe_denied', name: 'Tithe Denied', desc: 'Defeat the Tithe Collector mini-boss.',
          hint: 'It answers 30+ kills past Layer 1.' },
        { id: 'tithe_twice', name: 'Debt Collector', desc: 'Defeat the Tithe Collector on 2 different days.',
          goal: 2, countKey: 'titheDays' },
        { id: 'daily_devotee', name: 'Daily Devotee', desc: 'Reach Layer 3 while a daily rite is active.' },
        { id: 'streak_keeper', name: 'Untouched', desc: 'Slay 15 foes without taking damage during a daily.',
          goal: 15, countKey: 'streakBest' },
        { id: 'gold_tithe', name: 'Golden Tithe', desc: 'Earn 300 bonus gold from Tithe content in one run.',
          goal: 300, countKey: 'titheGoldRun' },
        { id: 'full_tithe', name: 'Hollow Saint', desc: 'Earn any 4 other Tithe achievements.',
          goal: 4, countKey: 'othersUnlocked' }
    ];
    var store = loadStore();
    function achUnlocked(id) {
        try { return !!(store.ach && store.ach[id]); } catch (e) { return false; }
    }
    function achCount() {
        var n = 0;
        try {
            for (var i = 0; i < ACH_DEFS.length; i++) {
                if (store.ach && store.ach[ACH_DEFS[i].id]) n++;
            }
        } catch (e) {  }
        return n;
    }
    function unlockAch(id) {
        try {
            var def = null;
            for (var i = 0; i < ACH_DEFS.length; i++) {
                if (ACH_DEFS[i].id === id) { def = ACH_DEFS[i]; break; }
            }
            if (!def) return false;
            if (store.ach && store.ach[id]) return false;
            store.ach[id] = { day: todayKey(), v: DLC_VERSION };
            saveStore(store);
            try { notifyMajor('ACHIEVEMENT — ' + def.name, def.desc); } catch (e) {  }
            try {
                if (id !== 'full_tithe' && achCount() >= 4) unlockAch('full_tithe');
            } catch (e) {  }
            return true;
        } catch (e) { return false; }
    }
    function bumpKillCounter(key, amount) {
        try {
            var cur = Number((store.kills && store.kills[key]) || 0);
            cur += (isNum(amount) ? amount : 1);
            store.kills[key] = cur;
            saveStore(store);
            return cur;
        } catch (e) { return 0; }
    }
    function checkCountAch(id, value) {
        try {
            for (var i = 0; i < ACH_DEFS.length; i++) {
                if (ACH_DEFS[i].id === id && isNum(ACH_DEFS[i].goal)) {
                    if (value >= ACH_DEFS[i].goal) unlockAch(id);
                    return;
                }
            }
        } catch (e) {  }
    }
    var HERALD_TEMPLATE = {
        name: 'Grave Herald', variant: 'herald',
        hp: 70, dmg: 18, speed: 78, scale: 1.15, type: 'mage',
        elite: true, attackInterval: 2.2
    };
    var MINIBOSS_TEMPLATE = {
        name: 'THE TITHE COLLECTOR', variant: 'tithe',
        hp: 1450, dmg: 46, speed: 92, scale: 1.9, type: 'skeleton',
        armored: true, elite: true, attackInterval: 1.3
    };
    var STYLE_INJECT = {
        herald: { body: 0x1a1033, trim: 0xc084fc, eye: 0xe9d5ff, scale: 1.15,
            aura: 0x8b5cf6, blood: 0x8b5cf6, crown: 'horn', wide: false },
        tithe: { body: 0x241005, trim: 0xfbbf24, eye: 0xf59e0b, scale: 1.9,
            aura: 0xf59e0b, blood: 0xfbbf24, crown: 'scales', wide: true }
    };
    function injectStyles() {
        try {
            var EE = enemyClass();
            if (!EE) return false;
            try {
                if (!isObj(EE.STYLES)) return false;
                if (!isObj(EE.STYLES.herald)) EE.STYLES.herald = STYLE_INJECT.herald;
                if (!isObj(EE.STYLES.tithe)) EE.STYLES.tithe = STYLE_INJECT.tithe;
            } catch (e) {  }
            try {
                if (EE.VARIANT_MATCH && isFn(EE.VARIANT_MATCH.push)) {
                    var hasHerald = false, hasTithe = false;
                    for (var i = 0; i < EE.VARIANT_MATCH.length; i++) {
                        try {
                            if (EE.VARIANT_MATCH[i][1] === 'herald') hasHerald = true;
                            if (EE.VARIANT_MATCH[i][1] === 'tithe') hasTithe = true;
                        } catch (e) {  }
                    }
                    if (!hasHerald) EE.VARIANT_MATCH.push([/herald/, 'herald']);
                    if (!hasTithe) EE.VARIANT_MATCH.push([/tithe/, 'tithe']);
                }
            } catch (e) {  }
            return true;
        } catch (e) { return false; }
    }
    function injectPools() {
        try {
            var EE = enemyClass();
            if (!EE || !isObj(EE.THEME_MOBS)) return false;
            var themes = 0;
            for (var theme in EE.THEME_MOBS) {
                if (!Object.prototype.hasOwnProperty.call(EE.THEME_MOBS, theme)) continue;
                try {
                    var pool = EE.THEME_MOBS[theme];
                    if (!pool || !isFn(pool.push) || !isFn(pool.some)) continue;
                    var present = false;
                    try {
                        present = pool.some(function (m) {
                            try { return m && m.variant === 'herald'; } catch (e) { return false; }
                        });
                    } catch (e) { present = true; }
                    if (!present) {
                        var entry = clone(HERALD_TEMPLATE);
                        entry.hp = Math.round(HERALD_TEMPLATE.hp * (DAILY.hpMul || 1));
                        entry.dmg = Math.round(HERALD_TEMPLATE.dmg * (DAILY.dmgMul || 1));
                        pool.push(entry);
                    }
                    themes++;
                } catch (e) {  }
            }
            return themes > 0;
        } catch (e) { return false; }
    }
    function diffScaleFor(game) {
        try {
            var floor = 0;
            try { floor = Number(game.floorIndex) || 0; } catch (e) { floor = 0; }
            var mission = 1;
            try { if (isFn(game.getMissionScaleMult)) mission = Number(game.getMissionScaleMult()) || 1; } catch (e) { mission = 1; }
            return (1 + Math.min(Math.max(floor, 0), 30) * 0.18) * mission;
        } catch (e) { return 1; }
    }
    function diffFor(game) {
        try {
            if (isObj(game.difficulty)) return game.difficulty;
            if (isObj(game.encounter) && isObj(game.encounter.difficulty)) return game.encounter.difficulty;
        } catch (e) {  }
        return { hpMultiplier: 1, damageMultiplier: 1 };
    }
    function spawnNearPlayer(game, template) {
        try {
            var EE = enemyClass();
            if (!EE || !game || !game.player || !game.scene) return null;
            var px = Number(game.player.x), py = Number(game.player.y);
            if (!isFinite(px) || !isFinite(py)) return null;
            var ang = Math.random() * Math.PI * 2;
            var dist = 260 + Math.random() * 120;
            var x = px + Math.cos(ang) * dist;
            var y = py + Math.sin(ang) * dist;
            var data = {};
            try {
                for (var k in template) {
                    if (Object.prototype.hasOwnProperty.call(template, k)) data[k] = template[k];
                }
                var d = diffFor(game);
                data.hpMultiplier = (Number(d.hpMultiplier) || 1) * (DAILY.hpMul || 1);
                data.damageMultiplier = (Number(d.damageMultiplier) || 1) * (DAILY.dmgMul || 1);
            } catch (e) { data = template; }
            var enemy = null;
            try { enemy = new EE(data, x, y, diffScaleFor(game)); } catch (e) { enemy = null; }
            if (!enemy) return null;
            try { enemy.state = 'chase'; } catch (e) {  }
            try {
                if (enemy.group3d && game.scene && isFn(game.scene.add)) game.scene.add(enemy.group3d);
            } catch (e) {  }
            try {
                if (game.enemies && isFn(game.enemies.push)) {
                    game.enemies.push(enemy);
                    try { enemy.gg3dbDlc = true; } catch (e) {  }
                } else { return null; }
            } catch (e) { return null; }
            return enemy;
        } catch (e) { return null; }
    }
    var run = {
        wrapped: false, announcedDaily: false, heraldAnnounced: false,
        minibossSpawned: false, minibossRef: null, minibossDown: false,
        lastKills: -1, lastFloor: -1, titheGold: 0,
        lastHp: -1, streak: 0, streakBest: 0, trickleAt: 0, auraAt: 0
    };
    function floorIndexOf(game) {
        try {
            var f = Number(game.floorIndex);
            if (isFinite(f)) return f;
        } catch (e) {  }
        return 0;
    }
    function killsOf(game) {
        try {
            var k = Number(game.kills);
            if (isFinite(k)) return k;
        } catch (e) {  }
        return 0;
    }
    function resetRunState() {
        try {
            run.minibossSpawned = false; run.minibossRef = null; run.minibossDown = false;
            run.heraldAnnounced = false; run.announcedDaily = false;
            run.titheGold = 0; run.streak = 0; run.streakBest = 0;
            run.trickleAt = 0; run.auraAt = 0;
        } catch (e) {  }
    }
    function isHerald(e) {
        try {
            if (!e) return false;
            if (e.gg3dbHerald) return true;
            var n = String((e.name || (e.typeData && e.typeData.name)) || '').toLowerCase();
            if (n.indexOf('herald') !== -1) return true;
            try { if (e.variantKey === 'herald') return true; } catch (x) {  }
            try { if (e.typeData && e.typeData.variant === 'herald') return true; } catch (x) {  }
        } catch (e) {  }
        return false;
    }
    function isTitheCollector(e) {
        try {
            if (!e) return false;
            if (e.gg3dbMiniboss) return true;
            var n = String((e.name || (e.typeData && e.typeData.name)) || '').toLowerCase();
            if (n.indexOf('tithe collector') !== -1) return true;
        } catch (e) {  }
        return false;
    }
    function payBounty(game, enemy, baseGold, baseXp, label) {
        var paid = 0;
        try {
            var gold = Math.max(0, Math.round(baseGold * (DAILY.goldMul || 1)));
            var xp = Math.max(0, Math.round(baseXp * (DAILY.xpMul || 1)));
            try {
                game.gold = (Number(game.gold) || 0) + gold;
                paid += gold;
                run.titheGold += gold;
            } catch (e) {  }
            try {
                if (game.player && isFn(game.player.addXp)) game.player.addXp(xp);
            } catch (e) {  }
            try {
                var px = Number(enemy.x), py = Number(enemy.y);
                if (isFinite(px) && isFinite(py)) floatText(px, py, '+' + gold + ' GOLD (' + label + ')', 'loot');
            } catch (e) {  }
            try { checkCountAch('gold_tithe', run.titheGold); } catch (e) {  }
        } catch (e) {  }
        return paid;
    }
    function onDlcKill(game, enemy) {
        try {
            if (!game || !enemy) return;
            if (isHerald(enemy)) {
                try { unlockAch('herald_slayer'); } catch (e) {  }
                var total = 0;
                try { total = bumpKillCounter('heralds', 1); } catch (e) { total = 0; }
                try { checkCountAch('herald_host', total); } catch (e) {  }
                try { payBounty(game, enemy, 45, 30, 'HERALD TITHE'); } catch (e) {  }
                try { notifyMinor('Grave Herald silenced (+45 tithe gold).'); } catch (e) {  }
                return;
            }
            if (isTitheCollector(enemy)) {
                run.minibossDown = true;
                run.minibossRef = null;
                try { payBounty(game, enemy, 400, 220, 'TITHE BOUNTY'); } catch (e) {  }
                try { unlockAch('tithe_denied'); } catch (e) {  }
                try {
                    var dayKey = 'tithe_' + todayKey();
                    if (!store.runs[dayKey]) {
                        store.runs[dayKey] = 1;
                        var days = bumpKillCounter('titheDays', 1);
                        saveStore(store);
                        checkCountAch('tithe_twice', days);
                    }
                } catch (e) {  }
                try { notifyMajor('THE TITHE COLLECTOR FALLS', 'The Hollow accepts your payment in full. +400 gold.'); }
                catch (e) {  }
            }
        } catch (e) {  }
    }
    function wrapKillPipeline(game) {
        try {
            if (!game || run.wrapped) return true;
            if (!isFn(game.onEnemyKilled)) return false;
            var original = game.onEnemyKilled;
            var self = game;
            game.onEnemyKilled = function (enemy) {
                var out;
                try { out = original.call(self, enemy); } catch (e) { out = undefined; }
                try { onDlcKill(self, enemy); } catch (e) {  }
                return out;
            };
            try { game.onEnemyKilled.gg3dbDlcWrapped = true; } catch (e) {  }
            run.wrapped = true;
            return true;
        } catch (e) { return false; }
    }
    function tickHeraldAuras(game, now) {
        try {
            if (!game || !game.enemies || !isFn(game.enemies.filter)) return;
            if (now - run.auraAt < 4000) return;
            run.auraAt = now;
            var heralds = [];
            var i, e;
            try {
                for (i = 0; i < game.enemies.length; i++) {
                    e = game.enemies[i];
                    try { if (e && e.hp > 0 && isHerald(e)) heralds.push(e); } catch (x) {  }
                }
            } catch (x) { return; }
            if (!heralds.length) return;
            for (i = 0; i < heralds.length; i++) {
                var h = heralds[i];
                var warded = 0;
                try {
                    for (var j = 0; j < game.enemies.length; j++) {
                        var ally = game.enemies[j];
                        try {
                            if (!ally || ally === h || !(ally.hp > 0) || isHerald(ally)) continue;
                            var dx = Number(ally.x) - Number(h.x);
                            var dy = Number(ally.y) - Number(h.y);
                            if (!isFinite(dx) || !isFinite(dy)) continue;
                            if ((dx * dx + dy * dy) > 300 * 300) continue;
                            var max = Number(ally.maxHp) || 0;
                            if (max > 0 && Number(ally.hp) < max) {
                                ally.hp = Math.min(max, Number(ally.hp) + Math.max(1, Math.round(max * 0.06)));
                                warded++;
                            }
                        } catch (x) {  }
                    }
                } catch (x) {  }
                try {
                    if (warded > 0) floatText(Number(h.x), Number(h.y), 'WARDING +' + warded, 'buff');
                } catch (x) {  }
            }
        } catch (e) {  }
    }
    function tickTrickle(game, now) {
        try {
            if (!game || !game.player || Number(game.player.hp) <= 0) return;
            var interval = Math.max(25, Number(DAILY.trickleSecs) || 70) * 1000;
            if (run.trickleAt && now - run.trickleAt < interval) return;
            run.trickleAt = now;
            var threats = 0;
            try {
                for (var i = 0; i < game.enemies.length; i++) {
                    try { if (game.enemies[i] && game.enemies[i].hp > 0) threats++; } catch (x) {  }
                }
            } catch (x) { threats = 99; }
            if (threats > 14) return;
            run.trickleCount = (Number(run.trickleCount) || 0) + 1;
            var every = Math.max(2, 4 - (Number(DAILY.heraldWeight) || 1));
            var isHeraldWave = (run.trickleCount % every) === 0;
            var template = null;
            if (isHeraldWave) {
                template = clone(HERALD_TEMPLATE);
            } else {
                try {
                    var EE = enemyClass();
                    var theme = (game.dungeon && game.dungeon.theme) || 'stone_crypt';
                    var pool = (EE && isFn(EE.mobsForTheme)) ? EE.mobsForTheme(theme) : null;
                    var basics = [];
                    if (pool && isFn(pool.filter)) {
                        basics = pool.filter(function (m) {
                            try { return m && !m.elite; } catch (x) { return false; }
                        });
                    }
                    template = pick(basics.length ? basics : pool, Math.random) || HERALD_TEMPLATE;
                } catch (x) { template = HERALD_TEMPLATE; }
            }
            var spawned = null;
            try { spawned = spawnNearPlayer(game, template); } catch (x) { spawned = null; }
            if (spawned) {
                try { spawned.gg3dbHerald = !!isHeraldWave; } catch (x) {  }
                try {
                    if (isHeraldWave) {
                        if (!run.heraldAnnounced) {
                            run.heraldAnnounced = true;
                            notifyMajor('A GRAVE HERALD JOINS THE DEAD', 'It wards its allies — kill it first.');
                        } else {
                            notifyMinor('A Grave Herald shambles in with the daily dead.');
                        }
                    }
                } catch (x) {  }
            }
        } catch (e) {  }
    }
    function tickMiniboss(game) {
        try {
            if (!game || !game.player || Number(game.player.hp) <= 0) return;
            if (run.minibossSpawned || run.minibossDown) return;
            var floor = floorIndexOf(game);
            var kills = killsOf(game);
            var need = Math.max(10, Number(DAILY.minibossKills) || 35);
            if (floor < 1 || kills < need) return;
            try {
                if (game.activeBoss && Number(game.activeBoss.hp) > 0) return;
            } catch (x) {  }
            var boss = null;
            try { boss = spawnNearPlayer(game, MINIBOSS_TEMPLATE); } catch (x) { boss = null; }
            if (!boss) return;
            run.minibossSpawned = true;
            try { boss.gg3dbMiniboss = true; } catch (x) {  }
            run.minibossRef = boss;
            try { notifyMajor('MINI-BOSS — THE TITHE COLLECTOR', 'The Hollow comes to collect. Slay it for a 400-gold bounty.'); }
            catch (x) {  }
        } catch (e) {  }
    }
    function tickMinibossWatch() {
        try {
            var boss = run.minibossRef;
            if (!boss || !(boss.hp > 0)) {
                if (boss && run.minibossSpawned && !run.minibossDown) {
                    run.minibossDown = true;
                    try { unlockAch('tithe_denied'); } catch (x) {  }
                }
                run.minibossRef = null;
            }
        } catch (e) {  }
    }
    function tickStreak(game) {
        try {
            if (!game || !game.player) return;
            var hp = Number(game.player.hp);
            if (!isFinite(hp)) return;
            var kills = killsOf(game);
            if (run.lastKills >= 0 && kills > run.lastKills) {
                if (run.lastHp >= 0 && hp >= run.lastHp) {
                    run.streak += (kills - run.lastKills);
                    if (run.streak > run.streakBest) {
                        run.streakBest = run.streak;
                        try { checkCountAch('streak_keeper', run.streakBest); } catch (x) {  }
                    }
                } else {
                    run.streak = 0;
                }
            } else if (run.lastHp >= 0 && hp < run.lastHp) {
                run.streak = 0;
            }
            run.lastKills = kills;
            run.lastHp = hp;
        } catch (e) {  }
    }
    function tickDaily(game) {
        try {
            if (!game) return;
            var floor = floorIndexOf(game);
            try {
                if (floor >= 3 && !achUnlocked('daily_devotee')) unlockAch('daily_devotee');
            } catch (x) {  }
            if (run.announcedDaily) return;
            try {
                if (killsOf(game) > 2 || floor > 0) return;
            } catch (x) { return; }
            run.announcedDaily = true;
            try {
                notifyMajor('DAILY RITE — ' + DAILY.name,
                    DAILY.desc + ' (seed ' + DAILY.seed.toString(16) + ')');
            } catch (x) {  }
        } catch (e) {  }
    }
    function detectNewRun(game) {
        try {
            var kills = killsOf(game);
            var floor = floorIndexOf(game);
            if (run.lastKills >= 0 && (kills < run.lastKills || floor < run.lastFloor)) {
                resetRunState();
            }
            run.lastFloor = floor;
        } catch (e) {  }
    }
    var booted = false;
    function tick() {
        try {
            var game = gameInstance();
            if (!game || !game.player) return;
            try {
                if (!game.onEnemyKilled || !game.onEnemyKilled.gg3dbDlcWrapped) run.wrapped = false;
            } catch (e) { run.wrapped = false; }
            try { injectStyles(); } catch (e) {  }
            try { injectPools(); } catch (e) {  }
            try { wrapKillPipeline(game); } catch (e) {  }
            var now = 0;
            try { now = Date.now(); } catch (e) { now = 0; }
            try { detectNewRun(game); } catch (e) {  }
            try { tickDaily(game); } catch (e) {  }
            try { tickStreak(game); } catch (e) {  }
            try { tickHeraldAuras(game, now); } catch (e) {  }
            try { tickTrickle(game, now); } catch (e) {  }
            try { tickMiniboss(game); } catch (e) {  }
            try { tickMinibossWatch(); } catch (e) {  }
        } catch (e) {  }
    }
    function boot() {
        if (booted) return;
        booted = true;
        try {
            injectStyles();
            injectPools();
        } catch (e) {  }
        try {
            if (isFn(window.setInterval)) {
                window.setInterval(function () {
                    try { tick(); } catch (e) {  }
                }, POLL_MS);
            } else {
                tick();
            }
        } catch (e) {
            try { tick(); } catch (x) {  }
        }
        try {
            function achievementSnapshot() {
                try {
                    return ACH_DEFS.map(function (d) {
                        var copy = clone(d);
                        try { copy.unlocked = achUnlocked(d.id); } catch (x) { copy.unlocked = false; }
                        return copy;
                    });
                } catch (e) { return []; }
            }
            window.GG3DB_DLC = {
                version: DLC_VERSION,
                daily: { key: DAILY.key, id: DAILY.id, name: DAILY.name, desc: DAILY.desc,
                    seed: DAILY.seed, goldMul: DAILY.goldMul, xpMul: DAILY.xpMul,
                    hpMul: DAILY.hpMul, dmgMul: DAILY.dmgMul,
                    trickleSecs: DAILY.trickleSecs, minibossKills: DAILY.minibossKills },
                achievements: achievementSnapshot(),
                getAchievements: achievementSnapshot,
                heraldsSlain: function () {
                    try { return Number((store.kills && store.kills.heralds) || 0); }
                    catch (e) { return 0; }
                },
                titheDays: function () {
                    try { return Number((store.kills && store.kills.titheDays) || 0); }
                    catch (e) { return 0; }
                }
            };
        } catch (e) {  }
    }
    try {
        boot();
    } catch (e) {  }
})();
