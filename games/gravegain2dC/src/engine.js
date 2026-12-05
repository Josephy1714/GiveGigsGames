/* GraveGain2DC: MoonRock Survivors — Core Headless Simulation Engine
 * Zero DOM dependencies: runs identically in Browser and Node.js unit tests.
 * UMD export: window.MoonRockSurvivorsEngine & module.exports
 */
(function (root) {
    'use strict';

    var DATA = root.MoonRockSurvivorsData || (typeof require === 'function' ? require('./data.js') : null);
    var SAVE_KEY = 'gravegain2dC_survivors_v1';

    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
    function hypot(x, y) { return Math.sqrt(x * x + y * y); }

    function createMemoryStorage() {
        var map = Object.create(null);
        return {
            getItem: function (k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
            setItem: function (k, v) { map[k] = String(v); }
        };
    }

    function createEngine(opts) {
        opts = opts || {};
        var data = opts.data || DATA;
        var audio = opts.audio || null;
        var storage = opts.storage || (typeof localStorage !== 'undefined' ? localStorage : createMemoryStorage());

        var meta = {
            gold: 0,
            moonstone: 0,
            armory: Object.create(null),
            unlockedStages: ['crater_alpha'],
            clearedStages: [],
            totalKills: 0,
            totalRuns: 0,
            bestTimeSec: 0,
            lifetime: { dashes: 0, ults: 0, ores: 0, elites: 0, rescues: 0, evolutions: 0, gold: 0, moonstone: 0 },
            achievements: Object.create(null),
            discoveredWeapons: Object.create(null),
            discoveredEnemies: Object.create(null),
            runHistory: [],
            settings: {
                reducedFlash: false,
                colorblind: false,
                largeUi: false,
                damageNumbers: true,
                fpsMeter: false,
                autoPauseBlur: true,
                sfxVolume: 1,
                uiVolume: 0.7,
                cameraShake: 1,
                hitstop: 1,
                telegraphScale: 1,
                muted: false
            },
            selectedChallengeId: null
        };

        function loadMeta() {
            try {
                var raw = storage.getItem(SAVE_KEY);
                if (raw) {
                    var parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object') {
                        meta.gold = Number(parsed.gold) || 0;
                        meta.moonstone = Number(parsed.moonstone) || 0;
                        meta.armory = parsed.armory || Object.create(null);
                        meta.unlockedStages = Array.isArray(parsed.unlockedStages) && parsed.unlockedStages.length
                            ? parsed.unlockedStages.slice()
                            : ['crater_alpha'];
                        meta.clearedStages = Array.isArray(parsed.clearedStages) ? parsed.clearedStages.slice() : [];
                        meta.totalKills = Number(parsed.totalKills) || 0;
                        meta.totalRuns = Number(parsed.totalRuns) || 0;
                        meta.bestTimeSec = Number(parsed.bestTimeSec) || 0;
                        meta.lifetime = Object.assign(meta.lifetime, parsed.lifetime || {});
                        meta.achievements = parsed.achievements || Object.create(null);
                        meta.discoveredWeapons = parsed.discoveredWeapons || Object.create(null);
                        meta.discoveredEnemies = parsed.discoveredEnemies || Object.create(null);
                        meta.runHistory = Array.isArray(parsed.runHistory) ? parsed.runHistory.slice(-20) : [];
                        meta.settings = Object.assign(meta.settings, parsed.settings || {});
                        meta.selectedChallengeId = parsed.selectedChallengeId || null;
                    }
                }
            } catch (_) {}
        }

        function saveMeta() {
            try {
                storage.setItem(SAVE_KEY, JSON.stringify(meta));
            } catch (_) {}
        }

        function isHeroUnlocked(hero) {
            if (!hero) return false;
            var need = Number(hero.unlockStageIndex) || 0;
            if (need <= 0) return true;
            return meta.clearedStages.some(function (sid) {
                var st = data.getStage(sid);
                return st && st.index >= need - 1;
            }) || meta.unlockedStages.some(function (sid) {
                var st = data.getStage(sid);
                return st && st.index >= need;
            });
        }

        function evaluateAchievements() {
            var unlockedNow = [];
            var list = data.ACHIEVEMENTS || [];
            for (var i = 0; i < list.length; i++) {
                var ach = list[i];
                if (meta.achievements[ach.id]) continue;
                var cur = 0;
                if (ach.stat === 'kills') cur = meta.totalKills;
                else if (ach.stat === 'gold') cur = meta.lifetime.gold || meta.gold;
                else if (ach.stat === 'moonstone') cur = meta.lifetime.moonstone || meta.moonstone;
                else if (ach.stat === 'rescues') cur = meta.lifetime.rescues || 0;
                else if (ach.stat === 'evolutions') cur = meta.lifetime.evolutions || 0;
                else if (ach.stat === 'stages') cur = meta.clearedStages.length;
                else if (ach.stat === 'dashes') cur = meta.lifetime.dashes || 0;
                else if (ach.stat === 'ults') cur = meta.lifetime.ults || 0;
                else if (ach.stat === 'ores') cur = meta.lifetime.ores || 0;
                else if (ach.stat === 'elites') cur = meta.lifetime.elites || 0;
                if (cur >= ach.target) {
                    meta.achievements[ach.id] = true;
                    meta.gold += ach.rewardGold || 0;
                    meta.moonstone += ach.rewardMoonstone || 0;
                    unlockedNow.push(ach);
                    if (audio && audio.playAchieve) audio.playAchieve();
                }
            }
            if (unlockedNow.length) saveMeta();
            return unlockedNow;
        }

        loadMeta();
        // Resume the expanded campaign from sectors cleared in older saves.
        data.STAGES.slice(1).forEach(function (stage) {
            if (meta.clearedStages.includes(data.STAGES[stage.index - 1].id) && !meta.unlockedStages.includes(stage.id)) {
                meta.unlockedStages.push(stage.id);
            }
        });

        var state = null;
        var nextEntityId = 1;

        function getArmoryCost(upgId) {
            var u = data.getArmoryUpgrade(upgId);
            if (!u) return Infinity;
            var cur = Number(meta.armory[upgId]) || 0;
            if (cur >= u.maxLevel) return Infinity;
            return u.baseCost + cur * u.costStep;
        }

        function buyArmoryUpgrade(upgId) {
            var u = data.getArmoryUpgrade(upgId);
            if (!u) return { ok: false, reason: 'unknown' };
            var cur = Number(meta.armory[upgId]) || 0;
            if (cur >= u.maxLevel) return { ok: false, reason: 'maxed' };
            var cost = getArmoryCost(upgId);
            if (meta.gold < cost) return { ok: false, reason: 'insufficient_gold', cost: cost };
            meta.gold -= cost;
            meta.armory[upgId] = cur + 1;
            saveMeta();
            return { ok: true, level: cur + 1, gold: meta.gold };
        }

        function computeSquadStats() {
            if (!state) return null;
            var s = {
                might: 1.0,
                maxHpBonus: 0,
                armor: 0,
                moveSpeedMult: 1.0,
                magnetMult: 1.0,
                miningMult: 1.0,
                cooldownMult: 1.0,
                xpMult: 1.0,
                greedMult: 1.0,
                areaMult: 1.0,
                durationMult: 1.0,
                projectileBonus: 0,
                lifesteal: 0,
                luck: 0,
                dashCharges: 1,
                critChance: 0.05,
                hpRegen: 0.4,
                revivals: 0,
                frenzyPotency: 1,
                ultHaste: 0,
                oreYield: 1,
                podHaste: 1,
                bossArmorBreak: 0,
                pickupValue: 1,
                shieldBonus: 0,
                thorns: 0,
                slowResist: 0,
                eliteBounty: 1,
                extractBonus: 0,
                startGold: 0,
                damageTakenMult: 1,
                damageDealtMult: 1
            };

            function applyStat(stat, amount) {
                if (stat === 'might') s.might += amount;
                else if (stat === 'maxHp') s.maxHpBonus += amount;
                else if (stat === 'armor') s.armor += amount;
                else if (stat === 'moveSpeed') s.moveSpeedMult += amount;
                else if (stat === 'magnet') s.magnetMult += amount;
                else if (stat === 'miningSpeed') s.miningMult += amount;
                else if (stat === 'cooldown') s.cooldownMult -= amount;
                else if (stat === 'xpGain') s.xpMult += amount;
                else if (stat === 'revival') s.revivals += amount;
                else if (stat === 'greed') s.greedMult += amount;
                else if (stat === 'critChance') s.critChance += amount;
                else if (stat === 'area') s.areaMult += amount;
                else if (stat === 'duration') s.durationMult += amount;
                else if (stat === 'projectile') s.projectileBonus += amount;
                else if (stat === 'lifesteal') s.lifesteal += amount;
                else if (stat === 'luck') s.luck += amount;
                else if (stat === 'dashCharge') s.dashCharges += amount;
                else if (stat === 'hpRegen') s.hpRegen += amount;
                else if (stat === 'frenzy') s.frenzyPotency += amount;
                else if (stat === 'ultHaste') s.ultHaste += amount;
                else if (stat === 'oreYield') s.oreYield += amount;
                else if (stat === 'podHaste') s.podHaste += amount;
                else if (stat === 'bossArmorBreak') s.bossArmorBreak += amount;
                else if (stat === 'pickupValue') s.pickupValue += amount;
                else if (stat === 'shield') s.shieldBonus += amount;
                else if (stat === 'thorns') s.thorns += amount;
                else if (stat === 'slowResist') s.slowResist += amount;
                else if (stat === 'eliteBounty') s.eliteBounty += amount;
                else if (stat === 'extractWindow') s.extractBonus += amount;
                else if (stat === 'startGold') s.startGold += amount;
            }

            // Armory meta upgrades
            for (var i = 0; i < data.ARMORY_UPGRADES.length; i++) {
                var au = data.ARMORY_UPGRADES[i];
                var lv = Number(meta.armory[au.id]) || 0;
                if (lv <= 0) continue;
                applyStat(au.stat, au.perLevel * lv);
            }

            // Squad heroes passive bonuses
            for (var h = 0; h < state.squad.length; h++) {
                var hero = state.squad[h];
                var b = hero.bonuses || {};
                Object.keys(b).forEach(function (key) { applyStat(key, b[key]); });
            }

            // Equipped Passive Relics
            var pKeys = Object.keys(state.passives);
            for (var pk = 0; pk < pKeys.length; pk++) {
                var pid = pKeys[pk];
                var plv = state.passives[pid] || 0;
                var pDef = data.getPassive(pid);
                if (!pDef || plv <= 0) continue;
                applyStat(pDef.stat, pDef.perLevel * plv);
                if (pDef.stat === 'armor') s.areaMult += 0.12 * plv;
            }

            if (state.frenzyTimer > 0) {
                s.cooldownMult *= (0.65 / s.frenzyPotency);
                s.might += 0.25 * s.frenzyPotency;
                s.moveSpeedMult += 0.18 * s.frenzyPotency;
            }
            if (state.speedBuffTimer > 0) {
                s.moveSpeedMult += 0.35;
            }
            if (state.weapons['rotary_saw'] || state.evolved['magma_grinder']) {
                s.miningMult += state.evolved['magma_grinder'] ? 0.85 : 0.35;
            }

            if (state.challengeTag === 'glass') {
                s.damageDealtMult *= 1.4;
                s.damageTakenMult *= 1.35;
            } else if (state.challengeTag === 'fog') {
                s.magnetMult *= 0.75;
                s.xpMult *= 1.15;
            } else if (state.challengeTag === 'swarm') {
                s.greedMult *= 1.2;
            } else if (state.challengeTag === 'single') {
                s.might += 0.25;
            } else if (state.challengeTag === 'vampire') {
                s.lifesteal += 0.08;
            } else if (state.challengeTag === 'critical') {
                s.critChance += 0.2;
                s.damageDealtMult *= 0.85;
            } else if (state.challengeTag === 'magnet') {
                s.magnetMult *= 1.8;
            } else if (state.challengeTag === 'ricochet') {
                s.projectileBonus += 1;
            } else if (state.challengeTag === 'mining') {
                s.miningMult += 0.4;
                s.might -= 0.1;
            } else if (state.challengeTag === 'ult_spam') {
                s.ultHaste += 0.3;
            } else if (state.challengeTag === 'sudden') {
                s.revivals = 0;
                s.greedMult *= 1.25;
            } else if (state.challengeTag === 'lucky') {
                s.luck += 0.35;
            } else if (state.challengeTag === 'night') {
                s.critChance += 0.08;
            } else if (state.challengeTag === 'gravity') {
                s.moveSpeedMult *= 0.88;
            } else if (state.challengeTag === 'no_dash') {
                s.armor += 3;
            }

            s.cooldownMult = clamp(s.cooldownMult, 0.3, 1.25);
            s.dashCharges = Math.max(1, Math.floor(s.dashCharges));
            return s;
        }

        function recalcMaxHp() {
            if (!state) return;
            var stats = computeSquadStats();
            var base = 0;
            for (var i = 0; i < state.squad.length; i++) {
                base += i === 0 ? state.squad[i].baseHp : Math.round(state.squad[i].baseHp * 0.45);
            }
            var prevMax = state.maxHp || base;
            var newMax = Math.round(base + stats.maxHpBonus);
            state.maxHp = newMax;
            if (newMax > prevMax) {
                state.hp = Math.min(newMax, state.hp + (newMax - prevMax));
            } else {
                state.hp = Math.min(newMax, state.hp);
            }
        }

        function startRun(runOpts) {
            runOpts = runOpts || {};
            var heroDef = data.getHero(runOpts.heroId || 'lisa');
            if (!isHeroUnlocked(heroDef) && !runOpts.ignoreUnlocks) heroDef = data.getHero('lisa');
            var stageDef = data.getStage(runOpts.stageId || 'crater_alpha');
            var challengeId = runOpts.challengeId || meta.selectedChallengeId;
            var challenge = challengeId ? data.getChallenge(challengeId) : null;
            var customDuration = typeof runOpts.stageDuration === 'number' ? runOpts.stageDuration : stageDef.durationSec;
            if (challenge && challenge.tag === 'haste') customDuration = Math.round(customDuration * 0.85);
            if (challenge && challenge.tag === 'marathon') customDuration = Math.round(customDuration * 1.4);

            nextEntityId = 1;
            var weapons = Object.create(null);
            weapons[heroDef.starterWeapon] = 1;
            meta.discoveredWeapons[heroDef.starterWeapon] = true;

            var bossAt = typeof runOpts.bossSpawnSec === 'number' ? runOpts.bossSpawnSec : customDuration;
            if (challenge && challenge.tag === 'bossrush') bossAt = Math.round(customDuration * 0.6);

            state = {
                phase: 'playing', // playing | levelup | chest | paused | victory | defeat
                stage: stageDef,
                stageDurationSec: customDuration,
                bossSpawnSec: bossAt,
                extractionSec: stageDef.extractionSec || 30,
                elapsed: 0,
                wave: 1,
                x: 0,
                y: 0,
                vx: 0,
                vy: 0,
                facingX: 1,
                facingY: 0,
                aimBiasX: 0,
                aimBiasY: 0,
                hp: heroDef.baseHp,
                maxHp: heroDef.baseHp,
                shield: 0,
                level: 1,
                xp: 0,
                xpToNext: 22,
                kills: 0,
                combo: 0,
                comboTimer: 0,
                runGold: 0,
                runMoonstone: 0,
                squad: [Object.assign({}, heroDef)],
                weapons: weapons,
                evolved: Object.create(null),
                passives: Object.create(null),
                weaponTimers: Object.create(null),
                dashCooldown: 0,
                dashMaxCooldown: 3.2,
                dashCharges: 1,
                dashActiveTimer: 0,
                invulnTimer: 0.6,
                ultCooldown: 0,
                ultMaxCooldown: 24,
                frenzyTimer: 0,
                speedBuffTimer: 0,
                miningTarget: null,
                enemies: [],
                projectiles: [],
                pickups: [],
                ores: [],
                cryoPods: [],
                supplyPods: [],
                hazards: [],
                strikes: [],
                nextFormationAt: 35,
                lastWeapon: null,
                lastAttackAt: -1,
                beams: [],
                explosions: [],
                floatTexts: [],
                dashGhosts: [],
                draftChoices: [],
                pendingChestReward: null,
                extractionPod: null,
                bossSpawned: false,
                bossDefeated: false,
                endlessMode: false,
                revivalsLeft: 0,
                spawnAccum: 0,
                nextOreAt: 6,
                nextCryoAt: runOpts.firstCryoAt !== undefined ? runOpts.firstCryoAt : 22,
                nextSupplyAt: runOpts.firstSupplyAt !== undefined ? runOpts.firstSupplyAt : 65,
                nextMinibossAt: runOpts.firstMinibossAt !== undefined ? runOpts.firstMinibossAt : 85,
                screenShake: 0,
                bannerText: stageDef.name.toUpperCase() + ' — SURVIVE & MINE!',
                bannerTimer: 3.5,
                bannerQueue: [],
                challengeId: challenge ? challenge.id : null,
                challengeTag: challenge ? challenge.tag : null,
                achievementsEarned: [],
                runEndedRecorded: false,
                spawnCap: 240
            };

            if (challenge && challenge.tag === 'swarm') state.spawnCap = 300;
            if (challenge && challenge.tag === 'tiny') state.spawnCap = 200;
            if (challenge && challenge.tag === 'no_dash') state.dashCharges = 0;
            if (challenge && challenge.tag === 'single') state.nextCryoAt = 99999;
            if (challenge && challenge.tag === 'drought') state.nextOreAt = 18;
            if (challenge && challenge.tag === 'elite') state.nextMinibossAt = Math.min(state.nextMinibossAt, 40);
            if (challenge && challenge.tag === 'double_boss') state.nextMinibossAt = Math.min(state.nextMinibossAt, 35);

            var stats = computeSquadStats();
            state.revivalsLeft = challenge && challenge.tag === 'sudden' ? 0 : stats.revivals;
            state.dashCharges = challenge && challenge.tag === 'no_dash' ? 0 : stats.dashCharges;
            state.extractionSec = (stageDef.extractionSec || 30) + stats.extractBonus;
            state.shield = stats.shieldBonus;
            state.runGold += stats.startGold;
            if (challenge && challenge.tag === 'ult_spam') state.dashMaxCooldown *= 1.2;
            recalcMaxHp();
            state.hp = state.maxHp;

            // Seed initial ore veins & cryo-pod nearby so arena feels alive immediately
            spawnOreVeinNear(190, -110, 'gold');
            spawnOreVeinNear(-220, 140, 'moonstone');
            spawnOreVeinNear(90, 230, 'sparkite');
            spawnHazardCraters();
            if (challenge) setBanner('CHALLENGE: ' + challenge.name.toUpperCase(), 3.2);

            return state;
        }

        function spawnHazardCraters() {
            if (!state) return;
            var count = state.challengeTag === 'tiny' ? 8 : (state.challengeTag === 'magma' || state.challengeTag === 'frost' || state.challengeTag === 'void' ? 9 : 6);
            var forced = state.challengeTag === 'frost' ? 'frost'
                : state.challengeTag === 'magma' ? 'magma'
                : state.challengeTag === 'void' ? 'void'
                : (state.stage.hazard || 'crater');
            for (var i = 0; i < count; i++) {
                var ang = (Math.PI * 2 * i) / count + 0.35;
                var d = (state.challengeTag === 'tiny' ? 240 : 320) + (i % 2) * 180;
                state.hazards.push({
                    id: nextEntityId++,
                    x: Math.cos(ang) * d,
                    y: Math.sin(ang) * d,
                    radius: 48,
                    kind: forced
                });
            }
        }

        function spawnOreVeinNear(dx, dy, kindId) {
            if (!state) return null;
            var list = data.ORE_TYPES;
            var def = kindId ? (list.find(function (o) { return o.id === kindId; }) || list[0]) : list[Math.floor(Math.random() * list.length)];
            var vein = {
                id: nextEntityId++,
                kind: def.id,
                name: def.name,
                color: def.color,
                glow: def.glow,
                x: state.x + dx,
                y: state.y + dy,
                radius: def.radius,
                mineRadius: 64,
                progress: 0,
                duration: def.duration,
                gold: def.gold,
                moonstone: def.moonstone,
                xp: def.xp,
                frenzySec: def.frenzySec || 0,
                depleted: false
            };
            state.ores.push(vein);
            return vein;
        }

        function spawnCryoPod(x, y) {
            if (!state || state.squad.length >= 3) return null;
            var takenIds = state.squad.map(function (h) { return h.id; });
            var avail = data.HEROES.filter(function (h) {
                return takenIds.indexOf(h.id) === -1 && isHeroUnlocked(h);
            });
            if (!avail.length) {
                avail = data.HEROES.filter(function (h) { return takenIds.indexOf(h.id) === -1; }).slice(0, 4);
            }
            if (!avail.length) return null;
            var candidate = avail[Math.floor(Math.random() * avail.length)];
            var ang = Math.random() * Math.PI * 2;
            var pod = {
                id: nextEntityId++,
                hero: Object.assign({}, candidate),
                x: typeof x === 'number' ? x : state.x + Math.cos(ang) * 320,
                y: typeof y === 'number' ? y : state.y + Math.sin(ang) * 320,
                radius: 62,
                progress: 0,
                duration: 2.2,
                rescued: false
            };
            state.cryoPods.push(pod);
            setBanner('DISTRESS SIGNAL: CRYO-POD (' + candidate.name.toUpperCase() + ')', 3.2);
            return pod;
        }

        function spawnSupplyPod(x, y) {
            if (!state) return null;
            var ang = Math.random() * Math.PI * 2;
            var pod = {
                id: nextEntityId++,
                x: typeof x === 'number' ? x : state.x + Math.cos(ang) * 260,
                y: typeof y === 'number' ? y : state.y + Math.sin(ang) * 260,
                radius: 74,
                charge: 0,
                duration: 3.0,
                landed: false
            };
            state.supplyPods.push(pod);
            setBanner('FARSTAR SUPPLY POD INCOMING — SECURE LANDING ZONE!', 3.2);
            return pod;
        }

        function spawnEnemy(typeId, x, y) {
            if (!state) return null;
            var def = data.getEnemyType(typeId);
            var scale = 1 + state.elapsed / 95 + state.stage.index * 0.35;
            var hp = Math.round(def.hp * scale);
            var enemy = {
                id: nextEntityId++,
                typeId: def.id,
                name: def.name,
                x: x,
                y: y,
                vx: 0,
                vy: 0,
                hp: hp,
                maxHp: hp,
                speed: def.speed * (1 + state.stage.index * 0.06) * (state.challengeTag === 'magnet' ? 1.08 : 1),
                damage: Math.round(def.damage * (1 + state.stage.index * 0.25)),
                radius: def.radius,
                color: def.color,
                xp: def.xp,
                armored: (def.armored || 0) + (state.challengeTag === 'armored' && !def.isBoss ? 2 : 0),
                ranged: !!def.ranged,
                explodes: !!def.explodes || state.challengeTag === 'explosive' && Math.random() < 0.12,
                elite: !!def.elite,
                isBoss: !!def.isBoss,
                chestDrop: !!def.chestDrop || !!def.isBoss || (state.challengeTag === 'bounty' && !!def.elite),
                pattern: def.pattern,
                strikeTimer: 2.5,
                shootTimer: 1.5 + Math.random() * 1.4,
                hitFlash: 0,
                slowTimer: 0,
                orbitHitCd: 0,
                affixes: []
            };
            if ((enemy.elite || (!enemy.isBoss && Math.random() < (state.challengeTag === 'elite' ? 0.18 : 0.04))) && (data.ELITE_AFFIXES || []).length) {
                var aff = data.ELITE_AFFIXES[Math.floor(Math.random() * data.ELITE_AFFIXES.length)];
                enemy.affixes.push(aff.id);
                enemy.elite = true;
                enemy.name = aff.name + ' ' + enemy.name;
                if (aff.id === 'aff_swift') enemy.speed *= 1.35;
                if (aff.id === 'aff_bulwark' || aff.id === 'aff_armored_core') enemy.armored += 4;
                if (aff.id === 'aff_volatile') enemy.explodes = true;
                if (aff.id === 'aff_juggernaut') { enemy.hp = Math.round(enemy.hp * 1.8); enemy.maxHp = enemy.hp; enemy.speed *= 0.75; }
                if (aff.id === 'aff_legendary') enemy.chestDrop = true;
                if (aff.id === 'aff_siege') enemy.ranged = true;
            }
            meta.discoveredEnemies[def.id] = true;
            state.enemies.push(enemy);
            return enemy;
        }

        function setBanner(txt, sec) {
            if (!state) return;
            if (state.challengeTag === 'silent') return;
            sec = sec || 2.8;
            if (state.bannerTimer > 0.35 && state.bannerText) {
                state.bannerQueue = state.bannerQueue || [];
                if (state.bannerQueue.length < 4) state.bannerQueue.push({ text: txt, sec: sec });
                return;
            }
            state.bannerText = txt;
            state.bannerTimer = sec;
        }

        function announce(lineId) {
            var line = (data.ANNOUNCER || []).find(function (l) { return l.id === lineId; });
            if (line) setBanner(line.text.toUpperCase(), 2.0);
        }

        function pushFloatText(x, y, text, color, big) {
            if (!state) return;
            if (state.floatTexts.length > 65) state.floatTexts.shift();
            state.floatTexts.push({
                x: x, y: y - 10, vy: -34, text: String(text),
                color: color || '#ffffff', life: 0.72, maxLife: 0.72, big: !!big
            });
        }

        function spawnExplosion(x, y, radius, damage, color, fromPlayer) {
            if (!state) return;
            state.explosions.push({ x: x, y: y, radius: radius, color: color || '#f97316', life: 0.32, maxLife: 0.32 });
            if (audio && audio.playExplosion) audio.playExplosion();
            state.screenShake = Math.min(14, state.screenShake + (radius > 95 ? 7 : 3.5));

            if (fromPlayer && damage > 0) {
                for (var i = state.enemies.length - 1; i >= 0; i--) {
                    var e = state.enemies[i];
                    if (hypot(e.x - x, e.y - y) <= radius + e.radius) {
                        damageEnemy(e, damage, false, (e.x - x), (e.y - y), 240);
                    }
                }
            }
        }

        function damageEnemy(enemy, rawDmg, isCrit, kbX, kbY, kbForce) {
            if (!state || !enemy || enemy.hp <= 0) return;
            var stats = computeSquadStats();
            var crit = isCrit || (Math.random() < stats.critChance);
            var mult = (crit ? 1.5 : 1.0) * stats.damageDealtMult;
            if (enemy.isBoss) mult *= (1 + stats.bossArmorBreak);
            if (state.challengeTag === 'critical' && !crit) mult *= 0.85;
            var dmg = Math.max(1, Math.round(rawDmg * mult - (enemy.armored || 0)));
            if (enemy.affixes && enemy.affixes.indexOf('aff_phasing') !== -1 && Math.random() < 0.12) dmg = 0;
            enemy.hp -= dmg;
            enemy.hitFlash = 0.11;
            if (stats.lifesteal > 0 && dmg > 0) {
                state.hp = Math.min(state.maxHp, state.hp + dmg * stats.lifesteal);
            }
            if (kbForce && (kbX || kbY)) {
                var d = hypot(kbX, kbY) || 1;
                var resist = enemy.isBoss ? 0.12 : (enemy.elite ? 0.35 : 1.0);
                enemy.x += (kbX / d) * kbForce * 0.05 * resist;
                enemy.y += (kbY / d) * kbForce * 0.05 * resist;
            }
            if (meta.settings.damageNumbers !== false) {
                pushFloatText(enemy.x, enemy.y, crit ? dmg + '!' : dmg, crit ? '#facc15' : '#f8fafc', crit);
            }
            if (audio && audio.playHit) audio.playHit();

            if (enemy.hp <= 0) {
                killEnemy(enemy);
            }
        }

        function killEnemy(enemy) {
            if (!state) return;
            state.kills += 1;
            meta.totalKills += 1;
            state.combo += 1;
            state.comboTimer = 2.2;
            if (state.combo > 0 && state.combo % 10 === 0) {
                announce('line_x' + String(15 + (state.combo / 10) % 10).padStart(2, '0'));
                if (audio && audio.playCombo) audio.playCombo();
            }
            if (enemy.elite) meta.lifetime.elites = (meta.lifetime.elites || 0) + 1;

            if (enemy.explodes || (enemy.affixes && enemy.affixes.indexOf('aff_volatile') !== -1)) {
                var boomR = 70 * (state.challengeTag === 'explosive' ? 1.2 : 1);
                state.explosions.push({ x: enemy.x, y: enemy.y, radius: boomR, color: '#facc15', life: 0.28, maxLife: 0.28 });
                if (hypot(state.x - enemy.x, state.y - enemy.y) < boomR + 4) {
                    damagePlayer(enemy.damage);
                }
            }
            if (enemy.affixes && enemy.affixes.indexOf('aff_splitting') !== -1) {
                spawnEnemy('swarmer', enemy.x + 18, enemy.y);
                spawnEnemy('swarmer', enemy.x - 18, enemy.y);
            }
            if (enemy.affixes && enemy.affixes.indexOf('aff_plague') !== -1) {
                state.hazards.push({ id: nextEntityId++, x: enemy.x, y: enemy.y, radius: 54, kind: 'toxin', ttl: 4 });
            }

            // Drops
            var dropStats = computeSquadStats();
            var xpValue = Math.round(enemy.xp * (enemy.elite ? dropStats.eliteBounty : 1));
            state.pickups.push({
                id: nextEntityId++,
                kind: xpValue >= 20 ? 'xp_large' : 'xp',
                x: enemy.x,
                y: enemy.y,
                value: xpValue,
                color: xpValue >= 20 ? '#a855f7' : '#38bdf8',
                radius: xpValue >= 20 ? 9 : 7,
                magnetized: false
            });

            if (Math.random() < 0.16) {
                state.pickups.push({
                    id: nextEntityId++,
                    kind: 'gold',
                    x: enemy.x + 12,
                    y: enemy.y - 6,
                    value: 6,
                    color: '#facc15',
                    radius: 8,
                    magnetized: false
                });
            }
            if (Math.random() < 0.025) {
                state.pickups.push({
                    id: nextEntityId++,
                    kind: 'medkit',
                    x: enemy.x - 10,
                    y: enemy.y + 8,
                    value: 28,
                    color: '#4ade80',
                    radius: 10,
                    magnetized: false
                });
            }
            if (Math.random() < 0.014) {
                state.pickups.push({
                    id: nextEntityId++,
                    kind: 'magnet',
                    x: enemy.x,
                    y: enemy.y + 12,
                    value: 1,
                    color: '#22d3ee',
                    radius: 11,
                    magnetized: false
                });
            }

            if (enemy.chestDrop) {
                state.pickups.push({
                    id: nextEntityId++,
                    kind: 'chest',
                    x: enemy.x,
                    y: enemy.y,
                    value: 1,
                    color: '#f59e0b',
                    radius: 15,
                    magnetized: false
                });
            }

            if (enemy.isBoss && !state.bossDefeated) {
                state.bossDefeated = true;
                state.runMoonstone += Math.round(25 * (state.stage.rewardMult || 1));
                state.runGold += Math.round(120 * (state.stage.rewardMult || 1));
                spawnExtractionPod();
            }
        }

        function spawnExtractionPod() {
            if (!state || state.extractionPod) return;
            var ang = Math.random() * Math.PI * 2;
            var dist = 340;
            state.extractionPod = {
                x: state.x + Math.cos(ang) * dist,
                y: state.y + Math.sin(ang) * dist,
                radius: 56,
                timer: state.extractionSec || 30
            };
            if (audio && audio.playDropPod) audio.playDropPod();
            setBanner('BOSS DEFEATED! REACH THE EXTRACTION DROP-POD!', 4.5);
        }

        function damagePlayer(rawDmg) {
            if (!state || state.invulnTimer > 0 || state.dashActiveTimer > 0 || state.phase !== 'playing') return;
            var stats = computeSquadStats();
            var dmg = Math.max(1, Math.round((rawDmg - stats.armor) * stats.damageTakenMult));
            if (state.shield > 0) {
                var absorbed = Math.min(state.shield, dmg);
                state.shield -= absorbed;
                dmg -= absorbed;
                if (state.shield <= 0 && audio && audio.playShieldBreak) audio.playShieldBreak();
                if (dmg <= 0) {
                    state.invulnTimer = 0.2;
                    return;
                }
            }
            state.hp -= dmg;
            state.invulnTimer = 0.45;
            var shake = 5 * (meta.settings.cameraShake == null ? 1 : meta.settings.cameraShake);
            if (meta.settings.reducedFlash) shake *= 0.35;
            state.screenShake = Math.min(12, state.screenShake + shake);
            if (meta.settings.damageNumbers !== false) {
                pushFloatText(state.x, state.y - 16, '-' + dmg, '#f43f5e', true);
            }
            if (audio && audio.playHurt) audio.playHurt();

            if (state.hp <= 0) {
                if (state.revivalsLeft > 0) {
                    state.revivalsLeft -= 1;
                    state.hp = Math.round(state.maxHp * 0.65);
                    state.invulnTimer = 2.4;
                    spawnExplosion(state.x, state.y, 180, 220, '#38bdf8', true);
                    setBanner('LUCKYSTAR NANITE REVIVE ACTIVATED!', 3.0);
                } else {
                    finishRun('defeat');
                }
            }
        }

        function finishRun(outcome) {
            if (!state || state.runEndedRecorded) return;
            state.runEndedRecorded = true;
            state.phase = outcome;
            var stats = computeSquadStats();
            var goldAward = Math.round(state.runGold * stats.greedMult);
            var moonAward = Math.round(state.runMoonstone + (outcome === 'victory' ? 30 * (state.stage.rewardMult || 1) : 0));
            meta.gold += goldAward;
            meta.moonstone += moonAward;
            meta.lifetime.gold = (meta.lifetime.gold || 0) + goldAward;
            meta.lifetime.moonstone = (meta.lifetime.moonstone || 0) + moonAward;
            meta.totalRuns += 1;
            if (state.elapsed > meta.bestTimeSec) meta.bestTimeSec = state.elapsed;
            meta.runHistory.unshift({
                outcome: outcome,
                stageId: state.stage.id,
                heroId: state.squad[0] && state.squad[0].id,
                kills: state.kills,
                elapsed: Math.round(state.elapsed),
                challengeId: state.challengeId,
                at: Date.now()
            });
            meta.runHistory = meta.runHistory.slice(0, 20);

            if (outcome === 'victory') {
                if (meta.clearedStages.indexOf(state.stage.id) === -1) meta.clearedStages.push(state.stage.id);
                var nextStage = data.STAGES[state.stage.index + 1];
                if (nextStage && meta.unlockedStages.indexOf(nextStage.id) === -1) {
                    meta.unlockedStages.push(nextStage.id);
                }
            }
            state.achievementsEarned = evaluateAchievements();
            saveMeta();
        }

        function grantXp(amount) {
            if (!state) return;
            var stats = computeSquadStats();
            state.xp += amount * stats.xpMult;
            while (state.xp >= state.xpToNext) {
                state.xp -= state.xpToNext;
                state.level += 1;
                state.xpToNext = Math.round(state.xpToNext * 1.24 + 14);
                buildDraftChoices();
                state.phase = 'levelup';
                if (audio && audio.playLevelUp) audio.playLevelUp();
                break;
            }
        }

        function buildDraftChoices() {
            if (!state) return;
            var pool = [];
            for (var w = 0; w < data.WEAPONS.length; w++) {
                var wp = data.WEAPONS[w];
                if (wp.evolutionId && state.evolved[wp.evolutionId]) continue;
                var curW = state.weapons[wp.id] || 0;
                if (curW < wp.maxLevel) {
                    pool.push({
                        kind: 'weapon',
                        id: wp.id,
                        name: wp.name,
                        nextLevel: curW + 1,
                        maxLevel: wp.maxLevel,
                        color: wp.color,
                        desc: curW === 0 ? wp.desc : ('Rank ' + (curW + 1) + ': +22% Damage & faster cooldown/projectiles.'),
                        weight: curW > 0 ? 3 : 2
                    });
                }
            }
            for (var p = 0; p < data.PASSIVES.length; p++) {
                var pv = data.PASSIVES[p];
                var curP = state.passives[pv.id] || 0;
                if (curP < pv.maxLevel) {
                    pool.push({
                        kind: 'passive',
                        id: pv.id,
                        name: pv.name,
                        nextLevel: curP + 1,
                        maxLevel: pv.maxLevel,
                        color: pv.color,
                        desc: pv.desc,
                        weight: curP > 0 ? 3 : 2
                    });
                }
            }

            var stats = computeSquadStats();
            if (stats.luck > 0) {
                pool.forEach(function (row) {
                    if ((row.kind === 'weapon' && (state.weapons[row.id] || 0) > 0) ||
                        (row.kind === 'passive' && (state.passives[row.id] || 0) > 0)) {
                        row.weight += 1 + stats.luck * 4;
                    }
                });
            }

            // Weighted shuffle
            pool.sort(function (a, b) {
                return (Math.random() / a.weight) - (Math.random() / b.weight);
            });

            var cardCount = state.challengeTag === 'scarcity' ? 2 : 3;
            var picks = pool.slice(0, cardCount);
            if (!picks.length) {
                picks = [
                    { kind: 'heal', id: 'heal_ration', name: 'MoonRock Med-Gel', color: '#4ade80', desc: 'Restore 45 Squad HP immediately.', nextLevel: 1 },
                    { kind: 'gold_bag', id: 'gold_cache', name: 'Prospector Bullion', color: '#facc15', desc: 'Gain +45 Gold toward Armory upgrades.', nextLevel: 1 }
                ];
            }
            state.draftChoices = picks;
            Object.keys(state.weapons).forEach(function (wid) { meta.discoveredWeapons[wid] = true; });
        }

        function selectUpgrade(idxOrId) {
            if (!state || state.phase !== 'levelup') return false;
            var choice = typeof idxOrId === 'number'
                ? state.draftChoices[idxOrId]
                : state.draftChoices.find(function (c) { return c.id === idxOrId; });
            if (!choice && state.draftChoices.length) choice = state.draftChoices[0];
            if (!choice) return false;

            if (choice.kind === 'weapon') {
                state.weapons[choice.id] = Math.min(5, (state.weapons[choice.id] || 0) + 1);
                meta.discoveredWeapons[choice.id] = true;
            } else if (choice.kind === 'passive') {
                state.passives[choice.id] = Math.min(5, (state.passives[choice.id] || 0) + 1);
            } else if (choice.kind === 'heal') {
                state.hp = Math.min(state.maxHp, state.hp + 45);
            } else if (choice.kind === 'gold_bag') {
                state.runGold += 45;
            }

            recalcMaxHp();
            state.draftChoices = [];
            state.phase = 'playing';
            return true;
        }

        function getEligibleEvolution() {
            if (!state) return null;
            for (var i = 0; i < data.EVOLUTIONS.length; i++) {
                var ev = data.EVOLUTIONS[i];
                if (state.evolved[ev.id]) continue;
                var wLv = state.weapons[ev.baseWeapon] || 0;
                var pLv = state.passives[ev.passiveId] || 0;
                if (wLv >= 5 && pLv >= 1) {
                    return ev;
                }
            }
            return null;
        }

        function openChest() {
            if (!state) return null;
            if (audio && audio.playChest) audio.playChest();

            var evo = getEligibleEvolution();
            if (evo) {
                delete state.weapons[evo.baseWeapon];
                state.evolved[evo.id] = 1;
                meta.lifetime.evolutions = (meta.lifetime.evolutions || 0) + 1;
                meta.discoveredWeapons[evo.id] = true;
                state.runGold += 35;
                state.hp = Math.min(state.maxHp, state.hp + 30);
                state.pendingChestReward = {
                    isEvolution: true,
                    title: 'WEAPON EVOLUTION UNLOCKED!',
                    item: evo,
                    bonusGold: 35,
                    bonusHeal: 30
                };
                state.phase = 'chest';
                announce('line_x09');
                return state.pendingChestReward;
            }

            // Non-evolution chest upgrades random owned item or gives jackpot
            var upgradables = [];
            Object.keys(state.weapons).forEach(function (wid) {
                var wDef = data.getWeapon(wid);
                if (wDef && (state.weapons[wid] || 0) < wDef.maxLevel) upgradables.push({ kind: 'weapon', def: wDef });
            });
            Object.keys(state.passives).forEach(function (pid) {
                var pDef = data.getPassive(pid);
                if (pDef && (state.passives[pid] || 0) < pDef.maxLevel) upgradables.push({ kind: 'passive', def: pDef });
            });

            var rewardItem = null;
            if (upgradables.length > 0) {
                var pick = upgradables[Math.floor(Math.random() * upgradables.length)];
                if (pick.kind === 'weapon') state.weapons[pick.def.id] += 1;
                else state.passives[pick.def.id] += 1;
                rewardItem = pick.def;
            }
            state.runGold += 40;
            state.hp = Math.min(state.maxHp, state.hp + 35);
            recalcMaxHp();
            state.pendingChestReward = {
                isEvolution: false,
                title: 'MOONROCK SUPPLY CHEST',
                item: rewardItem,
                bonusGold: 40,
                bonusHeal: 35
            };
            state.phase = 'chest';
            return state.pendingChestReward;
        }

        function closeChest() {
            if (!state || state.phase !== 'chest') return;
            state.pendingChestReward = null;
            state.phase = 'playing';
        }

        function triggerDash() {
            if (!state || state.phase !== 'playing') return false;
            if (state.challengeTag === 'no_dash' || state.dashCharges <= 0) return false;
            if (state.dashCooldown > 0 && state.dashCharges <= 1) return false;
            var stats = computeSquadStats();
            var cdFactor = clamp(1 - (state.passives['kinetic_boots'] || 0) * 0.08, 0.5, 1.0);
            if (state.dashCharges > 1) {
                state.dashCharges -= 1;
                if (state.dashCooldown <= 0) state.dashCooldown = state.dashMaxCooldown * cdFactor;
            } else {
                state.dashCooldown = state.dashMaxCooldown * cdFactor;
            }
            state.dashActiveTimer = 0.24;
            state.invulnTimer = Math.max(state.invulnTimer, 0.34);
            meta.lifetime.dashes = (meta.lifetime.dashes || 0) + 1;
            if (audio && audio.playDash) audio.playDash();
            void stats;
            return true;
        }

        function triggerUltimate() {
            if (!state || state.phase !== 'playing' || state.ultCooldown > 0) return false;
            var leader = state.squad[0];
            var stats = computeSquadStats();
            state.ultCooldown = state.ultMaxCooldown * stats.cooldownMult * (1 - clamp(stats.ultHaste, 0, 0.6));
            meta.lifetime.ults = (meta.lifetime.ults || 0) + 1;
            var kind = leader.ultimateKind || 'speed_nova';
            var color = leader.color || '#f43f5e';

            if (kind === 'barrage') {
                for (var i = 0; i < 8; i++) {
                    var a = (Math.PI * 2 * i) / 8;
                    spawnExplosion(state.x + Math.cos(a) * 140, state.y + Math.sin(a) * 140, 105, Math.round(95 * stats.might), color, true);
                }
            } else if (kind === 'pulse_slow') {
                spawnExplosion(state.x, state.y, 260, Math.round(130 * stats.might), color, true);
                for (var ei = 0; ei < state.enemies.length; ei++) {
                    if (hypot(state.enemies[ei].x - state.x, state.enemies[ei].y - state.y) <= 260) {
                        state.enemies[ei].slowTimer = 3.5;
                    }
                }
            } else if (kind === 'mine_burst') {
                spawnExplosion(state.x, state.y, 220, Math.round(140 * stats.might), color, true);
                for (var oi = 0; oi < state.ores.length; oi++) {
                    if (hypot(state.ores[oi].x - state.x, state.ores[oi].y - state.y) <= 320) {
                        state.ores[oi].progress = state.ores[oi].duration;
                    }
                }
            } else if (kind === 'heal_pulse') {
                spawnExplosion(state.x, state.y, 180, Math.round(90 * stats.might), color, true);
                state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.28));
            } else if (kind === 'armor_shout') {
                spawnExplosion(state.x, state.y, 200, Math.round(110 * stats.might), color, true);
                state.shield = Math.max(state.shield, 40 + stats.armor * 4);
            } else if (kind === 'lightning_ring') {
                for (var li = 0; li < 12; li++) {
                    var la = (Math.PI * 2 * li) / 12;
                    spawnExplosion(state.x + Math.cos(la) * 170, state.y + Math.sin(la) * 170, 70, Math.round(80 * stats.might), color, true);
                }
            } else if (kind === 'meteor') {
                for (var mi = 0; mi < 5; mi++) {
                    var ma = Math.random() * Math.PI * 2;
                    var md = 80 + Math.random() * 180;
                    spawnExplosion(state.x + Math.cos(ma) * md, state.y + Math.sin(ma) * md, 120, Math.round(150 * stats.might), color, true);
                }
            } else {
                spawnExplosion(state.x, state.y, 250, Math.round(170 * stats.might), color, true);
                state.speedBuffTimer = 5.0 * stats.durationMult;
            }
            setBanner(leader.ultimateName.toUpperCase() + ' ACTIVATED!', 2.2);
            return true;
        }

        function getNearestEnemy(maxRange) {
            var best = null;
            var bestD2 = maxRange * maxRange;
            for (var i = 0; i < state.enemies.length; i++) {
                var e = state.enemies[i];
                if (e.hp <= 0) continue;
                var dx = e.x - state.x;
                var dy = e.y - state.y;
                var d2 = dx * dx + dy * dy;
                if (d2 < bestD2) {
                    bestD2 = d2;
                    best = e;
                }
            }
            return best;
        }

        function getHighestHpEnemy(maxRange) {
            var best = null;
            var bestHp = -1;
            var r2 = maxRange * maxRange;
            for (var i = 0; i < state.enemies.length; i++) {
                var e = state.enemies[i];
                if (e.hp <= 0) continue;
                var dx = e.x - state.x;
                var dy = e.y - state.y;
                if (dx * dx + dy * dy <= r2 && e.hp > bestHp) {
                    bestHp = e.hp;
                    best = e;
                }
            }
            return best;
        }

        function fireWeapon(weaponDef, rank, isEvolved, stats) {
            var base = weaponDef.stats;
            var levelScale = isEvolved ? 1.0 : (1 + (rank - 1) * 0.24);
            var damage = base.damage * levelScale * stats.might;
            var count = base.count + (isEvolved ? 0 : Math.floor((rank - 1) / 2)) + Math.floor(stats.projectileBonus || 0);
            var range = base.range * (1 + (stats.areaMult - 1) * 0.4);
            var kind = weaponDef.kind;
            state.lastWeapon = weaponDef.id;
            state.lastAttackAt = state.elapsed;

            if (kind === 'nearest') {
                var target = getNearestEnemy(range);
                var baseAng = target
                    ? Math.atan2(target.y - state.y, target.x - state.x)
                    : (hypot(state.aimBiasX, state.aimBiasY) > 0.2 ? Math.atan2(state.aimBiasY, state.aimBiasX) : Math.atan2(state.facingY, state.facingX));
                for (var c = 0; c < count; c++) {
                    var spread = (c - (count - 1) * 0.5) * 0.14;
                    var ang = baseAng + spread;
                    state.projectiles.push({
                        id: nextEntityId++,
                        kind: 'bullet',
                        fromPlayer: true,
                        x: state.x,
                        y: state.y,
                        vx: Math.cos(ang) * base.speed,
                        vy: Math.sin(ang) * base.speed,
                        damage: damage,
                        pierce: base.pierce + (rank >= 4 ? 1 : 0),
                        radius: 6 * stats.areaMult,
                        color: weaponDef.color,
                        ttl: range / base.speed,
                        hitIds: []
                    });
                }
                if (audio && audio.playShoot) audio.playShoot();
            } else if (kind === 'saw_aura') {
                var auraR = base.range * (1 + (rank - 1) * 0.1) * stats.areaMult;
                for (var ei = state.enemies.length - 1; ei >= 0; ei--) {
                    var en = state.enemies[ei];
                    if (hypot(en.x - state.x, en.y - state.y) <= auraR + en.radius) {
                        damageEnemy(en, damage, false, en.x - state.x, en.y - state.y, 120);
                    }
                }
            } else if (kind === 'boomerang') {
                var bTarget = getNearestEnemy(range);
                var bAng = bTarget ? Math.atan2(bTarget.y - state.y, bTarget.x - state.x) : Math.atan2(state.facingY, state.facingX);
                for (var bi = 0; bi < count; bi++) {
                    var ang2 = bAng + (Math.PI * 2 * bi) / count;
                    state.projectiles.push({
                        id: nextEntityId++,
                        kind: 'boomerang',
                        weaponId: weaponDef.id,
                        fromPlayer: true,
                        x: state.x,
                        y: state.y,
                        vx: Math.cos(ang2) * base.speed,
                        vy: Math.sin(ang2) * base.speed,
                        speed: base.speed,
                        damage: damage,
                        pierce: 99,
                        radius: 15 * stats.areaMult,
                        color: weaponDef.color,
                        ttl: 1.55,
                        age: 0,
                        hitIds: []
                    });
                }
                if (audio && audio.playShoot) audio.playShoot();
            } else if (kind === 'chain') {
                var candidates = state.enemies.filter(function (e) {
                    return e.hp > 0 && hypot(e.x - state.x, e.y - state.y) <= range;
                });
                candidates.sort(function (a, b) {
                    return hypot(a.x - state.x, a.y - state.y) - hypot(b.x - state.x, b.y - state.y);
                });
                var maxTargets = Math.min(candidates.length, base.pierce + count - 1);
                if (maxTargets > 0) {
                    var pts = [{ x: state.x, y: state.y }];
                    for (var ci = 0; ci < maxTargets; ci++) {
                        pts.push({ x: candidates[ci].x, y: candidates[ci].y });
                        damageEnemy(candidates[ci], damage, false, 0, 0, 0);
                    }
                    state.beams.push({ points: pts, color: weaponDef.color, width: isEvolved ? 4 : 2.5, life: 0.2, maxLife: 0.2 });
                    if (audio && audio.playLaser) audio.playLaser();
                }
            } else if (kind === 'mortar' || kind === 'rune') {
                for (var mi = 0; mi < count; mi++) {
                    var pool = state.enemies.filter(function (e) { return e.hp > 0 && hypot(e.x - state.x, e.y - state.y) <= range; });
                    var mTarget = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
                    var tx = mTarget ? mTarget.x : state.x + (Math.random() - 0.5) * 260;
                    var ty = mTarget ? mTarget.y : state.y + (Math.random() - 0.5) * 260;
                    var radius = base.area * stats.areaMult * (1 + (rank - 1) * 0.08);
                    if (kind === 'rune') queueStrike(tx, ty, radius, damage, weaponDef.color, true, 0.65 + mi * 0.16);
                    else spawnExplosion(tx, ty, radius, damage, weaponDef.color, true);
                }
            } else if (kind === 'cone') {
                var fTarget = getNearestEnemy(range);
                var fAng = fTarget ? Math.atan2(fTarget.y - state.y, fTarget.x - state.x) : Math.atan2(state.facingY, state.facingX);
                for (var fi = 0; fi < count; fi++) {
                    var fSpread = (fi - (count - 1) * 0.5) * 0.22;
                    var fa = fAng + fSpread;
                    state.projectiles.push({
                        id: nextEntityId++,
                        kind: weaponDef.id === 'frost_lances' ? 'frost' : 'bullet',
                        fromPlayer: true,
                        x: state.x,
                        y: state.y,
                        vx: Math.cos(fa) * base.speed,
                        vy: Math.sin(fa) * base.speed,
                        damage: damage,
                        pierce: base.pierce,
                        radius: 6 * stats.areaMult,
                        color: weaponDef.color,
                        slow: weaponDef.id === 'frost_lances' ? 2.0 : 0,
                        ttl: range / base.speed,
                        hitIds: []
                    });
                }
                if (audio && audio.playShoot) audio.playShoot();
            } else if (kind === 'beam') {
                var rTarget = getHighestHpEnemy(range) || getNearestEnemy(range);
                if (rTarget) {
                    var rAng = Math.atan2(rTarget.y - state.y, rTarget.x - state.x);
                    var ex = state.x + Math.cos(rAng) * range;
                    var ey = state.y + Math.sin(rAng) * range;
                    state.beams.push({ points: [{ x: state.x, y: state.y }, { x: ex, y: ey }], color: weaponDef.color, width: 5, life: 0.22, maxLife: 0.22 });
                    // Line-circle hits
                    for (var re = state.enemies.length - 1; re >= 0; re--) {
                        var ren = state.enemies[re];
                        var vx = ex - state.x;
                        var vy = ey - state.y;
                        var len2 = vx * vx + vy * vy || 1;
                        var t = clamp(((ren.x - state.x) * vx + (ren.y - state.y) * vy) / len2, 0, 1);
                        var px = state.x + vx * t;
                        var py = state.y + vy * t;
                        if (hypot(ren.x - px, ren.y - py) <= ren.radius + 14) {
                            damageEnemy(ren, damage, false, vx, vy, 150);
                        }
                    }
                    if (audio && audio.playLaser) audio.playLaser();
                }
            }
        }

        function updateOrbitWeapons(dt, stats) {
            var orbitDefs = [];
            if (state.evolved['astral_briar_halo']) {
                orbitDefs.push({ def: data.getEvolution('astral_briar_halo'), rank: 5, evolved: true });
            } else if (state.weapons['thorn_orbs']) {
                orbitDefs.push({ def: data.getWeapon('thorn_orbs'), rank: state.weapons['thorn_orbs'], evolved: false });
            }
            if (!orbitDefs.length) return;

            for (var i = 0; i < orbitDefs.length; i++) {
                var item = orbitDefs[i];
                var count = item.evolved ? item.def.stats.count : (item.def.stats.count + Math.floor(item.rank * 0.8));
                var radius = item.def.stats.range * stats.areaMult;
                var speed = item.def.stats.speed;
                var dmg = item.def.stats.damage * (item.evolved ? 1 : (1 + (item.rank - 1) * 0.25)) * stats.might;

                for (var b = 0; b < count; b++) {
                    var ang = state.elapsed * speed + (Math.PI * 2 * b) / count;
                    var ox = state.x + Math.cos(ang) * radius;
                    var oy = state.y + Math.sin(ang) * radius;
                    for (var e = state.enemies.length - 1; e >= 0; e--) {
                        var en = state.enemies[e];
                        if (en.orbitHitCd > 0 || en.hp <= 0) continue;
                        if (hypot(en.x - ox, en.y - oy) <= en.radius + 14 * stats.areaMult) {
                            en.orbitHitCd = 0.28;
                            damageEnemy(en, dmg, false, en.x - state.x, en.y - state.y, 180);
                        }
                    }
                }
            }
        }

        function queueStrike(x, y, radius, damage, color, friendly, delay, source) {
            state.strikes.push({ x: x, y: y, radius: radius, damage: damage, color: color,
                friendly: friendly, time: delay, duration: delay, source: source });
        }

        function updateStrikes(dt) {
            for (var i = state.strikes.length - 1; i >= 0; i--) {
                var strike = state.strikes[i];
                if (strike.source && strike.source.hp <= 0) {
                    state.strikes.splice(i, 1);
                    continue;
                }
                strike.time -= dt;
                if (strike.time > 0) continue;
                state.strikes.splice(i, 1);
                spawnExplosion(strike.x, strike.y, strike.radius, strike.damage, strike.color, strike.friendly);
                if (!strike.friendly && hypot(state.x - strike.x, state.y - strike.y) <= strike.radius + 12) {
                    damagePlayer(strike.damage);
                }
            }
        }

        function scheduleBossAttack(enemy) {
            var enraged = enemy.hp <= enemy.maxHp * 0.5;
            var angle = Math.atan2(state.y - enemy.y, state.x - enemy.x);
            var radius = enraged ? 86 : 68;
            var color = '#ff605b';
            enemy.strikeTimer = enraged ? 3.4 : 5.4;
            queueStrike(state.x, state.y, radius, enemy.damage, color, false, 1.05, enemy);
            if (enemy.pattern === 'pincer' && !enraged) return;

            var count = enemy.pattern === 'pincer' ? 2 : (enraged ? 6 : 4);
            for (var i = 0; i < count; i++) {
                var theta = angle + Math.PI * 2 * i / count;
                var distance = enemy.pattern === 'crucible' ? 130 + (i % 2) * 65 : 135;
                queueStrike(state.x + Math.cos(theta) * distance, state.y + Math.sin(theta) * distance,
                    radius * 0.82, enemy.damage, color, false, 1.15 + i * 0.09, enemy);
            }
        }

        function spawnFormation() {
            var stage = state.stage;
            var form = stage.formation || 'pincer';
            var bearing = Math.random() * Math.PI * 2;
            var count = Math.min(8 + stage.index, state.spawnCap - state.enemies.length);
            if (count <= 0) return;
            var troops = stage.nativeEnemies || ['charger', 'swarmer'];
            for (var i = 0; i < count; i++) {
                var angle = bearing;
                var dist = 475;
                if (form === 'ring') angle = bearing + Math.PI * 2 * i / count;
                else if (form === 'wedge') angle = bearing + (i - count / 2) * 0.12;
                else if (form === 'spiral') { angle = bearing + i * 0.55; dist = 360 + i * 18; }
                else if (form === 'cross') angle = bearing + (Math.PI / 2) * (i % 4) + Math.floor(i / 4) * 0.08;
                else if (form === 'scatter') { angle = Math.random() * Math.PI * 2; dist = 400 + Math.random() * 160; }
                else angle = bearing + (i % 2) * Math.PI + Math.floor(i / 2) * 0.11;
                spawnEnemy(troops[i % troops.length], state.x + Math.cos(angle) * dist, state.y + Math.sin(angle) * dist);
            }
            var labels = { ring: 'ENCIRCLEMENT INCOMING', wedge: 'WEDGE ASSAULT INCOMING', spiral: 'SPIRAL SWARM INCOMING', cross: 'CROSSFIRE RUSH INCOMING', scatter: 'SCATTER RUSH INCOMING' };
            if (state.bannerTimer <= 0) setBanner(labels[form] || 'PINCER WAVE INCOMING', 2.4);
        }

        function step(dt, input) {
            if (!state || state.phase !== 'playing') return;
            dt = clamp(dt || 0.016, 0.001, 0.05);
            input = input || {};

            var stats = computeSquadStats();
            state.elapsed += dt;
            state.wave = 1 + Math.floor(state.elapsed / 35);
            if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
            if (state.dashCooldown > 0) {
                state.dashCooldown = Math.max(0, state.dashCooldown - dt);
                if (state.dashCooldown <= 0 && state.challengeTag !== 'no_dash') {
                    var maxCharges = Math.max(1, stats.dashCharges);
                    if (state.dashCharges < maxCharges) state.dashCharges += 1;
                    if (state.dashCharges < maxCharges) state.dashCooldown = state.dashMaxCooldown;
                }
            }
            if (state.dashActiveTimer > 0) state.dashActiveTimer = Math.max(0, state.dashActiveTimer - dt);
            if (state.ultCooldown > 0) state.ultCooldown = Math.max(0, state.ultCooldown - dt);
            if (state.frenzyTimer > 0) state.frenzyTimer = Math.max(0, state.frenzyTimer - dt);
            if (state.speedBuffTimer > 0) state.speedBuffTimer = Math.max(0, state.speedBuffTimer - dt);
            if (state.comboTimer > 0) {
                state.comboTimer = Math.max(0, state.comboTimer - dt);
                if (state.comboTimer <= 0) state.combo = 0;
            }
            if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 20);
            if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);
            if (state.bannerTimer <= 0 && state.bannerQueue && state.bannerQueue.length) {
                var nextBanner = state.bannerQueue.shift();
                state.bannerText = nextBanner.text;
                state.bannerTimer = nextBanner.sec;
            }
            for (var hz = state.hazards.length - 1; hz >= 0; hz--) {
                if (state.hazards[hz].ttl != null) {
                    state.hazards[hz].ttl -= dt;
                    if (state.hazards[hz].ttl <= 0) state.hazards.splice(hz, 1);
                }
            }

            // Passive HP regen
            if (stats.hpRegen > 0 && state.hp > 0 && state.hp < state.maxHp) {
                state.hp = Math.min(state.maxHp, state.hp + stats.hpRegen * dt);
            }

            // Movement
            var mx = Number(input.moveX) || 0;
            var my = Number(input.moveY) || 0;
            var mLen = hypot(mx, my);
            if (mLen > 1) { mx /= mLen; my /= mLen; }
            if (mLen > 0.15) {
                state.facingX = mx / Math.min(mLen, 1);
                state.facingY = my / Math.min(mLen, 1);
            }
            if (typeof input.aimX === 'number' && typeof input.aimY === 'number') {
                state.aimBiasX = input.aimX;
                state.aimBiasY = input.aimY;
            }
            if (input.dash) triggerDash();
            if (input.ultimate) triggerUltimate();

            var hazard = state.hazards.find(function (zone) {
                return zone.kind !== 'crater' && hypot(state.x - zone.x, state.y - zone.y) < zone.radius;
            });
            var hazardSpeed = 1;
            var cooldownHazard = 1;
            if (hazard && state.dashActiveTimer <= 0) {
                if (hazard.kind === 'spore' || hazard.kind === 'frost') {
                    hazardSpeed = 0.62 + stats.slowResist * 0.25;
                }
                if (hazard.kind === 'magma') damagePlayer(12);
                if (hazard.kind === 'void' && state.elapsed % 3 < 0.65) damagePlayer(18);
                if (hazard.kind === 'toxin') damagePlayer(8);
                if (hazard.kind === 'static') cooldownHazard = 1.18;
                if (hazard.kind === 'gravity') {
                    var gdx = hazard.x - state.x;
                    var gdy = hazard.y - state.y;
                    var gd = hypot(gdx, gdy) || 1;
                    state.x += (gdx / gd) * 55 * dt;
                    state.y += (gdy / gd) * 55 * dt;
                }
            }
            if (state.phase === 'defeat') return;

            var spd = hazardSpeed * state.squad[0].baseSpeed * stats.moveSpeedMult * (state.dashActiveTimer > 0 ? 2.85 : 1.0);
            var moveDirX = mLen > 0.1 ? mx : (state.dashActiveTimer > 0 ? state.facingX : 0);
            var moveDirY = mLen > 0.1 ? my : (state.dashActiveTimer > 0 ? state.facingY : 0);
            state.vx = moveDirX * spd;
            state.vy = moveDirY * spd;
            state.x += state.vx * dt;
            state.y += state.vy * dt;

            if (state.dashActiveTimer > 0) {
                state.dashGhosts.push({ x: state.x, y: state.y, life: 0.25, color: state.squad[0].color });
            }
            for (var dg = state.dashGhosts.length - 1; dg >= 0; dg--) {
                state.dashGhosts[dg].life -= dt;
                if (state.dashGhosts[dg].life <= 0) state.dashGhosts.splice(dg, 1);
            }

            updateStrikes(dt);
            if (state.phase === 'defeat') return;
            if (state.stage.formation && state.elapsed >= state.nextFormationAt) {
                state.nextFormationAt += 35;
                spawnFormation();
            }

            // Timed world events: Ore Veins, Cryo-Pods, Supply Pods, Mini-bosses, Final Boss
            var podHaste = stats.podHaste || 1;
            if (state.elapsed >= state.nextOreAt) {
                state.nextOreAt = state.elapsed + (state.challengeTag === 'drought' ? 22 : 14) / podHaste;
                var oAng = Math.random() * Math.PI * 2;
                spawnOreVeinNear(Math.cos(oAng) * 300, Math.sin(oAng) * 300, null);
            }
            if (state.elapsed >= state.nextCryoAt && state.squad.length < 3) {
                state.nextCryoAt = state.elapsed + 45 / podHaste;
                spawnCryoPod();
            }
            if (state.elapsed >= state.nextSupplyAt) {
                state.nextSupplyAt = state.elapsed + 65 / podHaste;
                spawnSupplyPod();
            }
            if (state.elapsed >= state.nextMinibossAt) {
                state.nextMinibossAt = state.elapsed + (state.challengeTag === 'double_boss' ? 30 : 60);
                var mbAng = Math.random() * Math.PI * 2;
                spawnEnemy('brute_miniboss', state.x + Math.cos(mbAng) * 420, state.y + Math.sin(mbAng) * 420);
                setBanner('ELITE RAVAGER JUGGERNAUT APPROACHING!', 2.5);
            }
            if (!state.bossSpawned && state.elapsed >= state.bossSpawnSec) {
                state.bossSpawned = true;
                var bAng = Math.random() * Math.PI * 2;
                spawnEnemy(state.stage.bossId, state.x + Math.cos(bAng) * 440, state.y + Math.sin(bAng) * 440);
                setBanner('STAGE BOSS DETECTED: ' + state.stage.bossName.toUpperCase() + '!', 4.2);
                if (audio && audio.playBossSting) audio.playBossSting();
                announce('line_x04');
            }

            // Enemy wave spawning
            var spawnRate = clamp(1.2 + state.elapsed * 0.045 + state.stage.index * 0.5, 1.2, 8.5);
            if (state.challengeTag === 'swarm') spawnRate *= 1.35;
            state.spawnAccum = Math.min(2, state.spawnAccum + spawnRate * dt);
            if (state.enemies.length < state.spawnCap) {
                var unlocked = data.ENEMY_TYPES.filter(function (e) {
                    return !e.isBoss && !e.elite && (e.unlockSec || 0) <= state.elapsed && (e.stageMin || 0) <= state.stage.index;
                });
                while (state.spawnAccum >= 1 && state.enemies.length < state.spawnCap && unlocked.length) {
                    state.spawnAccum -= 1;
                    var eDef = unlocked[Math.floor(Math.random() * unlocked.length)] || unlocked[0];
                    var sa = Math.random() * Math.PI * 2;
                    var sd = 430 + Math.random() * 140;
                    spawnEnemy(eDef.id, state.x + Math.cos(sa) * sd, state.y + Math.sin(sa) * sd);
                }
            }

            // Auto-Weapons firing
            var ownedWeaponKeys = Object.keys(state.weapons);
            for (var wk = 0; wk < ownedWeaponKeys.length; wk++) {
                var wid = ownedWeaponKeys[wk];
                var wDef = data.getWeapon(wid);
                if (!wDef || wDef.kind === 'orbit') continue;
                var wRank = state.weapons[wid] || 1;
                state.weaponTimers[wid] = (state.weaponTimers[wid] || 0) - dt;
                if (state.weaponTimers[wid] <= 0) {
                    state.weaponTimers[wid] = wDef.stats.cooldown * stats.cooldownMult * cooldownHazard * (1 - (wRank - 1) * 0.06);
                    fireWeapon(wDef, wRank, false, stats);
                }
            }
            var evolvedKeys = Object.keys(state.evolved);
            for (var ek = 0; ek < evolvedKeys.length; ek++) {
                var eid = evolvedKeys[ek];
                var evDef = data.getEvolution(eid);
                if (!evDef || evDef.kind === 'orbit') continue;
                state.weaponTimers[eid] = (state.weaponTimers[eid] || 0) - dt;
                if (state.weaponTimers[eid] <= 0) {
                    state.weaponTimers[eid] = evDef.stats.cooldown * stats.cooldownMult;
                    fireWeapon(evDef, 5, true, stats);
                }
            }
            updateOrbitWeapons(dt, stats);

            // Projectiles
            for (var pi = state.projectiles.length - 1; pi >= 0; pi--) {
                var pr = state.projectiles[pi];
                pr.ttl -= dt;
                pr.age = (pr.age || 0) + dt;
                if (pr.kind === 'boomerang') {
                    if (pr.age > 0.58) {
                        var rx = state.x - pr.x;
                        var ry = state.y - pr.y;
                        var rDist = hypot(rx, ry) || 1;
                        pr.vx = (rx / rDist) * (pr.speed * 1.2);
                        pr.vy = (ry / rDist) * (pr.speed * 1.2);
                    }
                }
                pr.x += pr.vx * dt;
                pr.y += pr.vy * dt;

                var expired = pr.ttl <= 0;
                if (!expired) {
                    if (pr.fromPlayer) {
                        for (var ei = state.enemies.length - 1; ei >= 0; ei--) {
                            var en = state.enemies[ei];
                            if (en.hp <= 0 || pr.hitIds.indexOf(en.id) !== -1) continue;
                            if (hypot(en.x - pr.x, en.y - pr.y) <= en.radius + pr.radius) {
                                pr.hitIds.push(en.id);
                                if (pr.slow) en.slowTimer = Math.max(en.slowTimer, pr.slow);
                                damageEnemy(en, pr.damage, false, pr.vx, pr.vy, 110);
                                pr.pierce -= 1;
                                if (pr.pierce <= 0) { expired = true; break; }
                            }
                        }
                    } else {
                        if (hypot(state.x - pr.x, state.y - pr.y) <= pr.radius + 16) {
                            damagePlayer(pr.damage);
                            expired = true;
                        }
                    }
                }
                if (expired) state.projectiles.splice(pi, 1);
            }

            // Enemies AI & Collisions
            for (var i = state.enemies.length - 1; i >= 0; i--) {
                var e = state.enemies[i];
                if (e.hp <= 0) { state.enemies.splice(i, 1); continue; }
                if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
                if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
                if (e.orbitHitCd > 0) e.orbitHitCd = Math.max(0, e.orbitHitCd - dt);

                var dx = state.x - e.x;
                var dy = state.y - e.y;
                var dist = hypot(dx, dy) || 1;
                var eSpd = e.speed * (e.slowTimer > 0 ? 0.55 : 1.0);
                e.x += (dx / dist) * eSpd * dt;
                e.y += (dy / dist) * eSpd * dt;

                if (e.pattern && !state.endlessMode) {
                    e.strikeTimer -= dt;
                    if (e.strikeTimer <= 0 && dist < 470) scheduleBossAttack(e);
                }

                if (e.ranged && dist < 320 && dist > 90) {
                    e.shootTimer -= dt;
                    if (e.shootTimer <= 0) {
                        e.shootTimer = e.isBoss ? 1.4 : 2.8;
                        var bCount = e.isBoss ? 3 : 1;
                        var baseA = Math.atan2(dy, dx);
                        for (var k = 0; k < bCount; k++) {
                            var sa2 = baseA + (k - (bCount - 1) * 0.5) * 0.25;
                            state.projectiles.push({
                                id: nextEntityId++,
                                kind: 'enemy_bolt',
                                fromPlayer: false,
                                x: e.x,
                                y: e.y,
                                vx: Math.cos(sa2) * 210,
                                vy: Math.sin(sa2) * 210,
                                damage: Math.round(e.damage * 0.85),
                                pierce: 1,
                                radius: 7,
                                color: e.isBoss ? '#f43f5e' : '#84cc16',
                                ttl: 2.2,
                                hitIds: []
                            });
                        }
                    }
                }

                if (dist <= e.radius + 18) {
                    damagePlayer(e.damage);
                    if (stats.thorns > 0) damageEnemy(e, e.damage * stats.thorns, false, 0, 0, 0);
                }
            }

            // Pickups & Magnet Vacuum
            var magnetR = 92 * stats.magnetMult;
            for (var pk = state.pickups.length - 1; pk >= 0; pk--) {
                var item = state.pickups[pk];
                var pdx = state.x - item.x;
                var pdy = state.y - item.y;
                var pdist = hypot(pdx, pdy) || 1;
                if (pdist <= magnetR || item.magnetized) {
                    item.magnetized = true;
                    var pull = Math.min(480, 260 + (magnetR - Math.min(magnetR, pdist)) * 2.2);
                    item.x += (pdx / pdist) * pull * dt;
                    item.y += (pdy / pdist) * pull * dt;
                }
                if (pdist <= 22) {
                    state.pickups.splice(pk, 1);
                    if (item.kind === 'xp' || item.kind === 'xp_large') {
                        if (audio && audio.playXp) audio.playXp();
                        grantXp(Math.round(item.value * stats.pickupValue));
                    } else if (item.kind === 'gold') {
                        var gVal = Math.round(item.value * stats.pickupValue);
                        state.runGold += gVal;
                        pushFloatText(state.x, state.y - 18, '+' + gVal + ' GOLD', '#facc15', false);
                    } else if (item.kind === 'moonstone') {
                        var mVal = Math.round(item.value * stats.pickupValue);
                        state.runMoonstone += mVal;
                        pushFloatText(state.x, state.y - 18, '+' + mVal + ' MOONSTONE', '#38bdf8', false);
                    } else if (item.kind === 'medkit') {
                        if (state.challengeTag === 'vampire') {
                            state.runGold += 8;
                        } else {
                            state.hp = Math.min(state.maxHp, state.hp + item.value);
                            pushFloatText(state.x, state.y - 18, '+' + item.value + ' HP', '#4ade80', false);
                        }
                    } else if (item.kind === 'magnet') {
                        for (var mi2 = 0; mi2 < state.pickups.length; mi2++) state.pickups[mi2].magnetized = true;
                        pushFloatText(state.x, state.y - 22, 'LEY MAGNET!', '#22d3ee', true);
                    } else if (item.kind === 'chest') {
                        openChest();
                    }
                }
            }

            // Ore Veins Mining (DRG:S style)
            state.miningTarget = null;
            for (var oi = state.ores.length - 1; oi >= 0; oi--) {
                var ore = state.ores[oi];
                if (ore.depleted) { state.ores.splice(oi, 1); continue; }
                var odist = hypot(state.x - ore.x, state.y - ore.y);
                if (odist <= ore.mineRadius) {
                    state.miningTarget = ore;
                    ore.progress += dt * stats.miningMult;
                    if (audio && audio.playOreMine) audio.playOreMine();
                    if (ore.progress >= ore.duration) {
                        ore.depleted = true;
                        var minedGold = Math.round(ore.gold * stats.oreYield * (state.challengeTag === 'drought' ? 1.6 : 1));
                        var minedMoon = Math.round(ore.moonstone * stats.oreYield * (state.challengeTag === 'drought' ? 1.6 : 1));
                        state.runGold += minedGold;
                        state.runMoonstone += minedMoon;
                        meta.lifetime.ores = (meta.lifetime.ores || 0) + 1;
                        if (ore.frenzySec > 0) state.frenzyTimer = Math.max(state.frenzyTimer, ore.frenzySec);
                        if (['umbrium', 'nullite', 'chronite', 'lucent', 'starore'].indexOf(ore.kind) !== -1 && audio && audio.playRareOre) {
                            audio.playRareOre();
                        }
                        grantXp(Math.round(ore.xp * stats.oreYield));
                        pushFloatText(
                            ore.x,
                            ore.y - 14,
                            '+' + minedGold + 'G' + (minedMoon ? (' +' + minedMoon + 'MS') : ''),
                            ore.color,
                            true
                        );
                        state.ores.splice(oi, 1);
                    }
                }
            }

            // Cryo-Pods Squad Recruitment (YAZS style up to 3 heroes)
            for (var ci = state.cryoPods.length - 1; ci >= 0; ci--) {
                var pod = state.cryoPods[ci];
                if (pod.rescued) { state.cryoPods.splice(ci, 1); continue; }
                if (hypot(state.x - pod.x, state.y - pod.y) <= pod.radius) {
                    pod.progress += dt;
                    if (pod.progress >= pod.duration) {
                        pod.rescued = true;
                        if (state.squad.length < 3) {
                            state.squad.push(pod.hero);
                            var sw = pod.hero.starterWeapon;
                            if (!state.weapons[sw]) state.weapons[sw] = 1;
                            else state.weapons[sw] = Math.min(5, state.weapons[sw] + 1);
                            meta.discoveredWeapons[sw] = true;
                            meta.lifetime.rescues = (meta.lifetime.rescues || 0) + 1;
                            recalcMaxHp();
                            state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.2));
                            if (audio && audio.playRecruit) audio.playRecruit();
                            setBanner('SQUADMATE JOINED: ' + pod.hero.name.toUpperCase() + '!', 3.2);
                            announce('line_x08');
                        }
                        state.cryoPods.splice(ci, 1);
                    }
                }
            }

            // Supply Pods (DRG:S style capture & crush)
            for (var si = state.supplyPods.length - 1; si >= 0; si--) {
                var sp = state.supplyPods[si];
                if (sp.landed) { state.supplyPods.splice(si, 1); continue; }
                if (hypot(state.x - sp.x, state.y - sp.y) <= sp.radius) {
                    sp.charge += dt;
                    if (sp.charge >= sp.duration) {
                        sp.landed = true;
                        if (audio && audio.playDropPod) audio.playDropPod();
                        spawnExplosion(sp.x, sp.y, 165, 360, '#38bdf8', true);
                        state.hp = Math.min(state.maxHp, state.hp + 35);
                        state.pickups.push({
                            id: nextEntityId++,
                            kind: 'chest',
                            x: sp.x,
                            y: sp.y,
                            value: 1,
                            color: '#f59e0b',
                            radius: 15,
                            magnetized: false
                        });
                        setBanner('SUPPLY POD DEPLOYED! COLLECT BOSS CHEST!', 3.0);
                        state.supplyPods.splice(si, 1);
                    }
                }
            }

            // Extraction Drop-Pod countdown & victory capture
            if (state.extractionPod && !state.endlessMode) {
                state.extractionPod.timer -= dt;
                if (state.extractionPod.timer <= 5 && audio && audio.playExtractBeep) {
                    var secLeft = Math.ceil(state.extractionPod.timer);
                    if (state.extractionPod._beepSec !== secLeft) {
                        state.extractionPod._beepSec = secLeft;
                        audio.playExtractBeep();
                    }
                }
                if (hypot(state.x - state.extractionPod.x, state.y - state.extractionPod.y) <= state.extractionPod.radius) {
                    finishRun('victory');
                    return;
                }
                if (state.extractionPod.timer <= 0) {
                    finishRun('defeat');
                    return;
                }
            }

            // Beams, explosions & floatTexts decay
            for (var b = state.beams.length - 1; b >= 0; b--) {
                state.beams[b].life -= dt;
                if (state.beams[b].life <= 0) state.beams.splice(b, 1);
            }
            for (var ex = state.explosions.length - 1; ex >= 0; ex--) {
                state.explosions[ex].life -= dt;
                if (state.explosions[ex].life <= 0) state.explosions.splice(ex, 1);
            }
            for (var ft = state.floatTexts.length - 1; ft >= 0; ft--) {
                var tx = state.floatTexts[ft];
                tx.life -= dt;
                tx.y += tx.vy * dt;
                if (tx.life <= 0) state.floatTexts.splice(ft, 1);
            }
        }

        function enableEndlessOverdrive() {
            if (!state) return;
            state.endlessMode = true;
            state.extractionPod = null;
            if (state.phase === 'victory') state.phase = 'playing';
            setBanner('ENDLESS OVERDRIVE ENGAGED!', 3.2);
        }

        function updateSettings( partial) {
            meta.settings = Object.assign(meta.settings, partial || {});
            saveMeta();
            return meta.settings;
        }

        function setChallenge(challengeId) {
            meta.selectedChallengeId = challengeId || null;
            saveMeta();
            return meta.selectedChallengeId;
        }

        function exportSave() {
            return JSON.stringify(meta);
        }

        function importSave(raw) {
            try {
                var parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
                if (!parsed || typeof parsed !== 'object') return false;
                storage.setItem(SAVE_KEY, JSON.stringify(parsed));
                loadMeta();
                return true;
            } catch (_) {
                return false;
            }
        }

        return {
            getMeta: function () { return meta; },
            getState: function () { return state; },
            computeSquadStats: computeSquadStats,
            getArmoryCost: getArmoryCost,
            buyArmoryUpgrade: buyArmoryUpgrade,
            startRun: startRun,
            step: step,
            selectUpgrade: selectUpgrade,
            openChest: openChest,
            closeChest: closeChest,
            triggerDash: triggerDash,
            triggerUltimate: triggerUltimate,
            spawnEnemy: spawnEnemy,
            spawnOreVeinNear: spawnOreVeinNear,
            spawnCryoPod: spawnCryoPod,
            spawnSupplyPod: spawnSupplyPod,
            grantXp: grantXp,
            enableEndlessOverdrive: enableEndlessOverdrive,
            isHeroUnlocked: isHeroUnlocked,
            evaluateAchievements: evaluateAchievements,
            updateSettings: updateSettings,
            setChallenge: setChallenge,
            exportSave: exportSave,
            importSave: importSave,
            getImprovementCount: function () { return data.IMPROVEMENT_COUNT || 1000; },
            setPaused: function (paused) {
                if (!state) return;
                if (paused && state.phase === 'playing') state.phase = 'paused';
                else if (!paused && state.phase === 'paused') state.phase = 'playing';
            }
        };
    }

    root.MoonRockSurvivorsEngine = { create: createEngine };
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { create: createEngine };
    }
})(typeof globalThis !== 'undefined' ? globalThis : window);
