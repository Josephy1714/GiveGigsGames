/* GraveGain2DC: MoonRock Survivors — Core Game Data
 * UMD export: window.MoonRockSurvivorsData & module.exports
 */
(function (root) {
    'use strict';

    var HEROES = [
        {
            id: 'lisa',
            name: 'Private Lisa Park',
            title: 'FarStar Exo-Marine',
            starterWeapon: 'pulse_rifle',
            passiveLabel: '+14% Move Speed & Twin Burst',
            ultimateName: 'Orbital Barrage',
            ultimateDesc: 'Calls down 8 FarStar tungsten kinetic strikes around the squad.',
            ultimateKind: 'barrage',
            color: '#38bdf8',
            trim: '#e0f2fe',
            baseHp: 115,
            baseSpeed: 188,
            bonuses: { moveSpeed: 0.14, cooldown: 0.06 },
            unlockStageIndex: 0
        },
        {
            id: 'brighteyes',
            name: 'Elven BrightEyes Druid',
            title: 'Moon-Caller of Eldervale',
            starterWeapon: 'thorn_orbs',
            passiveLabel: '+45% Pickup Magnet & Regen',
            ultimateName: 'Ley Storm',
            ultimateDesc: 'Unleashes an expanding MoonRock ley pulse that roots & zaps nearby hordes.',
            ultimateKind: 'pulse_slow',
            color: '#4ade80',
            trim: '#dcfce7',
            baseHp: 110,
            baseSpeed: 180,
            bonuses: { magnet: 0.45, hpRegen: 0.9 },
            unlockStageIndex: 0
        },
        {
            id: 'borin',
            name: 'Forgemaster Borin',
            title: 'Dwarven Vein-Driller',
            starterWeapon: 'rotary_saw',
            passiveLabel: '+55% Mining Speed & +3 Armor',
            ultimateName: 'Magma Core Overdrive',
            ultimateDesc: 'Erupts molten shrapnel waves and mines all nearby ore veins instantly.',
            ultimateKind: 'mine_burst',
            color: '#f59e0b',
            trim: '#fef3c7',
            baseHp: 135,
            baseSpeed: 168,
            bonuses: { miningSpeed: 0.55, armor: 3 },
            unlockStageIndex: 0
        },
        {
            id: 'groknak',
            name: 'Warchief Groknak',
            title: 'Ironhide Berserker',
            starterWeapon: 'cleaver_boom',
            passiveLabel: '+45 Max HP & +18% Might',
            ultimateName: 'Warcry Nova',
            ultimateDesc: 'Massive seismic stomp dealing heavy damage + knockback and +35% speed for 5s.',
            ultimateKind: 'speed_nova',
            color: '#f43f5e',
            trim: '#ffe4e6',
            baseHp: 160,
            baseSpeed: 174,
            bonuses: { maxHp: 45, might: 0.18 },
            unlockStageIndex: 0
        }
    ];

    var WEAPONS = [
        {
            id: 'pulse_rifle',
            name: 'Pulse Carbine',
            kind: 'nearest',
            maxLevel: 5,
            color: '#38bdf8',
            evolutionId: 'hyperstorm_gatling',
            evolutionPassive: 'overclock_coil',
            desc: 'Rapid-fire MoonRock flechettes auto-aimed at the closest threat.',
            stats: { damage: 16, cooldown: 0.62, count: 1, pierce: 1, speed: 520, range: 430, area: 1.0 }
        },
        {
            id: 'thorn_orbs',
            name: 'Verdant Thorn Orbs',
            kind: 'orbit',
            maxLevel: 5,
            color: '#4ade80',
            evolutionId: 'astral_briar_halo',
            evolutionPassive: 'magnet_core',
            desc: 'Rotating spectral Moon-thorn orbs slice through pursuing swarms.',
            stats: { damage: 18, cooldown: 0.1, count: 2, pierce: 99, speed: 2.8, range: 86, area: 1.0 }
        },
        {
            id: 'rotary_saw',
            name: 'Dwarven Rotary Saw',
            kind: 'saw_aura',
            maxLevel: 5,
            color: '#f59e0b',
            evolutionId: 'magma_grinder',
            evolutionPassive: 'moon_alloy',
            desc: 'Close-range spinning mining blades shred foes and crack ore veins faster.',
            stats: { damage: 14, cooldown: 0.42, count: 1, pierce: 99, speed: 0, range: 78, area: 1.0 }
        },
        {
            id: 'cleaver_boom',
            name: 'Bloodmoon Cleaver',
            kind: 'boomerang',
            maxLevel: 5,
            color: '#fb7185',
            evolutionId: 'bloodmoon_tempest',
            evolutionPassive: 'kinetic_boots',
            desc: 'Heavy returning cleaver arcs through crowds and sweeps back to the squad.',
            stats: { damage: 28, cooldown: 1.35, count: 1, pierce: 99, speed: 360, range: 290, area: 1.0 }
        },
        {
            id: 'arc_tesla',
            name: 'Sparkite Tesla Coil',
            kind: 'chain',
            maxLevel: 5,
            color: '#22d3ee',
            evolutionId: 'farstar_matrix',
            evolutionPassive: 'ley_capacitor',
            desc: 'Leaps chain-lightning arcs across clusters of MoonRock monstrosities.',
            stats: { damage: 22, cooldown: 1.2, count: 2, pierce: 4, speed: 0, range: 300, area: 1.0 }
        },
        {
            id: 'plasma_mortar',
            name: 'Lucifer Plasma Mortar',
            kind: 'mortar',
            maxLevel: 5,
            color: '#a855f7',
            evolutionId: 'supernova_barrage',
            evolutionPassive: 'crit_lens',
            desc: 'Lobs high-arcing shells that detonate into lingering plasma craters.',
            stats: { damage: 38, cooldown: 2.1, count: 1, pierce: 99, speed: 260, range: 350, area: 72 }
        },
        {
            id: 'frost_lances',
            name: 'Cryo Shard Volley',
            kind: 'cone',
            maxLevel: 5,
            color: '#7dd3fc',
            evolutionId: 'glacial_storm',
            evolutionPassive: 'magnet_core',
            desc: 'Fires a chilling fan of crystalline needles that slow struck enemies.',
            stats: { damage: 15, cooldown: 1.15, count: 3, pierce: 2, speed: 460, range: 340, area: 1.0 }
        },
        {
            id: 'rail_beam',
            name: 'FarStar Rail Lance',
            kind: 'beam',
            maxLevel: 5,
            color: '#fde047',
            evolutionId: 'singularity_lance',
            evolutionPassive: 'crit_lens',
            desc: 'High-velocity piercing rail shot targets the highest-HP elite or boss.',
            stats: { damage: 52, cooldown: 2.35, count: 1, pierce: 12, speed: 900, range: 520, area: 1.0 }
        },
        { id: 'solar_chakram', name: 'Solar Chakram', kind: 'boomerang', maxLevel: 5, color: '#fbbf24',
            evolutionId: 'solar_eclipse', evolutionPassive: 'crit_lens', desc: 'Twin returning discs cut through both sides of the swarm.',
            stats: { damage: 19, cooldown: 1.55, count: 2, pierce: 99, speed: 410, range: 310, area: 1 } },
        { id: 'grotto_crossbow', name: 'Grotto Auto-Crossbow', kind: 'nearest', maxLevel: 5, color: '#a3e635',
            evolutionId: 'ironwood_volley', evolutionPassive: 'kinetic_boots', desc: 'Heavy bolts punch through clusters of enemies.',
            stats: { damage: 23, cooldown: 0.92, count: 1, pierce: 4, speed: 580, range: 460, area: 1 } },
        { id: 'rift_grimoire', name: 'Rift Grimoire', kind: 'rune', maxLevel: 5, color: '#d8b4fe',
            evolutionId: 'rift_collapse', evolutionPassive: 'ley_capacitor', desc: 'Marks the ground beneath foes for delayed area damage.',
            stats: { damage: 65, cooldown: 2.55, count: 1, pierce: 99, speed: 0, range: 420, area: 90 } },
        { id: 'breach_scattergun', name: 'FarStar Breach Scattergun', kind: 'cone', maxLevel: 5, color: '#ffc28a',
            evolutionId: 'siegebreaker', evolutionPassive: 'moon_alloy', desc: 'Blasts a wide fan of heavy close-range shot.',
            stats: { damage: 20, cooldown: 1.5, count: 5, pierce: 2, speed: 540, range: 240, area: 1 } }
    ];

    var PASSIVES = [
        {
            id: 'magnet_core',
            name: 'Leyline Magnet Core',
            maxLevel: 5,
            color: '#38bdf8',
            stat: 'magnet',
            perLevel: 0.35,
            desc: '+35% XP, Ore & Pickup attraction radius per rank.'
        },
        {
            id: 'overclock_coil',
            name: 'LuckyStar Overclock Coil',
            maxLevel: 5,
            color: '#f59e0b',
            stat: 'cooldown',
            perLevel: 0.08,
            desc: '-8% Weapon cooldown (faster attack speed) per rank.'
        },
        {
            id: 'moon_alloy',
            name: 'MoonRock Titanium Plating',
            maxLevel: 5,
            color: '#94a3b8',
            stat: 'armor',
            perLevel: 2,
            desc: '+2 Flat Armor & +12% Area per rank.'
        },
        {
            id: 'kinetic_boots',
            name: 'Zero-G Thruster Boots',
            maxLevel: 5,
            color: '#4ade80',
            stat: 'moveSpeed',
            perLevel: 0.1,
            desc: '+10% Squad Move Speed & -8% Dash Cooldown per rank.'
        },
        {
            id: 'ley_capacitor',
            name: 'Astral Ley Capacitor',
            maxLevel: 5,
            color: '#c084fc',
            stat: 'might',
            perLevel: 0.14,
            desc: '+14% All Weapon Damage per rank.'
        },
        {
            id: 'crit_lens',
            name: 'Obsidian Crit Lens',
            maxLevel: 5,
            color: '#f43f5e',
            stat: 'critChance',
            perLevel: 0.08,
            desc: '+8% Critical Strike Chance (+50% crit damage) per rank.'
        }
    ];

    var EVOLUTIONS = [
        {
            id: 'hyperstorm_gatling',
            name: 'Hyperstorm Gatling',
            baseWeapon: 'pulse_rifle',
            passiveId: 'overclock_coil',
            kind: 'nearest',
            color: '#60a5fa',
            desc: 'Dual-linked twin-barrel MoonRock minigun shredding frontline waves nonstop.',
            stats: { damage: 24, cooldown: 0.22, count: 2, pierce: 2, speed: 620, range: 490, area: 1.1 }
        },
        {
            id: 'astral_briar_halo',
            name: 'Astral Briar Halo',
            baseWeapon: 'thorn_orbs',
            passiveId: 'magnet_core',
            kind: 'orbit',
            color: '#34d399',
            desc: 'Permanent ring of 6 celestial thorn blades with massive knockback.',
            stats: { damage: 30, cooldown: 0.08, count: 6, pierce: 99, speed: 4.0, range: 112, area: 1.25 }
        },
        {
            id: 'magma_grinder',
            name: 'Magma Grinder',
            baseWeapon: 'rotary_saw',
            passiveId: 'moon_alloy',
            kind: 'saw_aura',
            color: '#fb923c',
            desc: 'Superheated Twin-Core saw blades ignite enemies and fracture ores twice as fast.',
            stats: { damage: 26, cooldown: 0.25, count: 2, pierce: 99, speed: 0, range: 108, area: 1.3 }
        },
        {
            id: 'bloodmoon_tempest',
            name: 'Bloodmoon Tempest',
            baseWeapon: 'cleaver_boom',
            passiveId: 'kinetic_boots',
            kind: 'boomerang',
            color: '#f43f5e',
            desc: 'Raging crimson storm of 4 colossal cleavers carving wide swaths through swarms.',
            stats: { damage: 46, cooldown: 0.72, count: 4, pierce: 99, speed: 440, range: 350, area: 1.3 }
        },
        {
            id: 'farstar_matrix',
            name: 'FarStar Chain Matrix',
            baseWeapon: 'arc_tesla',
            passiveId: 'ley_capacitor',
            kind: 'chain',
            color: '#22d3ee',
            desc: 'Tri-node orbital lightning web arcs across up to 8 enemies simultaneously.',
            stats: { damage: 38, cooldown: 0.58, count: 3, pierce: 8, speed: 0, range: 370, area: 1.2 }
        },
        {
            id: 'supernova_barrage',
            name: 'Supernova Barrage',
            baseWeapon: 'plasma_mortar',
            passiveId: 'crit_lens',
            kind: 'mortar',
            color: '#e879f9',
            desc: 'Carpet-bombs the battlefield with critical-striking MoonRock plasma singularities.',
            stats: { damage: 64, cooldown: 1.15, count: 3, pierce: 99, speed: 300, range: 390, area: 110 }
        },
        { id: 'solar_eclipse', name: 'Solar Eclipse', baseWeapon: 'solar_chakram', passiveId: 'crit_lens', kind: 'boomerang',
            color: '#ffe39a', desc: 'Six returning solar discs sweep the arena.',
            stats: { damage: 38, cooldown: 0.95, count: 6, pierce: 99, speed: 450, range: 350, area: 1 } },
        { id: 'ironwood_volley', name: 'Ironwood Volley', baseWeapon: 'grotto_crossbow', passiveId: 'kinetic_boots', kind: 'nearest',
            color: '#d9f99d', desc: 'Fires three high-pierce bolts in rapid succession.',
            stats: { damage: 47, cooldown: 0.55, count: 3, pierce: 7, speed: 690, range: 520, area: 1 } },
        { id: 'rift_collapse', name: 'Rift Collapse', baseWeapon: 'rift_grimoire', passiveId: 'ley_capacitor', kind: 'rune',
            color: '#f0abfc', desc: 'Three overlapping runes tear open the battlefield.',
            stats: { damage: 115, cooldown: 1.55, count: 3, pierce: 99, speed: 0, range: 480, area: 125 } },
        { id: 'siegebreaker', name: 'Siegebreaker', baseWeapon: 'breach_scattergun', passiveId: 'moon_alloy', kind: 'cone',
            color: '#fed7aa', desc: 'Eight high-pierce pellets sweep a wide arc.',
            stats: { damage: 42, cooldown: 0.86, count: 8, pierce: 4, speed: 610, range: 310, area: 1 } }
    ];

    var STAGES = [
        {
            id: 'crater_alpha',
            index: 0,
            name: 'Crater Outpost Alpha',
            subtitle: 'Scorched MoonRock landing basin & broken mining rigs.',
            durationSec: 180,
            bossSpawnSec: 180,
            extractionSec: 30,
            bgColor: '#131722',
            gridColor: '#1f2738',
            accentColor: '#38bdf8',
            bossId: 'boss_dreadnought',
            bossName: 'Scrap Dreadnought',
            rewardMult: 1.0,
            hazardLabel: 'Low-G Meteor Scars'
        },
        {
            id: 'ley_caverns',
            index: 1,
            name: 'Shattered Ley Caverns',
            subtitle: 'Bioluminescent crystal tunnels teeming with stalkers & golems.',
            durationSec: 210,
            bossSpawnSec: 210,
            extractionSec: 30,
            bgColor: '#101d24',
            gridColor: '#19313d',
            accentColor: '#4ade80',
            bossId: 'boss_matriarch',
            bossName: 'Gloom Matriarch',
            rewardMult: 1.35,
            hazardLabel: 'Spore Vents', hazard: 'spore', formation: 'pincer'
        },
        {
            id: 'ash_citadel',
            index: 2,
            name: "Lucifer's Ash Citadel",
            subtitle: 'Molten obsidian fortress guarding the MoonRock Core.',
            durationSec: 240,
            bossSpawnSec: 240,
            extractionSec: 30,
            bgColor: '#1e1217',
            gridColor: '#331c24',
            accentColor: '#f43f5e',
            bossId: 'boss_malakor',
            bossName: 'Arch-Warden Malakor',
            rewardMult: 1.75,
            hazardLabel: 'Hellfire Ash', hazard: 'magma', formation: 'ring'
        },
        { id: 'iron_wastes', index: 3, name: 'Ironwake Wastes', subtitle: 'Wrecked crawlers and salvage crews patrol the rust dunes.',
            durationSec: 255, extractionSec: 32, bgColor: '#251b16', gridColor: '#654639', accentColor: '#fbbf24',
            bossId: 'boss_thane', bossName: 'Ironwake High Thane', rewardMult: 2.1, hazardLabel: 'Slag Pits', hazard: 'magma',
            formation: 'pincer', nativeEnemies: ['scavenger', 'iron_beetle'] },
        { id: 'grotto_deep', index: 4, name: 'Prismstone Grotto', subtitle: 'Crystal fauna attack in rings across a flooded excavation.',
            durationSec: 275, extractionSec: 34, bgColor: '#13242d', gridColor: '#315463', accentColor: '#67e8f9',
            bossId: 'boss_weaver', bossName: 'Prismstone Weaver', rewardMult: 2.45, hazardLabel: 'Spore Pools', hazard: 'spore',
            formation: 'ring', nativeEnemies: ['iron_beetle', 'crystal_moth'] },
        { id: 'void_crucible', index: 5, name: 'The Void Crucible', subtitle: 'An astral foundry where shades and drakes guard the last gate.',
            durationSec: 300, extractionSec: 36, bgColor: '#21182e', gridColor: '#514071', accentColor: '#d8b4fe',
            bossId: 'boss_titan', bossName: 'Crucible Necro Titan', rewardMult: 3, hazardLabel: 'Void Fissures', hazard: 'void',
            formation: 'ring', nativeEnemies: ['void_shade', 'ember_drake'] }
    ];

    var ENEMY_TYPES = [
        { id: 'swarmer', name: 'Ash Swarmer', hp: 24, speed: 92, damage: 7, radius: 13, color: '#ef4444', xp: 4, unlockSec: 0 },
        { id: 'charger', name: 'Razor Hound', hp: 36, speed: 128, damage: 10, radius: 14, color: '#fb923c', xp: 6, unlockSec: 20 },
        { id: 'spitter', name: 'Acid Spitter', hp: 42, speed: 74, damage: 11, radius: 15, color: '#84cc16', xp: 8, unlockSec: 35, ranged: true },
        { id: 'shieldbearer', name: 'Bastion Drone', hp: 96, speed: 62, damage: 14, radius: 18, color: '#60a5fa', xp: 14, unlockSec: 50, armored: 3 },
        { id: 'exploder', name: 'Volatile Pustule', hp: 38, speed: 104, damage: 22, radius: 15, color: '#facc15', xp: 9, unlockSec: 65, explodes: true },
        { id: 'stalker', name: 'Void Stalker', hp: 64, speed: 138, damage: 15, radius: 15, color: '#a855f7', xp: 13, unlockSec: 80 },
        { id: 'golem', name: 'Basalt Golem', hp: 165, speed: 52, damage: 20, radius: 22, color: '#94a3b8', xp: 22, unlockSec: 100, armored: 4 },
        { id: 'brute_miniboss', name: 'Ravager Juggernaut', hp: 460, speed: 78, damage: 24, radius: 26, color: '#dc2626', xp: 60, elite: true, chestDrop: true },
        { id: 'boss_dreadnought', name: 'Scrap Dreadnought', hp: 1800, speed: 72, damage: 30, radius: 34, color: '#f97316', xp: 200, isBoss: true, ranged: true, pattern: 'pincer' },
        { id: 'boss_matriarch', name: 'Gloom Matriarch', hp: 2600, speed: 84, damage: 34, radius: 36, color: '#c084fc', xp: 260, isBoss: true, ranged: true, pattern: 'ring' },
        { id: 'boss_malakor', name: 'Arch-Warden Malakor', hp: 3600, speed: 90, damage: 40, radius: 38, color: '#f43f5e', xp: 350, isBoss: true, ranged: true, pattern: 'crucible' },
        { id: 'scavenger', name: 'Scrap Scavenger', hp: 80, speed: 81, damage: 12, radius: 16, color: '#fbbf24', xp: 12, ranged: true, unlockSec: 8, stageMin: 3 },
        { id: 'iron_beetle', name: 'Iron Beetle', hp: 155, speed: 60, damage: 16, radius: 20, color: '#fcd34d', xp: 17, armored: 5, unlockSec: 30, stageMin: 3 },
        { id: 'crystal_moth', name: 'Crystal Moth', hp: 68, speed: 136, damage: 13, radius: 17, color: '#67e8f9', xp: 13, ranged: true, unlockSec: 8, stageMin: 4 },
        { id: 'void_shade', name: 'Void Shade', hp: 119, speed: 144, damage: 18, radius: 17, color: '#c084fc', xp: 18, unlockSec: 8, stageMin: 5 },
        { id: 'ember_drake', name: 'Ember Drake', hp: 135, speed: 107, damage: 23, radius: 19, color: '#fb923c', xp: 21, explodes: true, unlockSec: 35, stageMin: 5 },
        { id: 'boss_thane', name: 'Ironwake High Thane', hp: 3700, speed: 81, damage: 35, radius: 38, color: '#fbbf24', xp: 360, isBoss: true, armored: 5, pattern: 'pincer' },
        { id: 'boss_weaver', name: 'Prismstone Weaver', hp: 4100, speed: 86, damage: 38, radius: 40, color: '#67e8f9', xp: 410, isBoss: true, ranged: true, pattern: 'ring' },
        { id: 'boss_titan', name: 'Crucible Necro Titan', hp: 4900, speed: 83, damage: 42, radius: 44, color: '#d8b4fe', xp: 470, isBoss: true, ranged: true, pattern: 'crucible' }
    ];

    var ARMORY_UPGRADES = [
        { id: 'might', name: 'FarStar Kinetic Rifling', stat: 'might', perLevel: 0.08, maxLevel: 5, baseCost: 35, costStep: 30, desc: '+8% Base Damage per rank' },
        { id: 'maxHp', name: 'Exo-Plating Reinforcement', stat: 'maxHp', perLevel: 20, maxLevel: 5, baseCost: 30, costStep: 25, desc: '+20 Squad Max HP per rank' },
        { id: 'armor', name: 'Obsidian Buckler Weave', stat: 'armor', perLevel: 1, maxLevel: 5, baseCost: 40, costStep: 35, desc: '+1 Flat Armor per rank' },
        { id: 'moveSpeed', name: 'MoonBoot Servos', stat: 'moveSpeed', perLevel: 0.06, maxLevel: 5, baseCost: 30, costStep: 25, desc: '+6% Move Speed per rank' },
        { id: 'magnet', name: 'Leyline Harvester', stat: 'magnet', perLevel: 0.15, maxLevel: 5, baseCost: 25, costStep: 22, desc: '+15% Pickup Magnet Radius per rank' },
        { id: 'miningSpeed', name: 'Dwarven Laser Pick', stat: 'miningSpeed', perLevel: 0.2, maxLevel: 5, baseCost: 30, costStep: 25, desc: '+20% Ore Mining Speed per rank' },
        { id: 'cooldown', name: 'Capacitor Cooling', stat: 'cooldown', perLevel: 0.05, maxLevel: 5, baseCost: 45, costStep: 40, desc: '-5% Weapon Cooldown per rank' },
        { id: 'xpGain', name: 'Scholarly Tome Index', stat: 'xpGain', perLevel: 0.1, maxLevel: 5, baseCost: 30, costStep: 28, desc: '+10% XP Gain per rank' },
        { id: 'revival', name: 'LuckyStar Nanite Revive', stat: 'revival', perLevel: 1, maxLevel: 2, baseCost: 120, costStep: 140, desc: '+1 Emergency Squad Revival per run' },
        { id: 'greed', name: 'Prospector Contract', stat: 'greed', perLevel: 0.15, maxLevel: 5, baseCost: 35, costStep: 30, desc: '+15% Gold & Moonstone Yield per rank' }
    ];

    var ORE_TYPES = [
        { id: 'gold', name: 'Nitra-Gold Vein', color: '#facc15', glow: '#fef08a', radius: 22, duration: 1.5, gold: 18, moonstone: 0, xp: 15 },
        { id: 'moonstone', name: 'MoonRock Crystal', color: '#38bdf8', glow: '#bae6fd', radius: 24, duration: 2.0, gold: 8, moonstone: 4, xp: 24 },
        { id: 'sparkite', name: 'Sparkite Surge Vein', color: '#f97316', glow: '#fed7aa', radius: 22, duration: 1.8, gold: 10, moonstone: 2, xp: 20, frenzySec: 8 }
    ];

    function mergeById(baseList, extraList) {
        if (!extraList || !extraList.length) return baseList;
        var seen = Object.create(null);
        for (var i = 0; i < baseList.length; i++) seen[baseList[i].id] = true;
        for (var j = 0; j < extraList.length; j++) {
            if (!extraList[j] || !extraList[j].id || seen[extraList[j].id]) continue;
            baseList.push(extraList[j]);
            seen[extraList[j].id] = true;
        }
        return baseList;
    }

    var EXPANSION = root.MoonRockSurvivorsExpansion || null;
    try {
        if (!EXPANSION && typeof require === 'function') {
            EXPANSION = require('./expansion.js');
        }
    } catch (_) { EXPANSION = EXPANSION || null; }

    if (EXPANSION) {
        mergeById(HEROES, EXPANSION.HEROES);
        mergeById(WEAPONS, EXPANSION.WEAPONS);
        mergeById(PASSIVES, EXPANSION.PASSIVES);
        mergeById(EVOLUTIONS, EXPANSION.EVOLUTIONS);
        mergeById(STAGES, EXPANSION.STAGES);
        mergeById(ENEMY_TYPES, EXPANSION.ENEMY_TYPES);
        mergeById(ARMORY_UPGRADES, EXPANSION.ARMORY_UPGRADES);
        mergeById(ORE_TYPES, EXPANSION.ORE_TYPES);
    }

    var DATA = {
        HEROES: HEROES,
        WEAPONS: WEAPONS,
        PASSIVES: PASSIVES,
        EVOLUTIONS: EVOLUTIONS,
        STAGES: STAGES,
        ENEMY_TYPES: ENEMY_TYPES,
        ARMORY_UPGRADES: ARMORY_UPGRADES,
        ORE_TYPES: ORE_TYPES,
        ACHIEVEMENTS: (EXPANSION && EXPANSION.ACHIEVEMENTS) || [],
        CHALLENGES: (EXPANSION && EXPANSION.CHALLENGES) || [],
        ELITE_AFFIXES: (EXPANSION && EXPANSION.ELITE_AFFIXES) || [],
        TIPS: (EXPANSION && EXPANSION.TIPS) || [],
        ANNOUNCER: (EXPANSION && EXPANSION.ANNOUNCER) || [],
        FEATURES: (EXPANSION && EXPANSION.FEATURES) || [],
        IMPROVEMENT_COUNT: 1000,
        getHero: function (id) { return HEROES.find(function (h) { return h.id === id; }) || HEROES[0]; },
        getWeapon: function (id) { return WEAPONS.find(function (w) { return w.id === id; }) || null; },
        getPassive: function (id) { return PASSIVES.find(function (p) { return p.id === id; }) || null; },
        getEvolution: function (id) { return EVOLUTIONS.find(function (e) { return e.id === id; }) || null; },
        getStage: function (id) { return STAGES.find(function (s) { return s.id === id; }) || STAGES[0]; },
        getEnemyType: function (id) { return ENEMY_TYPES.find(function (e) { return e.id === id; }) || ENEMY_TYPES[0]; },
        getArmoryUpgrade: function (id) { return ARMORY_UPGRADES.find(function (u) { return u.id === id; }) || null; },
        getChallenge: function (id) {
            return (DATA.CHALLENGES || []).find(function (c) { return c.id === id; }) || null;
        },
        getFeature: function (id) {
            return (DATA.FEATURES || []).find(function (f) { return f.id === id; }) || null;
        },
        resolveEvidence: function (evidence) {
            if (!evidence || typeof evidence !== 'string') return false;
            var parts = evidence.split(':');
            var bucket = parts[0];
            var key = parts.slice(1).join(':');
            var map = {
                HEROES: HEROES,
                WEAPONS: WEAPONS,
                PASSIVES: PASSIVES,
                EVOLUTIONS: EVOLUTIONS,
                STAGES: STAGES,
                ENEMY_TYPES: ENEMY_TYPES,
                ARMORY_UPGRADES: ARMORY_UPGRADES,
                ORE_TYPES: ORE_TYPES,
                ACHIEVEMENTS: DATA.ACHIEVEMENTS,
                CHALLENGES: DATA.CHALLENGES,
                ELITE_AFFIXES: DATA.ELITE_AFFIXES,
                TIPS: DATA.TIPS,
                ANNOUNCER: DATA.ANNOUNCER,
                FEATURES: DATA.FEATURES
            };
            var list = map[bucket];
            if (!list) return false;
            return list.some(function (row) { return row && row.id === key; });
        }
    };

    root.MoonRockSurvivorsData = DATA;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = DATA;
    }
})(typeof globalThis !== 'undefined' ? globalThis : window);
