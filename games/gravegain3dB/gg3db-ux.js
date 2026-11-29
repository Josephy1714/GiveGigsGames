/* gg3db-ux.js — GraveGain 3dB onboarding-UX DLC (read-only overlay).
 *
 * WHAT: objective-tracker chip, first-run coach marks, boss-incoming banner,
 * low-HP vignette cue, and a run-report appendix line. DOM + CSS + polling
 * only. This file NEVER writes engine state: it only READS window.GraveGainGame
 * (gold, kills, floorIndex, player.hp/maxHp, currentMission) and HUD DOM text,
 * and appends its own namespaced nodes. It never calls initRun/gameOver,
 * never replaces engine functions, never clicks buttons, never touches
 * GraveGain3D_* keys or other DLC keys.
 *
 * WIRING: classic script. Load AFTER the other DLCs:
 *   <script src="gg3db-mech.js" defer></script>
 *   <script src="gg3db-content-tithe.js" defer></script>
 *   <script src="gg3db-ux.js" defer></script>
 * in games/gravegain3dB/index.html.
 *
 * NAMESPACE (reserved, no collisions with GG3DBMech / GG3DBAudio / GG3DB_DLC /
 * GraveGainAAA): window.GG3DBUx, localStorage keys "gg3db-ux-*", DOM ids and
 * classes "gg3db-ux-*". Storage used: "gg3db-ux-coach-v1" (coach seen flag),
 * "gg3db-ux-chip-v1" (tracker chip collapsed flag). Silent bail: any missing
 * DOM/engine dependency disables only the affected widget, never throws.
 */
