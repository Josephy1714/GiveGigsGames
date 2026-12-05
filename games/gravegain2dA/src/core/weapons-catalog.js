(function (root) {
    'use strict';

    var WEAPONS = {
        bolter: {
            id: 'bolter',
            name: 'Bolt Carbine',
            shortName: 'BOLTER',
            icon: '🔫',
            archetype: 'kinetic',
            fireMode: 'auto',
            damageType: 'kinetic',
            baseDamage: 22,
            armorPen: 0.25,
            suppressionPower: 12,
            fireRate: 0.14,
            pellets: 1,
            spreadRad: 0.025,
            bloomPerShot: 0.012,
            maxBloom: 0.12,
            projectileSpeed: 40,
            projectileLife: 1.35,
            gravity: 0,
            magSize: 24,
            reloadTime: 1.25,
            sweetSpotStart: 0.44,
            sweetSpotEnd: 0.68,
            recoilPunch: 0.14,
            screenShake: 0.8,
            knockback: 1.1,
            color: 0xfef08a,
            cssColor: '#fef08a',
            pool: 'kinetic',
            tracerScale: { x: 1.0, y: 1.0, z: 1.35 },
            sfx: 'shoot_bolter'
        },
        scattergun: {
            id: 'scattergun',
            name: 'Crypt Scattergun',
            shortName: 'SCATTER',
            icon: '💥',
            archetype: 'shotgun',
            fireMode: 'auto',
            damageType: 'kinetic',
            baseDamage: 14,
            armorPen: 0.15,
            suppressionPower: 18,
            fireRate: 0.52,
            pellets: 6,
            spreadRad: 0.34,
            bloomPerShot: 0.035,
            maxBloom: 0.14,
            projectileSpeed: 34,
            projectileLife: 0.52,
            gravity: 0,
            magSize: 6,
            reloadTime: 1.45,
            sweetSpotStart: 0.42,
            sweetSpotEnd: 0.66,
            recoilPunch: 0.38,
            screenShake: 2.8,
            knockback: 3.0,
            color: 0xfb923c,
            cssColor: '#fb923c',
            pool: 'kinetic',
            tracerScale: { x: 1.15, y: 1.15, z: 0.9 },
            sfx: 'shoot_scatter'
        },
        railgun: {
            id: 'railgun',
            name: 'Ricochet Rail-Spike',
            shortName: 'RAIL',
            icon: '⚡',
            archetype: 'rail',
            fireMode: 'auto',
            damageType: 'kinetic',
            baseDamage: 48,
            armorPen: 0.65,
            suppressionPower: 28,
            fireRate: 0.56,
            pellets: 1,
            spreadRad: 0.0,
            bloomPerShot: 0.0,
            maxBloom: 0.02,
            projectileSpeed: 62,
            projectileLife: 1.1,
            gravity: 0,
            pierce: 3,
            bounces: 2,
            beamTrail: true,
            magSize: 6,
            reloadTime: 1.6,
            sweetSpotStart: 0.48,
            sweetSpotEnd: 0.72,
            recoilPunch: 0.34,
            screenShake: 2.4,
            knockback: 2.2,
            color: 0x38bdf8,
            cssColor: '#38bdf8',
            pool: 'energy',
            tracerScale: { x: 1.1, y: 1.1, z: 2.2 },
            sfx: 'shoot_rail'
        },
        arc_coil: {
            id: 'arc_coil',
            name: 'Arc Lightning Coil',
            shortName: 'ARC',
            icon: '🌩️',
            archetype: 'arc',
            fireMode: 'auto',
            damageType: 'warp',
            baseDamage: 26,
            armorPen: 0.4,
            suppressionPower: 14,
            fireRate: 0.24,
            pellets: 1,
            spreadRad: 0.03,
            bloomPerShot: 0.01,
            maxBloom: 0.08,
            projectileSpeed: 36,
            projectileLife: 1.15,
            gravity: 0,
            chainCount: 2,
            chainRange: 6.5,
            chainFalloff: 0.72,
            magSize: 16,
            reloadTime: 1.35,
            sweetSpotStart: 0.45,
            sweetSpotEnd: 0.69,
            recoilPunch: 0.16,
            screenShake: 1.2,
            knockback: 0.9,
            color: 0xc084fc,
            cssColor: '#c084fc',
            pool: 'energy',
            tracerScale: { x: 1.25, y: 1.25, z: 1.4 },
            sfx: 'shoot_arc'
        },
        sawblade: {
            id: 'sawblade',
            name: 'Void Sawblade',
            shortName: 'SAW',
            icon: '⚙️',
            archetype: 'disc',
            fireMode: 'auto',
            damageType: 'kinetic',
            baseDamage: 32,
            armorPen: 0.45,
            suppressionPower: 16,
            fireRate: 0.38,
            pellets: 1,
            spreadRad: 0.015,
            bloomPerShot: 0.008,
            maxBloom: 0.06,
            projectileSpeed: 24,
            projectileLife: 2.2,
            gravity: 0,
            bounces: 3,
            pierce: 2,
            isDisc: true,
            magSize: 8,
            reloadTime: 1.4,
            sweetSpotStart: 0.44,
            sweetSpotEnd: 0.68,
            recoilPunch: 0.22,
            screenShake: 1.4,
            knockback: 1.6,
            color: 0xf43f5e,
            cssColor: '#f43f5e',
            pool: 'disc',
            tracerScale: { x: 1.2, y: 1.2, z: 1.2 },
            sfx: 'shoot_saw'
        },
        needler: {
            id: 'needler',
            name: 'Plague Needler',
            shortName: 'NEEDLER',
            icon: '🧪',
            archetype: 'toxic',
            fireMode: 'auto',
            damageType: 'poison',
            baseDamage: 12,
            armorPen: 0.2,
            suppressionPower: 8,
            fireRate: 0.14,
            pellets: 2,
            spreadRad: 0.08,
            bloomPerShot: 0.012,
            maxBloom: 0.11,
            projectileSpeed: 38,
            projectileLife: 1.05,
            gravity: 0,
            blightStacks: 1,
            magSize: 30,
            reloadTime: 1.25,
            sweetSpotStart: 0.43,
            sweetSpotEnd: 0.67,
            recoilPunch: 0.1,
            screenShake: 0.6,
            knockback: 0.5,
            color: 0x4ade80,
            cssColor: '#4ade80',
            pool: 'energy',
            tracerScale: { x: 0.8, y: 0.8, z: 1.25 },
            sfx: 'shoot_needle'
        },
        flak: {
            id: 'flak',
            name: 'Hellfire Flak',
            shortName: 'FLAK',
            icon: '💣',
            archetype: 'explosive',
            fireMode: 'auto',
            damageType: 'explosive',
            baseDamage: 36,
            armorPen: 0.5,
            suppressionPower: 30,
            fireRate: 0.44,
            pellets: 1,
            spreadRad: 0.03,
            bloomPerShot: 0.02,
            maxBloom: 0.1,
            projectileSpeed: 22,
            projectileLife: 1.35,
            gravity: 6,
            launchVy: 2.2,
            explosive: true,
            explosionRadius: 2.8,
            magSize: 8,
            reloadTime: 1.55,
            sweetSpotStart: 0.46,
            sweetSpotEnd: 0.70,
            recoilPunch: 0.36,
            screenShake: 2.6,
            knockback: 2.8,
            color: 0xf97316,
            cssColor: '#f97316',
            pool: 'kinetic',
            tracerScale: { x: 1.9, y: 1.9, z: 0.9 },
            sfx: 'shoot_flak'
        },
        beam_prism: {
            id: 'beam_prism',
            name: 'Soul-Beam Prism',
            shortName: 'PRISM',
            icon: '🔮',
            archetype: 'homing',
            fireMode: 'auto',
            damageType: 'warp',
            baseDamage: 17,
            armorPen: 0.35,
            suppressionPower: 10,
            fireRate: 0.2,
            pellets: 2,
            spreadRad: 0.28,
            bloomPerShot: 0.01,
            maxBloom: 0.08,
            projectileSpeed: 28,
            projectileLife: 1.5,
            gravity: 0,
            homingTurnRate: 4.2,
            magSize: 20,
            reloadTime: 1.3,
            sweetSpotStart: 0.45,
            sweetSpotEnd: 0.68,
            recoilPunch: 0.14,
            screenShake: 0.9,
            knockback: 0.8,
            color: 0xa855f7,
            cssColor: '#a855f7',
            pool: 'energy',
            tracerScale: { x: 1.1, y: 1.1, z: 1.2 },
            sfx: 'shoot_arc'
        },
        tri_burst: {
            id: 'tri_burst',
            name: 'Sanctified Tri-Burst',
            shortName: 'BURST',
            icon: '✨',
            archetype: 'precision',
            fireMode: 'auto',
            damageType: 'kinetic',
            baseDamage: 16,
            armorPen: 0.35,
            suppressionPower: 14,
            fireRate: 0.34,
            pellets: 3,
            spreadRad: 0.06,
            bloomPerShot: 0.01,
            maxBloom: 0.09,
            projectileSpeed: 44,
            projectileLife: 1.25,
            gravity: 0,
            critChance: 0.3,
            siphonOnKill: 4,
            magSize: 18,
            reloadTime: 1.25,
            sweetSpotStart: 0.44,
            sweetSpotEnd: 0.68,
            recoilPunch: 0.18,
            screenShake: 1.2,
            knockback: 1.0,
            color: 0xfacc15,
            cssColor: '#facc15',
            pool: 'kinetic',
            tracerScale: { x: 0.95, y: 0.95, z: 1.55 },
            sfx: 'shoot_bolter'
        }
    };

    var CLASS_LOADOUTS = {
        warrior: ['bolter', 'scattergun', 'railgun'],
        tank: ['scattergun', 'sawblade', 'flak'],
        support: ['needler', 'tri_burst', 'railgun'],
        mage: ['arc_coil', 'sawblade', 'beam_prism'],
        ranger: ['railgun', 'tri_burst', 'bolter'],
        rogue: ['needler', 'scattergun', 'sawblade']
    };

    function cloneWeapon(w) {
        return Object.assign({}, w, {
            tracerScale: w.tracerScale ? Object.assign({}, w.tracerScale) : { x: 1, y: 1, z: 1 }
        });
    }

    function getWeapon(id) {
        var key = id && WEAPONS[id] ? id : 'bolter';
        return cloneWeapon(WEAPONS[key]);
    }

    function listWeapons() {
        return Object.keys(WEAPONS).map(function (k) {
            return cloneWeapon(WEAPONS[k]);
        });
    }

    function getClassLoadout(classType) {
        var key = classType && CLASS_LOADOUTS[classType] ? classType : 'warrior';
        return CLASS_LOADOUTS[key].slice();
    }

    var ROGUELITE_WEAPONS = [
        { id: 'relic-bolt', name: 'Relic Bolt', icon: '🔫', rarity: 'Common', minFloor: 1, damage: 22, interval: 0.22, speed: 34, life: 1.6, color: 0xfef08a, description: 'A dependable pilgrim’s sidearm.' },
        { id: 'choir-smg', name: 'Choir SMG', icon: '🎼', rarity: 'Common', minFloor: 1, damage: 11, interval: 0.105, speed: 30, life: 1.25, color: 0x67e8f9, description: 'A quick burst of close-range fire.' },
        { id: 'chapel-scatterer', name: 'Chapel Scatterer', icon: '💥', rarity: 'Common', minFloor: 1, damage: 9, interval: 0.62, speed: 27, life: 0.8, pellets: 5, spread: 0.24, color: 0xfda4af, description: 'Five-pellet spread for point-blank crowds.' },
        { id: 'bone-repeater', name: 'Bone Repeater', icon: '🦴', rarity: 'Common', minFloor: 1, damage: 16, interval: 0.3, speed: 32, life: 1.25, armorPen: 0.45, color: 0xe2e8f0, description: 'A steady burst that pierces 45% of armor.' },
        { id: 'moonneedle', name: 'Moonneedle', icon: '🌙', rarity: 'Common', minFloor: 1, damage: 17, interval: 0.36, speed: 42, life: 1.8, pierce: 2, color: 0xc4b5fd, description: 'A thin shot that passes through two foes.' },
        { id: 'sunspike', name: 'Sunspike Carbine', icon: '☀️', rarity: 'Uncommon', minFloor: 2, damage: 31, interval: 0.42, speed: 48, life: 1.9, color: 0xfbbf24, description: 'Long range, hard hitting, and precise.' },
        { id: 'frostbite', name: 'Frostbite', icon: '❄️', rarity: 'Uncommon', minFloor: 2, damage: 20, interval: 0.28, speed: 30, life: 1.4, color: 0x7dd3fc, slow: 0.65, description: 'Chilling rounds briefly slow their target.' },
        { id: 'hexsprayer', name: 'Hexsprayer', icon: '🟣', rarity: 'Uncommon', minFloor: 2, damage: 8, interval: 0.12, speed: 25, life: 1.1, pellets: 2, spread: 0.12, color: 0xc084fc, description: 'Twin bolts saturate a narrow lane.' },
        { id: 'stormcall', name: 'Stormcall', icon: '⚡', rarity: 'Uncommon', minFloor: 2, damage: 18, interval: 0.25, speed: 38, life: 1.5, pierce: 1, color: 0x38bdf8, description: 'Lightning arcs through the first target.' },
        { id: 'warden-maul', name: 'Warden Maul', icon: '🔨', rarity: 'Uncommon', minFloor: 2, damage: 48, interval: 0.82, speed: 21, life: 1.3, knockback: 1.8, color: 0xfb923c, description: 'A slow slug with a brutal impact.' },
        { id: 'ashen-flare', name: 'Ashen Flare', icon: '🔥', rarity: 'Rare', minFloor: 4, damage: 43, interval: 0.68, speed: 19, life: 1.5, explosive: true, radius: 3.2, color: 0xf97316, description: 'Explodes on impact and scorches a small area.' },
        { id: 'bloomcaster', name: 'Bloomcaster', icon: '🌺', rarity: 'Rare', minFloor: 4, damage: 24, interval: 0.34, speed: 29, life: 1.5, pellets: 3, spread: 0.09, color: 0xf472b6, description: 'A fan of three living thorns.' },
        { id: 'bloodsinger', name: 'Bloodsinger', icon: '🩸', rarity: 'Rare', minFloor: 4, damage: 21, interval: 0.22, speed: 36, life: 1.6, pierce: 1, color: 0xfb7185, healOnHit: 2, description: 'Piercing shots return a little stolen vitality.' },
        { id: 'cinderbloom', name: 'Cinderbloom', icon: '🌋', rarity: 'Rare', minFloor: 4, damage: 15, interval: 0.54, speed: 24, life: 1.3, pellets: 6, spread: 0.28, color: 0xf97316, description: 'A wide blast of ember shards.' },
        { id: 'oathbreaker', name: 'Oathbreaker', icon: '🗡️', rarity: 'Rare', minFloor: 4, damage: 36, interval: 0.38, speed: 39, life: 1.7, pierce: 1, bossBonus: 1.25, color: 0xa3e635, description: 'Deals extra damage to elites and bosses.' },
        { id: 'tomb-bell', name: 'Tomb Bell', icon: '🔔', rarity: 'Epic', minFloor: 7, damage: 54, interval: 0.78, speed: 18, life: 1.4, explosive: true, radius: 4.2, color: 0xfacc15, description: 'A resonant shell that bursts in a wide ring.' },
        { id: 'starfall', name: 'Starfall', icon: '☄️', rarity: 'Epic', minFloor: 7, damage: 28, interval: 0.32, speed: 44, life: 1.8, pellets: 3, spread: 0.08, pierce: 1, color: 0x22d3ee, description: 'Three fast shards, each able to pierce a foe.' },
        { id: 'last-rites', name: 'Last Rites', icon: '🕯️', rarity: 'Epic', minFloor: 7, damage: 32, interval: 0.25, speed: 34, life: 1.6, color: 0xf5d0fe, executeBonus: 1.8, description: 'Hits harder against enemies near death.' },
        { id: 'titan-debt', name: 'Titan’s Debt', icon: '🪨', rarity: 'Epic', minFloor: 7, damage: 78, interval: 1.0, speed: 17, life: 1.3, knockback: 3.2, color: 0x94a3b8, description: 'A devastating slug that hurls enemies away.' },
        { id: 'black-sun', name: 'Black Sun', icon: '🌑', rarity: 'Legendary', minFloor: 10, damage: 62, interval: 0.55, speed: 24, life: 1.8, explosive: true, radius: 4.8, color: 0xe879f9, bossBonus: 1.4, description: 'A void round that tears through crowds and bosses.' }
    ];

    function getRogueliteWeapon(id) {
        var weapon = ROGUELITE_WEAPONS.find(function (item) { return item.id === id; }) || ROGUELITE_WEAPONS[0];
        return Object.assign({}, weapon);
    }

    function listRogueliteWeapons() {
        return ROGUELITE_WEAPONS.map(function (weapon) { return Object.assign({}, weapon); });
    }

    function getRogueliteDrop(rng, floorIndex, ownedIds) {
        var floor = Math.max(1, Number(floorIndex) || 1);
        var owned = Array.isArray(ownedIds) ? ownedIds : [];
        var candidates = ROGUELITE_WEAPONS.filter(function (weapon) { return weapon.minFloor <= floor && owned.indexOf(weapon.id) < 0; });
        if (!candidates.length) candidates = ROGUELITE_WEAPONS.filter(function (weapon) { return weapon.minFloor <= floor; });
        if (!candidates.length) return getRogueliteWeapon('relic-bolt');
        var idx = rng && typeof rng.int === 'function' ? rng.int(0, candidates.length - 1) : Math.floor(Math.random() * candidates.length);
        return Object.assign({}, candidates[idx]);
    }

    var rogueliteApi = {
        version: 1,
        getWeapon: getRogueliteWeapon,
        listWeapons: listRogueliteWeapons,
        getDrop: getRogueliteDrop
    };

    var api = {
        WEAPONS: WEAPONS,
        CLASS_LOADOUTS: CLASS_LOADOUTS,
        getWeapon: getWeapon,
        listWeapons: listWeapons,
        getClassLoadout: getClassLoadout,
        roguelite: rogueliteApi
    };

    root.GraveGainWeapons = api;
    var ns = root.GraveGainStubs = root.GraveGainStubs || {};
    ns.weaponsCatalog = rogueliteApi;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : window);
