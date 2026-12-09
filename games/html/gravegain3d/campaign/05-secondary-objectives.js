(function () {
    'use strict';

    const fieldObjectives = {
        anchor_breaker: { icon: '⚓', label: 'Necromantic anchor', breakable: true },
        forge_cache: { icon: '💎', label: 'Sparkite cache' },
        vent_sealer: { icon: '♨️', label: 'Seal vent' },
        memorial_lights: { icon: '🕯️', label: 'Light memorial beacon' },
        laser_designation: { icon: '🎯', label: 'Designate target', range: 110 }
    };

    class SecondaryObjectives {
        constructor(game) {
            this.game = game;
            this.button = document.getElementById('btnMissionInteract');
            this.button.addEventListener('click', () => this.interact());
        }

        get objective() { return this.game.currentMission?.secondaryObjective; }

        clear() {
            this.waves = [];
            this.gauntletStarted = false;
            this.button.classList.add('hidden');
        }

        build() {
            const goal = this.objective;
            if (!goal || goal.current >= goal.count) return;
            const field = fieldObjectives[goal.id];
            if (goal.id === 'gauntlet_waves' && this.game.activeBoss) {
                const rooms = this.game.dungeon.rooms.filter(room => !['spawn', 'boss'].includes(room.type));
                const room = rooms.at(-1) || this.game.dungeon.spawnRoom;
                this.addTarget(room.cx * 48 + 24, room.cy * 48 + 24,
                    { icon: '⚔️', label: 'Begin optional gauntlet', gauntlet: true });
            }
            if (!field) return;
            const rooms = this.game.dungeon.rooms.filter(room => !['spawn', 'boss'].includes(room.type));
            for (const room of rooms.slice(0, goal.count - (goal.current || 0))) {
                this.addTarget(room.cx * 48 + 24, room.cy * 48 + 24, field);
            }
        }

        addTarget(x, z, definition) {
            const target = new window.GraveGainDungeonProp(x, z, 'objective');
            target.objectiveId = this.objective.id;
            target.breakable = !!definition.breakable;
            target.interaction = definition;
            target.hp = 24;
            const sprite = window.GraveGainProceduralTextures.createEmojiSprite(definition.icon, 64);
            sprite.scale.set(25, 25, 1);
            sprite.position.y = 16;
            target.group3d.add(sprite);
            this.game.scene.add(target.group3d);
            this.game.props.push(target);
            return target;
        }

        advance(id) {
            const goal = this.objective;
            if (goal?.id !== id || (goal.current || 0) >= goal.count) return;
            goal.current = (goal.current || 0) + 1;
            this.game.combatText.showBanner('OPTIONAL · ' + goal.desc + ' (' + goal.current + '/' + goal.count + ')');
        }

        onKill(enemy) {
            if (enemy.type === 'skull' && !enemy.detonated) this.advance('skull_hunter');
            if (enemy.elite && !enemy.isBoss) this.advance('siege_breaker');
        }

        onBossPhase(stage) {
            if (this.objective?.id !== 'conduit_overload' || !this.game.activeBoss) return;
            const room = this.game.dungeon.rooms.find(candidate => candidate.type === 'boss');
            if (!room) return;
            const target = { icon: '⚡', label: 'Array conduit', breakable: true };
            const y = room.cy * 48 + 24;
            this.addTarget((stage === 1 ? room.x + 1 : room.x + room.w - 2) * 48 + 24, y, target);
            if (stage === 2) this.addTarget(room.cx * 48 + 24, (room.y + 1) * 48 + 24, target);
            this.game.combatText.showBanner('OPTIONAL · Array conduits exposed');
        }

        nearbyTarget() {
            const game = this.game;
            if (!game.canPlay()) return null;
            return game.props.find(prop => {
                if (!prop.interaction || prop.breakable || prop.broken) return false;
                if (prop.interaction.gauntlet && !game.activeBoss) return false;
                const distance = Math.hypot(prop.x - game.player.x, prop.z - game.player.y);
                if (distance > (prop.interaction.range || 55)) return false;
                if (prop.objectiveId !== 'laser_designation') return true;
                const dx = (prop.x - game.player.x) / (distance || 1);
                const dz = (prop.z - game.player.y) / (distance || 1);
                return distance < 20 || -Math.sin(game.player.yaw) * dx - Math.cos(game.player.yaw) * dz > 0.82;
            });
        }

        interact() {
            const prop = this.nearbyTarget();
            if (!prop) return false;
            if (prop.interaction.gauntlet) {
                prop.broken = true;
                prop.destroy();
                this.gauntletStarted = true;
                this.game.activeBoss.campaignShield = true;
                this.game.combatText.showBanner('OPTIONAL · Advance toward the Titan to begin the gauntlet');
            } else {
                this.game.breakProp(prop);
            }
            return true;
        }

        update() {
            const prop = this.nearbyTarget();
            this.button.classList.toggle('hidden', !prop);
            if (prop && this.button.dataset.action !== prop.interaction.label) {
                this.button.dataset.action = prop.interaction.label;
                this.button.textContent = prop.interaction.label + ' · E';
            }
            this.updateGauntlet();
        }

        updateGauntlet() {
            const goal = this.objective;
            const game = this.game;
            const boss = game.activeBoss;
            if (goal?.id !== 'gauntlet_waves' || !this.gauntletStarted || !boss?.campaignShield || !game.canPlay()) return;
            const room = game.dungeon.rooms.find(candidate => candidate.type === 'boss');
            if (!room) return;
            if (this.waves.some(enemy => enemy.hp > 0)) return;
            if (this.waves.length) {
                this.waves = [];
                this.advance(goal.id);
                if (goal.current >= goal.count) {
                    boss.campaignShield = false;
                    return;
                }
            }
            const centerX = room.cx * 48 + 24;
            const centerZ = room.cy * 48 + 24;
            if (Math.hypot(centerX - game.player.x, centerZ - game.player.y) > 240) return;
            const Enemy = window.GraveGainEnemyEntity;
            const pool = Enemy.mobsForTheme(game.dungeon.theme);
            const elite = pool.find(mob => mob.elite) || pool[0];
            const { DifficultyData } = window.GraveGainGameData;
            const difficulty = DifficultyData[game.difficulty] || DifficultyData.normal;
            for (let i = 0; i < 3 + (goal.current || 0); i++) {
                const x = (room.x + 1 + i % (room.w - 2)) * 48 + 24;
                const z = (room.y + 1 + Math.floor(i / (room.w - 2))) * 48 + 24;
                const enemy = new Enemy({
                    ...elite, hpMultiplier: difficulty.hpMultiplier, damageMultiplier: difficulty.damageMultiplier
                }, x, z, game.getMissionScaleMult());
                enemy.state = 'chase';
                game.scene.add(enemy.group3d);
                game.enemies.push(enemy);
                this.waves.push(enemy);
            }
            game.combatText.showBanner('CITADEL GAUNTLET · WAVE ' + ((goal.current || 0) + 1));
        }
    }

    window.GraveGainSecondaryObjectives = SecondaryObjectives;
})();
