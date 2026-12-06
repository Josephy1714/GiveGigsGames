/* gravegain5dA dlc-systems.js â€” classic script, loads AFTER game.js.
* IIFE, 'use strict', fail-open: try/catch everywhere, typeof-guard every
* foreign global, call through in wrappers, bail silently if hooks miss. */
(function () {
'use strict';
try {

var SLUG = 'gravegain5dA';
var LS_STATS = 'gravegain5dA-dlc-stats';
var LS_SETTINGS = 'gravegain5dA-dlc-settings';
var LS_TUT = 'gravegain5dA-dlc-tutorial-seen';
var LS_DAILY = 'gravegain5dA-dlc-daily';

function safeJsonGet(key, fallback) {
try {
if (typeof window === 'undefined' || !window.localStorage) return fallback;
var raw = window.localStorage.getItem(key);
if (!raw) return fallback;
return JSON.parse(raw);
} catch (_) { return fallback; }
}
function safeJsonSet(key, val) {
try {
if (typeof window === 'undefined' || !window.localStorage) return;
window.localStorage.setItem(key, JSON.stringify(val));
} catch (_) {}
}
function $(id) {
try { return document.getElementById(id); } catch (_) { return null; }
}
function hasFn(obj, name) {
try { return !!obj && typeof obj[name] === 'function'; } catch (_) { return false; }
}
function base() {
try { return (typeof window !== 'undefined' && window.GraveGain5D) ? window.GraveGain5D : null; }
catch (_) { return null; }
}
function runState() {
try {
var b = base();
if (!b || typeof b.getState !== 'function') return null;
var G = null;
try { G = b.getState(); } catch (_) { return null; }
if (!G || !G.run) return null;
return G.run;
} catch (_) { return null; }
}

/* persistent stats + settings */
function defaultStats() {
try {
return {
runs: 0, wins: 0, best: 0,
kills: 0, hops: 0, strikes: 0, attacks: 0, abilities: 0, potions: 0,
collapses: 0, floors: 0, revives: 0, dailyWins: 0, maxCombo: 1,
unlocked: {}
};
} catch (_) { return { runs: 0, wins: 0, best: 0, unlocked: {} }; }
}
function loadStats() {
try {
var s = safeJsonGet(LS_STATS, null);
if (!s || typeof s !== 'object') return defaultStats();
var d = defaultStats();
for (var k in d) {
try {
if (k === 'unlocked') {
if (s.unlocked && typeof s.unlocked === 'object') d.unlocked = s.unlocked;
} else if (typeof s[k] === 'number' && isFinite(s[k])) d[k] = s[k];
} catch (_) {}
}
return d;
} catch (_) { return defaultStats(); }
}
function saveStats(s) { try { safeJsonSet(LS_STATS, s); } catch (_) {} }
function loadSettings() {
try {
var s = safeJsonGet(LS_SETTINGS, null);
if (!s || typeof s !== 'object') return { reduceMotion: false, highContrast: false, tutorial: true, daily: false };
return {
reduceMotion: !!s.reduceMotion,
highContrast: !!s.highContrast,
tutorial: s.tutorial !== false,
daily: !!s.daily
};
} catch (_) { return { reduceMotion: false, highContrast: false, tutorial: true, daily: false }; }
}
function saveSettings(s) { try { safeJsonSet(LS_SETTINGS, s); } catch (_) {} }

var STATS = loadStats();
var SETTINGS = loadSettings();

/* toasts + unlocks */
var TOAST_ID = 'gg5dDlcToasts';
function toastBox() {
try {
var box = $(TOAST_ID);
if (box) return box;
box = document.createElement('div');
box.id = TOAST_ID;
box.setAttribute('role', 'status');
box.style.cssText = 'position:absolute;top:8px;right:8px;z-index:1200;display:flex;flex-direction:column;gap:6px;pointer-events:none;max-width:80%;';
var stage = $('gg5dStage');
if (stage) { stage.style.position = stage.style.position || 'relative'; stage.appendChild(box); }
else if (document.body) document.body.appendChild(box);
return box;
} catch (_) { return null; }
}
function toast(title, text, ms) {
try {
var box = toastBox();
if (!box) return;
var n = document.createElement('div');
n.style.cssText = 'background:rgba(8,12,24,.94);border:1px solid rgba(251,191,36,.55);border-radius:10px;padding:8px 10px;color:#fde68a;font:600 12px/1.4 sans-serif;pointer-events:none;';
var t = document.createElement('div');
t.style.cssText = 'font-weight:800;color:#fff;margin-bottom:2px;';
t.textContent = String(title == null ? 'Unlocked' : title);
n.appendChild(t);
if (text != null && String(text)) {
var p = document.createElement('p');
p.style.cssText = 'margin:0;color:#fde68a;';
p.textContent = String(text);
n.appendChild(p);
}
box.appendChild(n);
while (box.children.length > 4) { try { box.removeChild(box.firstChild); } catch (_) { break; } }
var ttl = (typeof ms === 'number' && ms > 0) ? ms : 4200;
setTimeout(function () { try { if (n.parentNode) n.parentNode.removeChild(n); } catch (_) {} }, ttl);
} catch (_) {}
}

/* (a) ~15 achievements: id, name, desc, test(stats, run, ctx) */
function ge(f, n) {
try {
return function (s) { try { return (s[f] || 0) >= n; } catch (_) { return false; } };
} catch (_) { return function () { return false; }; }
}
var ACHIEVEMENTS = [
{ id: 'first-blood', name: 'First Blood', desc: 'First haunt kill.', test: ge('kills', 1) },
{ id: 'exorcist-10', name: 'Exorcist', desc: '10 kills, all runs.', test: ge('kills', 10) },
{ id: 'slayer-50', name: 'Multiverse Slayer', desc: '50 kills, all runs.', test: ge('kills', 50) },
{ id: 'first-hop', name: 'Driftwalker', desc: 'Hop once.', test: ge('hops', 1) },
{ id: 'hopper-10', name: 'Chain Hopper', desc: '10 hops, all runs.', test: ge('hops', 10) },
{ id: 'combo-4', name: 'Combo Bloom', desc: 'Combo x4.', test: function (s, r) { try { return s.maxCombo >= 4 || (r && r.combo >= 4); } catch (_) { return false; } } },
{ id: 'striker-25', name: 'Grave Blade', desc: '25 strikes.', test: ge('strikes', 25) },
{ id: 'vent-5', name: 'Pressure Valve', desc: '5 vents.', test: ge('potions', 5) },
{ id: 'ability-5', name: 'Class Mastery', desc: '5 abilities.', test: ge('abilities', 5) },
{ id: 'floor-5', name: 'Deep Delver', desc: 'Reach floor 5.', test: function (s, r) { try { return s.floors >= 5 || (r && r.hole >= 4); } catch (_) { return false; } } },
{ id: 'clear-run', name: 'Prime Ascendant', desc: 'Win a run.', test: ge('wins', 1) },
{ id: 'survivor', name: 'Collapse Survivor', desc: 'Survive a collapse.', test: ge('collapses', 1) },
{ id: 'paradox-tamer', name: 'Paradox Tamer', desc: 'Vent 80+ to 20.', test: function (s, r, c) { try { return !!(c && c.tamedParadox); } catch (_) { return false; } } },
{ id: 'second-wind', name: 'Second Wind', desc: 'Trigger revive.', test: ge('revives', 1) },
{ id: 'daily-first', name: 'Daily Drifter', desc: 'Win a daily.', test: ge('dailyWins', 1) }
];
var CTX = { tamedParadox: false, sawHot: false };
function checkAchievements(run) {
try {
var changed = false;
for (var i = 0; i < ACHIEVEMENTS.length; i++) {
var a = ACHIEVEMENTS[i];
try {
if (STATS.unlocked && STATS.unlocked[a.id]) continue;
var hit = false;
try { hit = !!a.test(STATS, run, CTX); } catch (_) { hit = false; }
if (hit) {
STATS.unlocked[a.id] = Date.now();
changed = true;
toast('ðŸ† ' + a.name, a.desc + '  (' + (i + 1) + '/' + ACHIEVEMENTS.length + ')');
}
} catch (_) {}
}
if (changed) saveStats(STATS);
return changed;
} catch (_) { return false; }
}

/* (c) seeded daily challenge: mode picked by day-of-year */
function dayOfYear(d) {
try {
var d0 = new Date(d.getFullYear(), 0, 0);
return Math.floor((d.getTime() - d0.getTime()) / 86400000);
} catch (_) { return 1; }
}
function dailyMode(date) {
try {
var modes = ['bloom-kind', 'void-brutal', 'echo-rush', 'static-storm', 'drifter-day', 'warden-wall'];
var n = modes.length;
var doy = dayOfYear(date || new Date());
var y = (date || new Date()).getFullYear();
var idx = ((doy + y) % n + n) % n;
return modes[idx];
} catch (_) { return 'bloom-kind'; }
}
function dailyDeltas(mode) {
try {
switch (mode) {
case 'bloom-kind': return { label: '+6 HP, -10 paradox', hp: 6, atk: 0, def: 0, paradox: -10 };
case 'void-brutal': return { label: '+2 ATK, -4 HP', hp: -4, atk: 2, def: 0, paradox: 10 };
case 'echo-rush': return { label: '+5 paradox heat', hp: 0, atk: 0, def: 0, paradox: 5 };
case 'static-storm': return { label: '+1 DEF, -2 HP', hp: -2, atk: 0, def: 1, paradox: 5 };
case 'drifter-day': return { label: '+2 HP, +5 heat', hp: 2, atk: 0, def: 0, paradox: 5 };
case 'warden-wall': return { label: '+1 DEF, +2 HP', hp: 2, atk: 0, def: 1, paradox: 0 };
default: return { label: 'no mods', hp: 0, atk: 0, def: 0, paradox: 0 };
}
} catch (_) { return { label: 'Prime Day', hp: 0, atk: 0, def: 0, paradox: 0, note: '' }; }
}
function dailyState() {
try {
var now = new Date();
var key = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
var mode = dailyMode(now);
var deltas = dailyDeltas(mode);
var done = safeJsonGet(LS_DAILY, null);
var played = !!(done && done.day === key && done.mode === mode && done.played);
var won = !!(done && done.day === key && done.mode === mode && done.won);
return { day: key, mode: mode, deltas: deltas, played: played, won: won };
} catch (_) { return { day: '', mode: 'bloom-kind', deltas: dailyDeltas('bloom-kind'), played: false, won: false }; }
}
function markDaily(played, won) {
try {
var ds = dailyState();
safeJsonSet(LS_DAILY, { day: ds.day, mode: ds.mode, played: !!played, won: !!won });
} catch (_) {}
}
function applyDailyDeltas(run) {
try {
if (!run || !SETTINGS.daily) return false;
var ds = dailyState();
var d = ds.deltas || dailyDeltas(ds.mode);
if (typeof d.hp === 'number' && d.hp) {
run.maxHp = Math.max(1, (run.maxHp || 20) + d.hp);
run.hp = Math.min(run.maxHp, (run.hp == null ? run.maxHp : run.hp) + Math.max(0, d.hp));
}
if (typeof d.atk === 'number' && d.atk) run.atk = Math.max(1, (run.atk || 1) + d.atk);
if (typeof d.def === 'number' && d.def) run.def = Math.max(0, (run.def || 0) + d.def);
if (typeof d.paradox === 'number' && d.paradox) {
run.paradox = Math.max(0, Math.min(100, (run.paradox || 0) + d.paradox));
}
return true;
} catch (_) { return false; }
}

/* (b) Grave Ward: once-per-run revive via safe run-field writes only. */
var DLC = {
reviveUsed: false,
revealCharges: 3,
runId: null,
bonusGold: 0,
startStats: null
};
function runKey(run) {
try {
if (!run) return null;
return String(run.cls || '?') + '|' + String(run.hole || 0) + '|' + String(run.gold || 0) + '|' + String(run.hops || 0);
} catch (_) { return null; }
}
function onRunStart(run) {
try {
DLC.reviveUsed = false;
DLC.revealCharges = 3;
DLC.bonusGold = 0;
DLC.runId = runKey(run);
CTX.tamedParadox = false;
CTX.sawHot = false;
try {
DLC.startStats = { gold: run.gold || 0, kills: run.kills || 0, hops: run.hops || 0, hole: run.hole || 0 };
} catch (_) { DLC.startStats = null; }
try { applyDailyDeltas(run); } catch (_) {}
try { STATS.runs += 1; saveStats(STATS); } catch (_) {}
try { checkAchievements(run); } catch (_) {}
try { renderDlcHud(); } catch (_) {}
} catch (_) {}
}
function tryRevive(run) {
try {
if (!run) return false;
if (DLC.reviveUsed) return false;
if (!run.over || run.win) return false;
DLC.reviveUsed = true;
run.over = false;
run.win = false;
run.hp = Math.max(1, Math.ceil((run.maxHp || 20) / 2));
run.paradox = 20;
run.doom = 0;
run.ward = 2;
try { STATS.revives = (STATS.revives || 0) + 1; saveStats(STATS); } catch (_) {}
try { checkAchievements(run); } catch (_) {}
toast('ðŸ’š Grave Ward', 'Death swallowed. Revived at ' + run.hp + ' HP â€” once per run.');
try {
if (typeof window !== 'undefined' && typeof window.CustomEvent === 'function') {
window.dispatchEvent(new CustomEvent('gravegain5d:dlc-revive', { detail: { hp: run.hp } }));
}
} catch (_) {}
return true;
} catch (_) { return false; }
}
function useReveal() {
try {
if (DLC.revealCharges <= 0) { toast('ðŸ”Ž Reveal', 'No reveal charges left this run.'); return false; }
var run = runState();
if (!run) { toast('ðŸ”Ž Reveal', 'Start a run first.'); return false; }
DLC.revealCharges -= 1;
var names = [];
try {
(run.foes || []).forEach(function (f) {
try { if (f && f.hp > 0) names.push(String(f.name || f.kind || 'haunt') + ' ' + f.hp + 'hp'); } catch (_) {}
});
} catch (_) {}
openGuide(names.length ? ('ðŸ‘ Reveal (' + DLC.revealCharges + ' left): ' + names.join(' Â· ')) : 'ðŸ‘ The floor is clear.');
try { renderDlcHud(); } catch (_) {}
return true;
} catch (_) { return false; }
}

/* tutorial bar, field guide, settings */
function tutorialSeen() {
try {
if (typeof window === 'undefined' || !window.localStorage) return true;
return window.localStorage.getItem(LS_TUT) === '1';
} catch (_) { return true; }
}
function showTutorial() {
try {
if (!SETTINGS.tutorial) return;
if (tutorialSeen()) return;
var bar = document.createElement('div');
bar.id = 'gg5dDlcTutorial';
bar.setAttribute('role', 'note');
bar.style.cssText = 'position:absolute;left:8px;bottom:8px;z-index:1200;max-width:90%;background:rgba(8,12,24,.94);border:1px solid rgba(34,211,238,.5);border-radius:10px;padding:8px 10px;color:#e2e8f0;font:600 12px/1.5 sans-serif;';
var ds = dailyState();
bar.textContent = 'Space strike Â· U hop Â· F attack Â· R ability Â· H vent (2Ã— guide) Â· V reveal Â· Today: ' + ds.mode + '.';
var btn = document.createElement('button');
btn.textContent = 'Got it';
btn.style.cssText = 'margin-top:6px;background:#0ea5e9;border:0;border-radius:8px;color:#fff;font-weight:800;padding:4px 12px;cursor:pointer;';
btn.addEventListener('click', function () {
try {
if (window.localStorage) window.localStorage.setItem(LS_TUT, '1');
if (bar.parentNode) bar.parentNode.removeChild(bar);
} catch (_) {}
});
bar.appendChild(document.createElement('br'));
bar.appendChild(btn);
var stage = $('gg5dStage');
if (stage) stage.appendChild(bar);
else if (document.body) document.body.appendChild(bar);
} catch (_) {}
}
var GUIDE_ID = 'gg5dDlcGuide';
function guideNode() {
try { return $(GUIDE_ID); } catch (_) { return null; }
}
function openGuide(extra) {
try {
var g = guideNode();
if (!g) {
g = document.createElement('div');
g.id = GUIDE_ID;
g.setAttribute('role', 'dialog');
g.setAttribute('aria-label', 'Field guide');
g.style.cssText = 'position:absolute;inset:0;z-index:1150;display:flex;align-items:center;justify-content:center;background:rgba(3,6,14,.78);padding:16px;';
var card = document.createElement('div');
card.id = GUIDE_ID + '-card';
card.style.cssText = 'max-width:520px;width:100%;max-height:86%;overflow:auto;background:#0b1220;border:1px solid rgba(139,92,246,.5);border-radius:12px;padding:14px 16px;color:#e2e8f0;font:400 13px/1.5 sans-serif;';
card.innerHTML = '<h2 style="margin:0 0 8px;color:#fff;font-size:16px;">ðŸ“– Field Guide</h2>' +
'<p style="margin:0 0 8px;"><b>Goal:</b> clear 10 floors of 2 haunts each.</p>' +
'<p style="margin:0 0 8px;"><b>Space</b> strike (vents 4 paradox) Â· <b>F</b> attack Â· <b>U</b> hop (cost 8+6Ã—chain, combo to x8) Â· <b>R</b> ability Â· <b>H</b> vent Â· paradox 100 starts the doom clock.</p>' +
'<p style="margin:0 0 8px;"><b>DLC:</b> Grave Ward revives once/run Â· <b>V</b> reveal (3 charges) Â· daily toggle reseeds mods.</p>' +
'<p style="margin:0 0 8px;color:#94a3b8;" id="' + GUIDE_ID + '-live">Press H or click to close.</p>';
var close = document.createElement('button');
close.textContent = 'Close (H)';
close.style.cssText = 'margin-top:8px;background:#8b5cf6;border:0;border-radius:8px;color:#fff;font-weight:800;padding:6px 14px;cursor:pointer;';
close.addEventListener('click', function () { try { closeGuide(); } catch (_) {} });
card.appendChild(close);
g.appendChild(card);
g.addEventListener('click', function (ev) { try { if (ev.target === g) closeGuide(); } catch (_) {} });
var stage = $('gg5dStage');
if (stage) stage.appendChild(g);
else if (document.body) document.body.appendChild(g);
g = $(GUIDE_ID);
}
if (g) {
g.style.display = 'flex';
if (extra != null) {
var live = $(GUIDE_ID + '-live');
if (live) { try { live.textContent = String(extra); } catch (_) {} }
}
}
} catch (_) {}
}
function closeGuide() { try { var g = guideNode(); if (g) g.style.display = 'none'; } catch (_) {} }
function toggleGuide() {
try {
var g = guideNode();
if (!g || g.style.display === 'none') openGuide(null);
else closeGuide();
} catch (_) {}
}
function ensureSettingsUI() {
try {
var menu = $('gg5dMenu');
if (!menu) return;
if ($('gg5dDlcSettings')) return;
var wrap = document.createElement('div');
wrap.id = 'gg5dDlcSettings';
wrap.style.cssText = 'margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;';
var ds = dailyState();
var css = 'background:#111c33;border:1px solid rgba(148,163,184,.4);border-radius:8px;color:#e2e8f0;font-weight:700;padding:5px 10px;cursor:pointer;font-size:12px;';
var defs = [
{ key: 'daily', label: 'Daily: ' + (SETTINGS.daily ? 'ON (' + ds.mode + ')' : 'OFF') },
{ key: 'reduceMotion', label: 'Motion: ' + (SETTINGS.reduceMotion ? 'reduced' : 'full') },
{ key: 'highContrast', label: 'Contrast: ' + (SETTINGS.highContrast ? 'high' : 'normal') }
];
defs.forEach(function (d) {
try {
var b = document.createElement('button');
b.textContent = d.label;
b.setAttribute('data-dlc-set', d.key);
b.style.cssText = css;
b.addEventListener('click', function () {
try {
if (d.key === 'daily') SETTINGS.daily = !SETTINGS.daily;
else if (d.key === 'reduceMotion') SETTINGS.reduceMotion = !SETTINGS.reduceMotion;
else if (d.key === 'highContrast') SETTINGS.highContrast = !SETTINGS.highContrast;
saveSettings(SETTINGS);
try { applyContrast(); } catch (_) {}
var w = $('gg5dDlcSettings');
if (w && w.parentNode) w.parentNode.removeChild(w);
ensureSettingsUI();
var d2 = dailyState();
toast('âš™ Settings', 'Daily ' + (SETTINGS.daily ? 'ON â€” ' + d2.mode + ': ' + d2.deltas.label : 'OFF') +
' Â· motion ' + (SETTINGS.reduceMotion ? 'reduced' : 'full') +
' Â· contrast ' + (SETTINGS.highContrast ? 'high' : 'normal'));
} catch (_) {}
});
wrap.appendChild(b);
} catch (_) {}
});
var ach = document.createElement('button');
ach.textContent = 'ðŸ† ' + Object.keys(STATS.unlocked || {}).length + '/' + ACHIEVEMENTS.length;
ach.style.cssText = css + 'border-color:rgba(251,191,36,.5);color:#fde68a;';
ach.addEventListener('click', function () {
try {
var lines = [];
ACHIEVEMENTS.forEach(function (a) {
try { lines.push(((STATS.unlocked || {})[a.id] ? 'âœ… ' : 'â¬œ ') + a.name + ' â€” ' + a.desc); } catch (_) {}
});
openGuide('ðŸ† Achievements (' + Object.keys(STATS.unlocked || {}).length + '/' + ACHIEVEMENTS.length + '): ' + lines.join(' Â· '));
} catch (_) {}
});
wrap.appendChild(ach);
menu.appendChild(wrap);
} catch (_) {}
}
function applyContrast() {
try {
var c = $('gg5dCanvas');
if (!c) return;
c.style.filter = SETTINGS.highContrast ? 'contrast(1.35) saturate(1.25)' : '';
} catch (_) {}
}
function renderDlcHud() {
try {
var hud = $('gg5dHud');
if (!hud) return;
var pill = $('gg5dDlcPill');
if (!pill) {
pill = document.createElement('span');
pill.id = 'gg5dDlcPill';
pill.style.cssText = 'border:1px solid rgba(139,92,246,.6);border-radius:9999px;padding:0 8px;font-size:12px;';
hud.appendChild(pill);
}
var ds = dailyState();
pill.textContent = 'ðŸ’š ward ' + (DLC.reviveUsed ? 'used' : 'ready') + ' Â· ðŸ”ŽÃ—' + DLC.revealCharges +
(SETTINGS.daily ? ' Â· ðŸ“… ' + ds.mode : '') + ' Â· ðŸ† ' + Object.keys(STATS.unlocked || {}).length + '/' + ACHIEVEMENTS.length;
pill.title = SETTINGS.daily ? ('Daily: ' + ds.deltas.label) : 'DLC systems active';
} catch (_) {}
}

/* run report on the game-over screen */
function appendRunReport(run, scoreVal, bestVal) {
try {
var card = $('gg5dBannerCard');
if (!card) return;
var old = $('gg5dDlcReport');
if (old && old.parentNode) { try { old.parentNode.removeChild(old); } catch (_) {} }
var div = document.createElement('div');
div.id = 'gg5dDlcReport';
div.style.cssText = 'margin-top:10px;text-align:left;background:rgba(139,92,246,.12);border:1px solid rgba(139,92,246,.45);border-radius:10px;padding:8px 10px;color:#e2e8f0;font:400 12px/1.5 system-ui,sans-serif;';
var ds = dailyState();
var rows = [];
try {
rows.push('Daily: ' + (SETTINGS.daily ? ds.mode + ' (' + ds.deltas.label + ')' : 'off'));
rows.push('Achievements ' + Object.keys(STATS.unlocked || {}).length + '/' + ACHIEVEMENTS.length);
rows.push('Strikes ' + (STATS.strikes || 0) + ' Â· atks ' + (STATS.attacks || 0) + ' Â· abils ' + (STATS.abilities || 0) + ' Â· vents ' + (STATS.potions || 0));
rows.push('Hops ' + (run.hops || 0) + ' Â· kills ' + (run.kills || 0) + ' Â· combo x' + (STATS.maxCombo || 1) + (DLC.bonusGold ? ' Â· + ' + DLC.bonusGold + 'g' : ''));
rows.push('Ward: ' + (DLC.reviveUsed ? 'used' : 'ready') + ' Â· reveals: ' + DLC.revealCharges);
rows.push('Score ' + scoreVal + ' Â· best ' + Math.max(bestVal || 0, STATS.best || 0) + ' Â· runs ' + (STATS.runs || 0));
} catch (_) {}
div.textContent = rows.join('  |  ');
card.appendChild(div);
} catch (_) {}
}

/* safe wrappers around base-game hooks */
var WRAPPED = { doAction: false, combat: false, raf: false, hiddenTab: false };
function wrapDoAction() {
try {
var b = base();
if (!b || typeof b.doAction !== 'function' || WRAPPED.doAction) return;
var orig = b.doAction;
b.doAction = function (kind) {
try {
var before = null;
try {
var G = (typeof b.getState === 'function') ? b.getState() : null;
before = (G && G.run) ? { hole: G.run.hole, over: !!G.run.over } : null;
} catch (_) { before = null; }
var out = orig.apply(this, arguments);
try { afterAction(kind, before); } catch (_) {}
return out;
} catch (_) {
try { return orig.apply(this, arguments); } catch (_) { return []; }
}
};
WRAPPED.doAction = true;
} catch (_) {}
}
function afterAction(kind, before) {
try {
var run = runState();
if (!run) return;
if (before && before.hole === 0 && !before.over && DLC.runId == null) { try { onRunStart(run); } catch (_) {} }
try {
if (kind === 'strike' || kind === 'putt' || kind === 'step') STATS.strikes = (STATS.strikes || 0) + 1;
else if (kind === 'attack') STATS.attacks = (STATS.attacks || 0) + 1;
else if (kind === 'ability') STATS.abilities = (STATS.abilities || 0) + 1;
else if (kind === 'potion') STATS.potions = (STATS.potions || 0) + 1;
} catch (_) {}
try {
if (typeof run.combo === 'number' && run.combo > (STATS.maxCombo || 1)) STATS.maxCombo = run.combo;
} catch (_) {}
try { saveStats(STATS); } catch (_) {}
try { checkAchievements(run); } catch (_) {}
try { renderDlcHud(); } catch (_) {}
} catch (_) {}
}
function wrapCombatFeedback() {
/* reduce-motion: skip combatFeedback particle spawns (visual only). */
try {
var W = null;
try { W = window.GraveGainWorldArt; } catch (_) { W = null; }
if (!W || typeof W.combatFeedback !== 'function' || WRAPPED.combat) return;
var orig = W.combatFeedback;
W.combatFeedback = function (run, ev) {
try {
if (SETTINGS.reduceMotion) return;
return orig.apply(this, arguments);
} catch (_) {
try { return orig.apply(this, arguments); } catch (_) {}
}
};
WRAPPED.combat = true;
} catch (_) {}
}
function wrapStartRun() {
try {
var b = base();
if (!b || typeof b.startRun !== 'function' || WRAPPED.raf) return;
var orig = b.startRun;
b.startRun = function () {
try {
var out = orig.apply(this, arguments);
var run = null;
try {
var G = (typeof b.getState === 'function') ? b.getState() : null;
run = (G && G.run) ? G.run : null;
} catch (_) { run = null; }
if (run) { try { onRunStart(run); } catch (_) {} }
try { var old = $('gg5dDlcReport'); if (old && old.parentNode) old.parentNode.removeChild(old); } catch (_) {}
return out;
} catch (_) {
try { return orig.apply(this, arguments); } catch (_) {}
}
};
WRAPPED.raf = true;
} catch (_) {}
}
function wrapHiddenTabPause() {
/* Hidden-tab pause: skip world-art repaint while document.hidden. */
try {
var W = null;
try { W = window.GraveGainWorldArt; } catch (_) { W = null; }
if (!W || typeof W.multiverse !== 'function' || WRAPPED.hiddenTab) return;
var orig = W.multiverse;
W.multiverse = function () {
try {
if (typeof document !== 'undefined' && document.hidden) return;
return orig.apply(this, arguments);
} catch (_) {
try { return orig.apply(this, arguments); } catch (_) {}
}
};
WRAPPED.hiddenTab = true;
} catch (_) {}
}

/* event detection poll (400ms) */
var POLL = { lastHole: -1, lastOver: false, reported: false, doomWas: 0 };
function pollTick() {
try {
var b = base();
if (!b) return;
var run = runState();
if (!run) {
try { POLL.lastOver = false; POLL.lastHole = -1; } catch (_) {}
return;
}
if (DLC.runId == null) { try { onRunStart(run); } catch (_) {} }
try {
if (typeof run.hole === 'number' && run.hole > POLL.lastHole) {
if (POLL.lastHole >= 0) {
try {
var bonus = Math.round(2 * (run.combo || 1));
run.gold = (run.gold || 0) + bonus;
DLC.bonusGold += bonus;
STATS.floors = Math.max(STATS.floors || 0, run.hole + 1);
saveStats(STATS);
toast('Floor ' + (run.hole + 1), 'Bonus +' + bonus + 'g, combo x' + (run.combo || 1));
} catch (_) {}
}
POLL.lastHole = run.hole;
}
} catch (_) {}
try {
if (typeof run.paradox === 'number') {
if (run.paradox >= 80) CTX.sawHot = true;
if (CTX.sawHot && run.paradox <= 20) {
CTX.tamedParadox = true;
CTX.sawHot = false;
toast('Paradox Tamed', 'Vented 80+ down to ' + run.paradox + '.');
}
}
} catch (_) {}
try {
if (typeof run.doom === 'number' && run.doom > 0) POLL.doomWas = run.doom;
if (POLL.doomWas && !run.doom) {
POLL.doomWas = 0;
try { STATS.collapses = (STATS.collapses || 0) + 1; saveStats(STATS); } catch (_) {}
try { checkAchievements(run); } catch (_) {}
}
} catch (_) {}
try {
if (typeof run.kills === 'number') STATS.kills = Math.max(STATS.kills || 0, run.kills);
if (typeof run.hops === 'number') STATS.hops = Math.max(STATS.hops || 0, run.hops);
if (typeof run.combo === 'number' && run.combo > (STATS.maxCombo || 1)) STATS.maxCombo = run.combo;
try {
var sc = (typeof b.score === 'function') ? b.score(run) : 0;
if (sc > (STATS.best || 0)) { STATS.best = sc; saveStats(STATS); }
} catch (_) {}
} catch (_) {}
try {
if (run.over && !run.win && !POLL.lastOver) {
var fired = false;
try { fired = !!tryRevive(run); } catch (_) { fired = false; }
if (fired) {
try { renderDlcHud(); } catch (_) {}
POLL.lastOver = false;
return;
}
}
POLL.lastOver = !!run.over;
} catch (_) {}
try {
if (run.over && !POLL.reported) {
POLL.reported = true;
var sc2 = 0, best2 = 0;
try { sc2 = (typeof b.score === 'function') ? b.score(run) : 0; } catch (_) {}
try {
if (run.win) {
STATS.wins = (STATS.wins || 0) + 1;
if (SETTINGS.daily) {
STATS.dailyWins = (STATS.dailyWins || 0) + 1;
markDaily(true, true);
}
} else if (SETTINGS.daily) markDaily(true, false);
best2 = Math.max(STATS.best || 0, sc2);
STATS.best = best2;
saveStats(STATS);
} catch (_) {}
try { checkAchievements(run); } catch (_) {}
try { appendRunReport(run, sc2, best2); } catch (_) {}
try { renderDlcHud(); } catch (_) {}
} else if (!run.over) {
POLL.reported = false;
}
} catch (_) {}
} catch (_) {}
}

/* extra keys: H guide (double-tap), V reveal */
var LAST_H = 0;
function bindKeys() {
try {
document.addEventListener('keydown', function (ev) {
try {
if (!ev || ev.defaultPrevented) return;
var k = ev.key;
if (k === 'h' || k === 'H') {
var now = Date.now();
/* Base game drinks the first H as a vent; a 2nd H within 450ms opens the guide. */
if (now - LAST_H < 450) {
try { ev.preventDefault(); } catch (_) {}
try { toggleGuide(); } catch (_) {}
LAST_H = 0;
} else LAST_H = now;
} else if (k === 'v' || k === 'V') {
try { useReveal(); } catch (_) {}
}
} catch (_) {}
});
} catch (_) {}
}

/* boot (idempotent, fail-open) */
var BOOTED = false;
function boot() {
try {
if (BOOTED) return;
BOOTED = true;
try { wrapDoAction(); } catch (_) {}
try { wrapStartRun(); } catch (_) {}
try { wrapCombatFeedback(); } catch (_) {}
try { wrapHiddenTabPause(); } catch (_) {}
try { bindKeys(); } catch (_) {}
try { ensureSettingsUI(); } catch (_) {}
try { applyContrast(); } catch (_) {}
try { showTutorial(); } catch (_) {}
try { renderDlcHud(); } catch (_) {}
try {
var b = base();
var G = (b && typeof b.getState === 'function') ? b.getState() : null;
if (G && G.run) onRunStart(G.run);
} catch (_) {}
try { setInterval(pollTick, 400); } catch (_) {}
try {
if (typeof window !== 'undefined' && window.addEventListener) {
window.addEventListener('gravegain5d:run-end', function (ev) {
try {
var d = (ev && ev.detail) ? ev.detail : null;
if (d) {
if (d.win) {
STATS.wins = Math.max(STATS.wins || 0, 1);
if (SETTINGS.daily) { STATS.dailyWins = (STATS.dailyWins || 0) + 1; markDaily(true, true); }
} else if (SETTINGS.daily) markDaily(true, false);
if (typeof d.score === 'number') STATS.best = Math.max(STATS.best || 0, d.score);
saveStats(STATS);
}
} catch (_) {}
});
}
} catch (_) {}
try {
if (typeof window !== 'undefined') {
window.GraveGain5DDLC = {
stats: function () { try { return loadStats(); } catch (_) { return null; } },
settings: function () { try { return loadSettings(); } catch (_) { return null; } },
achievements: function () { try { return ACHIEVEMENTS.map(function (a) { return { id: a.id, name: a.name, desc: a.desc, unlocked: !!(STATS.unlocked || {})[a.id] }; }); } catch (_) { return []; } },
daily: function () { try { return dailyState(); } catch (_) { return null; } },
reveal: function () { try { return useReveal(); } catch (_) { return false; } },
guide: function () { try { openGuide(null); return true; } catch (_) { return false; } }
};
}
} catch (_) {}
} catch (_) {}
}

try {
if (typeof document !== 'undefined' && document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', function () { try { boot(); } catch (_) {} });
} else boot();
try { setTimeout(boot, 1500); } catch (_) {}
} catch (_) {}

} catch (_) { /* DLC must never break the base game */ }
})();
