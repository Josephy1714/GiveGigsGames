/* gg3da-ux.js: DLC "First-Run UX & Run Report" for GraveGain 3dA.
 * Drop-in onboarding layer: objective tracker chip, first-run coach marks,
 * low-HP vignette + boss-incoming banner, run-report appendix on game over.
 *
 * LOAD ORDER: after engine/game-runtime.js, gg3da-content.js and
 * gg3da-mech-streak.js (trailing script tag in index.html).
 * CONTRACT: read-only. DOM + CSS + polling only. Never patches, wraps or
 * calls engine methods; only READS window.GraveGainGame fields
 * (gold, kills, floorIndex, enemies, activeBoss, player.hp/maxHp/potions/xp)
 * and public DOM ids. Every block is try/catch; any failure bails silently.
 * NAMESPACE: window.GG3DAUx only. Storage keys: gg3da-ux-* only.
 * DOM ids: gg3da-ux-* only. No other globals are created.
 */
(function () {
    'use strict';
    try {
        if (typeof window === 'undefined' || typeof document === 'undefined') return;
        if (window._gg3daUxBooted) return;
        window._gg3daUxBooted = true;

        var NS = 'GG3DAUx';
        var VERSION = '1.0.0';
        var KEY_COACH = 'gg3da-ux-coach-v1';
        var KEY_BEST = 'gg3da-ux-best-v1';
        var TICK_MS = 500;
        var LOW_HP = 0.35;
        var CRIT_HP = 0.18;
        var BOSS_BANNER_MS = 4500;

        var COACH_STEP_MS = 7000;
        var S = {
            inRun: false,
            runStart: 0,
            bossSeen: false,
            bossDown: false,
            bossBannerUntil: 0,
            coachStep: 0,
            coachDone: false,
            coachOpen: false,
            coachOpenedAt: 0,
            reportDone: false,
            lastTick: 0
        };

        /* ---------------- utils (all total, never throw) ---------------- */
        function $(id) {
            try { return document.getElementById(id); } catch (_) { return null; }
        }
        function game() {
            try { return window.GraveGainGame || null; } catch (_) { return null; }
        }
        function visible(id) {
            try {
                var el = $(id);
                if (!el) return false;
                if (el.classList && el.classList.contains('hidden')) return false;
                var cs = null;
                try { cs = window.getComputedStyle(el); } catch (_) { cs = null; }
                if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
                return true;
            } catch (_) { return false; }
        }
        function storeGet(key) {
            try {
                if (typeof window.localStorage === 'undefined') return null;
                return window.localStorage.getItem(key);
            } catch (_) { return null; }
        }
        function storeSet(key, val) {
            try {
                if (typeof window.localStorage === 'undefined') return;
                window.localStorage.setItem(key, val);
            } catch (_) {}
        }
        function text(id) {
            try {
                var el = $(id);
                return el ? String(el.textContent || '') : '';
            } catch (_) { return ''; }
        }
        function num(n, fb) {
            try {
                n = Number(n);
                return isFinite(n) ? n : fb;
            } catch (_) { return fb; }
        }
        function el(tag, id, cls, parent) {
            var node = null;
            try {
                node = document.createElement(tag);
                if (id) node.id = id;
                if (cls) node.className = cls;
                if (parent) parent.appendChild(node);
            } catch (_) { node = null; }
            return node;
        }
        function fmtTime(ms) {
            try {
                var s = Math.max(0, Math.floor(ms / 1000));
                var m = Math.floor(s / 60);
                s = s % 60;
                return (m < 10 ? '0' + m : '' + m) + ':' + (s < 10 ? '0' + s : '' + s);
            } catch (_) { return '--:--'; }
        }

        /* ---------------- CSS (ids gg3da-ux-* only) ---------------- */
        var CSS = ''
            + '#gg3da-ux-chip{position:fixed;top:76px;left:50%;transform:translateX(-50%);'
            + 'z-index:9000;display:none;align-items:center;gap:10px;padding:7px 14px;'
            + 'background:rgba(10,6,20,.88);border:1px solid #6d28d9;border-radius:999px;'
            + 'color:#e9e4f5;font:12px/1.4 system-ui,sans-serif;white-space:nowrap;'
            + 'box-shadow:0 0 18px rgba(109,40,217,.45);pointer-events:none;max-width:92vw}'
            + '#gg3da-ux-chip.gg3da-ux-on{display:flex}'
            + '#gg3da-ux-chip.gg3da-ux-boss{border-color:#ef4444;box-shadow:0 0 22px rgba(239,68,68,.6)}'
            + '#gg3da-ux-chip.gg3da-ux-down{border-color:#22c55e;box-shadow:0 0 22px rgba(34,197,94,.5)}'
            + '#gg3da-ux-chip .gg3da-ux-sep{opacity:.4}'
            + '#gg3da-ux-vignette{position:fixed;inset:0;z-index:8990;pointer-events:none;opacity:0;'
            + 'background:radial-gradient(ellipse at center,transparent 42%,rgba(190,10,10,.55) 100%);'
            + 'transition:opacity .35s ease}'
            + '#gg3da-ux-vignette.gg3da-ux-crit{animation:gg3da-ux-pulse 1s ease-in-out infinite}'
            + '@keyframes gg3da-ux-pulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.6)}}'
            + '#gg3da-ux-bossbanner{position:fixed;top:130px;left:50%;transform:translateX(-50%);'
            + 'z-index:9010;display:none;padding:10px 22px;background:rgba(30,4,4,.92);'
            + 'border:1px solid #ef4444;border-radius:10px;color:#ffd7d7;'
            + 'font:700 15px/1.4 system-ui,sans-serif;box-shadow:0 0 30px rgba(239,68,68,.55);'
            + 'max-width:90vw;text-align:center}'
            + '#gg3da-ux-bossbanner.gg3da-ux-on{display:block}'
            // Sit above the bottom control strip / AI Spectator button so the
            // tour does not bury Take Over [V] or RETURN TO STARSHIP.
            + '#gg3da-ux-coach{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);'
            + 'z-index:9030;display:none;width:min(430px,92vw);background:rgba(12,8,24,.96);'
            + 'border:1px solid #a855f7;border-radius:12px;color:#efe9fb;'
            + 'font:13px/1.55 system-ui,sans-serif;padding:14px 16px;'
            + 'box-shadow:0 0 26px rgba(168,85,247,.5)}'
            + '#gg3da-ux-coach.gg3da-ux-on{display:block}'
            + '#gg3da-ux-coach h4{margin:0 0 6px;font-size:14px;color:#d8b4fe}'
            + '#gg3da-ux-coach p{margin:0 0 12px}'
            + '#gg3da-ux-coach .gg3da-ux-row{display:flex;gap:8px;justify-content:flex-end}'
            + '#gg3da-ux-coach button{cursor:pointer;border:1px solid #a855f7;border-radius:8px;'
            + 'background:#2e1065;color:#f3e8ff;font:12px system-ui,sans-serif;padding:6px 14px}'
            + '#gg3da-ux-coach button.gg3da-ux-primary{background:#7c3aed;border-color:#7c3aed}'
            // Soft local glow only — a full-screen 4000px dim made HP text look
            // double-printed and buried the dungeon for the whole stuck tour.
            + '#gg3da-ux-coachring{position:fixed;z-index:9029;display:none;pointer-events:none;'
            + 'border:2px solid #e9d5ff;border-radius:8px;box-shadow:0 0 0 3px rgba(168,85,247,.35),'
            + '0 0 18px rgba(233,213,255,.9)}'
            + '#gg3da-ux-coachring.gg3da-ux-on{display:block}'
            + '#gg3da-ux-report{margin:14px 0 4px;padding:12px 14px;border:1px solid #6d28d9;'
            + 'border-radius:10px;background:rgba(20,10,40,.6);color:#e9e4f5;'
            + 'font:12px/1.7 system-ui,sans-serif;text-align:left}'
            + '#gg3da-ux-report h4{margin:0 0 6px;font-size:13px;color:#d8b4fe}'
            + '#gg3da-ux-report .gg3da-ux-r{display:flex;justify-content:space-between;gap:12px}'
            + '#gg3da-ux-report .gg3da-ux-best{color:#fde68a;font-weight:700}'
            + '#btnUsePotion.gg3da-ux-flash{animation:gg3da-ux-btnflash .8s ease-in-out infinite}'
            + '@keyframes gg3da-ux-btnflash{0%,100%{box-shadow:0 0 0 rgba(34,197,94,0)}'
            + '50%{box-shadow:0 0 16px rgba(34,197,94,.95)}}';

        function injectCss() {
            try {
                if ($('gg3da-ux-style')) return;
                var st = document.createElement('style');
                st.id = 'gg3da-ux-style';
                st.type = 'text/css';
                if (st.styleSheet) st.styleSheet.cssText = CSS;
                else st.appendChild(document.createTextNode(CSS));
                var head = document.head || document.getElementsByTagName('head')[0];
                if (head) head.appendChild(st);
            } catch (_) {}
        }

        /* ---------------- DOM builders ---------------- */
        function buildChip() {
            try {
                if ($('gg3da-ux-chip')) return;
                var host = document.body;
                if (!host) return;
                var chip = el('div', 'gg3da-ux-chip', '', host);
                if (!chip) return;
                chip.setAttribute('role', 'status');
                chip.setAttribute('aria-live', 'polite');
                el('span', 'gg3da-ux-chip-goal', '', chip);
                var s1 = el('span', '', 'gg3da-ux-sep', chip);
                if (s1) s1.textContent = '|';
                el('span', 'gg3da-ux-chip-mid', '', chip);
                var s2 = el('span', '', 'gg3da-ux-sep', chip);
                if (s2) s2.textContent = '|';
                el('span', 'gg3da-ux-chip-hint', '', chip);
            } catch (_) {}
        }
        function buildOverlays() {
            try {
                var host = document.body;
                if (!host) return;
                if (!$('gg3da-ux-vignette')) {
                    var v = el('div', 'gg3da-ux-vignette', '', host);
                    if (v) v.setAttribute('aria-hidden', 'true');
                }
                if (!$('gg3da-ux-bossbanner')) {
                    var b = el('div', 'gg3da-ux-bossbanner', '', host);
                    if (b) b.setAttribute('role', 'alert');
                }
                if (!$('gg3da-ux-coachring')) el('div', 'gg3da-ux-coachring', '', host);
                if (!$('gg3da-ux-coach')) {
                    var c = el('div', 'gg3da-ux-coach', '', host);
                    if (!c) return;
                    c.setAttribute('role', 'dialog');
                    c.setAttribute('aria-label', 'First-run guide');
                    var h = el('h4', 'gg3da-ux-coach-title', '', c);
                    if (h) h.textContent = 'GraveGain Guide';
                    el('p', 'gg3da-ux-coach-body', '', c);
                    var row = el('div', '', 'gg3da-ux-row', c);
                    if (row) {
                        var skip = el('button', 'gg3da-ux-coach-skip', '', row);
                        if (skip) {
                            skip.textContent = 'Skip tour';
                            try {
                                skip.addEventListener('click', function () {
                                    try { dismissCoach(); } catch (_) {}
                                });
                            } catch (_) {}
                        }
                        var next = el('button', 'gg3da-ux-coach-next', 'gg3da-ux-primary', row);
                        if (next) {
                            next.textContent = 'Next';
                            try {
                                next.addEventListener('click', function () {
                                    try { coachAdvance(); } catch (_) {}
                                });
                            } catch (_) {}
                        }
                    }
                }
            } catch (_) {}
        }

        /* ---------------- run-state readers (read-only) ---------------- */
        function hpFrac(g) {
            try {
                if (g && g.player) {
                    var hp = num(g.player.hp, -1);
                    var mx = num(g.player.maxHp, 0);
                    if (hp >= 0 && mx > 0) return Math.max(0, Math.min(1, hp / mx));
                }
                var t = text('hudHpText');
                var m = /(\d+)\s*\/\s*(\d+)/.exec(t);
                if (m && Number(m[2]) > 0) {
                    return Math.max(0, Math.min(1, Number(m[1]) / Number(m[2])));
                }
            } catch (_) {}
            return -1;
        }
        function potionCount(g) {
            try {
                if (g && g.player) return Math.max(0, Math.floor(num(g.player.potions, 0)));
                return Math.max(0, parseInt(text('hudPotionCount'), 10) || 0);
            } catch (_) { return 0; }
        }
        function floorIndex(g) {
            try {
                if (g) return Math.max(1, Math.floor(num(g.floorIndex, 1)));
                var t = text('hudFloorText');
                var m = /(\d+)/.exec(t);
                return m ? Math.max(1, parseInt(m[1], 10)) : 1;
            } catch (_) { return 1; }
        }
        function bossInfo(g) {
            // Returns {alive, name} without touching engine state.
            try {
                var b = g ? g.activeBoss : null;
                if (b && num(b.hp, 0) > 0) {
                    var nm = '';
                    try { nm = String(b.name || ''); } catch (_) { nm = ''; }
                    if (!nm) nm = text('bossName') || 'Floor Boss';
                    return { alive: true, name: nm };
                }
                if (g && g.enemies && g.enemies.length) {
                    for (var i = 0; i < g.enemies.length; i++) {
                        var e = g.enemies[i];
                        try {
                            if (e && e.isBoss && num(e.hp, 0) > 0) {
                                return { alive: true, name: String(e.name || text('bossName') || 'Floor Boss') };
                            }
                        } catch (_) {}
                    }
                }
                if (visible('bossBarContainer')) {
                    return { alive: true, name: text('bossName') || 'Floor Boss' };
                }
            } catch (_) {}
            return { alive: false, name: '' };
        }

        /* ---------------- (a) objective tracker chip ---------------- */
        function setChip(goal, mid, hint, mode) {
            try {
                var chip = $('gg3da-ux-chip');
                if (!chip) return;
                var a = $('gg3da-ux-chip-goal');
                var b = $('gg3da-ux-chip-mid');
                var c = $('gg3da-ux-chip-hint');
                if (a) a.textContent = goal;
                if (b) b.textContent = mid;
                if (c) c.textContent = hint;
                chip.className = 'gg3da-ux-on' + (mode ? ' ' + mode : '');
            } catch (_) {}
        }
        function hideChip() {
            try {
                var chip = $('gg3da-ux-chip');
                if (chip) chip.className = '';
            } catch (_) {}
        }
        function updateChip(g, inRun) {
            try {
                if (!inRun) { hideChip(); return; }
                var fl = floorIndex(g);
                var biome = (g && g.currentBiomeLabel) ? (' · ' + g.currentBiomeLabel) : '';
                var goal = 'LAYER ' + fl + biome + ' · OBJECTIVE: Find the Stairs Down';
                var bi = bossInfo(g);
                var mid;
                var hint;
                var mode = '';
                if (bi.alive) {
                    S.bossSeen = true;
                    S.bossBannerEdge = true;
                    mid = 'STAIRS SEALED · ' + bi.name;
                    hint = 'Slay the boss to unseal the stairs down';
                    mode = 'gg3da-ux-boss';
                } else if (S.bossSeen) {
                    S.bossDown = true;
                    mid = 'Stairs Unsealed!';
                    hint = 'Descend the stairs to Layer ' + (fl + 1);
                    mode = 'gg3da-ux-down';
                } else {
                    mid = 'Explore the biomes for the stairs';
                    hint = 'Descend to Layer ' + (fl + 1);
                }
                setChip(goal, mid, hint, mode);
            } catch (_) {}
        }

        /* ---------------- (c) low-HP vignette + boss banner ---------------- */
        function updateVignette(g, inRun) {
            try {
                var v = $('gg3da-ux-vignette');
                var frac = hpFrac(g);
                var pot = potionCount(g);
                var btn = $('btnUsePotion');
                if (!inRun || frac < 0) {
                    if (v) { v.style.opacity = '0'; v.className = ''; }
                    if (btn) {
                        try { btn.classList.remove('gg3da-ux-flash'); } catch (_) {}
                    }
                    return;
                }
                if (v) {
                    if (frac < LOW_HP) {
                        var op = Math.min(0.8, (LOW_HP - frac) * 2.4 + 0.15);
                        v.style.opacity = String(op);
                        v.className = frac < CRIT_HP ? 'gg3da-ux-crit' : '';
                    } else {
                        v.style.opacity = '0';
                        v.className = '';
                    }
                }
                if (btn) {
                    try {
                        if (frac < LOW_HP && pot > 0) btn.classList.add('gg3da-ux-flash');
                        else btn.classList.remove('gg3da-ux-flash');
                    } catch (_) {}
                }
            } catch (_) {}
        }
        function updateBossBanner(g, inRun) {
            try {
                var banner = $('gg3da-ux-bossbanner');
                if (!banner) return;
                var now = 0;
                try { now = Date.now(); } catch (_) { now = 0; }
                if (!inRun) {
                    banner.className = '';
                    S.bossBannerUntil = 0;
                    return;
                }
                var bi = bossInfo(g);
                if (bi.alive && S.bossBannerEdge) {
                    // Rising edge: boss just arrived (or first sighting).
                    S.bossBannerEdge = false;
                    S.bossBannerUntil = now + BOSS_BANNER_MS;
                    banner.textContent = 'BOSS INCOMING — ' + bi.name;
                }
                if (S.bossBannerUntil && now < S.bossBannerUntil && !visible('pauseScreen')) {
                    banner.className = 'gg3da-ux-on';
                } else {
                    banner.className = '';
                    if (now >= S.bossBannerUntil) S.bossBannerUntil = 0;
                }
            } catch (_) {}
        }

        /* ---------------- (b) first-run coach marks ---------------- */
        function coachSteps() {
            return [
                {
                    target: 'hudHpText',
                    title: 'Step 1 of 3 · Stay alive',
                    body: 'This is your HP. When it drops below a third, the screen edges turn red. Drink a potion early — not at 1 HP.'
                },
                {
                    target: 'btnUsePotion',
                    title: 'Step 2 of 3 · Potions (Q)',
                    body: 'This button (keyboard: Q) drinks a healing potion. The number is how many you carry. Loot more from crates and kills.'
                },
                {
                    target: 'hudFloorText',
                    title: 'Step 3 of 3 · Find the Stairs Down',
                    body: 'The chip at the top tracks your objective: explore the dungeon biomes to find the stairs downwards (defeating any floor boss that seals them).'
                }
            ];
        }
        function coachDismissed() {
            try { return storeGet(KEY_COACH) === 'done'; } catch (_) { return true; }
        }
        function dismissCoach() {
            try {
                S.coachDone = true;
                S.coachOpen = false;
                S.coachOpenedAt = 0;
                storeSet(KEY_COACH, 'done');
                var c = $('gg3da-ux-coach');
                if (c) c.className = '';
                var r = $('gg3da-ux-coachring');
                if (r) r.className = '';
            } catch (_) {}
        }
        function coachAdvance() {
            try {
                var steps = coachSteps();
                S.coachStep++;
                if (S.coachStep >= steps.length) { dismissCoach(); return; }
                renderCoach(steps[S.coachStep]);
            } catch (_) { try { dismissCoach(); } catch (_) {} }
        }
        function renderCoach(step) {
            try {
                var c = $('gg3da-ux-coach');
                var t = $('gg3da-ux-coach-title');
                var b = $('gg3da-ux-coach-body');
                var n = $('gg3da-ux-coach-next');
                if (!c || !t || !b) return;
                t.textContent = step.title;
                b.textContent = step.body;
                if (n) n.textContent = (S.coachStep >= coachSteps().length - 1) ? 'Got it' : 'Next';
                c.className = 'gg3da-ux-on';
                S.coachOpen = true;
                try { S.coachOpenedAt = Date.now(); } catch (_) { S.coachOpenedAt = 0; }
                positionRing(step.target);
            } catch (_) {}
        }
        function positionRing(targetId) {
            try {
                var r = $('gg3da-ux-coachring');
                if (!r) return;
                var tgt = $(targetId) || $(targetId === 'hudHpText' ? 'hudHpBar' : '');
                if (!tgt || !tgt.getBoundingClientRect) { r.className = ''; return; }
                var rc = tgt.getBoundingClientRect();
                if (!rc || rc.width <= 0 || rc.height <= 0) { r.className = ''; return; }
                r.style.left = Math.max(4, rc.left - 6) + 'px';
                r.style.top = Math.max(4, rc.top - 6) + 'px';
                r.style.width = (rc.width + 12) + 'px';
                r.style.height = (rc.height + 12) + 'px';
                r.className = 'gg3da-ux-on';
            } catch (_) {}
        }
        function maybeCoach(inRun) {
            try {
                if (!inRun || S.coachDone || S.coachOpen) return;
                if (coachDismissed()) { S.coachDone = true; return; }
                if (visible('pauseScreen') || visible('levelUpScreen')) return;
                // Mobile / AI-first boots skip the tour — the pilot is already driving.
                try {
                    var g0 = game();
                    if (g0 && g0.aiSpectator) { dismissCoach(); return; }
                } catch (_) {}
                S.coachStep = 0;
                renderCoach(coachSteps()[0]);
            } catch (_) {}
        }

        /* ---------------- (d) run-report appendix ---------------- */
        function readBest() {
            try {
                var raw = storeGet(KEY_BEST);
                if (!raw) return null;
                var o = JSON.parse(raw);
                if (!o || typeof o !== 'object') return null;
                return {
                    floor: Math.max(0, Math.floor(num(o.floor, 0))),
                    gold: Math.max(0, Math.floor(num(o.gold, 0))),
                    kills: Math.max(0, Math.floor(num(o.kills, 0)))
                };
            } catch (_) { return null; }
        }
        function writeBest(b) {
            try { storeSet(KEY_BEST, JSON.stringify(b)); } catch (_) {}
        }
        function row(label, value, best) {
            var d = null;
            try {
                d = document.createElement('div');
                d.className = 'gg3da-ux-r';
                var a = document.createElement('span');
                a.textContent = label;
                var c = document.createElement('strong');
                c.textContent = value;
                if (best) c.className = 'gg3da-ux-best';
                d.appendChild(a);
                d.appendChild(c);
            } catch (_) { d = null; }
            return d;
        }
        function maybeReport(inRun) {
            try {
                if (inRun) return;
                if (!visible('gameOverScreen')) { S.reportDone = false; return; }
                if (S.reportDone) return;
                S.reportDone = true;
                var screen = $('gameOverScreen');
                if (!screen) return;
                var host = null;
                try {
                    host = screen.querySelector('.menu-content') || screen;
                } catch (_) { host = screen; }
                if (!host || $('gg3da-ux-report')) return;
                var box = el('div', 'gg3da-ux-report', '', host);
                if (!box) return;
                var h = el('h4', '', '', box);
                if (h) h.textContent = 'Run report (GG3DAUx appendix)';
                var victory = /COMPLETED/i.test(text('gameOverTitle'));
                var now = 0;
                try { now = Date.now(); } catch (_) { now = 0; }
                var dur = S.runStart > 0 && now > S.runStart ? now - S.runStart : -1;
                var fl = text('goFloor') || ('Layer ' + floorIndex(game()));
                var kills = text('goKills') || '0';
                var gold = text('goGold') || '0';
                var xp = text('goXp') || '0';
                var r1 = row(victory ? 'Outcome: extraction beacon established' : 'Outcome: run terminated', victory ? 'VICTORY' : 'DEFEAT', victory);
                if (r1) box.appendChild(r1);
                var r2 = row('Time in run', dur >= 0 ? fmtTime(dur) : '—', false);
                if (r2) box.appendChild(r2);
                var r3 = row('Depth / Kills / Gold / XP', fl + ' · ' + kills + ' · ' + gold + ' · ' + xp, false);
                if (r3) box.appendChild(r3);
                var gpm = '—';
                try {
                    if (dur > 15000) gpm = String(Math.round((parseInt(gold, 10) || 0) / (dur / 60000)));
                } catch (_) { gpm = '—'; }
                var r4 = row('Gold per minute', gpm, false);
                if (r4) box.appendChild(r4);
                var best = readBest();
                var fk = parseInt((/(\d+)/.exec(fl) || [0, 0])[1], 10) || 0;
                var gk = parseInt(gold, 10) || 0;
                var kk = parseInt(kills, 10) || 0;
                var nb = !best || fk > best.floor || gk > best.gold || kk > best.kills;
                if (!best || fk > best.floor || gk > best.gold || kk > best.kills) {
                    writeBest({
                        floor: Math.max(fk, best ? best.floor : 0),
                        gold: Math.max(gk, best ? best.gold : 0),
                        kills: Math.max(kk, best ? best.kills : 0)
                    });
                }
                var r5 = row('Personal best (depth / kills / gold)',
                    best ? ('Layer ' + best.floor + ' · ' + best.kills + ' · ' + best.gold) : 'first recorded run',
                    nb);
                if (r5) box.appendChild(r5);
            } catch (_) {}
        }

        /* ---------------- poll loop + boot (read-only) ---------------- */
        function tick() {
            try {
                var g = game();
                var inRun = visible('gameMain') && !visible('gameOverScreen');
                if (inRun && !S.inRun) {
                    S.inRun = true;
                    try { S.runStart = Date.now(); } catch (_) { S.runStart = 0; }
                    S.bossSeen = false;
                    S.bossDown = false;
                    S.bossBannerEdge = false;
                    S.bossBannerUntil = 0;
                    S.reportDone = false;
                    var stale = $('gg3da-ux-report');
                    try { if (stale && stale.parentNode) stale.parentNode.removeChild(stale); } catch (_) {}
                } else if (!inRun && S.inRun) {
                    S.inRun = false;
                    try {
                        var c = $('gg3da-ux-coach');
                        if (c) c.className = '';
                        var r = $('gg3da-ux-coachring');
                        if (r) r.className = '';
                    } catch (_) {}
                    S.coachOpen = false;
                }
                if (S.coachOpen) {
                    try {
                        // AI Spectator owns the viewport — dismiss the tour so it
                        // cannot sit on Step 1 forever while the pilot is fighting.
                        if (g && g.aiSpectator) {
                            dismissCoach();
                        } else {
                            var steps = coachSteps();
                            var cur = steps[Math.min(S.coachStep, steps.length - 1)];
                            if (cur) positionRing(cur.target);
                            var nowMs = 0;
                            try { nowMs = Date.now(); } catch (_) { nowMs = 0; }
                            if (S.coachOpenedAt && nowMs && (nowMs - S.coachOpenedAt) >= COACH_STEP_MS) {
                                coachAdvance();
                            }
                        }
                    } catch (_) {}
                }
                updateChip(g, inRun);
                updateVignette(g, inRun);
                updateBossBanner(g, inRun);
                maybeCoach(inRun);
                maybeReport(inRun);
            } catch (_) {}
        }
        function boot() {
            try {
                injectCss();
                buildChip();
                buildOverlays();
                if (coachDismissed()) S.coachDone = true;
                try { tick(); } catch (_) {}
                try { setInterval(tick, TICK_MS); } catch (_) {}
            } catch (_) {}
        }
        try {
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', function () {
                    try { boot(); } catch (_) {}
                });
            } else {
                boot();
            }
        } catch (_) {
            try { boot(); } catch (_) {}
        }

        window[NS] = {
            version: VERSION,
            dismissCoach: function () { try { dismissCoach(); } catch (_) {} },
            resetCoach: function () {
                try {
                    S.coachDone = false;
                    S.coachOpen = false;
                    S.coachStep = 0;
                    storeSet(KEY_COACH, '');
                } catch (_) {}
            },
            state: function () {
                try {
                    var g = game();
                    return {
                        version: VERSION,
                        inRun: !!S.inRun,
                        floor: floorIndex(g),
                        hpFrac: hpFrac(g),
                        boss: bossInfo(g),
                        coachDone: !!S.coachDone
                    };
                } catch (_) { return null; }
            }
        };
    } catch (_) {
        // Silent bail: onboarding layer must never break the game.
    }
})();
