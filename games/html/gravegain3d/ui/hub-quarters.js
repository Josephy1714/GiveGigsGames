(function() {
    'use strict';

    const GameData = window.GraveGainGameData || {};
    const RaceData = GameData.RaceData || {};
    const ClassType = GameData.ClassType || {};
    const ClassData = GameData.ClassData || {};
    const QuartersUpgrades = GameData.QuartersUpgrades || [];
    const BotanySeeds = GameData.BotanySeeds || [];
    const ArmoryUpgrades = GameData.ArmoryUpgrades || [];

    class GraveGainHubQuartersController {
        constructor(game) {
            this.game = game;
        }

        renderCharSelect() {
            let savedBuild = {};
            try { savedBuild = JSON.parse(sessionStorage.getItem('gravegain3d-build') || '{}'); } catch (_) {}
            const selectedRace = RaceData[savedBuild.race] ? savedBuild.race : Object.keys(RaceData)[0];
            const selectedClass = ClassData[savedBuild.classType] ? savedBuild.classType : Object.values(ClassType)[0];
            const raceGrid = document.getElementById('raceGrid');
            if (raceGrid) {
                raceGrid.innerHTML = Object.keys(RaceData).map((key, i) => {
                    const race = RaceData[key];
                    return `
                        <button type="button" class="char-card ${key === selectedRace ? 'selected' : ''}" data-race="${key}" aria-pressed="${key === selectedRace}">
                            <span class="char-emoji">${race.emoji}</span>
                            <div class="char-name">${race.name}</div>
                            <div class="char-desc">${race.desc}</div>
                        </button>
                    `;
                }).join('');

                raceGrid.querySelectorAll('.char-card').forEach(card => {
                    card.addEventListener('click', () => {
                        raceGrid.querySelectorAll('.char-card').forEach(c => c.classList.remove('selected'));
                        card.classList.add('selected');
                        try { const build = JSON.parse(sessionStorage.getItem('gravegain3d-build') || '{}'); build.race = card.dataset.race; sessionStorage.setItem('gravegain3d-build', JSON.stringify(build)); } catch (_) {}
                        raceGrid.querySelectorAll('.char-card').forEach(c => c.setAttribute('aria-pressed', String(c === card)));
                    });
                });
            }

            const classGrid = document.getElementById('classGrid');
            if (classGrid) {
                classGrid.innerHTML = Object.values(ClassType).map((cls, i) => {
                    const c = ClassData[cls];
                    return `<button type="button" class="class-btn ${cls === selectedClass ? 'selected' : ''}" data-class="${cls}" aria-pressed="${cls === selectedClass}"><strong>${c.title}</strong><small>${cls.toUpperCase()}</small></button>`;
                }).join('');

                classGrid.querySelectorAll('.class-btn').forEach(btn => {
                    btn.addEventListener('click', () => {
                        classGrid.querySelectorAll('.class-btn').forEach(b => b.classList.remove('selected'));
                        btn.classList.add('selected');
                        try { const build = JSON.parse(sessionStorage.getItem('gravegain3d-build') || '{}'); build.classType = btn.dataset.class; sessionStorage.setItem('gravegain3d-build', JSON.stringify(build)); } catch (_) {}
                        classGrid.querySelectorAll('.class-btn').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
                    });
                });
            }
            document.querySelectorAll('.character-step').forEach(panel => panel.classList.toggle('hidden', panel.id !== 'raceStep'));
            document.querySelector('.character-flow-progress').textContent = 'STEP 1 OF 3 · CHOOSE YOUR RACE';
        }

        updateHubQuartersUI() {
            const levelEl = document.getElementById('hubQuartersLevel');
            if (!levelEl) return;
            levelEl.textContent = `Level ${this.game.quartersLevel}`;
            const upgrade = QuartersUpgrades[this.game.quartersLevel - 1];
            if (upgrade) {
                document.getElementById('hubQuartersSize').textContent = upgrade.size;
                document.getElementById('hubQuartersCapacity').textContent = `${upgrade.capacity} Space`;
            }

            if (this.game.quartersLevel < 6) {
                const nextUpgrade = QuartersUpgrades[this.game.quartersLevel];
                document.getElementById('hubQuartersCost').textContent = `${nextUpgrade.cost} $UUSD`;
            } else {
                document.getElementById('hubQuartersCost').textContent = 'MAX LEVEL REACHED';
            }
        }

        renderArmory() {
            const grid = document.getElementById('armoryGrid');
            if (!grid) return;

            grid.innerHTML = ArmoryUpgrades.map(u => {
                const rank = this.game.armoryRanks[u.id] || 0;
                const cost = Math.round(u.baseCost * Math.pow(u.mult, rank));
                const isMax = rank >= u.maxRank;

                return `
                    <div class="armory-card">
                        <div class="armory-header">
                            <span class="armory-icon">${u.icon}</span>
                            <div>
                                <div class="armory-title">${u.name}</div>
                                <div class="armory-level">Rank ${rank} / ${u.maxRank}</div>
                            </div>
                        </div>
                        <div class="armory-desc">${u.desc}</div>
                        <div class="armory-footer">
                            <span class="highlight-cyan" style="font-size:0.85rem;">${isMax ? 'MAX RANK' : `${cost} $UUSD`}</span>
                            ${isMax ? '' : `<button class="btn-game btn-primary" style="font-size:0.75rem; padding:6px 12px;" onclick="window.GraveGainGame.buyArmoryUpgrade('${u.id}')">Upgrade</button>`}
                        </div>
                    </div>
                `;
            }).join('');
        }

        buyArmoryUpgrade(upgradeId) {
            const u = ArmoryUpgrades.find(item => item.id === upgradeId);
            if (!u) return;

            const rank = this.game.armoryRanks[u.id] || 0;
            if (rank >= u.maxRank) return;

            const cost = Math.round(u.baseCost * Math.pow(u.mult, rank));
            if (this.game.uusd >= cost) {
                this.game.uusd -= cost;
                this.game.armoryRanks[u.id] = rank + 1;
                this.game.audio.playSfx('levelup');
                this.renderArmory();
                this.game.saveSave();
            }
        }

        renderBotany() {
            const grid = document.getElementById('botanyGrid');
            if (!grid) return;
            const now = Math.floor(Date.now() / 1000);

            grid.innerHTML = this.game.botanyCrops.map((crop, index) => {
                if (!crop.seedId) {
                    return `
                        <div class="plant-slot">
                            <strong>[Empty Hydroponic Slot]</strong>
                            <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:8px;">
                                ${BotanySeeds.map(s => `
                                    <button class="btn-game" style="font-size:0.75rem; padding:5px 10px;" onclick="window.GraveGainGame.plantSeed(${index}, '${s.id}')">
                                        Plant ${s.emoji} ${s.name} (25 $UUSD)
                                    </button>
                                `).join('')}
                            </div>
                        </div>
                    `;
                } else {
                    const seed = BotanySeeds.find(s => s.id === crop.seedId);
                    const elapsed = now - crop.startTime;
                    const percent = Math.min(100, Math.floor((elapsed / crop.growthTime) * 100));
                    const isReady = percent >= 100;

                    return `
                        <div class="plant-slot">
                            <div class="plant-info">
                                <span>${seed.emoji} ${seed.name}</span>
                                <strong>${percent}%</strong>
                            </div>
                            <div class="plant-progress-bg">
                                <div class="plant-progress-fill" style="width: ${percent}%;"></div>
                            </div>
                            ${isReady ? `
                                <button class="btn-game btn-primary" style="font-size:0.8rem; padding:6px 12px; margin-top:5px;" onclick="window.GraveGainGame.harvestCrop(${index})">
                                    🌾 Harvest (+${seed.yield * seed.value} $UUSD)
                                </button>
                            ` : `
                                <span style="font-size:0.75rem; color:var(--grave-text-muted);">Matures in ${Math.max(0, crop.growthTime - elapsed)}s</span>
                            `}
                        </div>
                    `;
                }
            }).join('');
        }

        plantSeed(slotIndex, seedId) {
            const seed = BotanySeeds.find(s => s.id === seedId);
            if (!seed) return;
            if (this.game.uusd >= 25) {
                this.game.uusd -= 25;
                this.game.botanyCrops[slotIndex] = {
                    seedId: seed.id,
                    startTime: Math.floor(Date.now() / 1000),
                    growthTime: seed.time
                };
                this.game.audio.playSfx('loot');
                this.renderBotany();
                this.game.saveSave();
            }
        }

        harvestCrop(slotIndex) {
            const crop = this.game.botanyCrops[slotIndex];
            if (!crop || !crop.seedId) return;
            const seed = BotanySeeds.find(s => s.id === crop.seedId);
            if (!seed) return;
            this.game.uusd += seed.yield * seed.value;
            this.game.botanyCrops[slotIndex] = { seedId: null, startTime: 0, growthTime: 0 };
            this.game.audio.playSfx('loot');
            this.renderBotany();
            this.game.saveSave();
        }

        generateRepairMiniGame() {
            const area = document.getElementById('repairCircuitArea');
            if (!area) return;
            const status = document.getElementById('repairStatus');
            const button = document.getElementById('btnGenerateCircuit');
            area.replaceChildren();
            button.disabled = this.game.repairCalibrated === true;
            if (button.disabled) {
                status.textContent = 'Status: Circuit calibrated';
                return;
            }
            status.textContent = 'Status: Ready for calibration';

            const target = document.createElement('div');
            target.className = 'circuit-node terminal';
            target.style.left = '75%';
            target.style.top = '50%';
            target.textContent = '🎯';
            area.appendChild(target);

            const comp = document.createElement('div');
            comp.className = 'circuit-node component';
            comp.style.left = '15%';
            comp.style.top = '50%';
            comp.style.touchAction = 'none';
            comp.textContent = '💠';
            area.appendChild(comp);

            let pointerId = null;
            comp.addEventListener('pointerdown', event => {
                if (pointerId !== null || this.game.repairCalibrated) return;
                pointerId = event.pointerId;
                comp.setPointerCapture(pointerId);
            });
            comp.addEventListener('pointermove', event => {
                if (event.pointerId !== pointerId || this.game.repairCalibrated) return;
                const rect = area.getBoundingClientRect();
                const x = Math.max(16, Math.min(rect.width - 16, event.clientX - rect.left));
                const y = Math.max(16, Math.min(rect.height - 16, event.clientY - rect.top));
                comp.style.left = x + 'px';
                comp.style.top = y + 'px';
                if (Math.hypot(x - target.offsetLeft, y - target.offsetTop) >= 22) return;

                this.game.repairCalibrated = true;
                button.disabled = true;
                comp.style.left = target.style.left;
                comp.style.top = target.style.top;
                status.textContent = 'Status: Circuit calibrated! +50 $UUSD awarded!';
                this.game.uusd += 50;
                this.game.saveSave();
                this.game.audio.playSfx('block');
            });
            comp.addEventListener('lostpointercapture', () => { pointerId = null; });
        }

        renderLoreList() {
            const listEl = document.getElementById('loreList');
            if (!listEl || !window.GraveGainLore) return;

            const allLore = window.GraveGainLore.getAll();
            listEl.innerHTML = Object.keys(allLore).map(key => {
                const item = allLore[key];
                return `<button class="class-btn" style="text-align: left; padding: 8px; font-size: 0.8rem; width: 100%;" onclick="window.GraveGainGame.viewLoreEntry('${item.id}')">${item.title}</button>`;
            }).join('');

            const speakBtn = document.getElementById('btnSpeakLore');
            if (speakBtn && !speakBtn.dataset.bound) {
                speakBtn.dataset.bound = 'true';
                speakBtn.addEventListener('click', () => {
                    const currentId = speakBtn.dataset.currentId;
                    if (currentId) {
                        const item = window.GraveGainLore.get(currentId);
                        if (item) this.game.audio.speak(item.content);
                    }
                });
            }
        }

        viewLoreEntry(id) {
            const item = window.GraveGainLore ? window.GraveGainLore.get(id) : null;
            if (!item) return;

            document.getElementById('loreTitle').textContent = item.title;
            document.getElementById('loreCategory').textContent = `Category: ${item.category.replace('_', ' ')}`;
            document.getElementById('loreContent').textContent = item.content;

            const speakBtn = document.getElementById('btnSpeakLore');
            if (speakBtn) {
                speakBtn.style.display = 'block';
                speakBtn.dataset.currentId = id;
            }
        }

        renderStoryMissionsList() {
            const grid = document.getElementById('storyMissionsGrid');
            const btnLaunch = document.getElementById('btnStartStoryMission');
            if (!grid || !window.GraveGainStoryMissions) return;

            const missions = window.GraveGainStoryMissions;
            const storyEngine = window.GraveGainStoryEngine || { isUnlocked: () => true, getProgress: () => ({ stars: {} }) };
            let progress = { stars: {}, completedMissions: [] };
            try { progress = storyEngine.getProgress() || progress; } catch (_) { /* ignore */ }
            grid.innerHTML = missions.map(m => {
                const unlocked = this.game.isStoryMissionUnlocked(m.id);
                const stars = (progress.stars && progress.stars[m.id]) || 0;
                const completed = (progress.completedMissions || []).includes(m.id) || stars > 0;
                const isSelected = this.game.selectedStoryMissionId === m.id;

                const starStr = unlocked ? '⭐'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒 Locked';
                const lockHint = unlocked ? '' : `<div class="mission-lock-hint">Complete Mission ${m.unlockedBy} to unlock</div>`;
                return `
                    <div class="glass-panel story-card mission-card ${unlocked ? 'mission-unlocked' : 'mission-locked disabled'} ${isSelected ? 'mission-selected selected' : ''} ${completed ? 'mission-completed' : ''}"
                         data-mission-id="${m.id}"
                         style="padding: 12px; border: 1px solid ${isSelected ? 'var(--grave-gold)' : 'var(--grave-border)'}; border-radius: 8px; cursor: ${unlocked ? 'pointer' : 'not-allowed'}; opacity: ${unlocked ? 1 : 0.6}; background: ${isSelected ? 'rgba(168,85,247,0.2)' : 'rgba(0,0,0,0.4)'};"
                          onclick="window.GraveGainGame.selectStoryMission(${m.id})">
                        <div style="font-size: 0.75rem; text-transform: uppercase; color: var(--grave-gold);">${m.location}</div>
                        <h4 style="margin: 4px 0; font-family: 'Orbitron'; font-size: 0.95rem; color: white;">${completed ? '✓ ' : ''}${m.title}</h4>
                        <p style="font-size: 0.78rem; color: var(--grave-text-muted); margin: 4px 0 8px 0;">${m.subtitle}</p>
                        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem;">
                            <span>${starStr}</span>
                            <span class="highlight-gold mission-reward">+${m.rewardGold}g | +${m.rewardUusd}$</span>
                        </div>
                        ${lockHint}
                    </div>
                `;
            }).join('');

            if (btnLaunch) {
                const sel = this.game.selectedStoryMissionId;
                const selUnlocked = this.game.isStoryMissionUnlocked(sel);
                btnLaunch.disabled = !sel || !selUnlocked;
                if (sel && selUnlocked) {
                    const m = missions.find(x => x.id === sel);
                    btnLaunch.textContent = m ? `⚔️ Launch: ${m.title}` : '⚔️ Launch Selected Mission';
                } else {
                    btnLaunch.textContent = '⚔️ Launch Selected Mission';
                }
            }
        }

        selectStoryMission(missionId) {
            if (!this.game.isStoryMissionUnlocked(missionId)) return;
            this.game.selectedStoryMissionId = missionId;
            this.renderStoryMissionsList();
        }

        playDialogueSequence(dialogueList, onComplete) {
            // Queue: before/after sequences (and rapid re-triggers) chain
            // instead of overlapping. IDs dialoguePortrait/dialogueSpeaker/
            // dialogueText/btnNextDialogue are preserved.
            if (!this._dlgQueue) this._dlgQueue = [];
            if (!dialogueList || dialogueList.length === 0) {
                if (onComplete) onComplete();
                this._pumpDialogue();
                return;
            }
            this._dlgQueue.push({ list: dialogueList, done: onComplete });
            if (!this._dlgActive) this._pumpDialogue();
        }

        cancelDialogue() {
            this._dlgQueue = [];
            this._closeDialogue?.();
            this._dlgActive = false;
        }

        _pumpDialogue() {
            const next = (this._dlgQueue || []).shift();
            if (!next) { this._dlgActive = false; return; }
            this._dlgActive = true;
            this._runDialogue(next.list, () => {
                try { if (next.done) next.done(); } catch (_) { /* ignore */ }
                this._dlgActive = false;
                this._pumpDialogue();
            });
        }

        _runDialogue(dialogueList, onComplete) {
            const dialogueScreen = document.getElementById('storyDialogueScreen');
            const portrait = document.getElementById('dialoguePortrait');
            const speaker = document.getElementById('dialogueSpeaker');
            const text = document.getElementById('dialogueText');
            const nextBtn = document.getElementById('btnNextDialogue');
            const skipAllBtn = document.getElementById('btnSkipAllDialogue');

            if (!dialogueScreen) {
                if (onComplete) onComplete();
                return;
            }

            this.game.input.clearGameplayInput();
            const previousLock = document.pointerLockElement;
            if (previousLock) {
                try { document.exitPointerLock?.()?.catch?.(() => {}); } catch (_) {}
            }
            dialogueScreen.classList.remove('hidden');
            let idx = 0;
            let typeTimer = 0;
            let typing = false;
            let fullText = '';

            const speakLine = (item) => {
                try { this.game.audio.speak(item.text, item.speaker); } catch (_) { /* TTS garnish */ }
            };

            const typeLine = (item) => {
                fullText = item.text || '';
                text.textContent = '';
                typing = true;
                nextBtn.textContent = 'Skip ➔';
                let i = 0;
                clearInterval(typeTimer);
                typeTimer = setInterval(() => {
                    i += 1;
                    text.textContent = fullText.slice(0, i);
                    if (i >= fullText.length) {
                        clearInterval(typeTimer);
                        typing = false;
                        nextBtn.textContent = (idx >= dialogueList.length - 1) ? 'Finish ✔' : 'Continue ➔';
                    }
                }, 18);
            };

            const showLine = () => {
                const item = dialogueList[idx];
                portrait.textContent = item.portrait || '🤖';
                // Portrait pop: retrigger the CSS pop animation.
                portrait.classList.remove('dlg-pop');
                void portrait.offsetWidth;
                portrait.classList.add('dlg-pop');
                speaker.textContent = item.speaker;
                typeLine(item);
                speakLine(item);
            };

            const closeDialogue = this._closeDialogue = () => {
                clearInterval(typeTimer);
                nextBtn.onclick = null;
                if (skipAllBtn) skipAllBtn.onclick = null;
                dialogueScreen.classList.add('hidden');
                this.game.audio.stopSpeech();
                this._closeDialogue = null;
            };

            const finishDialogue = () => {
                closeDialogue();
                if (onComplete) onComplete();
                if (this.game.canPlay() && previousLock?.requestPointerLock) {
                    try { previousLock.requestPointerLock()?.catch?.(() => {}); } catch (_) {}
                }
            };

            const handleNext = () => {
                // First click while typing = skip to full line; next click advances.
                if (typing) {
                    clearInterval(typeTimer);
                    typing = false;
                    text.textContent = fullText;
                    nextBtn.textContent = (idx >= dialogueList.length - 1) ? 'Finish ✔' : 'Continue ➔';
                    return;
                }
                idx++;
                if (idx < dialogueList.length) {
                    showLine();
                } else {
                    finishDialogue();
                }
            };

            nextBtn.onclick = handleNext;
            if (skipAllBtn) skipAllBtn.onclick = finishDialogue;
            showLine();
        }
    }

    window.GraveGainHubQuartersController = GraveGainHubQuartersController;
})();