(function () {
    'use strict';

    /* ---------- 0. silent bail + single-load guard ---------- */
    try {
        if (typeof window === 'undefined' || !window) return;
        if (typeof document === 'undefined' || !document) return;
        if (window.GG3DBUx) return;
    } catch (_) { return; }

    var NS = 'GG3DBUx';
    var VERSION = '1.0.0';
    var STORE_COACH = 'gg3db-ux-coach-v1';
    var STORE_CHIP = 'gg3db-ux-chip-v1';
    var POLL_MS = 500;
    var BANNER_MS = 4500;
    var LOW_HP_FRAC = 0.35;

    /* ---------- 1. tiny safe helpers (never throw) ---------- */
    function $(id) {
        try { return document.getElementById(id); } catch (_) { return null; }
    }
    function isEl(x) {
        try { return !!x && !!x.nodeType && x.nodeType === 1; } catch (_) { return false; }
    }
    function visible(el) {
        try {
            if (!isEl(el)) return false;
            if (el.classList && el.classList.contains('hidden')) return false;
            var cs = null;
            try { cs = window.getComputedStyle(el); } catch (_) { cs = null; }
            if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0')) return false;
            var r = null;
            try { r = el.getBoundingClientRect(); } catch (_) { r = null; }
            if (r && r.width === 0 && r.height === 0) return false;
            return true;
        } catch (_) { return false; }
    }
    function txt(el) {
        try { return (el && el.textContent !== undefined && el.textContent !== null) ? String(el.textContent) : ''; }
        catch (_) { return ''; }
    }
    function num(v, dflt) {
        try { var n = Number(v); return isFinite(n) ? n : dflt; } catch (_) { return dflt; }
    }
    function esc(s) {
        try {
            return String(s === undefined || s === null ? '' : s)
                .replace(/&/g, '&amp;').replace(/</g, '&lt;')
                .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        } catch (_) { return ''; }
    }
    function storeGet(k) {
        try { return window.localStorage.getItem(k); } catch (_) { return null; }
    }
    function storeSet(k, v) {
        try { window.localStorage.setItem(k, v); return true; } catch (_) { return false; }
    }
    /* Read-only handle on the live game. Shape mirrors engine/game-runtime.js:
       { gold, kills, floorIndex, player:{hp,maxHp,isDead}, currentMission,
         initRun, gameOver, audio }. We only READ fields; never call methods. */
    function game() {
        try {
            var g = window.GraveGainGame;
            if (g && typeof g === 'object' && typeof g.gameOver === 'function') return g;
        } catch (_) { /* ignore */ }
        return null;
    }
    function clamp(v, lo, hi) {
        try {
            v = num(v, lo); lo = num(lo, 0); hi = num(hi, 1);
            if (v < lo) return lo; if (v > hi) return hi; return v;
        } catch (_) { return lo; }
    }

    /* ---------- 2. stylesheet (ids/classes: gg3db-ux-*) ---------- */
    var CSS_TEXT = [
        '#gg3db-ux-chip{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:6400;',
        'max-width:min(620px,92vw);padding:8px 14px;border-radius:10px;text-align:center;',
        'background:rgba(8,8,20,.82);border:1px solid #a855f7;color:#f5e9ff;',
        "font-family:'Orbitron',sans-serif;font-size:.78rem;letter-spacing:.02em;",
        'box-shadow:0 0 18px rgba(168,85,247,.35);pointer-events:auto;cursor:default}',
        '#gg3db-ux-chip .gg3db-ux-chip-goal{display:block;font-weight:700}',
        '#gg3db-ux-chip .gg3db-ux-chip-sub{display:block;margin-top:2px;font-size:.68rem;color:#c9b8ff}',
        '#gg3db-ux-chip.gg3db-ux-boss{border-color:#ef4444;box-shadow:0 0 22px rgba(239,68,68,.55)}',
        '#gg3db-ux-chip.gg3db-ux-extract{border-color:#22c55e;box-shadow:0 0 22px rgba(34,197,94,.5)}',
        '#gg3db-ux-chip.gg3db-ux-low{border-color:#f59e0b;box-shadow:0 0 22px rgba(245,158,11,.55)}',
        '#gg3db-ux-chip .gg3db-ux-chip-x{margin-left:10px;color:#c9b8ff;background:none;border:none;cursor:pointer;font-size:.8rem}',
        '#gg3db-ux-coach{position:fixed;z-index:6500;max-width:300px;padding:12px 14px;border-radius:10px;',
        'background:rgba(10,10,26,.95);border:1px solid #38bdf8;color:#eaf6ff;',
        "font-family:sans-serif;font-size:.82rem;line-height:1.45;box-shadow:0 0 20px rgba(56,189,248,.4)}",
        '#gg3db-ux-coach h4{margin:0 0 6px 0;font-size:.9rem;color:#7dd3fc}',
        '#gg3db-ux-coach .gg3db-ux-coach-row{display:flex;gap:8px;margin-top:10px;align-items:center}',
        '#gg3db-ux-coach button{flex:1;padding:6px 10px;border-radius:6px;border:1px solid #38bdf8;',
        'background:#0c4a6e;color:#fff;cursor:pointer;font-size:.78rem}',
        '#gg3db-ux-coach .gg3db-ux-coach-dots{color:#7dd3fc;font-size:.72rem;white-space:nowrap}',
        '#gg3db-ux-bossbanner{position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:6450;',
        'padding:10px 26px;border-radius:12px;background:rgba(60,4,4,.9);border:2px solid #ef4444;color:#fff;',
        "font-family:'Orbitron',sans-serif;font-size:1.05rem;font-weight:700;letter-spacing:.06em;",
        'box-shadow:0 0 30px rgba(239,68,68,.7);text-align:center;pointer-events:none}',
        '#gg3db-ux-lowhp{position:fixed;inset:0;z-index:6300;pointer-events:none;opacity:0;transition:opacity .25s;',
        'background:radial-gradient(ellipse at center,transparent 42%,rgba(220,20,20,.55) 100%)}',
        '#gg3db-ux-lowhp.gg3db-ux-on{animation:gg3db-ux-pulse 1.1s ease-in-out infinite}',
        '@keyframes gg3db-ux-pulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.5)}}',
        '.gg3db-ux-report{margin-top:12px;padding:8px 12px;border-radius:8px;font-size:.78rem;text-align:center;',
        'background:rgba(56,189,248,.08);border:1px dashed #38bdf8;color:#bae6fd}',
        '@media (max-width:700px){#gg3db-ux-chip{font-size:.66rem;top:auto;bottom:118px}',
        '#gg3db-ux-bossbanner{font-size:.85rem;top:52px}}'
    ].join('\n');
    function ensureCss() {
        try {
            if ($('gg3db-ux-css')) return true;
            var st = null;
            try { st = document.createElement('style'); } catch (_) { return false; }
            if (!st) return false;
            try { st.id = 'gg3db-ux-css'; st.type = 'text/css'; } catch (_) { /* ignore */ }
            try {
                if (st.styleSheet) st.styleSheet.cssText = CSS_TEXT;
                else st.appendChild(document.createTextNode(CSS_TEXT));
            } catch (_) { return false; }
            try {
                var h = document.head || document.getElementsByTagName('head')[0];
                if (h && h.appendChild) h.appendChild(st);
                else if (document.documentElement) document.documentElement.appendChild(st);
                else return false;
            } catch (_) { return false; }
            return true;
        } catch (_) { return false; }
    }
    function mk(id, tag, cls, parent) {
        try {
            var old = $(id);
            if (old) return old;
            var n = null;
            try { n = document.createElement(tag || 'div'); } catch (_) { return null; }
            if (!n) return null;
            try { n.id = id; } catch (_) { /* ignore */ }
            try { if (cls) n.className = cls; } catch (_) { /* ignore */ }
            try {
                var p = parent || document.body;
                if (p && p.appendChild) p.appendChild(n);
                else return null;
            } catch (_) { return null; }
            return n;
        } catch (_) { return null; }
    }

    /* ---------- 3. objective tracker chip ---------- */
    var chipEl = null, chipGoalEl = null, chipSubEl = null;
    var bossSeenOpen = false; /* boss bar was visible at least once this run */
    var lastFloor = -1;
    function runActive() {
        try {
            var main = $('gameMain');
            if (!visible(main)) return false;
            var overlays = ['mainMenuScreen', 'charSelectScreen', 'hubScreen', 'pauseScreen', 'gameOverScreen', 'levelUpScreen', 'settingsScreen', 'storyMissionScreen', 'storyDialogueScreen', 'gg3dbRecordsScreen'];
            for (var i = 0; i < overlays.length; i++) {
                try { if (visible($(overlays[i]))) return false; } catch (_) { /* ignore */ }
            }
            return true;
        } catch (_) { return false; }
    }
    function bossVisible() {
        try { return visible($('bossBarContainer')); } catch (_) { return false; }
    }
    function bossName() {
        try {
            var t = txt($('bossName')).replace(/\s+/g, ' ').trim();
            return t || 'BOSS';
        } catch (_) { return 'BOSS'; }
    }
    function hpFrac(g) {
        try {
            if (!g || !g.player) return 1;
            var hp = num(g.player.hp, -1), mx = num(g.player.maxHp, -1);
            if (hp < 0 || mx <= 0) {
                var ht = txt($('hudHpText')); /* fallback: "82/100" HUD text */
                var m = null;
                try { m = /([\d.]+)\s*\/\s*([\d.]+)/.exec(ht); } catch (_) { m = null; }
                if (m) { hp = num(m[1], -1); mx = num(m[2], -1); }
            }
            if (hp < 0 || mx <= 0) return 1;
            return clamp(hp / mx, 0, 1);
        } catch (_) { return 1; }
    }
    function missionGoal(g) {
        try {
            var m = g ? g.currentMission : null;
            if (m && typeof m === 'object') {
                var title = '';
                try { title = String(m.title || m.id || 'Contract'); } catch (_) { title = 'Contract'; }
                var objs = null;
                try { objs = Array.isArray(m.objectives) ? m.objectives : null; } catch (_) { objs = null; }
                if (objs && objs.length) {
                    for (var i = 0; i < objs.length; i++) {
                        try {
                            var o = objs[i];
                            if (!o) continue;
                            var done = !!o.done;
                            try {
                                if (o.count !== undefined && o.count !== null) done = num(o.current, 0) >= num(o.count, 0);
                            } catch (_) { /* ignore */ }
                            if (!done) {
                                var d = '';
                                try { d = String(o.desc || o.text || o.id || 'objective'); } catch (_) { d = 'objective'; }
                                return '◈ ' + title + ' — ' + d;
                            }
                        } catch (_) { /* ignore row */ }
                    }
                    return '◈ ' + title + ' — complete ✔';
                }
                return '◈ ' + title + ' — complete the objective';
            }
        } catch (_) { /* fall through */ }
        return 'Clear hostiles · find the ⬇ portal to descend';
    }
    function ensureChip() {
        try {
            if (chipEl && chipGoalEl && chipSubEl) return true;
            var c = mk('gg3db-ux-chip', 'div', null, document.body);
            if (!c) return false;
            var goal = null, sub = null, x = null;
            try {
                goal = document.createElement('span');
                goal.className = 'gg3db-ux-chip-goal';
                c.appendChild(goal);
            } catch (_) { return false; }
            try {
                sub = document.createElement('span');
                sub.className = 'gg3db-ux-chip-sub';
                c.appendChild(sub);
            } catch (_) { /* sub optional */ }
            try {
                x = document.createElement('button');
                x.className = 'gg3db-ux-chip-x';
                x.type = 'button';
                x.title = 'Hide tracker (restores next run)';
                x.textContent = '✕';
                x.addEventListener('click', function () {
                    try { collapseChip(true); } catch (_) { /* ignore */ }
                });
                c.appendChild(x);
            } catch (_) { /* close btn optional */ }
            chipEl = c; chipGoalEl = goal; chipSubEl = sub;
            return true;
        } catch (_) { return false; }
    }
    function collapseChip(hidden) {
        try {
            if (hidden) storeSet(STORE_CHIP, '1');
            else { try { window.localStorage.removeItem(STORE_CHIP); } catch (_) { /* ignore */ } }
            if (chipEl && chipEl.style) chipEl.style.display = hidden ? 'none' : '';
        } catch (_) { /* ignore */ }
    }
    function chipCollapsed() {
        try { return storeGet(STORE_CHIP) === '1'; } catch (_) { return false; }
    }
    function tickChip(g) {
        try {
            if (!runActive()) {
                try { if (chipEl && chipEl.style) chipEl.style.display = 'none'; } catch (_) { /* ignore */ }
                return;
            }
            if (chipCollapsed()) return;
            if (!ensureChip()) return;
            try { if (chipEl.style) chipEl.style.display = ''; } catch (_) { /* ignore */ }
            var floor = -1;
            try { floor = g ? num(g.floorIndex, -1) : -1; } catch (_) { floor = -1; }
            if (floor < 0) {
                var ft = txt($('hudFloorText')); /* fallback: "Layer 3" HUD text */
                try {
                    var fm = /(\d+)/.exec(ft);
                    if (fm) floor = num(fm[1], -1);
                } catch (_) { /* ignore */ }
            }
            if (floor > 0 && floor !== lastFloor) {
                lastFloor = floor;
                bossSeenOpen = false; /* new layer resets boss memory */
                try { collapseChip(false); } catch (_) { /* re-show each layer */ }
            }
            var boss = false;
            try { boss = bossVisible(); } catch (_) { boss = false; }
            if (boss) bossSeenOpen = true;
            var frac = 1;
            try { frac = hpFrac(g); } catch (_) { frac = 1; }
            var goal = '', sub = '', mode = '';
            try {
                if (boss) {
                    goal = '⚠ BOSS — ' + bossName();
                    sub = 'Dodge the telegraphs · Q drinks a potion · elites drop 🔫 caches';
                    mode = 'gg3db-ux-boss';
                } else if (bossSeenOpen) {
                    goal = 'Boss down ✔ — take the ⬇ portal to reach the next layer';
                    sub = 'Progression: your gold carries across floors and is saved when the run ends';
                    mode = 'gg3db-ux-extract';
                } else {
                    goal = 'Layer ' + (floor > 0 ? floor : '?') + ' — ' + missionGoal(g);
                    sub = 'Progression: ⬇ portal = next layer · death ends the run (hub upgrades persist)';
                    mode = '';
                }
            } catch (_) { goal = 'Survive · descend ⬇'; sub = ''; }
            try {
                var rite = window.GG3DB_DLC && window.GG3DB_DLC.daily;
                if (rite && rite.name) sub += (sub ? ' · ' : '') + 'Daily Rite: ' + String(rite.name);
            } catch (_) { /* rite reminder is optional */ }
            if (frac <= LOW_HP_FRAC && boss === false) {
                try {
                    sub = (sub ? sub + ' · ' : '') + 'LOW HP — press Q to heal!';
                    mode = 'gg3db-ux-low';
                } catch (_) { /* ignore */ }
            }
            try { if (chipGoalEl) chipGoalEl.textContent = goal; } catch (_) { /* ignore */ }
            try { if (chipSubEl) chipSubEl.textContent = sub; } catch (_) { /* ignore */ }
            try {
                if (chipEl && chipEl.classList) {
                    chipEl.classList.remove('gg3db-ux-boss', 'gg3db-ux-extract', 'gg3db-ux-low');
                    if (mode) chipEl.classList.add(mode);
                }
            } catch (_) { /* ignore */ }
        } catch (_) { /* chip never breaks the tick */ }
    }

    /* ---------- 4. first-run coach marks (persisted, dismissable) ---------- */
    var COACH_STEPS = [
        { sel: 'gameCanvas', title: '1/5 · Move + look', text: 'WASD moves through the crypt. Mouse looks, LEFT CLICK fires. Hold SHIFT + forward to sprint.' },
        { sel: 'hudWeaponName', title: '2/5 · Guns + loot', text: 'M4, pistol, shotgun to start. 1–4 swaps, R reloads, G grenade. Elites drop 🔫 caches.' },
        { sel: 'btnUsePotion', title: '3/5 · Heal', text: 'This is your potion (or press Q). Screen edges glow red when HP is critical.' },
        { sel: 'hudFloorText', title: '4/5 · The goal', text: 'Each layer: clear hostiles, find the ⬇ portal, descend. The purple chip shows the live goal.' },
        { sel: 'hudNotification', title: '5/5 · Alerts', text: 'Boss warnings and loot alerts land here. Red banner + roar = boss. Good luck down there. ⛏' }
    ];
    var coachEl = null, coachIdx = 0, coachOpen = false;
    function coachSeen() {
        try { return storeGet(STORE_COACH) === 'done'; } catch (_) { return true; }
    }
    function coachDone() {
        try { storeSet(STORE_COACH, 'done'); } catch (_) { /* ignore */ }
        try { closeCoach(); } catch (_) { /* ignore */ }
    }
    function closeCoach() {
        try {
            coachOpen = false;
            if (coachEl && coachEl.parentNode && coachEl.parentNode.removeChild) {
                try { coachEl.parentNode.removeChild(coachEl); } catch (_) { /* ignore */ }
            }
            coachEl = null;
        } catch (_) { coachEl = null; coachOpen = false; }
    }
    function anchorRect(sel) {
        try {
            var t = $(sel);
            if (visible(t)) return t.getBoundingClientRect();
        } catch (_) { /* ignore */ }
        return null;
    }
    function placeCoach() {
        try {
            if (!coachEl) return;
            var step = COACH_STEPS[clamp(coachIdx, 0, COACH_STEPS.length - 1)];
            var r = null;
            try { r = anchorRect(step.sel); } catch (_) { r = null; }
            var vw = 800, vh = 600;
            try { vw = window.innerWidth || vw; vh = window.innerHeight || vh; } catch (_) { /* ignore */ }
            var x = 16, y = vh - 190;
            try {
                if (r) {
                    x = clamp(r.left, 8, Math.max(8, vw - 316));
                    y = r.bottom + 12;
                    if (y + 170 > vh) y = Math.max(8, r.top - 182);
                }
            } catch (_) { /* fallback position */ }
            try { coachEl.style.left = Math.round(x) + 'px'; } catch (_) { /* ignore */ }
            try { coachEl.style.top = Math.round(y) + 'px'; } catch (_) { /* ignore */ }
        } catch (_) { /* ignore */ }
    }
    function renderCoach() {
        try {
            if (!coachEl) return;
            var step = COACH_STEPS[clamp(coachIdx, 0, COACH_STEPS.length - 1)];
            try {
                var h = coachEl.querySelector('[data-ux="t"]');
                if (h) h.textContent = step.title;
            } catch (_) { /* ignore */ }
            try {
                var p = coachEl.querySelector('[data-ux="x"]');
                if (p) p.textContent = step.text;
            } catch (_) { /* ignore */ }
            try {
                var d = coachEl.querySelector('[data-ux="d"]');
                if (d) d.textContent = (coachIdx + 1) + '/' + COACH_STEPS.length;
            } catch (_) { /* ignore */ }
            try {
                var nx = coachEl.querySelector('[data-ux="n"]');
                if (nx) nx.textContent = (coachIdx >= COACH_STEPS.length - 1) ? 'Finish ✓' : 'Next →';
            } catch (_) { /* ignore */ }
            placeCoach();
        } catch (_) { /* ignore */ }
    }
    function openCoach(idx) {
        try {
            closeCoach();
            coachIdx = clamp(idx || 0, 0, COACH_STEPS.length - 1);
            var box = mk('gg3db-ux-coach', 'div', null, document.body);
            if (!box) return false;
            try { box.innerHTML = '<h4 data-ux="t"></h4><div data-ux="x"></div>' +
                '<div class="gg3db-ux-coach-row"><span class="gg3db-ux-coach-dots" data-ux="d"></span>' +
                '<button type="button" data-ux="n">Next →</button>' +
                '<button type="button" data-ux="s">Skip ✕</button></div>'; } catch (_) { return false; }
            try {
                var nx = box.querySelector('[data-ux="n"]');
                if (nx) nx.addEventListener('click', function () {
                    try {
                        if (coachIdx >= COACH_STEPS.length - 1) coachDone();
                        else { coachIdx++; renderCoach(); }
                    } catch (_) { /* ignore */ }
                });
            } catch (_) { /* ignore */ }
            try {
                var sk = box.querySelector('[data-ux="s"]');
                if (sk) sk.addEventListener('click', function () {
                    try { coachDone(); } catch (_) { /* ignore */ }
                });
            } catch (_) { /* ignore */ }
            coachEl = box; coachOpen = true;
            renderCoach();
            return true;
        } catch (_) { return false; }
    }
    function tickCoach(g) {
        try {
            if (coachSeen()) return;
            if (coachOpen) { try { placeCoach(); } catch (_) { /* ignore */ } return; }
            if (!runActive()) return;
            try {
                if (g && num(g.kills, 0) > 4) return; /* engaged already: stay out of the way */
                if (g && num(g.floorIndex, 1) > 1) return;
            } catch (_) { /* ignore */ }
            try { openCoach(0); } catch (_) { /* ignore */ }
        } catch (_) { /* ignore */ }
    }

    /* ---------- 5. boss-incoming banner + low-HP vignette ---------- */
    var bannerEl = null, bannerTimer = 0, bossWas = false;
    function hideBanner() {
        try {
            if (bannerTimer) { try { clearTimeout(bannerTimer); } catch (_) { /* ignore */ } bannerTimer = 0; }
            if (bannerEl && bannerEl.parentNode && bannerEl.parentNode.removeChild) {
                try { bannerEl.parentNode.removeChild(bannerEl); } catch (_) { /* ignore */ }
            }
            bannerEl = null;
        } catch (_) { bannerEl = null; bannerTimer = 0; }
    }
    function showBanner(name) {
        try {
            hideBanner();
            var b = mk('gg3db-ux-bossbanner', 'div', null, document.body);
            if (!b) return;
            try { b.textContent = '⚠ BOSS INCOMING — ' + name; } catch (_) { return; }
            bannerEl = b;
            try {
                bannerTimer = setTimeout(function () {
                    try { hideBanner(); } catch (_) { /* ignore */ }
                }, BANNER_MS);
            } catch (_) { bannerTimer = 0; }
        } catch (_) { /* ignore */ }
    }
    var lowEl = null;
    function tickDanger(g) {
        try {
            var boss = false;
            try { boss = bossVisible(); } catch (_) { boss = false; }
            if (boss && !bossWas) {
                var nm = 'BOSS';
                try { nm = bossName(); } catch (_) { nm = 'BOSS'; }
                try { showBanner(nm); } catch (_) { /* ignore */ }
            }
            if (!boss && bossWas) {
                /* bar gone but banner may still show: leave the timeout to hide it */
                bossWas = false;
            } else if (boss) { bossWas = true; }
            if (!runActive()) {
                try { if (lowEl) lowEl.className = ''; } catch (_) { /* ignore */ }
                try { lowEl.style.opacity = '0'; } catch (_) { /* ignore */ }
                return;
            }
            var frac = 1;
            try { frac = hpFrac(g); } catch (_) { frac = 1; }
            if (!lowEl) {
                try { lowEl = mk('gg3db-ux-lowhp', 'div', null, document.body); } catch (_) { lowEl = null; }
            }
            if (!lowEl) return;
            try {
                if (frac <= LOW_HP_FRAC) {
                    var heat = clamp((LOW_HP_FRAC - frac) / LOW_HP_FRAC, 0.25, 1);
                    lowEl.className = 'gg3db-ux-on';
                    lowEl.style.opacity = String(heat);
                } else {
                    lowEl.className = '';
                    lowEl.style.opacity = '0';
                }
            } catch (_) { /* ignore */ }
        } catch (_) { /* danger widgets never break the tick */ }
    }

    /* ---------- 6. run-report appendix line ---------- */
    var reportDone = false;
    function clearReport() {
        try {
            var olds = null;
            try { olds = document.querySelectorAll ? document.querySelectorAll('.gg3db-ux-report') : null; } catch (_) { olds = null; }
            if (olds && olds.length) {
                for (var i = 0; i < olds.length; i++) {
                    try {
                        var n = olds[i];
                        if (n && n.parentNode && n.parentNode.removeChild) n.parentNode.removeChild(n);
                    } catch (_) { /* ignore row */ }
                }
            }
        } catch (_) { /* ignore */ }
        reportDone = false;
    }
    function tipFor(g, victory) {
        try {
            var floor = g ? num(g.floorIndex, 1) : 1;
            var kills = g ? num(g.kills, 0) : 0;
            if (victory) return 'Extraction complete — spend $UUSD in the Hub armory, then push deeper.';
            if (floor <= 1 && kills < 8) return 'Tip: kite the first rooms, save grenades (G) for elites, heal (Q) before half HP.';
            if (floor <= 2) return 'Tip: the ⬇ portal is the goal — full-clear only if your potion stock allows it.';
            return 'Tip: bosses telegraph — dodge sideways, punish the recovery, grab the 🔫 cache after.';
        } catch (_) { return 'Tip: descend ⬇ to advance; carried gold is saved when the run ends.'; }
    }
    function tickReport(g) {
        try {
            var over = visible($('gameOverScreen'));
            if (!over) { if (reportDone) { try { clearReport(); } catch (_) { /* ignore */ } } return; }
            if (reportDone) return;
            var victory = false;
            try {
                var t = txt($('gameOverTitle'));
                victory = /COMPLETED/i.test(t);
            } catch (_) { victory = false; }
            var floor = '?', kills = '?', gold = '?';
            try {
                var gf = txt($('goFloor')).replace(/\s+/g, ' ').trim();
                if (gf) floor = gf;
                else if (g) floor = 'Layer ' + num(g.floorIndex, 1);
            } catch (_) { /* ignore */ }
            try {
                var gk = txt($('goKills')).replace(/\s+/g, ' ').trim();
                if (gk) kills = gk;
                else if (g) kills = String(num(g.kills, 0));
            } catch (_) { /* ignore */ }
            try {
                var gg = txt($('goGold')).replace(/\s+/g, ' ').trim();
                if (gg) gold = gg;
                else if (g) gold = String(num(g.gold, 0));
            } catch (_) { /* ignore */ }
            var line = '';
            try { line = 'GUIDE — reached ' + floor + ' · ' + kills + ' kills · ' + gold + ' gold · ' + tipFor(g, victory); } catch (_) { return; }
            var screen = $('gameOverScreen');
            if (!screen) return;
            var host = null;
            try { host = screen.querySelector ? (screen.querySelector('.menu-content') || screen) : screen; } catch (_) { host = screen; }
            if (!host || !host.appendChild) return;
            var div = null;
            try { div = document.createElement('div'); } catch (_) { return; }
            if (!div) return;
            try { div.className = 'gg3db-ux-report'; } catch (_) { /* ignore */ }
            try { div.textContent = line; } catch (_) { return; }
            try { host.appendChild(div); } catch (_) { return; }
            reportDone = true;
        } catch (_) { /* report never breaks the tick */ }
    }

    /* ---------- 7. persistent combat records screen ---------- */
    function refreshRecords() {
        try {
            var list = $('gg3dbRecordsList');
            var summary = $('gg3dbRecordsSummary');
            if (!list) return false;
            while (list.firstChild) list.removeChild(list.firstChild);

            var mech = window.GG3DBMech;
            var entries = mech && typeof mech.achievements === 'function' ? mech.achievements() : [];
            entries = Array.isArray(entries) ? entries.slice() : [];
            var dailyDlc = window.GG3DB_DLC;
            var dailyAchievements = [];
            if (dailyDlc) {
                if (typeof dailyDlc.getAchievements === 'function') dailyAchievements = dailyDlc.getAchievements();
                else if (Array.isArray(dailyDlc.achievements)) dailyAchievements = dailyDlc.achievements;
            }
            dailyAchievements = Array.isArray(dailyAchievements) ? dailyAchievements : [];
            dailyAchievements.forEach(function (entry) {
                if (!entry) return;
                entries.push({
                    name: 'Daily Rite · ' + String(entry.name || 'Achievement'),
                    desc: String(entry.desc || ''),
                    unlocked: !!entry.unlocked
                });
            });

            var status = mech && typeof mech.status === 'function' ? mech.status() : null;
            if (summary) {
                var totals = status && status.totals ? status.totals : {};
                var dailyEarned = dailyAchievements.filter(function (entry) { return !!(entry && entry.unlocked); }).length;
                var heraldsSlain = dailyDlc && typeof dailyDlc.heraldsSlain === 'function' ? num(dailyDlc.heraldsSlain(), 0) : 0;
                var titheDays = dailyDlc && typeof dailyDlc.titheDays === 'function' ? num(dailyDlc.titheDays(), 0) : 0;
                summary.textContent = (status && status.trophies ? status.trophies : '0/10') + ' core · ' +
                    dailyEarned + '/' + dailyAchievements.length + ' Daily Rite · ' +
                    num(totals.runs, 0) + ' runs · ' + num(totals.kills, 0) + ' kills · ' +
                    num(totals.bosses, 0) + ' bosses · deepest layer ' + num(totals.maxFloor, 0) +
                    ' · best chain ' + num(totals.bestChain, 0) + ' · ' + num(totals.overdrives, 0) + ' Overdrives · ' +
                    heraldsSlain + ' Heralds · Collector beaten on ' + titheDays + ' days';
            }
            if (!entries.length) {
                var empty = document.createElement('p');
                empty.textContent = 'No combat records are available yet. Start a run to begin earning achievements.';
                list.appendChild(empty);
                return false;
            }
            entries.forEach(function (entry) {
                if (!entry) return;
                var earned = !!entry.unlocked;
                var card = document.createElement('div');
                card.setAttribute('role', 'listitem');
                card.style.cssText = 'padding:12px;border:1px solid ' + (earned ? 'rgba(250,204,21,.7)' : 'rgba(148,163,184,.3)') +
                    ';border-radius:10px;background:' + (earned ? 'rgba(66,45,10,.42)' : 'rgba(15,23,42,.72)');
                var title = document.createElement('div');
                title.style.cssText = 'display:flex;justify-content:space-between;gap:8px;font-weight:700;color:#f8fafc';
                var name = document.createElement('span');
                name.textContent = String(entry.name || 'Achievement');
                var state = document.createElement('span');
                state.textContent = earned ? 'EARNED' : 'LOCKED';
                state.style.cssText = 'font-size:.68rem;letter-spacing:.08em;color:' + (earned ? '#fde68a' : '#94a3b8') + ';white-space:nowrap';
                title.appendChild(name);
                title.appendChild(state);
                var desc = document.createElement('div');
                desc.textContent = String(entry.desc || '');
                desc.style.cssText = 'margin-top:5px;color:#cbd5e1;font-size:.78rem;line-height:1.4';
                card.appendChild(title);
                card.appendChild(desc);
                list.appendChild(card);
            });
            return true;
        } catch (_) { return false; }
    }
    try {
        var recordsButton = $('btnGG3DBRecords');
        var recordsDebriefButton = $('btnGG3DBRecordsFromDebrief');
        var recordsBack = $('btnGG3DBRecordsBack');
        var recordsScreen = $('gg3dbRecordsScreen');
        var recordsReturnScreen = 'mainMenuScreen';
        function openRecords(returnTo) {
            try {
                refreshRecords();
                recordsReturnScreen = returnTo || 'mainMenuScreen';
                var source = $(recordsReturnScreen);
                if (source) source.classList.add('hidden');
                recordsScreen.classList.remove('hidden');
                if (recordsBack && recordsBack.focus) recordsBack.focus();
            } catch (_) { /* keep menus usable */ }
        }
        function closeRecords() {
            try {
                recordsScreen.classList.add('hidden');
                var source = $(recordsReturnScreen);
                if (source) source.classList.remove('hidden');
                var focusTarget = recordsReturnScreen === 'gameOverScreen' ? recordsDebriefButton : recordsButton;
                if (focusTarget && focusTarget.focus) focusTarget.focus();
            } catch (_) { /* keep menus usable */ }
        }
        if (recordsButton && recordsScreen) recordsButton.addEventListener('click', function () { openRecords('mainMenuScreen'); });
        if (recordsDebriefButton && recordsScreen) recordsDebriefButton.addEventListener('click', function () { openRecords('gameOverScreen'); });
        if (recordsBack && recordsScreen) recordsBack.addEventListener('click', closeRecords);
        if (recordsScreen) {
            recordsScreen.addEventListener('click', function (ev) {
                try { if (ev.target === recordsScreen) closeRecords(); } catch (_) { /* optional backdrop dismissal */ }
            });
            recordsScreen.addEventListener('keydown', function (ev) {
                try {
                    if (ev.key === 'Escape') {
                        ev.preventDefault();
                        ev.stopPropagation();
                        if (recordsBack) recordsBack.click();
                    } else if (ev.key === 'Tab') {
                        ev.preventDefault();
                        if (recordsBack && recordsBack.focus) recordsBack.focus();
                    }
                } catch (_) { /* preserve input if focus management fails */ }
            });
        }
    } catch (_) { /* records UI is optional */ }

    /* ---------- 8. daily rite card in the menu challenge panel ---------- */
    var dailyRiteKey = '';
    function tickDailyRite() {
        try {
            var data = window.GG3DB_DLC && window.GG3DB_DLC.daily;
            var host = $('dailyChallengesList');
            if (!data || !host) return;
            var key = String(data.key || data.id || '');
            if (!key) return;
            var card = $('gg3db-ux-daily-rite');
            if (!card) {
                card = document.createElement('section');
                card.id = 'gg3db-ux-daily-rite';
                card.setAttribute('aria-label', 'Daily Rite');
                card.style.cssText = 'margin:10px 0;padding:10px 12px;text-align:left;border:1px solid rgba(168,85,247,.55);border-radius:9px;background:rgba(30,18,50,.72);color:#f5e9ff;line-height:1.45';
                host.appendChild(card);
            }
            if (dailyRiteKey === key && card.dataset.ready === '1') return;
            dailyRiteKey = key;
            card.dataset.ready = '1';
            while (card.firstChild) card.removeChild(card.firstChild);
            var title = document.createElement('strong');
            title.textContent = '🌘 Daily Rite · ' + String(data.name || 'Active');
            title.style.cssText = 'display:block;color:#e9d5ff;font-size:.88rem';
            var desc = document.createElement('span');
            desc.textContent = String(data.desc || 'A new challenge modifier is active today.');
            desc.style.cssText = 'display:block;margin-top:4px;font-size:.76rem;color:#ddd6fe';
            var threshold = document.createElement('span');
            threshold.textContent = 'Tithe Collector: ' + Math.max(1, Math.floor(num(data.minibossKills, 30))) + '+ kills beyond Layer 1.';
            threshold.style.cssText = 'display:block;margin-top:4px;font-size:.72rem;color:#c4b5fd';
            card.appendChild(title);
            card.appendChild(desc);
            card.appendChild(threshold);
        } catch (_) { /* daily panel is optional */ }
    }

    /* ---------- 9. poll loop (read-only) + public handle ---------- */
    var timer = 0;
    function tick() {
        try {
            var g = null;
            try { g = game(); } catch (_) { g = null; }
            try { tickChip(g); } catch (_) { /* ignore */ }
            try { tickCoach(g); } catch (_) { /* ignore */ }
            try { tickDanger(g); } catch (_) { /* ignore */ }
            try { tickReport(g); } catch (_) { /* ignore */ }
            try { tickDailyRite(); } catch (_) { /* ignore */ }
        } catch (_) { /* whole tick never throws */ }
    }
    function replayCoach() {
        try {
            try { window.localStorage.removeItem(STORE_COACH); } catch (_) { /* ignore */ }
            coachIdx = 0;
            try { closeCoach(); } catch (_) { /* ignore */ }
            var g = null;
            try { g = game(); } catch (_) { g = null; }
            if (runActive()) { try { openCoach(0); } catch (_) { /* ignore */ } }
            return true;
        } catch (_) { return false; }
    }
    function dismissAll() {
        try {
            try { coachDone(); } catch (_) { /* ignore */ }
            try { hideBanner(); } catch (_) { /* ignore */ }
            try { collapseChip(true); } catch (_) { /* ignore */ }
            try { if (lowEl) { lowEl.className = ''; lowEl.style.opacity = '0'; } } catch (_) { /* ignore */ }
            return true;
        } catch (_) { return false; }
    }
    try {
        if (ensureCss()) {
            try { timer = setInterval(tick, POLL_MS); } catch (_) { timer = 0; }
            try { tick(); } catch (_) { /* ignore first tick */ }
        }
    } catch (_) { /* stylesheet failed: stay inert */ }
    try {
        window.GG3DBUx = {
            version: VERSION,
            replay: replayCoach,
            dismiss: dismissAll,
            _ns: NS
        };
    } catch (_) { /* export failed: widgets still run */ }
})();
