/* GraveGain 3dB DLC: OVERDRIVE meter + 10 achievements + run report.
 * Classic script. IIFE, 'use strict', guarded, call-through, silent bail. */
(function () {
    'use strict';

    /* ---------- 0. tiny safe helpers (never throw) ---------- */
    function isObj(v) { try { return v !== null && (typeof v === 'object' || typeof v === 'function'); } catch (_) { return false; } }
    function isNum(v) { try { return typeof v === 'number' && isFinite(v); } catch (_) { return false; } }
    function num(v, d) { try { var n = Number(v); return isFinite(n) ? n : d; } catch (_) { return d; } }
    function clamp(v, lo, hi) { try { v = num(v, lo); if (v < lo) return lo; if (v > hi) return hi; return v; } catch (_) { return lo; } }
    function $(id) { try { if (typeof document === 'undefined' || !document.getElementById) return null; return document.getElementById(id); } catch (_) { return null; } }
    function now() { try { return Date.now(); } catch (_) { return 0; } }
    function each(arr, fn) {
        try {
            if (!arr || typeof fn !== 'function') return;
            var len = arr.length >>> 0;
            for (var i = 0; i < len; i++) { try { fn(arr[i], i); } catch (_) { /* per-item safe */ } }
        } catch (_) { /* ignore */ }
    }

    /* Silent bail: no window/document (non-browser embed) -> do nothing. */
    try {
        if (typeof window === 'undefined' || typeof document === 'undefined') return;
    } catch (_) { return; }

    var NS = 'GG3DBMech';
    var STORE_KEY = 'GG3DB_Mech_V1'; /* own key: never touches GraveGain3D_* keys */
    var VERSION = '1.0.0';

    /* ---------- 1. persistent stats (own localStorage key only) ---------- */
    function blankStore() {
        return {
            v: 1, runs: 0, wins: 0, kills: 0, headshots: 0, overdrives: 0,
            bosses: 0, maxFloor: 0, bestChain: 0, bestOverdriveKills: 0,
            ach: {}
        };
    }
    function loadStore() {
        var s = blankStore();
        try {
            var raw = null;
            try { raw = window.localStorage.getItem(STORE_KEY); } catch (_) { raw = null; }
            if (!raw) return s;
            var p = null;
            try { p = JSON.parse(raw); } catch (_) { p = null; }
            if (!isObj(p)) return s;
            var keys = ['runs', 'wins', 'kills', 'headshots', 'overdrives', 'bosses', 'maxFloor', 'bestChain', 'bestOverdriveKills'];
            each(keys, function (k) { s[k] = Math.max(0, Math.floor(num(p[k], 0))); });
            if (isObj(p.ach)) {
                for (var k2 in p.ach) {
                    try { if (Object.prototype.hasOwnProperty.call(p.ach, k2) && p.ach[k2]) s.ach[k2] = num(p.ach[k2], now()); } catch (_) { /* skip */ }
                }
            }
        } catch (_) { /* corrupted storage -> blank */ }
        return s;
    }
    var saveTimer = 0;
    function saveStore(s, immediate) {
        try {
            if (!s) return false;
            if (!immediate) {
                var t = now();
                if (t - saveTimer < 8000) return true; /* throttle: at most ~1 write / 8s */
                saveTimer = t;
            }
            var json = null;
            try { json = JSON.stringify(s); } catch (_) { json = null; }
            if (!json) return false;
            try { window.localStorage.setItem(STORE_KEY, json); return true; }
            catch (_) { return false; }
        } catch (_) { return false; }
    }

    /* ---------- 2. session (per-run) state ---------- */
    function blankRun() {
        return {
            active: false, kills: 0, headshots: 0, overdrives: 0, bosses: 0,
            chain: 0, lastKillT: 0, lastHitT: 0, meter: 0,
            odUntil: 0, odKills: 0, peakMeter: 0, startT: now(), maxFloorSeen: 1
        };
    }

    /* ---------- 3. overdrive tuning (single table, easy to balance) ---------- */
    var TUNE = {
        meterMax: 100,
        gainHit: 1.2, gainHeadshot: 3.0, gainKill: 6.0, gainBossKill: 30.0,
        comboBonusPerChain: 0.35, /* extra meter per kill * current chain */
        decayPerSec: 5.0, idleDelayMs: 3000,
        odDurationMs: 8000, odDamageMult: 1.5,
        chainWindowMs: 4000,
        pollAttachMs: 500, pollAttachMax: 120,
        tickMs: 250
    };

    /* ---------- 4. achievement catalogue (exactly 10) ---------- */
    var ACH = [
        { id: 'first_blood', name: 'First Blood', desc: 'Kill 1 enemy.', hint: 'Secure your first kill.' },
        { id: 'headhunter', name: 'Headhunter', desc: 'Land 25 headshots (all runs).', hint: 'Aim high: weak-point hits count.' },
        { id: 'century', name: 'Century', desc: 'Kill 100 enemies (all runs).', hint: 'Keep pushing deeper layers.' },
        { id: 'overdrive', name: 'Overdrive Unleashed', desc: 'Trigger the Overdrive meter once.', hint: 'Fill the meter with hits and kills.' },
        { id: 'chain5', name: 'Chain x5', desc: 'Reach a 5-kill chain (4s between kills).', hint: 'Stay aggressive between kills.' },
        { id: 'delver3', name: 'Delver', desc: 'Reach Layer 3.', hint: 'Descend to Layer 3.' },
        { id: 'boss_slayer', name: 'Boss Slayer', desc: 'Defeat a boss.', hint: 'Bring down a layer boss.' },
        { id: 'sharpshooter', name: 'Sharpshooter', desc: 'Land 10 headshots in one run.', hint: 'Precision beats volume.' },
        { id: 'rampage', name: 'Rampage', desc: 'Kill 25 enemies in one run.', hint: 'Clear whole floors.' },
        { id: 'veteran', name: 'Veteran', desc: 'Finish 5 runs.', hint: 'Runs ended, win or lose, count.' }
    ];
    function achById(id) {
        try {
            for (var i = 0; i < ACH.length; i++) { if (ACH[i].id === id) return ACH[i]; }
        } catch (_) { /* ignore */ }
        return null;
    }
    function achCount(store) {
        var n = 0;
        try { for (var i = 0; i < ACH.length; i++) { if (store && store.ach && store.ach[ACH[i].id]) n++; } } catch (_) { /* ignore */ }
        return n;
    }

    /* ---------- 5. toast queue (uses base-game hudNotification when present) ---------- */
    var toastQ = [];
    var toastBusy = false;
    function toast(msg) {
        try {
            if (!msg) return;
            toastQ.push(String(msg));
            if (toastQ.length > 4) toastQ.shift();
            pumpToast();
        } catch (_) { /* ignore */ }
    }
    function pumpToast() {
        try {
            if (toastBusy) return;
            var msg = toastQ.shift();
            if (!msg) return;
            var mine = String(msg);
            var el = $('hudNotification');
            if (!el) return; /* no HUD yet: drop silently, queue stays empty */
            toastBusy = true;
            try {
                el.textContent = msg;
                if (el.classList) el.classList.remove('hidden');
            } catch (_) { toastBusy = false; return; }
            setTimeout(function () {
                try {
                    /* Don't hide another writer's newer message. */
                    try { if (el.textContent !== mine) { toastBusy = false; pumpToast(); return; } } catch (_) { /* fall through to hide */ }
                    try { if (el.classList) el.classList.add('hidden'); } catch (_) { /* ignore */ }
                    toastBusy = false;
                    pumpToast();
                } catch (_) { try { toastBusy = false; } catch (_) { /* ignore */ } }
            }, 2600);
        } catch (_) { try { toastBusy = false; } catch (_) { /* ignore */ } }
    }
    function banner(game, text) {
        /* Big center-screen combat text when the manager exists; toast fallback. */
        var done = false;
        try {
            var ct = null;
            try { ct = game && game.combatText; } catch (_) { ct = null; }
            if (!ct && typeof window !== 'undefined') {
                try { ct = window.GraveGainCombatText || null; } catch (_) { ct = null; }
            }
            if (ct && typeof ct.showBanner === 'function') {
                var px = 0, py = 0;
                try { ct.showBanner(String(text)); done = true; } catch (_) { done = false; }
            }
        } catch (_) { done = false; }
        if (!done) { try { toast(String(text)); } catch (_) { /* ignore */ } }
    }
    function floatText(game, text, kind) {
        try {
            var ct = null;
            try { ct = game && game.combatText; } catch (_) { ct = null; }
            if (!ct || typeof ct.spawnText !== 'function') return;
            var px = 0, py = 0;
            try { if (game && game.player) { px = num(game.player.x, 0); py = num(game.player.y, 0); } } catch (_) { /* keep 0 */ }
            try { ct.spawnText(px, 26, py, String(text), kind || 'crit'); } catch (_) { /* ignore */ }
        } catch (_) { /* ignore */ }
    }

    /* ---------- 6. overdrive HUD (own nodes, own ids, own CSS) ---------- */
    var HUD_CSS = [
        '#gg3db-od{margin:4px 0 2px 0;padding:3px 6px 5px 6px;border:1px solid rgba(255,170,40,.45);',
        'border-radius:6px;background:rgba(20,8,2,.72);font-family:inherit;min-width:150px;max-width:230px}',
        '#gg3db-od .gg3db-od-label{font-size:11px;letter-spacing:.08em;color:#ffcf7a;white-space:nowrap}',
        '#gg3db-od .gg3db-od-track{height:8px;margin-top:3px;border-radius:4px;background:#241207;overflow:hidden}',
        '#gg3db-od .gg3db-od-fill{height:100%;width:0%;border-radius:4px;',
        'background:linear-gradient(90deg,#ff7a1a,#ffc63a);transition:width .18s linear}',
        '#gg3db-od.gg3db-od-live{border-color:#ffe27a;box-shadow:0 0 10px rgba(255,190,60,.55)}',
        '#gg3db-od.gg3db-od-live .gg3db-od-fill{background:linear-gradient(90deg,#ffe27a,#fff6c8)}',
        '.gg3db-mech-report{margin-top:8px;padding:6px 10px;border:1px dashed rgba(255,200,90,.5);',
        'border-radius:6px;color:#ffe2a8;font-size:13px;line-height:1.5}'
    ].join('\n');
    function ensureCss() {
        try {
            if ($('gg3db-od-css')) return;
            var st = null;
            try { st = document.createElement('style'); } catch (_) { return; }
            if (!st) return;
            try {
                st.id = 'gg3db-od-css';
                st.type = 'text/css';
                if (st.styleSheet) st.styleSheet.cssText = HUD_CSS;
                else st.appendChild(document.createTextNode(HUD_CSS));
                var head = document.head || document.getElementsByTagName('head')[0];
                if (head && head.appendChild) head.appendChild(st);
            } catch (_) { /* ignore */ }
        } catch (_) { /* ignore */ }
    }
    function ensureHud() {
        /* Anchor: weapon/resource cluster if present, else the canvas container. */
        try {
            ensureCss();
            if ($('gg3db-od')) return $('gg3db-od');
            var box = null;
            try { box = document.createElement('div'); } catch (_) { return null; }
            if (!box) return null;
            try {
                box.id = 'gg3db-od';
                box.setAttribute('aria-live', 'polite');
                box.innerHTML = '<div class="gg3db-od-label">OVERDRIVE 0%</div>' +
                    '<div class="gg3db-od-track"><div class="gg3db-od-fill"></div></div>';
            } catch (_) { return null; }
            var anchors = ['hudResourceStat', 'controlModesBar', 'canvasContainer', 'gameMain'];
            var host = null;
            for (var i = 0; i < anchors.length; i++) {
                try { host = $(anchors[i]); } catch (_) { host = null; }
                if (host) break;
            }
            if (!host && document.body) { try { host = document.body; } catch (_) { host = null; } }
            if (!host || !host.appendChild) return null;
            try { host.appendChild(box); } catch (_) { return null; }
            return box;
        } catch (_) { return null; }
    }
    function paintHud(run) {
        try {
            var box = $('gg3db-od') || ensureHud();
            if (!box) return;
            var live = false, pct = 0, secs = 0;
            try {
                live = run.odUntil > now();
                pct = clamp(run.meter, 0, TUNE.meterMax);
                if (live) secs = Math.max(0, (run.odUntil - now()) / 1000);
            } catch (_) { /* keep defaults */ }
            try {
                var label = box.querySelector ? box.querySelector('.gg3db-od-label') : null;
                var fill = box.querySelector ? box.querySelector('.gg3db-od-fill') : null;
                if (label) label.textContent = live ? ('OVERDRIVE LIVE ' + secs.toFixed(1) + 's') : ('OVERDRIVE ' + Math.floor(pct) + '%');
                if (fill) fill.style.width = (live ? 100 : pct) + '%';
                if (box.classList) {
                    if (live) box.classList.add('gg3db-od-live');
                    else box.classList.remove('gg3db-od-live');
                }
            } catch (_) { /* paint never throws */ }
        } catch (_) { /* ignore */ }
    }

    /* ---------- 7. core: achievements, meter, chains ---------- */
    var store = loadStore();
    var run = blankRun();
    var gameRef = null;

    function unlock(id) {
        try {
            var def = achById(id);
            if (!def) return false;
            if (store.ach && store.ach[id]) return false;
            try { store.ach[id] = now(); } catch (_) { return false; }
            try { saveStore(store, true); } catch (_) { /* toast anyway */ }
            try { toast('Achievement: ' + def.name + ' — ' + def.desc); } catch (_) { /* ignore */ }
            return true;
        } catch (_) { return false; }
    }
    function isLive() {
        try { return run.odUntil > now(); } catch (_) { return false; }
    }
    function addMeter(amount, game) {
        try {
            if (isLive()) return; /* frozen while overdrive burns */
            run.meter = clamp(run.meter + num(amount, 0), 0, TUNE.meterMax);
            if (run.meter > run.peakMeter) run.peakMeter = run.meter;
            run.lastHitT = now();
            if (run.meter >= TUNE.meterMax) triggerOverdrive(game);
        } catch (_) { /* ignore */ }
    }
    function triggerOverdrive(game) {
        try {
            run.meter = 0;
            run.odUntil = now() + TUNE.odDurationMs;
            run.odKills = 0;
            run.overdrives++;
            store.overdrives++;
            try { banner(game, 'OVERDRIVE! +50% damage'); } catch (_) { /* ignore */ }
            try { floatText(game, 'OVERDRIVE ENGAGED', 'crit'); } catch (_) { /* ignore */ }
            unlock('overdrive');
            saveStore(store, false);
            paintHud(run);
        } catch (_) { /* ignore */ }
    }
    function noteHit(game, hitUnits, headshotUnits) {
        /* Called after every applied hit: charges the meter. */
        try {
            var h = Math.max(0, Math.floor(num(hitUnits, 0)));
            var hs = Math.max(0, Math.floor(num(headshotUnits, 0)));
            if (h <= 0 && hs <= 0) return;
            run.lastHitT = now();
            var gain = h * TUNE.gainHit + hs * TUNE.gainHeadshot;
            try {
                if (hs > 0) {
                    run.headshots += hs;
                    store.headshots += hs;
                    if (run.headshots >= 10) unlock('sharpshooter');
                    if (store.headshots >= 25) unlock('headhunter');
                }
            } catch (_) { /* counters never break hits */ }
            addMeter(gain, game);
            saveStore(store, false);
        } catch (_) { /* ignore */ }
    }
    function noteKill(game, enemy) {
        /* Called after every confirmed kill: chains, meter, boss tracking. */
        try {
            var t = now();
            var boss = false;
            try { boss = !!(enemy && enemy.isBoss); } catch (_) { boss = false; }
            if (t - run.lastKillT <= TUNE.chainWindowMs) run.chain++;
            else run.chain = 1;
            run.lastKillT = t;
            run.kills++;
            store.kills++;
            if (run.chain > store.bestChain) { try { store.bestChain = run.chain; } catch (_) { /* ignore */ } }
            if (isLive()) { try { run.odKills++; } catch (_) { /* ignore */ } }
            if (boss) {
                run.bosses++;
                store.bosses++;
                unlock('boss_slayer');
                try { banner(game, 'BOSS DOWN — overdrive fed'); } catch (_) { /* ignore */ }
            }
            addMeter(TUNE.gainKill + run.chain * TUNE.comboBonusPerChain + (boss ? TUNE.gainBossKill : 0), game);
            if (run.chain === 3) { try { floatText(game, 'CHAIN x3', 'combo'); } catch (_) { /* ignore */ } }
            if (run.chain === 5) {
                try { floatText(game, 'CHAIN x5!', 'crit'); } catch (_) { /* ignore */ }
                unlock('chain5');
            }
            if (run.chain > 0 && run.chain % 10 === 0) {
                try { floatText(game, 'CHAIN x' + run.chain + '!', 'crit'); } catch (_) { /* ignore */ }
            }
            unlock('first_blood');
            if (store.kills >= 100) unlock('century');
            if (run.kills >= 25) unlock('rampage');
            saveStore(store, false);
            paintHud(run);
        } catch (_) { /* ignore */ }
    }
    function tick(game) {
        /* 4Hz poll: meter decay, expiry, floor watermark, HUD. */
        try {
            var t = now();
            var live = false;
            try { live = run.odUntil > t; } catch (_) { live = false; }
            if (!live && run.meter > 0 && (t - run.lastHitT) > TUNE.idleDelayMs) {
                try { run.meter = clamp(run.meter - TUNE.decayPerSec * (TUNE.tickMs / 1000), 0, TUNE.meterMax); } catch (_) { /* ignore */ }
            }
            if (!live && run.odUntil > 0 && run.odUntil <= t) {
                /* Overdrive just ended: bank the highlight. */
                try {
                    if (run.odKills > store.bestOverdriveKills) store.bestOverdriveKills = run.odKills;
                    saveStore(store, false);
                } catch (_) { /* ignore */ }
                try { run.odUntil = 0; } catch (_) { /* ignore */ }
            }
            try {
                var fl = game ? num(game.floorIndex, 1) : 1;
                if (fl < 1) fl = 1;
                if (fl > run.maxFloorSeen) run.maxFloorSeen = Math.floor(fl);
                if (Math.floor(fl) > store.maxFloor) {
                    store.maxFloor = Math.floor(fl);
                    saveStore(store, false);
                }
                if (Math.floor(fl) >= 3) unlock('delver3');
            } catch (_) { /* floor read never breaks the tick */ }
            paintHud(run);
        } catch (_) { /* ignore */ }
    }

    /* ---------- 8. run report line (game-over screen appendix) ---------- */
    function clearReport() {
        try {
            var old = null;
            try { old = document.querySelector ? document.querySelector('.gg3db-mech-report') : null; } catch (_) { old = null; }
            if (old && old.parentNode && old.parentNode.removeChild) {
                try { old.parentNode.removeChild(old); } catch (_) { /* ignore */ }
            }
        } catch (_) { /* ignore */ }
    }
    function reportLine(victory) {
        try {
            var a = achCount(store);
            var parts = [];
            try { parts.push((victory ? 'VICTORY' : 'RUN END') + ' — OVERDRIVE x' + run.overdrives); } catch (_) { /* ignore */ }
            try { parts.push('BEST CHAIN x' + Math.max(run.chain, 0)); } catch (_) { /* ignore */ }
            try { parts.push('HEADSHOTS ' + run.headshots); } catch (_) { /* ignore */ }
            try { parts.push('KILLS ' + run.kills); } catch (_) { /* ignore */ }
            try { parts.push('PEAK METER ' + Math.floor(num(run.peakMeter, 0)) + '%'); } catch (_) { /* ignore */ }
            try { parts.push('TROPHIES ' + a + '/10'); } catch (_) { /* ignore */ }
            return parts.join('  •  ');
        } catch (_) { return ''; }
    }
    function appendReport(game, victory) {
        try {
            clearReport();
            var line = reportLine(victory);
            if (!line) return;
            var screen = $('gameOverScreen');
            if (!screen) return;
            var host = null;
            try { host = screen.querySelector ? (screen.querySelector('.menu-content') || screen) : screen; } catch (_) { host = screen; }
            if (!host || !host.appendChild) return;
            var div = null;
            try { div = document.createElement('div'); } catch (_) { return; }
            if (!div) return;
            try {
                div.className = 'gg3db-mech-report';
                div.setAttribute('data-gg3db', 'run-report');
                div.textContent = line;
                host.appendChild(div);
            } catch (_) { /* ignore */ }
        } catch (_) { /* ignore */ }
    }

    /* ---------- 9. call-through wrappers (base behavior always preserved) ---------- */
    function wrapMethod(obj, name, before, after) {
        try {
            if (!isObj(obj)) return false;
            if (typeof obj[name] !== 'function') return false;
            var key = '__gg3dbOrig_' + name;
            try { if (obj[key]) return true; } catch (_) { /* ignore */ }
            var orig = null;
            try { orig = obj[name]; } catch (_) { return false; }
            if (typeof orig !== 'function') return false;
            try { obj[key] = orig; } catch (_) { /* ignore */ }
            var wrapped = function () {
                var args = null;
                try { args = Array.prototype.slice.call(arguments); } catch (_) { args = []; }
                if (typeof before === 'function') {
                    try { args = before(args) || args; } catch (_) { /* before-hook never breaks */ }
                }
                var out = null, threw = null, hasOut = false;
                try { out = orig.apply(this, args); hasOut = true; }
                catch (e) { threw = e; }
                if (typeof after === 'function') {
                    try { after(out, args); } catch (_) { /* after-hook never breaks */ }
                }
                if (threw) throw threw;
                if (hasOut) return out;
                return undefined;
            };
            /* Preserve inner-wrapper markers (e.g. tithe's gg3dbDlcWrapped)
               so an outer wrap never looks like an unwrapped base. */
            try {
                for (var mk in orig) {
                    try {
                        if (Object.prototype.hasOwnProperty.call(orig, mk) &&
                            !(mk in wrapped)) wrapped[mk] = orig[mk];
                    } catch (_) { /* skip one bad prop */ }
                }
            } catch (_) { /* marker copy never breaks the wrap */ }
            try { obj[name] = wrapped; } catch (_) { return false; }
            return true;
        } catch (_) { return false; }
    }
    function markHeadshot(enemy) {
        try {
            if (isObj(enemy)) { try { enemy.__gg3dbHS = now(); } catch (_) { /* ignore */ } }
        } catch (_) { /* ignore */ }
    }
    function wireGame(game) {
        try {
            if (!isObj(game)) return false;
            try { if (game.__gg3dbWired) return true; } catch (_) { /* ignore */ }
            var any = false;

            /* Damage in: overdrive multiplies base damage; every hit charges. */
            try {
                if (wrapMethod(game, 'applyHitToEnemy',
                    function (args) {
                        try {
                            if (isLive() && args && args.length > 1 && isNum(args[1])) {
                                try { args[1] = args[1] * TUNE.odDamageMult; } catch (_) { /* keep original */ }
                            }
                        } catch (_) { /* ignore */ }
                        return args;
                    },
                    function (out, args) {
                        try {
                            var enemy = args && args.length > 0 ? args[0] : null;
                            var hu = args && args.length > 3 ? num(args[3], 0) : 0;
                            var hsu = args && args.length > 4 ? num(args[4], 0) : 0;
                            if (hsu > 0) markHeadshot(enemy);
                            noteHit(game, hu, hsu);
                        } catch (_) { /* ignore */ }
                    })) any = true;
            } catch (_) { /* ignore */ }

            /* Kills out: chains + meter + boss/achievement bookkeeping. */
            try {
                if (wrapMethod(game, 'onEnemyKilled', null,
                    function (out, args) {
                        try { noteKill(game, args && args.length > 0 ? args[0] : null); } catch (_) { /* ignore */ }
                    })) any = true;
            } catch (_) { /* ignore */ }

            /* Run start: fresh session, stale report removed. */
            try {
                if (wrapMethod(game, 'initRun', null,
                    function () {
                        try {
                            run = blankRun();
                            run.startT = now();
                            clearReport();
                            ensureHud();
                            paintHud(run);
                            store.runs++;
                            saveStore(store, true);
                        } catch (_) { /* ignore */ }
                    })) any = true;
            } catch (_) { /* ignore */ }

            /* Run end: persist totals, veteran tally, report line. */
            try {
                if (wrapMethod(game, 'gameOver',
                    null,
                    function (out, args) {
                        try {
                            var victory = !!(args && args.length > 0 ? args[0] : false);
                            if (victory) { try { store.wins++; } catch (_) { /* ignore */ } }
                            try { if (num(store.runs, 0) < 1) store.runs = 1; } catch (_) { /* ignore */ }
                            saveStore(store, true);
                            var totalRuns = 0;
                            try { totalRuns = num(store.runs, 0); } catch (_) { totalRuns = 0; }
                            if (totalRuns >= 5) unlock('veteran');
                            appendReport(game, victory);
                        } catch (_) { /* ignore */ }
                    })) any = true;
            } catch (_) { /* ignore */ }

            try { game.__gg3dbWired = any; } catch (_) { /* ignore */ }
            return any;
        } catch (_) { return false; }
    }

    /* ---------- 10. attach (poll for the runtime) + heartbeat ---------- */
    var attachTries = 0;
    var tickTimer = 0;
    function findGame() {
        try {
            if (typeof window === 'undefined') return null;
            try {
                if (isObj(window.GraveGainGame) && typeof window.GraveGainGame.applyHitToEnemy === 'function') return window.GraveGainGame;
            } catch (_) { /* keep looking */ }
            try {
                if (isObj(window.GG) && typeof window.GG.applyHitToEnemy === 'function') return window.GG;
            } catch (_) { /* keep looking */ }
            try {
                if (isObj(window.Game) && typeof window.Game.applyHitToEnemy === 'function') return window.Game;
            } catch (_) { /* keep looking */ }
            try { /* AAA-ready handle exposes the same instance */
                if (window.GraveGainAAA && isObj(window.GraveGainAAA.game) &&
                    typeof window.GraveGainAAA.game.applyHitToEnemy === 'function') return window.GraveGainAAA.game;
            } catch (_) { /* keep looking */ }
        } catch (_) { /* ignore */ }
        return null;
    }
    function attachTick() {
        try {
            attachTries++;
            var g = findGame();
            if (g) {
                try { gameRef = g; } catch (_) { /* ignore */ }
                var ok = false;
                try { ok = wireGame(g); } catch (_) { ok = false; }
                if (ok) {
                    try { ensureHud(); } catch (_) { /* ignore */ }
                    if (!tickTimer) {
                        try { tickTimer = setInterval(function () { try { tick(gameRef); } catch (_) { /* ignore */ } }, TUNE.tickMs); } catch (_) { tickTimer = 0; }
                    }
                    try { toast('Overdrive system online — fill the meter!'); } catch (_) { /* ignore */ }
                    return; /* attached: stop polling */
                }
            }
            if (attachTries < TUNE.pollAttachMax) {
                try { setTimeout(attachTick, TUNE.pollAttachMs); } catch (_) { /* ignore */ }
            }
            /* else: silent bail — base game never published a wrappable handle */
        } catch (_) { /* ignore */ }
    }

    /* ---------- 11. public status surface (read-only friendly) ---------- */
    function status() {
        try {
            return {
                version: VERSION,
                live: isLive(),
                meter: Math.floor(num(run.meter, 0)),
                chain: Math.floor(num(run.chain, 0)),
                runKills: Math.floor(num(run.kills, 0)),
                runHeadshots: Math.floor(num(run.headshots, 0)),
                overdrivesThisRun: Math.floor(num(run.overdrives, 0)),
                trophies: achCount(store) + '/10',
                totals: {
                    runs: Math.floor(num(store.runs, 0)),
                    kills: Math.floor(num(store.kills, 0)),
                    headshots: Math.floor(num(store.headshots, 0)),
                    overdrives: Math.floor(num(store.overdrives, 0)),
                    bosses: Math.floor(num(store.bosses, 0)),
                    maxFloor: Math.floor(num(store.maxFloor, 0)),
                    bestChain: Math.floor(num(store.bestChain, 0))
                }
            };
        } catch (_) { return { version: VERSION }; }
    }
    function resetMechStats() {
        try {
            store = blankStore();
            saveStore(store, true);
            run = blankRun();
            paintHud(run);
            return true;
        } catch (_) { return false; }
    }

    /* ---------- 12. boot ---------- */
    try {
        try {
            window.GG3DBMech = {
                version: VERSION,
                status: status,
                resetStats: resetMechStats,
                achievements: function () {
                    try {
                        var out = [];
                        each(ACH, function (a) {
                            var got = false;
                            try { got = !!(store.ach && store.ach[a.id]); } catch (_) { got = false; }
                            out.push({ id: a.id, name: a.name, desc: a.desc, unlocked: got });
                        });
                        return out;
                    } catch (_) { return []; }
                }
            };
        } catch (_) { /* public surface optional */ }
        try { ensureHud(); } catch (_) { /* HUD appears once anchors exist */ }
        try { paintHud(run); } catch (_) { /* ignore */ }
        try { setTimeout(attachTick, TUNE.pollAttachMs); } catch (_) { /* ignore */ }
    } catch (_) { /* boot never throws */ }
})();
