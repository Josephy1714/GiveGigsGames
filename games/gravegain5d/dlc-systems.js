/* GraveGain5D DLC (draft). Classic script, IIFE, strict. Loads AFTER game.js
 * (also after mmorpg-5d.js / savebridge.js; their order is irrelevant).
 * Fail-open: guarded statements, typeof-checked globals, call-through
 * wrappers, silent bail when hooks are missing. */
(function () {
    'use strict';
    try {
        if (typeof window === 'undefined') return;
    } catch (_) { return; }

    function el(id) {
        try { return document.getElementById(id); } catch (_) { return null; }
    }
    function mk(tag, css, text) {
        try {
            var n = document.createElement(tag);
            if (css) n.style.cssText = css;
            if (text != null) n.textContent = String(text);
            return n;
        } catch (_) { return null; }
    }

    /* namespaced persistence */
    var K_STATS = 'gravegain5d-dlc-stats-v1';
    var K_ACH = 'gravegain5d-dlc-ach-v1';
    var K_SET = 'gravegain5d-dlc-settings-v1';
    function lsGet(k, fb) {
        try {
            if (!window.localStorage) return fb;
            var raw = window.localStorage.getItem(k);
            if (!raw) return fb;
            var v = JSON.parse(raw);
            return (v == null) ? fb : v;
        } catch (_) { return fb; }
    }
    function lsSet(k, v) {
        try { if (window.localStorage) window.localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
    }
    function defaultStats() {
        try {
            return { runs: 0, wins: 0, losses: 0, hops: 0, kills: 0, holes: 0, levels: 0, rewinds: 0, collapses: 0, revives: 0, best: 0, universesSeen: {}, classesSeen: {}, dailyPlays: 0 };
        } catch (_) { return {}; }
    }

    var stats = null;
    try { stats = lsGet(K_STATS, null) || defaultStats(); } catch (_) { stats = defaultStats(); }
    var achUnlocked = null;
    try { achUnlocked = lsGet(K_ACH, null) || {}; } catch (_) { achUnlocked = {}; }
    var settings = null;
    try {
        settings = lsGet(K_SET, null) || { motion: false, contrast: false, daily: false, seenTutorial: false };
    } catch (_) { settings = { motion: false, contrast: false, daily: false, seenTutorial: false }; }
    function persist() {
        try { lsSet(K_STATS, stats); } catch (_) {}
        try { lsSet(K_ACH, achUnlocked); } catch (_) {}
        try { lsSet(K_SET, settings); } catch (_) {}
    }
    function bump(k, n) {
        try {
            stats[k] = (Number(stats[k]) || 0) + (n == null ? 1 : n);
            lsSet(K_STATS, stats);
        } catch (_) {}
    }

    /* run observation (poll-based; base core is closure-private) */
    function base() {
        try { return (typeof window.GraveGain5D !== 'undefined') ? window.GraveGain5D : null; } catch (_) { return null; }
    }
    function liveRun() {
        try {
            var b = base();
            if (!b || typeof b.getState !== 'function') return null;
            var g = b.getState();
            if (!g || !g.run) return null;
            return g.run;
        } catch (_) { return null; }
    }

    var prev = null; // previous-poll snapshot for edge detection
    try {
        prev = { hole: 0, hops: 0, kills: 0, level: 1, over: false, win: false, paradox: 0, chain: 0, combo: 1, doom: 0, universe: '', seenU: {} };
    } catch (_) {}
    var tracked = null;
    try { tracked = { run: null, revived: false, reported: false }; } catch (_) {}

    /* 15 achievements, unlocked by the poll below */
    var ACH = null;
    try {
        ACH = [
            { id: 'first-strike', icon: '⚪', name: 'First Strike', desc: 'Land your first putt.' },
            { id: 'hop-once', icon: '🌀', name: 'Universe Hopper', desc: 'Hop universes.' },
            { id: 'chain3', icon: '⛓️', name: 'Chain Gang', desc: 'Chain 3 hops.' },
            { id: 'combo4', icon: '🔥', name: 'Combo Bloom', desc: 'Reach x4 combo.' },
            { id: 'paradox-edge', icon: '🌊', name: 'Paradox Surfer', desc: 'Hit 80 paradox, no doom.' },
            { id: 'vent-master', icon: '🧪', name: 'Pressure Vent', desc: 'Vent paradox down.' },
            { id: 'hole-one', icon: '🕳️', name: 'Hole Claimed', desc: 'Sink a hole.' },
            { id: 'halfway', icon: '⛳', name: 'Halfway There', desc: 'Reach hole 5.' },
            { id: 'slayer', icon: '⚔️', name: 'Haunt Slayer', desc: 'Slay 5 haunts.' },
            { id: 'exterminator', icon: '💀', name: 'Exterminator', desc: 'Slay 10 haunts.' },
            { id: 'level3', icon: '⬆️', name: 'Rising Power', desc: 'Reach level 3.' },
            { id: 'survivor', icon: '💥', name: 'Collapse Survivor', desc: 'Outlive a doom clock.' },
            { id: 'rewind-time', icon: '⏪', name: 'Echo Rewind', desc: 'Rewind a putt.' },
            { id: 'transcend', icon: '🌌', name: 'Transcended', desc: 'Win all 10 holes.' },
            { id: 'multiverse-tour', icon: '🎡', name: 'Multiverse Tour', desc: 'Visit 4 universes.' }
        ];
    } catch (_) { ACH = []; }

    var toastBox = null;
    function ensureToasts() {
        try {
            if (toastBox && toastBox.parentNode) return toastBox;
            toastBox = mk('div', 'position:fixed;right:12px;bottom:12px;z-index:10060;max-width:320px;');
            if (!toastBox) return null;
            try { document.body.appendChild(toastBox); } catch (_) { return null; }
            return toastBox;
        } catch (_) { return null; }
    }
    function toast(title, text, accent) {
        try {
            var box = ensureToasts();
            if (!box) return;
            var card = mk('div', 'margin-top:8px;padding:10px 12px;border-radius:10px;background:#1c160e;border:2px solid ' + (accent || '#cba55c') + ';color:#f3e2b3;font:600 13px/1.4 system-ui,sans-serif;');
            if (!card) return;
            var h = mk('div', 'font-weight:800;margin-bottom:2px;', title);
            if (h) card.appendChild(h);
            if (text) { var p = mk('div', '', text); if (p) card.appendChild(p); }
            box.appendChild(card);
            setTimeout(function () { try { if (card.parentNode) card.parentNode.removeChild(card); } catch (_) {} }, 4200);
            while (box.children.length > 4) { try { box.removeChild(box.firstChild); } catch (_) { break; } }
        } catch (_) {}
    }
    function unlock(id) {
        try {
            if (!id || achUnlocked[id]) return false;
            achUnlocked[id] = { t: Date.now() };
            try { lsSet(K_ACH, achUnlocked); } catch (_) {}
            var def = null;
            try {
                for (var i = 0; i < ACH.length; i++) { if (ACH[i].id === id) { def = ACH[i]; break; } }
            } catch (_) {}
            if (def) toast('🏆 ' + def.icon + ' ' + def.name, def.desc + ' (' + countAch() + '/15)');
            return true;
        } catch (_) { return false; }
    }
    function countAch() {
        try {
            var n = 0;
            for (var i = 0; i < ACH.length; i++) { if (achUnlocked[ACH[i].id]) n++; }
            return n;
        } catch (_) { return 0; }
    }

    /* NEW MECHANIC: once-per-run "Anchor of Dawn" revive. The base core
     * tick/doAction are closure-private, so api wrappers cannot intercept
     * keyboard/touch play; polling instead mutates only fields the base
     * game itself reads (hp, maxHp, over, win, paradox, doom, ward,
     * potions) when a tracked run flips to over-without-win. */
    function anchorOfDawn(s) {
        try {
            if (!s || typeof s !== 'object') return false;
            if (s.over !== true || s.win === true) return false;
            if (!tracked || tracked.revived) return false;
            if (typeof s.hp !== 'number' || s.hp > 0) return false;
            var maxHp = (typeof s.maxHp === 'number' && s.maxHp > 0) ? s.maxHp : 20;
            s.hp = Math.ceil(maxHp / 2);
            s.over = false;
            s.win = false;
            if (typeof s.paradox === 'number') s.paradox = Math.min(s.paradox, 50);
            s.doom = 0;
            s.ward = 2;
            if (typeof s.potions === 'number') s.potions = s.potions + 1;
            if (tracked) tracked.revived = true;
            bump('revives', 1);
            unlock('survivor');
            toast('🌅 Anchor of Dawn', 'Death swallowed! Half HP, paradox 50, +1 potion.');
            return true;
        } catch (_) { return false; }
    }

    /* seeded daily challenge (day-of-year picked loadout) */
    var DAILY_POOL = null;
    try {
        DAILY_POOL = [{ universe: 'void', cls: 'warden' }, { universe: 'bloom', cls: 'putter' }, { universe: 'static', cls: 'drifter' }, { universe: 'echo', cls: 'putter' }, { universe: 'dream', cls: 'warden' }, { universe: 'prime', cls: 'drifter' }, { universe: 'void', cls: 'putter' }];
    } catch (_) { DAILY_POOL = []; }
    function dayOfYear(d) {
        try {
            var t = (d instanceof Date) ? d : new Date();
            var start = new Date(t.getFullYear(), 0, 0);
            return Math.floor((t - start) / 86400000);
        } catch (_) { return 1; }
    }
    function dailyLoadout(d) {
        try {
            if (!DAILY_POOL || !DAILY_POOL.length) return null;
            var idx = ((dayOfYear(d) - 1) % DAILY_POOL.length + DAILY_POOL.length) % DAILY_POOL.length;
            return DAILY_POOL[idx];
        } catch (_) { return null; }
    }
    function applyDailyToMenu() {
        // Clicks the menu's own pick buttons (their handlers own the closure
        // vars), so base flow is untouched.
        try {
            if (!settings || !settings.daily) return false;
            var loadout = dailyLoadout();
            if (!loadout) return false;
            var up = null, cp = null;
            try {
                up = document.querySelector('#gg5dUniversePick [data-universe="' + loadout.universe + '"]');
                cp = document.querySelector('#gg5dClassPick [data-class="' + loadout.cls + '"]');
            } catch (_) {}
            try { if (up && up.click) up.click(); } catch (_) {}
            try { if (cp && cp.click) cp.click(); } catch (_) {}
            return true;
        } catch (_) { return false; }
    }

    /* tutorial bar, field guide, settings panel, daily toggle */
    var tutBar = null;
    function ensureTutorial() {
        try {
            if (!settings || settings.seenTutorial) return;
            if (tutBar && tutBar.parentNode) return;
            var menu = el('gg5dMenu');
            if (!menu || !menu.parentNode) return;
            tutBar = mk('div', 'margin:10px auto;max-width:640px;padding:10px;border-radius:10px;background:#101826;border:2px solid #22d3ee;color:#d8f4ff;font:600 13px/1.5 sans-serif;');
            if (!tutBar) return;
            var span = mk('span', '', '👋 TRANSCEND starts a run · U hop · Space putt · F attack · R ability · H potion (Shift+H guide) · T rewind. Chain hops for combo, watch paradox!');
            if (span) tutBar.appendChild(span);
            var btn = mk('button', 'margin-left:10px;padding:4px 10px;border-radius:8px;border:1px solid #22d3ee;background:#0b2530;color:#d8f4ff;cursor:pointer;font-weight:800;', 'Got it');
            if (btn) {
                btn.addEventListener('click', function () {
                    try { settings.seenTutorial = true; persist(); } catch (_) {}
                    try { if (tutBar && tutBar.parentNode) tutBar.parentNode.removeChild(tutBar); } catch (_) {}
                });
                tutBar.appendChild(btn);
            }
            menu.parentNode.insertBefore(tutBar, menu);
        } catch (_) {}
    }

    var guide = null;
    function guideOpen() { try { return !!(guide && guide.parentNode); } catch (_) { return false; } }
    function toggleGuide(force) {
        try {
            var show = (typeof force === 'boolean') ? force : !guideOpen();
            if (!show) {
                try { if (guide && guide.parentNode) guide.parentNode.removeChild(guide); } catch (_) {}
                return false;
            }
            if (guideOpen()) return true;
            guide = mk('div', 'position:fixed;left:5vw;top:8vh;z-index:10070;width:90vw;max-width:560px;max-height:84vh;overflow:auto;padding:14px;border-radius:12px;background:#14100a;border:2px solid #cba55c;color:#f3e2b3;font:500 13px/1.5 sans-serif;');
            if (!guide) return false;
            guide.setAttribute('role', 'dialog');
            var rows = [];
            try {
                rows.push('<h2 style="margin:0 0 6px;font-size:18px;">📖 Field Guide</h2>');
                rows.push('<p style="margin:0 0 8px;">4D hypercube golf, 6 universes. Hops build <b>chain → combo</b> (x8 max), cost <b>paradox</b> (8 + 6×chain). At 100 a <b>doom clock</b> starts; Void/Static collapse fast.</p>');
                var b = base();
                if (b && b.UNIVERSES) {
                    rows.push('<b>Universes</b><ul style="margin:4px 0 8px;padding-left:18px;">');
                    for (var i = 0; i < b.UNIVERSES.length; i++) {
                        var u = b.UNIVERSES[i];
                        rows.push('<li>' + u.emoji + ' <b>' + u.name + '</b> — ' + (u.blurb || '') + '</li>');
                    }
                    rows.push('</ul>');
                }
                if (b && b.CLASSES) {
                    rows.push('<b>Classes</b><ul style="margin:4px 0 8px;padding-left:18px;">');
                    for (var k in b.CLASSES) {
                        if (Object.hasOwnProperty.call(b.CLASSES, k)) {
                            var c = b.CLASSES[k];
                            rows.push('<li><b>' + k + '</b> — ' + (c.ability ? c.ability.name : '') + '</li>');
                        }
                    }
                    rows.push('</ul>');
                }
                rows.push('<b>Keys</b>: U hop · Space putt · F attack · R ability · H potion · Q/E step · T rewind · Shift+H guide.');
                rows.push('<br><b>DLC</b>: Anchor of Dawn revives you once per run. Daily challenge forces a seeded loadout. Achievements: ' + countAch() + '/15.');
            } catch (_) {}
            try { guide.innerHTML = rows.join(''); } catch (_) {}
            var close = mk('button', 'margin-top:10px;padding:6px 12px;border-radius:8px;border:1px solid #cba55c;background:#241d14;color:#f3d487;font-weight:800;cursor:pointer;', 'Close (H)');
            if (close) {
                close.addEventListener('click', function () { try { toggleGuide(false); } catch (_) {} });
                guide.appendChild(close);
            }
            try { document.body.appendChild(guide); } catch (_) { return false; }
            return true;
        } catch (_) { return false; }
    }

    var dlcPanel = null;
    function ensurePanel() {
        try {
            if (dlcPanel && dlcPanel.parentNode) return;
            var menu = el('gg5dMenu');
            var anchor = menu || el('gg5dWrap') || document.body;
            if (!anchor || !anchor.parentNode) anchor = document.body;
            dlcPanel = mk('div', 'margin:10px auto;max-width:640px;padding:8px;border-radius:10px;background:#14100a;border:1px solid #6b5a33;color:#e8d5a3;font:600 12px/1.6 sans-serif;');
            if (!dlcPanel) return;
            var line1 = mk('div', '', '🧩 DLC · ' + countAch() + '/15 · Dawn ready');
            if (line1) dlcPanel.appendChild(line1);
            var row = mk('div', 'display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;', '');
            if (row) {
                var mkBtn = function (label, on, cb) {
                    try {
                        var x = mk('button', 'padding:4px 10px;border-radius:8px;border:1px solid #cba55c;background:' + (on ? '#3a2f18' : '#241d14') + ';color:#f3d487;cursor:pointer;font-weight:700;', label + (on ? ' ✓' : ''));
                        if (!x) return null;
                        x.addEventListener('click', function () { try { cb(); } catch (_) {} });
                        return x;
                    } catch (_) { return null; }
                };
                var bMotion = mkBtn('🎞️ Reduce motion', !!(settings && settings.motion), function () {
                    try { settings.motion = !settings.motion; persist(); applyContrastMotion(); refreshPanel(); } catch (_) {}
                });
                var bContrast = mkBtn('🔆 High contrast', !!(settings && settings.contrast), function () {
                    try { settings.contrast = !settings.contrast; persist(); applyContrastMotion(); refreshPanel(); } catch (_) {}
                });
                var bDaily = mkBtn('📅 Daily challenge', !!(settings && settings.daily), function () {
                    try {
                        settings.daily = !settings.daily; persist();
                        if (settings.daily) { applyDailyToMenu(); bump('dailyPlays', 0); }
                        refreshPanel();
                    } catch (_) {}
                });
                var bGuide = mkBtn('📖 Field guide', false, function () { try { toggleGuide(); } catch (_) {} });
                if (bMotion) row.appendChild(bMotion);
                if (bContrast) row.appendChild(bContrast);
                if (bDaily) row.appendChild(bDaily);
                if (bGuide) row.appendChild(bGuide);
                var dl = null;
                try {
                    var lo = dailyLoadout();
                    dl = mk('div', 'width:100%;opacity:.85;', '📅 Day ' + dayOfYear() + ': ' + (lo ? lo.universe + '/' + lo.cls : '—'));
                } catch (_) {}
                if (dl) row.appendChild(dl);
            }
            dlcPanel.appendChild(row);
            try { anchor.parentNode.insertBefore(dlcPanel, anchor.nextSibling); } catch (_) {}
        } catch (_) {}
    }
    function refreshPanel() {
        try { if (dlcPanel && dlcPanel.parentNode) { try { dlcPanel.parentNode.removeChild(dlcPanel); } catch (_) {} dlcPanel = null; } } catch (_) {}
        try { ensurePanel(); } catch (_) {}
    }

    /* settings: canvas contrast filter + motion/pause renderer wrap */
    function applyContrastMotion() {
        try {
            var c = el('gg5dCanvas');
            if (!c || !c.style) return;
            if (settings && settings.contrast) {
                try { c.style.filter = 'contrast(1.35) saturate(1.25) brightness(1.08)'; } catch (_) {}
            } else {
                try { c.style.filter = ''; } catch (_) {}
            }
        } catch (_) {}
    }
    var wrappedRenderer = false;
    function wrapRenderer() {
        // Wraps the world-art renderer: reduce-motion skips alternate
        // frames, hidden tabs skip rendering. Call-through; bail if missing.
        try {
            if (wrappedRenderer) return;
            var art = null;
            try { art = window.GraveGainWorldArt || null; } catch (_) { art = null; }
            if (!art || typeof art.multiverse !== 'function') return;
            var orig = art.multiverse;
            var frame = 0;
            art.multiverse = function () {
                try {
                    try { if (typeof document !== 'undefined' && document.hidden) return; } catch (_) {}
                    frame += 1;
                    if (settings && settings.motion && (frame % 2 === 0)) return;
                    return orig.apply(art, arguments);
                } catch (_) {
                    try { return orig.apply(art, arguments); } catch (_) { return undefined; }
                }
            };
            wrappedRenderer = true;
        } catch (_) {}
    }

    /* pass-through wrappers on the public api (call through first) */
    var wrappedApi = false;
    function wrapOne(b, name) {
        try {
            if (typeof b[name] !== 'function' || b[name].__dlcWrapped) return;
            var orig = b[name];
            var w = function () { try { return orig.apply(b, arguments); } catch (_) { return undefined; } };
            try { w.__dlcWrapped = true; } catch (_) {}
            b[name] = w;
        } catch (_) {}
    }
    function wrapApi() {
        try {
            var b = base();
            if (!b || wrappedApi) return;
            var names = ['newRun', 'tick', 'hop', 'score', 'doAction', 'startRun'];
            for (var i = 0; i < names.length; i++) { try { wrapOne(b, names[i]); } catch (_) {} }
            wrappedApi = true;
        } catch (_) {}
    }

    /* run report card appended to the game-over screen */
    function dlcScore(s) {
        try {
            var b = base();
            if (b && typeof b.score === 'function') { try { return b.score(s); } catch (_) {} }
            return (s.gold || 0) + (s.hops || 0) * 2 + (s.kills || 0) * 2 + (s.level || 1) * 10 + (s.win ? 100 : 0);
        } catch (_) { return 0; }
    }
    function ensureReport(s) {
        try {
            if (!s || !tracked || tracked.reported) return;
            var card = el('gg5dBannerCard') || el('gg5dBanner');
            if (!card) return;
            var div = mk('div', 'margin-top:10px;padding:10px;border-radius:10px;background:#101826;border:1px solid #22d3ee;color:#d8f4ff;font:600 12px/1.6 sans-serif;', '');
            if (!div) return;
            try { div.setAttribute('data-dlc-report', '1'); } catch (_) {}
            var lines = [];
            try {
                lines.push('🧩 DLC report — ' + (s.win ? 'TRANSCENDED 🌌' : 'over at Hole ' + ((s.hole | 0) + 1) + '/10'));
                lines.push('score ' + dlcScore(s) + ' · gold ' + (s.gold | 0) + ' · hops ' + (s.hops | 0) + ' · kills ' + (s.kills | 0) + ' · Lv' + (s.level || 1));
                lines.push((s.cls || '?') + '/' + (s.universe || '?') + ' · paradox ' + (s.paradox | 0) + ' · Dawn: ' + (tracked.revived ? 'spent 🌅' : 'ready'));
                lines.push('ach ' + countAch() + '/15 · best ' + (stats.best | 0) + ' · wins ' + (stats.wins | 0) + '/' + (stats.runs | 0));
            } catch (_) {}
            try { div.textContent = lines.join(' · '); } catch (_) {}
            try { card.appendChild(div); } catch (_) {}
            var banner = el('gg5dBanner');
            try { if (banner && !s.win) { banner.className = 'on'; } } catch (_) {}
            if (!s.win) {
                try { var t = el('gg5dBannerTitle'); if (t && !t.textContent) t.textContent = '💀 RUN COLLAPSED'; } catch (_) {}
                try { var x = el('gg5dBannerText'); if (x && !x.textContent) x.textContent = 'The paradox took its toll.' + (tracked.revived ? ' Dawn spent.' : ''); } catch (_) {}
            }
            tracked.reported = true;
        } catch (_) {}
    }

    /* 400ms event-detection poll */
    function onNewRun(s) {
        try {
            bump('runs', 1);
            try {
                if (s.cls) { stats.classesSeen[s.cls] = true; lsSet(K_STATS, stats); }
                if (s.universe) { stats.universesSeen[s.universe] = true; lsSet(K_STATS, stats); }
            } catch (_) {}
            if (settings && settings.daily) bump('dailyPlays', 1);
        } catch (_) {}
    }
    function poll() {
        try {
            var s = liveRun();
            if (!s) {
                try { tracked.run = null; } catch (_) {}
                return;
            }
            var isNew = false;
            try { isNew = (tracked.run !== s); } catch (_) { isNew = true; }
            if (isNew) {
                try {
                    tracked.run = s;
                    tracked.revived = false;
                    tracked.reported = false;
                    prev.hole = s.hole | 0; prev.hops = s.hops | 0; prev.kills = s.kills | 0;
                    prev.level = s.level || 1;
                    prev.over = false; prev.win = false;
                    prev.paradox = s.paradox | 0; prev.chain = s.chain | 0; prev.combo = s.combo || 1;
                    prev.doom = s.doom | 0; prev.universe = s.universe || '';
                    prev.seenU = {};
                    if (s.universe) prev.seenU[s.universe] = true;
                } catch (_) {}
                try { onNewRun(s); } catch (_) {}
            }
            var hole = 0, hops = 0, kills = 0, level = 1;
            try {
                hole = s.hole | 0; hops = s.hops | 0; kills = s.kills | 0;
                level = s.level || 1;
            } catch (_) {}
            try {
                if (hops > (prev.hops | 0)) { bump('hops', hops - (prev.hops | 0)); unlock('hop-once'); }
                if (kills > (prev.kills | 0)) { bump('kills', kills - (prev.kills | 0)); }
                if (hole > (prev.hole | 0)) { bump('holes', hole - (prev.hole | 0)); unlock('hole-one'); }
                if (level > (prev.level || 1)) { bump('levels', level - (prev.level || 1)); }
            } catch (_) {}
            try {
                if ((s.strokes | 0) > 0 || (s.travel || 0) > 0) unlock('first-strike');
                if ((s.chain | 0) >= 3) unlock('chain3');
                if ((s.combo || 1) >= 4) unlock('combo4');
                if (typeof s.paradox === 'number' && s.paradox >= 80 && !(s.doom > 0)) unlock('paradox-edge');
                if (hole >= 4) unlock('halfway');
                if (kills >= 5) unlock('slayer');
                if (kills >= 10) unlock('exterminator');
                if (level >= 3) unlock('level3');
            } catch (_) {}
            try {
                if (s.universe && !prev.seenU[s.universe]) {
                    prev.seenU[s.universe] = true;
                    try { stats.universesSeen[s.universe] = true; lsSet(K_STATS, stats); } catch (_) {}
                }
                var nSeen = 0;
                try { for (var k in prev.seenU) { if (Object.hasOwnProperty.call(prev.seenU, k)) nSeen++; } } catch (_) {}
                if (nSeen >= 4) unlock('multiverse-tour');
            } catch (_) {}
            // Rewind echo spent: puttEcho snapshot consumed, paradox +12.
            try {
                if (prev.hadEcho && !s.puttEcho && (prev.paradox | 0) < (s.paradox | 0)) {
                    bump('rewinds', 1); unlock('rewind-time');
                }
                prev.hadEcho = !!s.puttEcho;
            } catch (_) {}
            // Paradox vented downward.
            try {
                if (typeof s.paradox === 'number' && (s.paradox | 0) < (prev.paradox | 0) - 3) unlock('vent-master');
            } catch (_) {}
            // Doom hit zero while alive => survived a collapse.
            try {
                if ((prev.doom | 0) > 0 && (s.doom | 0) <= 0 && !s.over) {
                    bump('collapses', 1); unlock('survivor');
                }
            } catch (_) {}
            // The one mechanic: swallow lethal ends once per run.
            try {
                if (s.over === true && s.win !== true) anchorOfDawn(s);
            } catch (_) {}
            // Run-end bookkeeping + report card.
            try {
                if (s.over === true && prev.over !== true) {
                    if (s.win === true) { bump('wins', 1); unlock('transcend'); }
                    else bump('losses', 1);
                    var sc = 0;
                    try { sc = dlcScore(s); } catch (_) {}
                    try {
                        if (sc > (stats.best | 0)) { stats.best = sc; lsSet(K_STATS, stats); }
                    } catch (_) {}
                    try { ensureReport(s); } catch (_) {}
                } else if (s.over === true && tracked && !tracked.reported) {
                    try { ensureReport(s); } catch (_) {}
                }
            } catch (_) {}
            try {
                prev.hole = hole; prev.hops = hops; prev.kills = kills;
                prev.level = level;
                prev.over = !!s.over; prev.win = !!s.win;
                prev.paradox = s.paradox | 0; prev.chain = s.chain | 0; prev.combo = s.combo || 1;
                prev.doom = s.doom | 0; prev.universe = s.universe || '';
            } catch (_) {}
        } catch (_) {}
    }

    /* key handling: H opens guide only when it cannot eat a potion */
    function bindKeys() {
        try {
            document.addEventListener('keydown', function (ev) {
                try {
                    if (!ev || ev.repeat) return;
                    var t = null;
                    try { t = ev.target; } catch (_) {}
                    try {
                        if (t && t.closest && t.closest('button, input, textarea, select, [contenteditable]')) return;
                    } catch (_) {}
                    var k = null;
                    try { k = ev.key; } catch (_) {}
                    if (k !== 'h' && k !== 'H' && k !== '?') return;
                    // Base potions on H mid-run: guide uses Shift+H there.
                    var s = null;
                    try { s = liveRun(); } catch (_) {}
                    var live = false;
                    try { live = !!(s && !s.over); } catch (_) {}
                    var shift = false;
                    try { shift = !!ev.shiftKey; } catch (_) {}
                    if (k === '?' || shift || !live) {
                        try { if (ev.preventDefault) ev.preventDefault(); } catch (_) {}
                        toggleGuide();
                    }
                } catch (_) {}
            });
        } catch (_) {}
    }

    /* boot (idempotent, all fail-open) */
    var booted = false;
    function boot() {
        try {
            if (booted) return;
            booted = true;
            try { wrapApi(); } catch (_) {}
            try { wrapRenderer(); } catch (_) {}
            try { applyContrastMotion(); } catch (_) {}
            try { ensureTutorial(); } catch (_) {}
            try { ensurePanel(); } catch (_) {}
            try { bindKeys(); } catch (_) {}
            try { if (settings && settings.daily) applyDailyToMenu(); } catch (_) {}
            try { setInterval(function () { try { poll(); } catch (_) {} }, 400); } catch (_) {}
            try { setTimeout(function () { try { wrapRenderer(); } catch (_) {} try { wrapApi(); } catch (_) {} }, 2500); } catch (_) {}
        } catch (_) {}
    }

    var api = null;
    try {
        api = {
            VERSION: '0.1.0-dlc',
            achievements: ACH,
            unlocked: achUnlocked,
            stats: stats,
            settings: settings,
            unlock: unlock,
            toggleGuide: toggleGuide,
            dailyLoadout: dailyLoadout,
            boot: boot
        };
    } catch (_) { api = null; }
    try { if (api) window.GraveGain5DDLC = api; } catch (_) {}

    try {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
        else boot();
    } catch (_) {
        try { setTimeout(boot, 0); } catch (_) {}
    }
})();


