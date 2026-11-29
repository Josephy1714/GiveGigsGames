/* dlc-systems.js — upgrade layer for Discover America (loads AFTER game.js). IIFE, strict. Guarded hooks, call-through wrappers, 400ms poll detection. */(
function () {'use strict';try { if (typeof document === 'undefined' || typeof window === 'undefined') { return; }
}
 catch (e) { return; }
try { if (typeof Game === 'undefined' || !Game) { return; }
 }
 catch (e) { return; }
try { if (typeof STAGES === 'undefined' || !STAGES) { return; }
 }
 catch (e) { return; }
var __canvasEl = null;try { __canvasEl = document.getElementById('mapCanvas'); if (!__canvasEl) { return; }
 }
 catch (e) { return; }
function baseGame() { try { if (typeof Game !== 'undefined' && Game) { return Game; }
 }
 catch (e) {}
 return null; }
function baseStages() { try { if (typeof STAGES !== 'undefined' && STAGES && STAGES.length) { return STAGES; }
 }
 catch (e) {}
 return []; }
function callBase(name, args) { try { 
var f = null; try { f = window[name]; }
 catch (e) { f = null; }
 if (typeof f === 'function') { return f.apply(null, args || []); }
 }
 catch (e) {}
 return undefined;}
function readFeedback() { try { 
var n = document.getElementById('puzzleFeedback'); if (n && typeof n.textContent === 'string') { return n.textContent; }
 }
 catch (e) {}
 return '';}
function victoryVisible() { try { 
var g = baseGame(); if (g && g.mode === 'victory') { return true; }
var v = document.getElementById('victoryScreen'); if (v && !v.classList.contains('hidden')) { return true; }
 }
 catch (e) {}
 return false;}
function completedCount() { try { 
var g = baseGame(); if (g && g.completed && typeof g.completed.length === 'number') { 
var n = 0, i; for (i = 0; i < g.completed.length; i++) { if (g.completed[i]) { n++; }
 }
 return n; }
 }
 catch (e) {}
 return 0;}
function st(node, css) { try { node.setAttribute('style', css); }
 catch (e) {}
 }
var LS_STATS = 'discoveramerica-dlc-stats-v1';
var LS_ACH = 'discoveramerica-dlc-ach-v1';
var LS_SET = 'discoveramerica-dlc-settings-v1';
var LS_SEEN = 'discoveramerica-dlc-seen-v1';
function lsGet(key, fb) { try { 
var raw = null; try { raw = window.localStorage.getItem(key); }
 catch (e) { return fb; }
 if (raw === null || raw === undefined) { return fb; }
 return JSON.parse(raw); }
 catch (e) { return fb; }
}
function lsSet(k,v){try{window.localStorage.setItem(k,JSON.stringify(v));}
catch(e){}
}
var stats = lsGet(LS_STATS, null);if (!stats || typeof stats !== 'object') { stats = { runs: 0, wins: 0, best: 0, ports: 0, wrong: 0, flawless: 0, spy: 0, mull: 0, dailyWins: 0, fastestMs: 0 }
; }
var achUnlocked = lsGet(LS_ACH, null);if (!achUnlocked || typeof achUnlocked !== 'object') { achUnlocked = {}
; }
var settings = lsGet(LS_SET, null);if (!settings || typeof settings !== 'object') { settings = {}
; }
if (typeof settings.reduceMotion !== 'boolean') { settings.reduceMotion = false; }
if (typeof settings.highContrast !== 'boolean') { settings.highContrast = false; }
if (typeof settings.daily !== 'boolean') { settings.daily = true; }
function saveStats() { try { lsSet(LS_STATS, stats); }
 catch (e) {}
 }
function saveAch() { try { lsSet(LS_ACH, achUnlocked); }
 catch (e) {}
 }
function saveSettings() { try { lsSet(LS_SET, settings); }
 catch (e) {}
 }
var toastBox = null;
function ensureToastBox() { try { if (toastBox && toastBox.parentNode) { return toastBox; }
var box = document.createElement('div'); st(box, 'position:fixed;top:12px;right:12px;z-index:5000;display:flex;flex-direction:column;gap:8px;pointer-events:none;max-width:300px;'); try { document.body.appendChild(box); }
 catch (e) { return null; }
 toastBox = box; return box; }
 catch (e) { return null; }
}
function toast(title, sub) { try { if (typeof document.hidden !== 'undefined' && document.hidden) { return; }
var box = ensureToastBox(); if (!box) { return; }
var d = document.createElement('div'); st(d, 'background:#0a1830;color:#fff;border:1px solid #06b6d4;border-radius:10px;padding:9px 12px;font:13px system-ui;'); 
var t = document.createElement('div'); t.textContent = String(title); st(t, 'font-weight:800;margin-bottom:2px;'); d.appendChild(t); if (sub) { 
var s = document.createElement('div'); s.textContent = String(sub); st(s, 'opacity:.85;font-size:12px;'); d.appendChild(s); }
 box.appendChild(d); while (box.children.length > 4) { try { box.removeChild(box.firstChild); }
 catch (e) { break; }
 }
 setTimeout(
function () { try { if (d.parentNode) { d.parentNode.removeChild(d); }
 }
 catch (e) {}
 }
, 4200); }
 catch (e) {}
}
function fanfare() { try { callBase('playSound', ['success']); }
 catch (e) {}
 try { if (navigator && navigator.vibrate) { navigator.vibrate(25); }
 }
 catch (e) {}
 }
var ACH = [];try { ACH = [ { id: 'set-sail', name: '⛵ Set Sail', desc: 'Begin a voyage from the English Channel.' }
, { id: 'first-port', name: '⚓ First Port Charted', desc: 'Confirm the course at any port.' }
, { id: 'halfway', name: '🐋 Halfway There', desc: 'Chart 3 of 5 ports in one voyage.' }
, { id: 'land-ho', name: '🗽 LAND HO!', desc: 'Reach the American Coast: win the voyage.' }
, { id: 'flawless-port', name: '🧭 Flawless Sorting', desc: 'Clear a port with zero wrong submits.' }
, { id: 'flawless-voyage', name: '⭐ Perfect Navigator', desc: 'Win a voyage with zero wrong submits.' }
, { id: 'speed-port', name: '💨 Tailwind Sorter', desc: 'Clear a port within 60s of opening it.' }
, { id: 'score-1k', name: '📈 Data Hoarder', desc: 'Reach 1000 points in one voyage.' }
, { id: 'score-2k', name: '🗄️ Master Archivist', desc: 'Reach 2000 points in one voyage.' }
, { id: 'persistent', name: '🌊 Persistent Voyager', desc: 'Start 3 voyages on this device.' }
, { id: 'veteran', name: '🏅 Old Sea Dog', desc: 'Win 3 voyages.' }
, { id: 'daily-triumph', name: '📅 Daily Triumph', desc: 'Win with the daily challenge active.' }
, { id: 'spyglass', name: '🔭 Spyglass Spotter', desc: 'Use a Spyglass reveal charge.' }
, { id: 'second-wind', name: '🌅 Second Wind', desc: 'Trigger the once-per-voyage revive.' }
, { id: 'guide-reader', name: '📖 Studious Cartographer', desc: 'Open the field guide (H).' }
 ];}
 catch (e) { ACH = []; }
var runNewUnlocks = [];
function unlock(id) { try { if (!id || achUnlocked[id]) { return false; }
var def = null, i; for (i = 0; i < ACH.length; i++) { if (ACH[i].id === id) { def = ACH[i]; break; }
 }
 achUnlocked[id] = Date.now(); try { saveAch(); }
 catch (e) {}
 runNewUnlocks.push(def ? def.name : id); if (def) { try { toast('🏆 ' + def.name, def.desc); }
 catch (e) {}
 }
 try { fanfare(); }
 catch (e) {}
 return true; }
 catch (e) { return false; }
}
function bumpStat(key, amt) { try { if (typeof stats[key] !== 'number') { stats[key] = 0; }
 stats[key] += (typeof amt === 'number' ? amt : 1); saveStats(); }
 catch (e) {}
}
var run = null;
function freshRun() { try { return { active: true, startTime: Date.now(), portOpenTime: 0, ports: 0, wrong: 0, wrongThisPort: 0, score1k: false, score2k: false, spyCharges: 2, mulligan: 1, reported: false, dailyMode: -1, dailyApplied: false }
; }
 catch (e) { return null; }
}
function dayOfYear(d) { try { 
var t = (d instanceof Date) ? d : new Date(); return Math.floor((t.getTime() - new Date(t.getFullYear(), 0, 0).getTime()) / 86400000); }
 catch (e) { return 1; }
}
var DAILY = [];try { DAILY = [ { name: 'Tailwind ⛵', desc: '+150 starting score, +10% port bonuses.' }
, { name: 'Headwind 🌪️', desc: 'Port score gains reduced by 25 (min 1).' }
, { name: 'Cartographer\u2019s Day 🗺️', desc: '+100 bonus data per port cleared.' }
 ];}
 catch (e) { DAILY = []; }
function dailyModeToday() { try { if (!DAILY.length) { return -1; }
var doy = dayOfYear(new Date()); return ((doy % DAILY.length) + DAILY.length) % DAILY.length; }
 catch (e) { return -1; }
 }
function applyDailyAtStart() { try { if (!run) { return; }
 run.dailyMode = dailyModeToday(); run.dailyApplied = false; if (!settings.daily || run.dailyMode < 0) { return; }
var g = baseGame(); if (!g) { return; }
 if (run.dailyMode === 0) { try { g.score = (Number(g.score) || 0) + 150; callBase('updateHUD', []); }
 catch (e) {}
 }
 run.dailyApplied = true; 
var dm = DAILY[run.dailyMode]; if (dm) { try { toast('📅 Daily: ' + dm.name, dm.desc + ' (toggle in ⚙)'); }
 catch (e) {}
 }
 }
 catch (e) {}
}
function onRunStart() { try { run = freshRun(); if (!run) { return; }
 runNewUnlocks = []; bumpStat('runs', 1); try { removeReport(); }
 catch (e) {}
 try { applyDailyAtStart(); }
 catch (e) {}
 try { unlock('set-sail'); }
 catch (e) {}
 try { if (Number(stats.runs) >= 3) { unlock('persistent'); }
 }
 catch (e) {}
 try { refreshDailyChip(); refreshDlcBar(); }
 catch (e) {}
 }
 catch (e) {}
}
function onPuzzleOpened() { try { if (run && run.active) { run.portOpenTime = Date.now(); run.wrongThisPort = 0; }
 }
 catch (e) {}
 }
function onScoreGain(delta) { try { if (!run || !run.active) { return; }
var g = baseGame(); if (delta > 0 && g && run.dailyApplied && run.dailyMode === 1) { 
var take = Math.min(25, delta - 1); if (take > 0) { try { g.score = (Number(g.score) || 0) - take; callBase('updateHUD', []); }
 catch (e) {}
 }
 }
 if (g && !run.score1k && Number(g.score) >= 1000) { run.score1k = true; unlock('score-1k'); }
 if (g && !run.score2k && Number(g.score) >= 2000) { run.score2k = true; unlock('score-2k'); }
 }
 catch (e) {}
}
function streakBonus(portCount) { try { 
var g = baseGame(); if (!g) { return 0; }
var bonus = 25 * portCount; if (run && run.dailyApplied && run.dailyMode === 0) { bonus += Math.round(bonus * 0.10); }
 if (run && run.dailyApplied && run.dailyMode === 2) { bonus += 100; }
 try { g.score = (Number(g.score) || 0) + bonus; callBase('updateHUD', []); }
 catch (e) { return 0; }
 return bonus; }
 catch (e) { return 0; }
}
function onPortClear() { try { if (!run || !run.active) { return; }
 run.ports += 1; bumpStat('ports', 1); 
var bonus = 0; try { bonus = streakBonus(run.ports); }
 catch (e) { bonus = 0; }
 if (bonus > 0) { try { toast('🔥 Streak bonus +' + bonus, 'Port ' + run.ports + ' cleared!'); }
 catch (e) {}
 }
 if (run.wrongThisPort === 0) { try { bumpStat('flawless', 1); unlock('flawless-port'); }
 catch (e) {}
 }
var fastMs = 0; try { fastMs = Date.now() - (run.portOpenTime || Date.now()); }
 catch (e) {}
 if (run.portOpenTime && fastMs <= 60000) { try { unlock('speed-port'); }
 catch (e) {}
 }
 try { unlock('first-port'); }
 catch (e) {}
 if (run.ports >= 3) { try { unlock('halfway'); }
 catch (e) {}
 }
 }
 catch (e) {}
}
function onWrongSubmit() { try { if (!run || !run.active) { return; }
 run.wrong += 1; run.wrongThisPort += 1; bumpStat('wrong', 1); 
var used = false; try { used = tryMulligan(); }
 catch (e) { used = false; }
 if (!used) { try { toast('🧩 Not quite', 'Move the marked fragments and retry.'); }
 catch (e) {}
 }
 }
 catch (e) {}
}
function onVictory() { try { if (!run || !run.active || run.reported) { return; }
 run.reported = true; 
var g = baseGame(), score = 0; try { score = g ? (Number(g.score) || 0) : 0; }
 catch (e) {}
 bumpStat('wins', 1); try { 
var changed = false; if (score > Number(stats.best || 0)) { stats.best = score; changed = true; }
var ms = Date.now() - (run.startTime || Date.now()); if (!stats.fastestMs || ms < stats.fastestMs) { stats.fastestMs = ms; changed = true; }
 if (changed) { saveStats(); }
 }
 catch (e) {}
 try { unlock('land-ho'); }
 catch (e) {}
 if (run.wrong === 0) { try { unlock('flawless-voyage'); }
 catch (e) {}
 }
 try { if (Number(stats.wins) >= 3) { try { unlock('veteran'); }
 catch (e) {}
 }
 }
 catch (e) {}
 if (run.dailyApplied) { try { bumpStat('dailyWins', 1); unlock('daily-triumph'); }
 catch (e) {}
 }
 try { fanfare(); }
 catch (e) {}
 try { appendReport(); }
 catch (e) {}
 }
 catch (e) {}
}
var prev = null;
function snapshot() { try { 
var g = baseGame(); return { score: g ? (Number(g.score) || 0) : 0, stage: g ? (Number(g.currentStage) || 0) : 0, done: completedCount(), mode: g ? String(g.mode || '') : '', feedback: readFeedback(), victory: victoryVisible() }
; }
 catch (e) { return null; }
}
function poll() { try { 
var cur = snapshot(); if (!cur) { return; }
 if (!prev) { prev = cur; if (cur.score === 0 && !run) { onRunStart(); prev = snapshot(); }
 return; }
var started = false; try { if (cur.mode === 'map' && cur.score === 0 && cur.done === 0 && (prev.score !== 0 || prev.done !== 0 || prev.mode === 'victory' || !run || !run.active)) { started = true; }
 }
 catch (e) {}
 if (started) { try { onRunStart(); }
 catch (e) {}
 prev = snapshot() || cur; return; }
 if (cur.mode === 'puzzle' && prev.mode !== 'puzzle') { try { onPuzzleOpened(); }
 catch (e) {}
 }
 if (cur.score > prev.score) { try { onScoreGain(cur.score - prev.score); }
 catch (e) {}
 }
 if (cur.done > prev.done) { try { onPortClear(); }
 catch (e) {}
 }
var wasBad = false, isBad = false; try { wasBad = (prev.feedback.indexOf('Move the marked fragments') !== -1); isBad = (cur.feedback.indexOf('Move the marked fragments') !== -1); }
 catch (e) {}
 if (isBad && !wasBad) { try { onWrongSubmit(); }
 catch (e) {}
 }
 if (cur.victory && (!run || !run.reported)) { try { onVictory(); }
 catch (e) {}
 }
 prev = cur; }
 catch (e) {}
}
function findRevealTarget() { try { 
var g = baseGame(); if (!g || g.mode !== 'puzzle' || !g.activeStage) { return null; }
var frags = g.activeStage.fragments || [], placements = g.placements || {}
, i, b; for (i = 0; i < frags.length; i++) { if (placements[i] === undefined || placements[i] !== frags[i].bin) { 
var binTitle = String(frags[i].bin); 
var bins = g.activeStage.bins || []; for (b = 0; b < bins.length; b++) { if (bins[b].id === frags[i].bin) { binTitle = bins[b].title; break; }
 }
 return { idx: i, label: String(frags[i].label || ('fragment ' + i)), emoji: String(frags[i].emoji || ''), binId: String(frags[i].bin), binTitle: binTitle }
; }
 }
 }
 catch (e) {}
 return null;}
function flashBin(binId) { try { 
var zone = document.getElementById('binsZone'); if (!zone) { return; }
var nodes = zone.querySelectorAll('.bin'), i; for (i = 0; i < nodes.length; i++) { if (nodes[i] && nodes[i].getAttribute('data-bin') === binId) { (
function (n) { try { n.style.outline = '3px solid #fbbf24'; setTimeout(
function () { try { n.style.outline = ''; }
 catch (e) {}
 }
, 3000); }
 catch (e) {}
 }
)(nodes[i]); }
 }
 }
 catch (e) {}
}
function useSpyglass() { try { 
var g = baseGame(); if (!g || g.mode !== 'puzzle') { try { toast('🔭 Spyglass', 'Open a port puzzle first.'); }
 catch (e) {}
 return; }
 if (!run || !run.active) { try { onRunStart(); }
 catch (e) {}
 }
 if (!run || run.spyCharges <= 0) { try { toast('🔭 Spyglass empty', 'No charges left this voyage.'); }
 catch (e) {}
 return; }
var t = null; try { t = findRevealTarget(); }
 catch (e) { t = null; }
 if (!t) { try { toast('🔭 Spyglass', 'All fragments already correct!'); }
 catch (e) {}
 return; }
 run.spyCharges -= 1; bumpStat('spy', 1); try { unlock('spyglass'); }
 catch (e) {}
 try { flashBin(t.binId); }
 catch (e) {}
 try { toast('🔭 Spyglass (' + run.spyCharges + ' left)', t.emoji + ' ' + t.label + ' → ' + t.binTitle); }
 catch (e) {}
 try { callBase('playSound', ['select']); }
 catch (e) {}
 try { refreshDlcBar(); }
 catch (e) {}
 }
 catch (e) {}
}
function tryMulligan() { try { 
var g = baseGame(); if (!g || !run || !run.active || run.mulligan <= 0 || !g.activeStage || !g.placements) { return false; }
var frags = g.activeStage.fragments || [], fixed = 0, keys = [], i; try { keys = Object.keys(g.placements); }
 catch (e) { keys = []; }
 for (i = 0; i < keys.length; i++) { 
var idx = Number(keys[i]); try { if (frags[idx] && g.placements[keys[i]] !== frags[idx].bin) { callBase('returnFragmentToPool', [idx]); fixed += 1; }
 }
 catch (e) {}
 }
 if (fixed <= 0) { return false; }
 run.mulligan -= 1; bumpStat('mull', 1); try { unlock('second-wind'); }
 catch (e) {}
 try { toast('🌅 Second Wind!', fixed + ' wrong fragment(s) floated back. Once per voyage.'); }
 catch (e) {}
 try { refreshDlcBar(); }
 catch (e) {}
 return true; }
 catch (e) { return false; }
}
var dlcBar = null, dailyChip = null;
var BTN = 'background:#0a1830;color:#fff;border:1px solid #fff;border-radius:9px;padding:8px 11px;font-weight:700;cursor:pointer;';
function fmtTime(ms) { try { 
var s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
 catch (e) { return ''; }
 }
function ensureDlcBar() { try { if (dlcBar && dlcBar.parentNode) { return dlcBar; }
var bar = document.createElement('div'); st(bar, 'position:fixed;left:12px;bottom:12px;z-index:4000;display:flex;gap:8px;'); 
var spy = document.createElement('button'); spy.id = 'dlcSpyBtn'; spy.textContent = '🔭 Spyglass (2)'; spy.title = 'Reveal a bin (C)'; st(spy, BTN); try { spy.addEventListener('click', 
function () { try { useSpyglass(); }
 catch (e) {}
 }
); }
 catch (e) {}
var gear = document.createElement('button'); gear.textContent = '⚙ DLC'; gear.title = 'DLC settings'; st(gear, BTN); try { gear.addEventListener('click', 
function () { try { toggleSettings(); }
 catch (e) {}
 }
); }
 catch (e) {}
 bar.appendChild(spy); bar.appendChild(gear); try { document.body.appendChild(bar); }
 catch (e) { return null; }
 dlcBar = bar; return bar; }
 catch (e) { return null; }
}
function refreshDlcBar() { try { 
var b = ensureDlcBar(); if (!b) { return; }
var s = document.getElementById('dlcSpyBtn'); if (s && run) { try { s.textContent = '🔭 Spyglass (' + run.spyCharges + ')'; }
 catch (e) {}
 }
 }
 catch (e) {}
 }
function refreshDailyChip() { try { if (dailyChip && dailyChip.parentNode) { try { dailyChip.parentNode.removeChild(dailyChip); }
 catch (e) {}
 dailyChip = null; }
 if (!settings.daily) { return; }
var m = dailyModeToday(); if (m < 0 || !DAILY[m]) { return; }
var c = document.createElement('div'); c.textContent = '📅 ' + DAILY[m].name; c.title = DAILY[m].desc; st(c, 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:4000;background:#0a1830;color:#fde68a;border:1px solid #fbbf24;border-radius:9999px;padding:6px 14px;font:700 12px system-ui;pointer-events:none;'); try { document.body.appendChild(c); }
 catch (e) { return; }
 dailyChip = c; }
 catch (e) {}
}
function maybeTutorial() { try { 
var seen = null; try { seen = window.localStorage.getItem(LS_SEEN); }
 catch (e) { seen = 'yes'; }
 if (seen) { return; }
var bar = document.createElement('div'); st(bar, 'position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:4500;background:rgba(6,18,31,.95);color:#fff;border:1px solid #06b6d4;border-radius:12px;padding:10px 14px;font:13px system-ui;max-width:560px;text-align:center;'); 
var p = document.createElement('div'); p.textContent = '👆 Tap the glowing port • 🧩 tap a fragment, then its bin (or swipe) • ✅ confirm when placed • 🔭 Spyglass reveals a bin • H opens the field guide'; bar.appendChild(p); 
var btn = document.createElement('button'); btn.textContent = 'Got it, set sail! ⛵'; st(btn, 'margin-top:8px;background:#0891b2;color:#fff;border:1px solid #fff;border-radius:9999px;padding:8px 18px;font-weight:800;cursor:pointer;'); try { btn.addEventListener('click', 
function () { try { window.localStorage.setItem(LS_SEEN, '1'); }
 catch (e) {}
 try { if (bar.parentNode) { bar.parentNode.removeChild(bar); }
 }
 catch (e) {}
 }
); }
 catch (e) {}
 bar.appendChild(btn); try { document.body.appendChild(bar); }
 catch (e) {}
 }
 catch (e) {}
}
var guideEl = null;
function buildGuide() { try { if (guideEl && guideEl.parentNode) { return guideEl; }
var ov = document.createElement('div'); st(ov, 'position:fixed;inset:0;z-index:4600;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.8);padding:18px;'); 
var card = document.createElement('div'); st(card, 'background:#0a1830;color:#e2e8f0;border:1px solid #06b6d4;border-radius:14px;max-width:620px;max-height:86vh;overflow:auto;padding:18px;font:13px/1.5 system-ui;'); 
var h = document.createElement('div'); h.textContent = '🧭 Field Guide — Ports & Bins (H to close)'; st(h, 'font-size:16px;font-weight:800;margin-bottom:4px;color:#fff;'); card.appendChild(h); 
var sub = document.createElement('div'); sub.textContent = '8 fragments per port: sort each into its bin, then Confirm Course. Perfect port = 200 + 25 each.'; st(sub, 'opacity:.8;margin-bottom:10px;'); card.appendChild(sub); 
var stages = baseStages(), i, k; for (i = 0; i < stages.length; i++) { try { 
var sec = document.createElement('div'); st(sec, 'margin:10px 0;padding:9px 11px;background:rgba(255,255,255,.05);border-radius:9px;'); 
var t = document.createElement('div'); t.textContent = (stages[i].emoji || '') + ' Port ' + (i + 1) + ': ' + String(stages[i].name || stages[i].id || ''); st(t, 'font-weight:800;color:#fde68a;'); sec.appendChild(t); 
var parts = [], bins = stages[i].bins || []; for (k = 0; k < bins.length; k++) { parts.push(String(bins[k].title || bins[k].id || '')); }
var bl = document.createElement('div'); bl.textContent = 'Bins: ' + parts.join(' • ') + ' (' + String((stages[i].fragments || []).length) + ' fragments)'; sec.appendChild(bl); 
var br = document.createElement('div'); br.textContent = String(stages[i].brief || ''); st(br, 'opacity:.65;font-size:12px;margin-top:3px;'); sec.appendChild(br); card.appendChild(sec); }
 catch (e) {}
 }
var clue = document.createElement('div'); clue.textContent = 'DLC: 🔭 Spyglass 2/voyage (C). 🌅 Second Wind auto-fixes one failed submit/voyage. Daily on = 📅 Daily Triumph.'; st(clue, 'opacity:.8;margin-top:8px;'); card.appendChild(clue); 
var close = document.createElement('button'); close.textContent = 'Close (H)'; st(close, 'margin-top:8px;background:#1e293b;color:#fff;border:1px solid #fff;border-radius:9px;padding:7px 14px;font-weight:700;cursor:pointer;'); try { close.addEventListener('click', 
function () { try { toggleGuide(false); }
 catch (e) {}
 }
); }
 catch (e) {}
 card.appendChild(close); ov.appendChild(card); try { ov.addEventListener('click', 
function (ev) { try { if (ev && ev.target === ov) { toggleGuide(false); }
 }
 catch (e) {}
 }
); }
 catch (e) {}
 try { document.body.appendChild(ov); }
 catch (e) { return null; }
 guideEl = ov; return ov; }
 catch (e) { return null; }
}
function toggleGuide(force) { try { 
var ov = buildGuide(); if (!ov) { return; }
var show = (typeof force === 'boolean') ? force : (ov.style.display === 'none'); ov.style.display = show ? 'flex' : 'none'; if (show) { try { unlock('guide-reader'); }
 catch (e) {}
 }
 }
 catch (e) {}
}
var settingsEl = null;
function applySettings() { try { if (__canvasEl) { try { __canvasEl.style.filter = settings.highContrast ? 'contrast(1.28) saturate(1.35)' : ''; }
 catch (e) {}
 }
 if (settings.reduceMotion) { try { if (typeof particles !== 'undefined' && particles && typeof particles.length === 'number') { particles.length = 0; }
 }
 catch (e) {}
 }
 try { refreshDailyChip(); }
 catch (e) {}
 try { saveSettings(); }
 catch (e) {}
 }
 catch (e) {}
}
function toggleSettings(force) { try { if (!settingsEl || !settingsEl.parentNode) { 
var p = document.createElement('div'); st(p, 'position:fixed;left:12px;bottom:56px;z-index:4500;display:none;background:rgba(6,18,31,.96);color:#fff;border:1px solid #fff;border-radius:12px;padding:12px 14px;font:13px system-ui,sans-serif;min-width:230px;'); 
var title = document.createElement('div'); title.textContent = '⚙ DLC Settings'; st(title, 'font-weight:800;margin-bottom:8px;'); p.appendChild(title); 
var defs = [{ key: 'reduceMotion', label: 'Reduce motion (calm particles)' }
, { key: 'highContrast', label: 'High contrast map' }
, { key: 'daily', label: 'Daily challenge mode' }
]; 
var i; for (i = 0; i < defs.length; i++) { (
function (def) { try { 
var row = document.createElement('label'); st(row, 'display:flex;gap:8px;align-items:center;margin:6px 0;cursor:pointer;'); 
var cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!settings[def.key]; cb.setAttribute('data-dlc-set', def.key); try { cb.addEventListener('change', 
function () { try { settings[def.key] = !!cb.checked; applySettings(); if (def.key === 'daily' && settings.daily && run && run.active && !run.dailyApplied) { try { applyDailyAtStart(); }
 catch (e) {}
 }
 }
 catch (e) {}
 }
); }
 catch (e) {}
 row.appendChild(cb); 
var sp = document.createElement('span'); sp.textContent = def.label; row.appendChild(sp); p.appendChild(row); }
 catch (e) {}
 }
)(defs[i]); }
 try { document.body.appendChild(p); }
 catch (e) { return; }
 settingsEl = p; }
var show = (typeof force === 'boolean') ? force : (settingsEl.style.display === 'none'); settingsEl.style.display = show ? 'block' : 'none'; if (show) { try { 
var boxes = settingsEl.querySelectorAll('input[data-dlc-set]'), j; for (j = 0; j < boxes.length; j++) { boxes[j].checked = !!settings[boxes[j].getAttribute('data-dlc-set')]; }
 }
 catch (e) {}
 }
 }
 catch (e) {}
}
function removeReport() { try { 
var old = document.querySelectorAll('.dlc-report'), i; for (i = 0; i < old.length; i++) { try { if (old[i].parentNode) { old[i].parentNode.removeChild(old[i]); }
 }
 catch (e) {}
 }
 }
 catch (e) {}
 }
function appendReport() { try { 
var host = document.getElementById('victoryScreen'); if (!host) { return; }
 try { removeReport(); }
 catch (e) {}
var g = baseGame(), score = 0; try { score = g ? (Number(g.score) || 0) : 0; }
 catch (e) {}
var ms = 0; try { ms = run ? (Date.now() - (run.startTime || Date.now())) : 0; }
 catch (e) {}
var div = document.createElement('div'); div.className = 'dlc-report'; st(div, 'margin-top:14px;padding:11px 14px;background:rgba(6,182,212,.10);border:1px solid #06b6d4;border-radius:11px;color:#e2e8f0;font:12.5px/1.6 system-ui,sans-serif;'); 
var h = document.createElement('div'); h.textContent = '🧭 Voyage Report (DLC)'; st(h, 'font-weight:800;color:#fff;margin-bottom:4px;'); div.appendChild(h); 
function row(label, val) { try { 
var r = document.createElement('div'); r.textContent = label + ': ' + String(val); div.appendChild(r); }
 catch (e) {}
 }
 try { row('Voyage time', fmtTime(ms)); row('Ports cleared', (run ? run.ports : completedCount()) + ' / ' + baseStages().length); row('Wrong submits', run ? run.wrong : '?'); row('Spyglass used', run ? (2 - run.spyCharges) + ' / 2' : '?'); row('Second Wind', run ? (run.mulligan ? 'ready' : 'used') : '?'); row('Daily mode', (run && run.dailyApplied && DAILY[run.dailyMode]) ? DAILY[run.dailyMode].name : 'off'); row('Best score (device)', stats.best); row('Voyages / Wins', stats.runs + ' / ' + stats.wins); row('Achievements', Object.keys(achUnlocked).length + ' / ' + ACH.length); if (runNewUnlocks.length) { row('Unlocked this run', runNewUnlocks.join(', ')); }
 }
 catch (e) {}
 try { host.appendChild(div); }
 catch (e) {}
 }
 catch (e) {}
}
try { document.addEventListener('visibilitychange', 
function () { try { if (document.hidden) { try { if (typeof particles !== 'undefined' && particles && typeof particles.length === 'number') { particles.length = 0; }
 }
 catch (e) {}
 }
 }
 catch (e) {}
 }
);}
 catch (e) {}
function wrapCallThrough(name, gate) { try { 
var cur = null; try { cur = window[name]; }
 catch (e) { cur = null; }
 if (typeof cur !== 'function' || cur.__dlcWrapped) { return; }
var orig = cur; 
var fn = 
function () { try { if (typeof gate === 'function' && !gate()) { return undefined; }
 }
 catch (e) {}
 try { return orig.apply(this, arguments); }
 catch (e) { return undefined; }
 }
; try { fn.__dlcWrapped = true; }
 catch (e) {}
 try { window[name] = fn; }
 catch (e) {}
 }
 catch (e) {}
}
function installWrappers() { try { wrapCallThrough('spawnSuccessParticles', 
function () { try { if (settings.reduceMotion) { return false; }
 }
 catch (e) {}
 return true; }
); wrapCallThrough('drawMap', 
function () { try { if (typeof document.hidden !== 'undefined' && document.hidden) { return false; }
 }
 catch (e) {}
 return true; }
); wrapCallThrough('loop', 
function () { try { if (typeof document.hidden !== 'undefined' && document.hidden) { return false; }
 }
 catch (e) {}
 return true; }
); wrapCallThrough('updateHUD', null); wrapCallThrough('returnFragmentToPool', null); }
 catch (e) {}
}
try { document.addEventListener('keydown', 
function (e) { try { if (!e) { return; }
var tag = ''; try { tag = (e.target && e.target.tagName) || ''; }
 catch (x) { tag = ''; }
 if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') { return; }
var key = String(e.key || ''); if (key === 'h' || key === 'H') { try { toggleGuide(); }
 catch (x) {}
 }
 else if (key === 'c' || key === 'C') { try { useSpyglass(); }
 catch (x) {}
 }
 }
 catch (x) {}
 }
);}
 catch (e) {}
var booted = false;
function boot() { try { if (booted) { return; }
 booted = true; if (!baseGame()) { return; }
 try { ensureDlcBar(); }
 catch (e) {}
 try { refreshDlcBar(); }
 catch (e) {}
 try { refreshDailyChip(); }
 catch (e) {}
 try { applySettings(); }
 catch (e) {}
 try { maybeTutorial(); }
 catch (e) {}
 try { installWrappers(); }
 catch (e) {}
 try { prev = snapshot(); }
 catch (e) {}
 try { setInterval(
function () { try { poll(); }
 catch (e) {}
 }
, 400); }
 catch (e) {}
 try { window.discoverAmericaDLC = { version: '1.0.0', achievements: ACH, useSpyglass: 
function () { try { useSpyglass(); }
 catch (e) {}
 }
 }
; }
 catch (e) {}
 }
 catch (e) {}
}
try { if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', 
function () { try { boot(); }
 catch (e) {}
 }
); }
 else { boot(); }
}
 catch (e) { try { boot(); }
 catch (x) {}
 }
}
)();