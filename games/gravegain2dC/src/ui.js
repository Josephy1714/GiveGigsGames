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
                var card = document.createElement('button');
                card.type = 'button';
                card.className = 'mrs-card' + (selectedHeroId === hero.id ? ' is-selected' : '');
                card.innerHTML =
                    '<div class="mrs-card-head"><span class="mrs-dot" style="background:' + hero.color + '"></span><strong>' + hero.name + '</strong></div>' +
                    '<div class="mrs-card-sub">' + hero.title + '</div>' +
                    '<div class="mrs-card-meta">Weapon: <b>' + DATA.getWeapon(hero.starterWeapon).name + '</b></div>' +
                    '<div class="mrs-card-meta">Perk: ' + hero.passiveLabel + '</div>' +
                    '<div class="mrs-card-meta">Ult [E]: ' + hero.ultimateName + '</div>';
                card.addEventListener('click', function () {
                    selectedHeroId = hero.id;
                    renderHeroCards();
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
                    '<div class="mrs-card-meta">Boss: ' + st.bossName + ' • Reward x' + st.rewardMult + '</div>';
                card.addEventListener('click', function () {
                    if (!unlocked) return;
                    selectedStageId = st.id;
                    renderStageCards();
                });
                host.appendChild(card);
            });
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
            $('mrsSummaryStats').innerHTML =
                '<div>Stage: <b>' + state.stage.name + '</b></div>' +
                '<div>Survival Time: <b>' + formatTime(state.elapsed) + '</b></div>' +
                '<div>Kills: <b>' + state.kills + '</b> • Level: <b>' + state.level + '</b></div>' +
                '<div>Banked: <b style="color:#facc15">+' + state.runGold + ' Gold</b> • <b style="color:#38bdf8">+' + (state.runMoonstone + (victory ? Math.round(30 * state.stage.rewardMult) : 0)) + ' Moonstone</b></div>';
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

            $('mrsDashStatus').textContent = state.dashCooldown > 0 ? (state.dashCooldown.toFixed(1) + 's') : 'READY [Space]';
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
                    onStartRun({ heroId: selectedHeroId, stageId: selectedStageId });
                });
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
                    onReturnMenu();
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
