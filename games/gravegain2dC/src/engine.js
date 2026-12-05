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
            bestTimeSec: 0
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
                    }
                }
            } catch (_) {}
        }

        function saveMeta() {
            try {
                storage.setItem(SAVE_KEY, JSON.stringify(meta));
            } catch (_) {}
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
                critChance: 0.05,
                hpRegen: 0.4,
                revivals: 0
            };

            // Armory meta upgrades
            for (var i = 0; i < data.ARMORY_UPGRADES.length; i++) {
                var au = data.ARMORY_UPGRADES[i];
                var lv = Number(meta.armory[au.id]) || 0;
                if (lv <= 0) continue;
                if (au.stat === 'might') s.might += au.perLevel * lv;
                else if (au.stat === 'maxHp') s.maxHpBonus += au.perLevel * lv;
                else if (au.stat === 'armor') s.armor += au.perLevel * lv;
                else if (au.stat === 'moveSpeed') s.moveSpeedMult += au.perLevel * lv;
                else if (au.stat === 'magnet') s.magnetMult += au.perLevel * lv;
                else if (au.stat === 'miningSpeed') s.miningMult += au.perLevel * lv;
                else if (au.stat === 'cooldown') s.cooldownMult -= au.perLevel * lv;
                else if (au.stat === 'xpGain') s.xpMult += au.perLevel * lv;
                else if (au.stat === 'revival') s.revivals += au.perLevel * lv;
                else if (au.stat === 'greed') s.greedMult += au.perLevel * lv;
            }

            // Squad heroes passive bonuses
            for (var h = 0; h < state.squad.length; h++) {
                var hero = state.squad[h];
                var b = hero.bonuses || {};
                if (b.moveSpeed) s.moveSpeedMult += b.moveSpeed;
                if (b.cooldown) s.cooldownMult -= b.cooldown;
                if (b.magnet) s.magnetMult += b.magnet;
                if (b.hpRegen) s.hpRegen += b.hpRegen;
                if (b.miningSpeed) s.miningMult += b.miningSpeed;
                if (b.armor) s.armor += b.armor;
                if (b.maxHp) s.maxHpBonus += b.maxHp;
                if (b.might) s.might += b.might;
            }

            // Equipped Passive Relics
            var pKeys = Object.keys(state.passives);
            for (var pk = 0; pk < pKeys.length; pk++) {
                var pid = pKeys[pk];
                var plv = state.passives[pid] || 0;
                var pDef = data.getPassive(pid);
                if (!pDef || plv <= 0) continue;
                if (pDef.stat === 'magnet') s.magnetMult += pDef.perLevel * plv;
                else if (pDef.stat === 'cooldown') s.cooldownMult -= pDef.perLevel * plv;
                else if (pDef.stat === 'armor') { s.armor += pDef.perLevel * plv; s.areaMult += 0.12 * plv; }
                else if (pDef.stat === 'moveSpeed') s.moveSpeedMult += pDef.perLevel * plv;
                else if (pDef.stat === 'might') s.might += pDef.perLevel * plv;
                else if (pDef.stat === 'critChance') s.critChance += pDef.perLevel * plv;
            }

            if (state.frenzyTimer > 0) {
                s.cooldownMult *= 0.65;
                s.might += 0.25;
                s.moveSpeedMult += 0.18;
            }
            if (state.speedBuffTimer > 0) {
                s.moveSpeedMult += 0.35;
            }
            if (state.weapons['rotary_saw'] || state.evolved['magma_grinder']) {
                s.miningMult += state.evolved['magma_grinder'] ? 0.85 : 0.35;
            }

            s.cooldownMult = clamp(s.cooldownMult, 0.35, 1.25);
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
            var stageDef = data.getStage(runOpts.stageId || 'crater_alpha');
            var customDuration = typeof runOpts.stageDuration === 'number' ? runOpts.stageDuration : stageDef.durationSec;

            nextEntityId = 1;
            var weapons = Object.create(null);
            weapons[heroDef.starterWeapon] = 1;

            state = {
                phase: 'playing', // playing | levelup | chest | paused | victory | defeat
                stage: stageDef,
                stageDurationSec: customDuration,
                bossSpawnSec: typeof runOpts.bossSpawnSec === 'number' ? runOpts.bossSpawnSec : customDuration,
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
                level: 1,
                xp: 0,
                xpToNext: 22,
                kills: 0,
                runGold: 0,
                runMoonstone: 0,
                squad: [Object.assign({}, heroDef)],
                weapons: weapons,
                evolved: Object.create(null),
                passives: Object.create(null),
                weaponTimers: Object.create(null),
                dashCooldown: 0,
                dashMaxCooldown: 3.2,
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
                runEndedRecorded: false
            };

            var stats = computeSquadStats();
            state.revivalsLeft = stats.revivals;
            recalcMaxHp();
            state.hp = state.maxHp;

            // Seed initial ore veins & cryo-pod nearby so arena feels alive immediately
            spawnOreVeinNear(190, -110, 'gold');
            spawnOreVeinNear(-220, 140, 'moonstone');
            spawnOreVeinNear(90, 230, 'sparkite');
            spawnHazardCraters();

            return state;
        }

        function spawnHazardCraters() {
            if (!state) return;
            for (var i = 0; i < 6; i++) {
                var ang = (Math.PI * 2 * i) / 6 + 0.35;
                var d = 320 + (i % 2) * 180;
                state.hazards.push({
                    id: nextEntityId++,
                    x: Math.cos(ang) * d,
                    y: Math.sin(ang) * d,
                    radius: 48,
                    kind: state.stage.hazard || 'crater'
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
            var avail = data.HEROES.filter(function (h) { return takenIds.indexOf(h.id) === -1; });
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
                speed: def.speed * (1 + state.stage.index * 0.06),
                damage: Math.round(def.damage * (1 + state.stage.index * 0.25)),
                radius: def.radius,
                color: def.color,
                xp: def.xp,
                armored: def.armored || 0,
                ranged: !!def.ranged,
                explodes: !!def.explodes,
                elite: !!def.elite,
                isBoss: !!def.isBoss,
                chestDrop: !!def.chestDrop || !!def.isBoss,
                pattern: def.pattern,
                strikeTimer: 2.5,
                shootTimer: 1.5 + Math.random() * 1.4,
                hitFlash: 0,
                slowTimer: 0,
                orbitHitCd: 0
            };
            state.enemies.push(enemy);
            return enemy;
        }

        function setBanner(txt, sec) {
            if (!state) return;
            state.bannerText = txt;
            state.bannerTimer = sec || 2.8;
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
            var mult = crit ? 1.5 : 1.0;
            var dmg = Math.max(1, Math.round(rawDmg * mult - (enemy.armored || 0)));
            enemy.hp -= dmg;
            enemy.hitFlash = 0.11;
            if (kbForce && (kbX || kbY)) {
                var d = hypot(kbX, kbY) || 1;
                var resist = enemy.isBoss ? 0.12 : (enemy.elite ? 0.35 : 1.0);
                enemy.x += (kbX / d) * kbForce * 0.05 * resist;
                enemy.y += (kbY / d) * kbForce * 0.05 * resist;
            }
            pushFloatText(enemy.x, enemy.y, crit ? dmg + '!' : dmg, crit ? '#facc15' : '#f8fafc', crit);
            if (audio && audio.playHit) audio.playHit();

            if (enemy.hp <= 0) {
                killEnemy(enemy);
            }
        }

        function killEnemy(enemy) {
            if (!state) return;
            state.kills += 1;
            meta.totalKills += 1;

            if (enemy.explodes) {
                state.explosions.push({ x: enemy.x, y: enemy.y, radius: 70, color: '#facc15', life: 0.28, maxLife: 0.28 });
                if (hypot(state.x - enemy.x, state.y - enemy.y) < 74) {
                    damagePlayer(enemy.damage);
                }
            }

            // Drops
            state.pickups.push({
                id: nextEntityId++,
                kind: enemy.xp >= 20 ? 'xp_large' : 'xp',
                x: enemy.x,
                y: enemy.y,
                value: enemy.xp,
                color: enemy.xp >= 20 ? '#a855f7' : '#38bdf8',
                radius: enemy.xp >= 20 ? 9 : 7,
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
            var dmg = Math.max(1, Math.round(rawDmg - stats.armor));
            state.hp -= dmg;
            state.invulnTimer = 0.45;
            state.screenShake = Math.min(12, state.screenShake + 5);
            pushFloatText(state.x, state.y - 16, '-' + dmg, '#f43f5e', true);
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
            meta.totalRuns += 1;
            if (state.elapsed > meta.bestTimeSec) meta.bestTimeSec = state.elapsed;

            if (outcome === 'victory') {
                if (meta.clearedStages.indexOf(state.stage.id) === -1) meta.clearedStages.push(state.stage.id);
                var nextStage = data.STAGES[state.stage.index + 1];
                if (nextStage && meta.unlockedStages.indexOf(nextStage.id) === -1) {
                    meta.unlockedStages.push(nextStage.id);
                }
            }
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

            // Weighted shuffle
            pool.sort(function (a, b) {
                return (Math.random() / a.weight) - (Math.random() / b.weight);
            });

            var picks = pool.slice(0, 3);
            if (!picks.length) {
                picks = [
                    { kind: 'heal', id: 'heal_ration', name: 'MoonRock Med-Gel', color: '#4ade80', desc: 'Restore 45 Squad HP immediately.', nextLevel: 1 },
                    { kind: 'gold_bag', id: 'gold_cache', name: 'Prospector Bullion', color: '#facc15', desc: 'Gain +45 Gold toward Armory upgrades.', nextLevel: 1 }
                ];
            }
            state.draftChoices = picks;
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
            if (!state || state.phase !== 'playing' || state.dashCooldown > 0) return false;
            var stats = computeSquadStats();
            var cdFactor = clamp(1 - (state.passives['kinetic_boots'] || 0) * 0.08, 0.5, 1.0);
            state.dashCooldown = state.dashMaxCooldown * cdFactor;
            state.dashActiveTimer = 0.24;
            state.invulnTimer = Math.max(state.invulnTimer, 0.34);
            if (audio && audio.playDash) audio.playDash();
            void stats;
            return true;
        }

        function triggerUltimate() {
            if (!state || state.phase !== 'playing' || state.ultCooldown > 0) return false;
            var leader = state.squad[0];
            var stats = computeSquadStats();
            state.ultCooldown = state.ultMaxCooldown * stats.cooldownMult;

            if (leader.id === 'lisa') {
                for (var i = 0; i < 8; i++) {
                    var a = (Math.PI * 2 * i) / 8;
                    var tx = state.x + Math.cos(a) * 140;
                    var ty = state.y + Math.sin(a) * 140;
                    spawnExplosion(tx, ty, 105, Math.round(95 * stats.might), '#38bdf8', true);
                }
            } else if (leader.id === 'brighteyes') {
                spawnExplosion(state.x, state.y, 260, Math.round(130 * stats.might), '#4ade80', true);
                for (var ei = 0; ei < state.enemies.length; ei++) {
                    if (hypot(state.enemies[ei].x - state.x, state.enemies[ei].y - state.y) <= 260) {
                        state.enemies[ei].slowTimer = 3.5;
                    }
                }
            } else if (leader.id === 'borin') {
                spawnExplosion(state.x, state.y, 220, Math.round(140 * stats.might), '#f59e0b', true);
                for (var oi = 0; oi < state.ores.length; oi++) {
                    if (hypot(state.ores[oi].x - state.x, state.ores[oi].y - state.y) <= 320) {
                        state.ores[oi].progress = state.ores[oi].duration;
                    }
                }
            } else {
                spawnExplosion(state.x, state.y, 250, Math.round(170 * stats.might), '#f43f5e', true);
                state.speedBuffTimer = 5.0;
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
            var count = base.count + (isEvolved ? 0 : Math.floor((rank - 1) / 2));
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
            var ring = stage.formation === 'ring';
            var bearing = Math.random() * Math.PI * 2;
            var count = Math.min(8 + stage.index, 240 - state.enemies.length);
            if (count <= 0) return;
            var troops = stage.nativeEnemies || ['charger', 'swarmer'];
            for (var i = 0; i < count; i++) {
                var angle = bearing + (ring ? Math.PI * 2 * i / count : (i % 2) * Math.PI + Math.floor(i / 2) * 0.11);
                spawnEnemy(troops[i % troops.length], state.x + Math.cos(angle) * 475, state.y + Math.sin(angle) * 475);
            }
            if (state.bannerTimer <= 0) setBanner(ring ? 'ENCIRCLEMENT INCOMING' : 'PINCER WAVE INCOMING', 2.4);
        }

        function step(dt, input) {
            if (!state || state.phase !== 'playing') return;
            dt = clamp(dt || 0.016, 0.001, 0.05);
            input = input || {};

            var stats = computeSquadStats();
            state.elapsed += dt;
            state.wave = 1 + Math.floor(state.elapsed / 35);
            if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
            if (state.dashCooldown > 0) state.dashCooldown = Math.max(0, state.dashCooldown - dt);
            if (state.dashActiveTimer > 0) state.dashActiveTimer = Math.max(0, state.dashActiveTimer - dt);
            if (state.ultCooldown > 0) state.ultCooldown = Math.max(0, state.ultCooldown - dt);
            if (state.frenzyTimer > 0) state.frenzyTimer = Math.max(0, state.frenzyTimer - dt);
            if (state.speedBuffTimer > 0) state.speedBuffTimer = Math.max(0, state.speedBuffTimer - dt);
            if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 20);
            if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);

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
            var hazardSpeed = hazard && hazard.kind === 'spore' && state.dashActiveTimer <= 0 ? 0.62 : 1;
            if (hazard && hazard.kind === 'magma') damagePlayer(12);
            if (hazard && hazard.kind === 'void' && state.elapsed % 3 < 0.65) damagePlayer(18);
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
            if (state.elapsed >= state.nextOreAt) {
                state.nextOreAt = state.elapsed + 14;
                var oAng = Math.random() * Math.PI * 2;
                spawnOreVeinNear(Math.cos(oAng) * 300, Math.sin(oAng) * 300, null);
            }
            if (state.elapsed >= state.nextCryoAt && state.squad.length < 3) {
                state.nextCryoAt = state.elapsed + 45;
                spawnCryoPod();
            }
            if (state.elapsed >= state.nextSupplyAt) {
                state.nextSupplyAt = state.elapsed + 65;
                spawnSupplyPod();
            }
            if (state.elapsed >= state.nextMinibossAt) {
                state.nextMinibossAt = state.elapsed + 60;
                var mbAng = Math.random() * Math.PI * 2;
                spawnEnemy('brute_miniboss', state.x + Math.cos(mbAng) * 420, state.y + Math.sin(mbAng) * 420);
                setBanner('ELITE RAVAGER JUGGERNAUT APPROACHING!', 2.5);
            }
            if (!state.bossSpawned && state.elapsed >= state.bossSpawnSec) {
                state.bossSpawned = true;
                var bAng = Math.random() * Math.PI * 2;
                spawnEnemy(state.stage.bossId, state.x + Math.cos(bAng) * 440, state.y + Math.sin(bAng) * 440);
                setBanner('STAGE BOSS DETECTED: ' + state.stage.bossName.toUpperCase() + '!', 4.2);
            }

            // Enemy wave spawning
            var spawnRate = clamp(1.2 + state.elapsed * 0.045 + state.stage.index * 0.5, 1.2, 8.5);
            state.spawnAccum = Math.min(2, state.spawnAccum + spawnRate * dt);
            if (state.enemies.length < 240) {
                var unlocked = data.ENEMY_TYPES.filter(function (e) {
                    return !e.isBoss && !e.elite && (e.unlockSec || 0) <= state.elapsed && (e.stageMin || 0) <= state.stage.index;
                });
                while (state.spawnAccum >= 1 && state.enemies.length < 240 && unlocked.length) {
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
                    state.weaponTimers[wid] = wDef.stats.cooldown * stats.cooldownMult * (1 - (wRank - 1) * 0.06);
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
                        grantXp(item.value);
                    } else if (item.kind === 'gold') {
                        state.runGold += item.value;
                        pushFloatText(state.x, state.y - 18, '+' + item.value + ' GOLD', '#facc15', false);
                    } else if (item.kind === 'moonstone') {
                        state.runMoonstone += item.value;
                        pushFloatText(state.x, state.y - 18, '+' + item.value + ' MOONSTONE', '#38bdf8', false);
                    } else if (item.kind === 'medkit') {
                        state.hp = Math.min(state.maxHp, state.hp + item.value);
                        pushFloatText(state.x, state.y - 18, '+' + item.value + ' HP', '#4ade80', false);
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
                        state.runGold += ore.gold;
                        state.runMoonstone += ore.moonstone;
                        if (ore.frenzySec > 0) state.frenzyTimer = Math.max(state.frenzyTimer, ore.frenzySec);
                        grantXp(ore.xp);
                        pushFloatText(
                            ore.x,
                            ore.y - 14,
                            '+' + ore.gold + 'G' + (ore.moonstone ? (' +' + ore.moonstone + 'MS') : ''),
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
                            recalcMaxHp();
                            state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.2));
                            if (audio && audio.playRecruit) audio.playRecruit();
                            setBanner('SQUADMATE JOINED: ' + pod.hero.name.toUpperCase() + '!', 3.2);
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
