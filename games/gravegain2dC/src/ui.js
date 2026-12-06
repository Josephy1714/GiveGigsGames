/* GraveGain2DC: MoonRock Survivors — UI Controller (Menus, Armory, HUD, Draft, Chest, Summary) */
(function (root) {
    'use strict';
    var DATA = root.MoonRockSurvivorsData;

    function formatTime(sec) {
        sec = Math.max(0, Math.floor(sec || 0));
        var m = Math.floor(sec / 60);
        var s = sec % 60;
        return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    function createUI(opts) {
        var engine = opts.engine;
        var audio = opts.audio;
        var onStartRun = opts.onStartRun;
        var onResume = opts.onResume;
        var onReturnMenu = opts.onReturnMenu;

        var selectedHeroId = 'lisa';
        var selectedStageId = 'crater_alpha';

        function $(id) { return document.getElementById(id); }

        function renderHeroCards() {
            var host = $('mrsHeroGrid');
            if (!host) return;
            host.innerHTML = '';
            DATA.HEROES.forEach(function (hero) {
                var unlocked = engine.isHeroUnlocked ? engine.isHeroUnlocked(hero) : true;
                var starter = DATA.getWeapon(hero.starterWeapon);
                var card = document.createElement('button');
                card.type = 'button';
                card.disabled = !unlocked;
                card.className = 'mrs-card' + (selectedHeroId === hero.id ? ' is-selected' : '') + (!unlocked ? ' is-locked' : '');
                card.innerHTML =
                    '<div class="mrs-card-head"><span class="mrs-dot" style="background:' + hero.color + '"></span><strong>' + hero.name + '</strong></div>' +
                    '<div class="mrs-card-sub">' + hero.title + '</div>' +
                    '<div class="mrs-card-meta">Weapon: <b>' + (starter ? starter.name : hero.starterWeapon) + '</b></div>' +
                    '<div class="mrs-card-meta">Perk: ' + hero.passiveLabel + '</div>' +
                    '<div class="mrs-card-meta">Ult [E]: ' + hero.ultimateName + '</div>' +
                    (!unlocked ? '<div class="mrs-card-meta">LOCKED — clear earlier sectors</div>' : '');
                card.addEventListener('click', function () {
                    if (!unlocked) return;
                    selectedHeroId = hero.id;
                    renderHeroCards();
                    if (audio && audio.playUiBlip) audio.playUiBlip();
                });
                host.appendChild(card);
            });
        }

        function renderStageCards() {
            var host = $('mrsStageGrid');
            if (!host) return;
            var meta = engine.getMeta();
            host.innerHTML = '';
            DATA.STAGES.forEach(function (st) {
                var unlocked = meta.unlockedStages.indexOf(st.id) !== -1;
                var cleared = meta.clearedStages.indexOf(st.id) !== -1;
                var card = document.createElement('button');
                card.type = 'button';
                card.disabled = !unlocked;
                card.className = 'mrs-card' + (selectedStageId === st.id ? ' is-selected' : '') + (!unlocked ? ' is-locked' : '');
                card.innerHTML =
                    '<div class="mrs-card-head"><strong>' + st.name + '</strong><span>' + (cleared ? 'CLEARED' : (unlocked ? 'READY' : 'LOCKED')) + '</span></div>' +
                    '<div class="mrs-card-sub">' + st.subtitle + '</div>' +
                    '<div class="mrs-card-meta">Boss: ' + st.bossName + ' • Reward x' + st.rewardMult + '</div>' +
                    '<div class="mrs-badges"><span class="mrs-badge">' + (st.hazardLabel || 'Hazards') + '</span><span class="mrs-badge">' + (st.formation || 'pincer') + '</span></div>';
                card.addEventListener('click', function () {
                    if (!unlocked) return;
                    selectedStageId = st.id;
                    renderStageCards();
                    if (audio && audio.playUiBlip) audio.playUiBlip();
                });
                host.appendChild(card);
            });
        }

        function renderHangarExtras() {
            var meta = engine.getMeta();
            var tip = $('mrsTipLine');
            if (tip && DATA.TIPS && DATA.TIPS.length) {
                var tipRow = DATA.TIPS[Math.floor(Math.random() * DATA.TIPS.length)];
                tip.textContent = 'Tip: ' + tipRow.text;
            }
            if ($('mrsImprovementCount')) {
                $('mrsImprovementCount').textContent = String(engine.getImprovementCount ? engine.getImprovementCount() : DATA.IMPROVEMENT_COUNT || 1000);
            }
            var sel = $('mrsChallengeSelect');
            if (sel && !sel.dataset.bound) {
                sel.innerHTML = '<option value="">Standard Drop</option>' +
                    (DATA.CHALLENGES || []).map(function (c) {
                        return '<option value="' + c.id + '">' + c.name + '</option>';
                    }).join('');
                sel.value = meta.selectedChallengeId || '';
                sel.addEventListener('change', function () {
                    engine.setChallenge(sel.value || null);
                    if (audio && audio.playUiBlip) audio.playUiBlip();
                });
                sel.dataset.bound = '1';
            } else if (sel) {
                sel.value = meta.selectedChallengeId || '';
            }
            var settings = meta.settings || {};
            function bindOpt(id, key) {
                var el = $(id);
                if (!el || el.dataset.bound) return;
                el.checked = !!settings[key];
                el.addEventListener('change', function () {
                    var patch = {};
                    patch[key] = !!el.checked;
                    engine.updateSettings(patch);
                    applyShellSettings();
                });
                el.dataset.bound = '1';
            }
            bindOpt('mrsOptReducedFlash', 'reducedFlash');
            bindOpt('mrsOptColorblind', 'colorblind');
            bindOpt('mrsOptLargeUi', 'largeUi');
            bindOpt('mrsOptDamageNumbers', 'damageNumbers');
            bindOpt('mrsOptFps', 'fpsMeter');
            bindOpt('mrsOptAutoPause', 'autoPauseBlur');
            applyShellSettings();
        }

        function applyShellSettings() {
            var settings = engine.getMeta().settings || {};
            var shell = document.querySelector('.mrs-shell');
            if (!shell) return;
            shell.classList.toggle('is-colorblind', !!settings.colorblind);
            shell.classList.toggle('is-large-ui', !!settings.largeUi);
            shell.classList.toggle('is-reduced-flash', !!settings.reducedFlash);
        }

        function renderCodex(mode) {
            var body = $('mrsCodexBody');
            var meta = engine.getMeta();
            if (!body) return;
            if (mode === 'arsenal') {
                body.innerHTML = DATA.WEAPONS.slice(0, 40).map(function (w) {
                    var seen = meta.discoveredWeapons && meta.discoveredWeapons[w.id];
                    return '<div class="mrs-codex-row">' + (seen ? w.name : '???') + ' <span>' + (seen ? w.kind : 'undiscovered') + '</span></div>';
                }).join('') + '<p class="mrs-card-sub">Showing first 40 weapons of ' + DATA.WEAPONS.length + '.</p>';
            } else {
                body.innerHTML = DATA.ENEMY_TYPES.filter(function (e) { return !e.isBoss; }).slice(0, 40).map(function (e) {
                    var seen = meta.discoveredEnemies && meta.discoveredEnemies[e.id];
                    return '<div class="mrs-codex-row">' + (seen ? e.name : '???') + ' <span>' + (seen ? ('HP ' + e.hp) : 'undiscovered') + '</span></div>';
                }).join('') + '<p class="mrs-card-sub">Showing first 40 non-boss archetypes of ' + DATA.ENEMY_TYPES.length + '.</p>';
            }
        }

        function renderArmory() {
            var host = $('mrsArmoryGrid');
            var meta = engine.getMeta();
            if ($('mrsMetaGold')) $('mrsMetaGold').textContent = String(meta.gold || 0);
            if ($('mrsMetaMoon')) $('mrsMetaMoon').textContent = String(meta.moonstone || 0);
            if (!host) return;
            host.innerHTML = '';
            DATA.ARMORY_UPGRADES.forEach(function (u) {
                var lv = Number(meta.armory[u.id]) || 0;
                var cost = engine.getArmoryCost(u.id);
                var maxed = lv >= u.maxLevel;
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'mrs-armory-item' + (maxed ? ' is-maxed' : '');
                btn.disabled = maxed || meta.gold < cost;
                btn.innerHTML =
                    '<div class="mrs-armory-top"><strong>' + u.name + '</strong><span>Rank ' + lv + '/' + u.maxLevel + '</span></div>' +
                    '<div class="mrs-card-sub">' + u.desc + '</div>' +
                    '<div class="mrs-armory-cost">' + (maxed ? 'MAXED' : ('Upgrade: ' + cost + ' Gold')) + '</div>';
                btn.addEventListener('click', function () {
                    engine.buyArmoryUpgrade(u.id);
                    renderArmory();
                });
                host.appendChild(btn);
            });
        }

        function showScreen(name) {
            var shell = document.querySelector('.mrs-shell');
            if (shell) shell.classList.toggle('is-playing', name === 'playing');
            var screens = ['mrsMenuScreen', 'mrsHud', 'mrsLevelModal', 'mrsChestModal', 'mrsPauseModal', 'mrsSummaryModal'];
            screens.forEach(function (id) {
                var el = $(id);
                if (el) el.classList.add('hidden');
            });
            if (name === 'menu') {
                $('mrsMenuScreen').classList.remove('hidden');
                renderHeroCards();
                renderStageCards();
                renderArmory();
                renderHangarExtras();
            } else if (name === 'playing') {
                $('mrsHud').classList.remove('hidden');
            } else if (name === 'levelup') {
                $('mrsHud').classList.remove('hidden');
                $('mrsLevelModal').classList.remove('hidden');
                renderDraftCards();
            } else if (name === 'chest') {
                $('mrsHud').classList.remove('hidden');
                $('mrsChestModal').classList.remove('hidden');
                renderChestModal();
            } else if (name === 'paused') {
                $('mrsHud').classList.remove('hidden');
                $('mrsPauseModal').classList.remove('hidden');
            } else if (name === 'victory' || name === 'defeat') {
                $('mrsSummaryModal').classList.remove('hidden');
                renderSummary(name);
            }
        }

        function renderDraftCards() {
            var state = engine.getState();
            var host = $('mrsDraftCards');
            if (!host || !state) return;
            host.innerHTML = '';
            state.draftChoices.forEach(function (c, idx) {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'mrs-draft-card';
                btn.innerHTML =
                    '<div class="mrs-draft-badge" style="color:' + c.color + '">[' + (idx + 1) + '] ' + c.kind.toUpperCase() + ' LV.' + c.nextLevel + '</div>' +
                    '<h3>' + c.name + '</h3>' +
                    '<p>' + c.desc + '</p>';
                btn.addEventListener('click', function () {
                    engine.selectUpgrade(idx);
                    showScreen('playing');
                });
                host.appendChild(btn);
            });
        }

        function renderChestModal() {
            var state = engine.getState();
            if (!state || !state.pendingChestReward) return;
            var rw = state.pendingChestReward;
            $('mrsChestTitle').textContent = rw.title;
            $('mrsChestBody').innerHTML = rw.item
                ? ('<strong style="color:' + (rw.item.color || '#facc15') + '">' + rw.item.name + '</strong><br>' + (rw.item.desc || '') + '<br>+' + rw.bonusGold + ' Gold • +' + rw.bonusHeal + ' HP')
                : ('+' + rw.bonusGold + ' Gold • +' + rw.bonusHeal + ' Squad HP');
        }

        function renderSummary(outcome) {
            var state = engine.getState();
            if (!state) return;
            var victory = outcome === 'victory';
            $('mrsSummaryTitle').textContent = victory ? 'EXTRACTION COMPLETE — VICTORY!' : 'SQUAD OVERRUN — DEFEAT';
            $('mrsSummaryTitle').style.color = victory ? '#4ade80' : '#f43f5e';
            var ach = (state.achievementsEarned || []).map(function (a) { return a.name; }).join(', ');
            $('mrsSummaryStats').innerHTML =
                '<div>Stage: <b>' + state.stage.name + '</b></div>' +
                '<div>Survival Time: <b>' + formatTime(state.elapsed) + '</b></div>' +
                '<div>Kills: <b>' + state.kills + '</b> • Level: <b>' + state.level + '</b> • Combo peak tracked in-run</div>' +
                '<div>Challenge: <b>' + (state.challengeId || 'Standard') + '</b></div>' +
                '<div>Banked: <b style="color:#facc15">+' + state.runGold + ' Gold</b> • <b style="color:#38bdf8">+' + (state.runMoonstone + (victory ? Math.round(30 * state.stage.rewardMult) : 0)) + ' Moonstone</b></div>' +
                (ach ? '<div>Achievements: <b>' + ach + '</b></div>' : '');
        }

        function syncHud() {
            var state = engine.getState();
            if (!state) return;
            $('mrsSectorLabel').textContent = state.stage.name;
            $('mrsHpText').textContent = Math.max(0, Math.ceil(state.hp)) + ' / ' + state.maxHp;
            $('mrsHpFill').style.width = Math.max(0, Math.min(100, (state.hp / Math.max(1, state.maxHp)) * 100)) + '%';
            $('mrsXpFill').style.width = Math.max(0, Math.min(100, (state.xp / Math.max(1, state.xpToNext)) * 100)) + '%';
            $('mrsLevelLabel').textContent = 'LV ' + state.level;
            $('mrsTimerLabel').textContent = state.extractionPod
                ? ('EXTRACT ' + Math.ceil(state.extractionPod.timer) + 's')
                : (formatTime(state.elapsed) + ' / ' + formatTime(state.bossSpawnSec));
            $('mrsKillsLabel').textContent = String(state.kills);
            $('mrsGoldLabel').textContent = String(state.runGold);
            $('mrsMoonLabel').textContent = String(state.runMoonstone);

            var dashTxt = state.challengeTag === 'no_dash'
                ? 'LOCKED'
                : ((state.dashCharges > 1 ? ('x' + state.dashCharges + ' ') : '') +
                    (state.dashCooldown > 0 && state.dashCharges <= 1 ? (state.dashCooldown.toFixed(1) + 's') : 'READY [Space]'));
            $('mrsDashStatus').textContent = dashTxt;
            $('mrsUltStatus').textContent = state.ultCooldown > 0 ? (state.ultCooldown.toFixed(1) + 's') : 'READY [E]';

            var banner = $('mrsBanner');
            if (banner) {
                if (state.bannerTimer > 0 && state.bannerText) {
                    banner.textContent = state.bannerText;
                    banner.classList.remove('hidden');
                } else {
                    banner.classList.add('hidden');
                }
            }

            var boss = state.enemies.find(function (e) { return e.isBoss && e.hp > 0; });
            var bossBar = $('mrsBossBar');
            if (bossBar) {
                if (boss) {
                    bossBar.classList.remove('hidden');
                    if ($('mrsBossLabel')) $('mrsBossLabel').textContent = boss.name;
                    if ($('mrsBossFill')) $('mrsBossFill').style.width = Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100)) + '%';
                } else {
                    bossBar.classList.add('hidden');
                }
            }

            var legend = $('mrsHazardLegend');
            if (legend) {
                var hz = state.stage.hazard || 'crater';
                legend.textContent = 'Hazard: ' + hz + ' • Formation: ' + (state.stage.formation || 'pincer');
                legend.classList.remove('hidden');
            }

            var combo = $('mrsComboMeter');
            if (combo) {
                if (state.combo >= 3) {
                    combo.textContent = 'COMBO ' + state.combo;
                    combo.classList.remove('hidden');
                } else {
                    combo.classList.add('hidden');
                }
            }

            var fps = $('mrsFpsMeter');
            if (fps) {
                var showFps = !!(engine.getMeta().settings || {}).fpsMeter;
                fps.classList.toggle('hidden', !showFps);
            }

            var hpRow = document.querySelector('.mrs-hp-fill');
            if (hpRow) hpRow.classList.toggle('is-critical', state.hp / Math.max(1, state.maxHp) < 0.25);

            var sqHost = $('mrsSquadPills');
            if (sqHost) {
                sqHost.innerHTML = state.squad.map(function (h) {
                    return '<span class="mrs-pill" style="border-color:' + h.color + ';color:' + h.color + '">' + h.name.split(' ')[0] + '</span>';
                }).join('');
            }

            var gearHost = $('mrsGearList');
            if (gearHost) {
                var tags = [];
                Object.keys(state.evolved).forEach(function (eid) {
                    var ev = DATA.getEvolution(eid);
                    if (ev) tags.push('<span class="mrs-gear is-evo">' + ev.name + ' ★</span>');
                });
                Object.keys(state.weapons).forEach(function (wid) {
                    var wd = DATA.getWeapon(wid);
                    if (wd) tags.push('<span class="mrs-gear">' + wd.name + ' ' + state.weapons[wid] + '</span>');
                });
                Object.keys(state.passives).forEach(function (pid) {
                    var pd = DATA.getPassive(pid);
                    if (pd) tags.push('<span class="mrs-gear is-passive">' + pd.name.split(' ').slice(-1)[0] + ' ' + state.passives[pid] + '</span>');
                });
                gearHost.innerHTML = tags.join('');
            }
        }

        function bindStaticButtons() {
            if ($('mrsDeployBtn')) {
                $('mrsDeployBtn').addEventListener('click', function () {
                    onStartRun({
                        heroId: selectedHeroId,
                        stageId: selectedStageId,
                        challengeId: engine.getMeta().selectedChallengeId || null
                    });
                });
            }
            if ($('mrsCodexBtn')) {
                $('mrsCodexBtn').addEventListener('click', function () {
                    renderCodex('bestiary');
                    $('mrsCodexModal').classList.remove('hidden');
                });
            }
            if ($('mrsCodexCloseBtn')) {
                $('mrsCodexCloseBtn').addEventListener('click', function () {
                    $('mrsCodexModal').classList.add('hidden');
                });
            }
            if ($('mrsCodexBestiaryBtn')) {
                $('mrsCodexBestiaryBtn').addEventListener('click', function () { renderCodex('bestiary'); });
            }
            if ($('mrsCodexArsenalBtn')) {
                $('mrsCodexArsenalBtn').addEventListener('click', function () { renderCodex('arsenal'); });
            }
            if ($('mrsChestCollectBtn')) {
                $('mrsChestCollectBtn').addEventListener('click', function () {
                    engine.closeChest();
                    showScreen('playing');
                });
            }
            if ($('mrsResumeBtn')) {
                $('mrsResumeBtn').addEventListener('click', function () {
                    onResume();
                });
            }
            if ($('mrsAbortBtn')) {
                $('mrsAbortBtn').addEventListener('click', function () {
                    if (window.confirm('Abort the drop and return to the hangar?')) onReturnMenu();
                });
            }
            if ($('mrsSummaryMenuBtn')) {
                $('mrsSummaryMenuBtn').addEventListener('click', function () {
                    onReturnMenu();
                });
            }
            if ($('mrsSummaryRetryBtn')) {
                $('mrsSummaryRetryBtn').addEventListener('click', function () {
                    onStartRun({ heroId: selectedHeroId, stageId: selectedStageId });
                });
            }
            if ($('mrsMuteBtn')) {
                $('mrsMuteBtn').addEventListener('click', function () {
                    var m = audio.toggleMute();
                    $('mrsMuteBtn').textContent = m ? 'Sound: OFF [M]' : 'Sound: ON [M]';
                });
            }
            if ($('mrsPauseBtn')) {
                $('mrsPauseBtn').addEventListener('click', function () {
                    engine.setPaused(true);
                    showScreen('paused');
                });
            }
        }

        bindStaticButtons();

        return {
            showScreen: showScreen,
            syncHud: syncHud,
            getSelectedHeroId: function () { return selectedHeroId; },
            getSelectedStageId: function () { return selectedStageId; }
        };
    }

    root.MoonRockSurvivorsUI = { create: createUI };
})(typeof globalThis !== 'undefined' ? globalThis : window);
