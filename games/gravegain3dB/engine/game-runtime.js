(function() {
    'use strict';

    // =========================================================================
    // 1. DATA STRUCTURES, CONFIGURATIONS & ENUMS
    // =========================================================================
    const GameData = window.GraveGainGameData || {};
    const Race = GameData.Race;
    const ClassType = GameData.ClassType;
    const DifficultyData = GameData.DifficultyData;
    const RaceData = GameData.RaceData;
    const ClassData = GameData.ClassData;
    const QuartersUpgrades = GameData.QuartersUpgrades;
    const BotanySeeds = GameData.BotanySeeds;
    const ArmoryUpgrades = GameData.ArmoryUpgrades;
    const RoguelikePerks = GameData.RoguelikePerks;
    const FPS_STARTING_WEAPON_IDS = ['sidearm'];
    const WEAPON_SLOT_LIMIT = 4;
    const FPS_WEAPONS = [
        { id: 'smg', name: 'WICK SMG', magazine: 36, reserve: 144, damage: 15, meleeDamage: 18, fireRate: 0.065, reload: 1.28, range: 490, falloffStart: 205, minDamageScale: 0.36, adsFov: 65, spreadScale: 1.15, pellets: 1, automatic: true, recoilPattern: [[-0.003, 0.004], [0.003, 0.005], [0, 0.006]] },
        { id: 'launcher', name: 'CRYPT MORTAR', magazine: 3, reserve: 12, damage: 68, meleeDamage: 26, fireRate: 0.82, reload: 2.3, range: 640, falloffStart: 640, minDamageScale: 1, adsFov: 61, spreadScale: 0.9, pellets: 1, automatic: false, blastRadius: 88, recoilPattern: [[0, 0.042]] },
        { id: 'rifle', name: 'M4 CARBINE', magazine: 30, reserve: 120, damage: 24, meleeDamage: 22, fireRate: 0.105, reload: 1.65, range: 850, falloffStart: 500, minDamageScale: 0.68, adsFov: 58, spreadScale: 1, pellets: 1, automatic: true, secondaryMagazine: 2, secondaryReserve: 4, secondaryDamage: 78, secondaryRadius: 96, secondaryFireRate: 0.78, recoilPattern: [[0.0015, 0.005], [-0.002, 0.006], [0.0025, 0.0065], [-0.003, 0.007], [0.0015, 0.008], [-0.001, 0.0085], [0.003, 0.009], [-0.002, 0.0095]], adsRecoilPattern: [[0.0005, 0.0028], [-0.0008, 0.0031], [0.001, 0.0035], [-0.0012, 0.0038], [0.0006, 0.0042], [-0.0005, 0.0045], [0.0012, 0.0048], [-0.0008, 0.005]] },
        { id: 'sidearm', name: 'SERVICE PISTOL', magazine: 12, reserve: 60, damage: 31, meleeDamage: 18, fireRate: 0.26, reload: 1.25, range: 650, falloffStart: 300, minDamageScale: 0.6, adsFov: 62, spreadScale: 0.8, pellets: 1, automatic: false, recoilPattern: [[0, 0.013], [0.002, 0.015], [-0.002, 0.014], [0.001, 0.016]], adsRecoilPattern: [[0, 0.008], [0.001, 0.009], [-0.001, 0.0085], [0.0005, 0.0095]] },
        { id: 'scattergun', name: 'BREACH SHOTGUN', magazine: 6, reserve: 36, damage: 9, meleeDamage: 27, fireRate: 0.72, reload: 1.9, shellReload: 0.48, continuousReload: true, range: 360, falloffStart: 120, minDamageScale: 0.28, adsFov: 64, spreadScale: 4.5, pellets: 7, automatic: false, recoilPattern: [[0, 0.028]], adsRecoilPattern: [[0, 0.019]] },
        { id: 'sniper', name: 'WRAITH BOLT SNIPER', magazine: 5, reserve: 25, damage: 84, meleeDamage: 24, fireRate: 0.82, boltCycle: 0.28, reload: 2.15, range: 1250, falloffStart: 720, minDamageScale: 0.58, adsFov: 26, spreadScale: 0.46, pellets: 1, automatic: false, recoilPattern: [[0.0008, 0.042]], adsRecoilPattern: [[0.0003, 0.019]] },
        { id: 'lmg', name: 'IRONCLAD LMG', magazine: 75, reserve: 225, damage: 20, meleeDamage: 25, fireRate: 0.092, reload: 2.6, range: 780, falloffStart: 420, minDamageScale: 0.58, adsFov: 60, spreadScale: 1.25, pellets: 1, automatic: true, recoilPattern: [[0.002, 0.006], [-0.0025, 0.0065], [0.0015, 0.007], [-0.0015, 0.0075]], adsRecoilPattern: [[0.0008, 0.0035], [-0.001, 0.0038]] },
        { id: 'dmr', name: 'SEPULCHER DMR', magazine: 14, reserve: 70, damage: 48, meleeDamage: 22, fireRate: 0.28, reload: 1.75, range: 1050, falloffStart: 620, minDamageScale: 0.65, adsFov: 42, spreadScale: 0.55, pellets: 1, automatic: false, recoilPattern: [[0.001, 0.02], [-0.001, 0.022]], adsRecoilPattern: [[0.0004, 0.011]] },
        { id: 'burst', name: 'TRIAD PULSE RIFLE', magazine: 27, reserve: 135, damage: 26, meleeDamage: 21, fireRate: 0.085, reload: 1.55, range: 820, falloffStart: 480, minDamageScale: 0.66, adsFov: 54, spreadScale: 0.72, pellets: 1, automatic: true, recoilPattern: [[0.001, 0.0045], [-0.001, 0.005], [0, 0.0055]], adsRecoilPattern: [[0.0004, 0.0024], [-0.0004, 0.0026]] },
        { id: 'revolver', name: 'GRAVEBREAKER REVOLVER', magazine: 6, reserve: 42, damage: 58, meleeDamage: 22, fireRate: 0.42, reload: 1.6, range: 720, falloffStart: 360, minDamageScale: 0.62, adsFov: 58, spreadScale: 0.65, pellets: 1, automatic: false, recoilPattern: [[0, 0.026], [0.002, 0.028]], adsRecoilPattern: [[0, 0.015]] },
        { id: 'devastator', name: 'DEVASTATOR', magazine: 6, reserve: 24, damage: 70, meleeDamage: 26, fireRate: 0.6, reload: 2.1, range: 720, falloffStart: 720, minDamageScale: 1, adsFov: 60, spreadScale: 0.85, pellets: 1, automatic: false, blastRadius: 82, recoilPattern: [[0, 0.036]] },
        { id: 'vortex', name: 'VORTEX', magazine: 6, reserve: 30, damage: 90, meleeDamage: 22, fireRate: 0.85, reload: 2.0, range: 1300, falloffStart: 800, minDamageScale: 0.75, adsFov: 32, spreadScale: 0.38, pellets: 1, automatic: false, recoilPattern: [[0, 0.032]], adsRecoilPattern: [[0, 0.014]] },
        { id: 'c_shotgun', name: 'SHOTGUN', magazine: 8, reserve: 40, damage: 10, meleeDamage: 26, fireRate: 0.48, reload: 1.7, range: 400, falloffStart: 140, minDamageScale: 0.32, adsFov: 64, spreadScale: 4.0, pellets: 5, automatic: false, recoilPattern: [[0, 0.024]], adsRecoilPattern: [[0, 0.016]] },
        { id: 'electro', name: 'ELECTRO', magazine: 24, reserve: 120, damage: 26, meleeDamage: 20, fireRate: 0.13, reload: 1.5, range: 680, falloffStart: 380, minDamageScale: 0.65, adsFov: 60, spreadScale: 0.9, pellets: 1, automatic: true, blastRadius: 42, recoilPattern: [[0.001, 0.006], [-0.001, 0.006]], adsRecoilPattern: [[0.0005, 0.003]] },
        { id: 'double_barrel', name: 'DOUBLE-BARREL SHOTGUN', magazine: 2, reserve: 40, damage: 13, meleeDamage: 28, fireRate: 0.24, reload: 1.45, range: 390, falloffStart: 135, minDamageScale: 0.34, adsFov: 62, spreadScale: 3.8, pellets: 8, automatic: false, trait: 'impact', recoilPattern: [[0, 0.036]], adsRecoilPattern: [[0, 0.024]] },
        { id: 'swift_bow', name: 'SWIFT BOW', magazine: 18, reserve: 90, damage: 28, meleeDamage: 18, fireRate: 0.21, reload: 0.95, range: 780, falloffStart: 420, minDamageScale: 0.72, adsFov: 56, spreadScale: 0.45, pellets: 1, automatic: false, recoilPattern: [[0, 0.009]], adsRecoilPattern: [[0, 0.004]] },
        { id: 'longbow', name: 'ELVEN LONGBOW', magazine: 10, reserve: 50, damage: 64, meleeDamage: 20, fireRate: 0.54, reload: 1.35, range: 1180, falloffStart: 700, minDamageScale: 0.78, adsFov: 36, spreadScale: 0.28, pellets: 1, automatic: false, recoilPattern: [[0, 0.022]], adsRecoilPattern: [[0, 0.01]] },
        { id: 'steam_cannon', name: 'STEAM HANDCANNON', magazine: 6, reserve: 42, damage: 56, meleeDamage: 25, fireRate: 0.44, reload: 1.55, range: 640, falloffStart: 320, minDamageScale: 0.62, adsFov: 60, spreadScale: 0.72, pellets: 1, automatic: false, trait: 'impact', recoilPattern: [[0, 0.028], [0.002, 0.03]], adsRecoilPattern: [[0, 0.017]] },
        { id: 'flamethrower', name: 'DWARVEN FLAMETHROWER', magazine: 60, reserve: 240, damage: 7, meleeDamage: 24, fireRate: 0.065, reload: 2.0, range: 230, falloffStart: 120, minDamageScale: 0.55, adsFov: 65, spreadScale: 3.2, pellets: 3, automatic: true, trait: 'burn', element: 'fire', recoilPattern: [[0.001, 0.003], [-0.001, 0.003]], adsRecoilPattern: [[0.0005, 0.002]] },
        { id: 'crossbow', name: 'ORCISH CROSSBOW', magazine: 8, reserve: 48, damage: 52, meleeDamage: 24, fireRate: 0.42, reload: 1.4, range: 820, falloffStart: 460, minDamageScale: 0.68, adsFov: 52, spreadScale: 0.48, pellets: 1, automatic: false, trait: 'impact', recoilPattern: [[0, 0.022]], adsRecoilPattern: [[0, 0.011]] },
        { id: 'throwing_rock', name: 'THROWING ROCKS', magazine: 6, reserve: 42, damage: 46, meleeDamage: 26, fireRate: 0.36, reload: 1.15, range: 460, falloffStart: 240, minDamageScale: 0.65, adsFov: 64, spreadScale: 0.95, pellets: 1, automatic: false, trait: 'impact', recoilPattern: [[0, 0.018]], adsRecoilPattern: [[0, 0.01]] },
        { id: 'throwing_cross', name: 'THROWING CROSSES', magazine: 8, reserve: 56, damage: 34, meleeDamage: 22, fireRate: 0.24, reload: 1.05, range: 580, falloffStart: 320, minDamageScale: 0.7, adsFov: 60, spreadScale: 0.58, pellets: 1, automatic: false, trait: 'ricochet', recoilPattern: [[0, 0.012]], adsRecoilPattern: [[0, 0.007]] },
        { id: 'throwing_spear', name: 'THROWING SPEARS', magazine: 5, reserve: 35, damage: 62, meleeDamage: 28, fireRate: 0.46, reload: 1.3, range: 760, falloffStart: 440, minDamageScale: 0.74, adsFov: 56, spreadScale: 0.4, pellets: 1, automatic: false, recoilPattern: [[0, 0.02]], adsRecoilPattern: [[0, 0.01]] }
    ];

    const ROLL_MAKERS = [
        { name: 'Ashforge', damage: 1.16, fireRate: 1.18, trait: 'impact', label: 'Heavy Knockback' },
        { name: 'Hollowcoil', damage: 0.83, fireRate: 0.93, trait: 'heat', label: 'Heat Drive · Shock', element: 'shock' },
        { name: 'Pale Meridian', damage: 0.96, fireRate: 1.06, trait: 'handling', label: 'Quickdraw' },
        { name: 'Gravetide', damage: 0.94, fireRate: 1.04, trait: 'ricochet', label: 'Bank Shot · Fire', element: 'fire' },
        { name: 'Cinder Abbey', damage: 0.93, fireRate: 1.05, trait: 'charged', label: 'Frost Opener' },
        { name: 'Mire Courier', damage: 1.02, fireRate: 0.96, trait: 'poison', label: 'Rot Chambers', element: 'rot' }
    ];
    const ROLL_BARRELS = ['Pinpoint', 'Tight', 'Standard', 'Sweep', 'Scatter'];
    const ROLL_FEEDS = ['Stub', 'Light', 'Field', 'Extended', 'Deep', 'Siege'];
    const ROLL_TRAIT_BUDGET = { impact: 1.04, heat: 1.06, handling: 1.04, ricochet: 1.06, charged: 1.06, poison: 1.05 };
    const ROLL_ELEMENT_BUDGET = { shock: 1.05, fire: 1.1, rot: 1.08 };
    const ROLL_RARITIES = [
        { id: 'common', name: 'Common', weight: 55, budget: 1, color: 0xcbd5e1 },
        { id: 'uncommon', name: 'Uncommon', weight: 27, budget: 1.04, color: 0x4ade80 },
        { id: 'rare', name: 'Rare', weight: 12, budget: 1.08, color: 0x38bdf8 },
        { id: 'epic', name: 'Epic', weight: 5, budget: 1.12, color: 0xc084fc },
        { id: 'legendary', name: 'Legendary', weight: 1, budget: 1.17, color: 0xfbbf24 }
    ];
    const ROLL_BEHAVIOR_BUDGET = { execution: 1.1, skyfall: 1.08, wardbreaker: 1.05, echo: 1.3, chain: 1.38 };
    const ROLL_BEHAVIORS = {
        execution: { label: 'Execution Protocol', description: '+25% damage to enemies below 35% health' },
        skyfall: { label: 'Skyfall Capacitor', description: '+18% damage while above your target' },
        wardbreaker: { label: 'Wardbreaker Coil', description: 'Drains magical wards twice as fast' },
        echo: { label: 'Echo Chamber', description: 'Repeats 30% of the hit after 0.18 seconds' },
        chain: { label: 'Chain Conduit', description: 'Arcs 38% damage to one nearby enemy after a hit' }
    };

    function rollRarity() {
        let roll = Math.random() * ROLL_RARITIES.reduce((sum, rarity) => sum + rarity.weight, 0);
        for (const rarity of ROLL_RARITIES) {
            roll -= rarity.weight;
            if (roll < 0) return rarity;
        }
        return ROLL_RARITIES[0];
    }
    const STARTER_CACHE_CHOICES = [
        { id: 'smg', role: 'Fast close-range pressure' },
        { id: 'sniper', role: 'Precision at long range' },
        { id: 'launcher', role: 'Splash damage against groups' }
    ];
    const BOSS_ARMORY_KEY = 'gravegain3dB:bossArmory:v1';
    const FAVORITE_WEAPONS_KEY = 'gravegain3dB:favoriteWeapons:v1';
    const FAVORITE_WEAPON_LIMIT = 8;
    const BARREL_REROLL_COST = 75;
    const BOSS_ARMORY = {
        goblin: { id: 'smg', name: 'Rabble Raiser', trait: 'handling', traitLabel: 'Quickdraw', damage: 16, reload: 1.03 },
        necromancer: { id: 'sniper', name: 'Last Rites', trait: 'charged', traitLabel: 'Frost Opener', damage: 92, magazine: 4 },
        thane: { id: 'launcher', name: 'Hallbreaker', trait: 'impact', traitLabel: 'Concussive Slam', blastRadius: 113, damage: 70 },
        berserker: { id: 'scattergun', name: 'Red Charge', trait: 'impact', traitLabel: 'Heavy Knockback', pellets: 8, damage: 10, spreadScale: 5.1 },
        drone: { id: 'rifle', name: 'Forked Signal', trait: 'triad', traitLabel: 'Three-Way Volley · Shock', element: 'shock', pellets: 3, damage: 10, fireRate: 0.14 },
        golem: { id: 'launcher', name: 'Vatbreaker', trait: 'poison', traitLabel: 'Corrosive Blast', damage: 55, blastRadius: 96 },
        clint: { id: 'sidearm', name: 'Patriarch’s Due', trait: 'ricochet', traitLabel: 'Bank Shot', damage: 39, magazine: 8 },
        goliath: { id: 'sniper', name: 'Marrow Spike', trait: 'impact', traitLabel: 'Heavy Knockback', damage: 105, fireRate: 1.05 },
        titan: { id: 'smg', name: 'Array Meltdown', trait: 'heat', traitLabel: 'Heat Drive', magazine: 45, damage: 14 },
        lucifer: { id: 'rifle', name: 'Hades’ Beacon', trait: 'burn', traitLabel: 'Ignites Targets', damage: 23, magazine: 24 }
    };

    function bossWeapon(key) {
        const signature = BOSS_ARMORY[key];
        if (!signature) return null;
        const base = FPS_WEAPONS.find(weapon => weapon.id === signature.id);
        return { ...base, ...signature, rollId: `boss:1:${key}` };
    }

    function unlockedBossWeapons() {
        try {
            const keys = JSON.parse(localStorage.getItem(BOSS_ARMORY_KEY));
            return Array.isArray(keys) ? keys.filter(key => Object.hasOwn(BOSS_ARMORY, key)) : [];
        } catch (_) {
            return [];
        }
    }

    function loadedWeapon(weapon) {
        return { ...weapon, ammo: weapon.magazine, reserveAmmo: weapon.reserve,
            secondaryAmmo: weapon.secondaryMagazine || 0, secondaryReserveAmmo: weapon.secondaryReserve || 0 };
    }

    function sustainedWeaponDps(weapon) {
        const shot = weapon.damage * (weapon.pellets || 1);
        const magazine = Math.max(1, weapon.magazine || 1);
        const reload = weapon.continuousReload
            ? (weapon.shellReload || weapon.reload) * magazine
            : weapon.reload;
        const cycle = (magazine - 1) * weapon.fireRate + Math.max(reload || 0, weapon.fireRate);
        return shot * magazine / Math.max(0.001, cycle);
    }

    function readFavoriteWeapons(saved) {
        try {
            const stored = saved ?? JSON.parse(localStorage.getItem(FAVORITE_WEAPONS_KEY));
            if (Array.isArray(stored)) return stored.filter(weapon => weapon && /^\d+:[a-z]+:\d+:\d+:\d+(?::(?:common|uncommon|rare|epic|legendary))?$/.test(weapon.rollId) &&
                FPS_WEAPONS.some(base => base.id === weapon.id) && typeof weapon.name === 'string' &&
                Number.isFinite(weapon.damage) && Number.isFinite(weapon.fireRate) && Number.isFinite(weapon.magazine))
                .slice(0, FAVORITE_WEAPON_LIMIT);
        } catch (_) {}
        return [];
    }

    function rollWeapon(definition, makerIndex = Math.floor(Math.random() * ROLL_MAKERS.length),
        barrel = Math.floor(Math.random() * ROLL_BARRELS.length), feed = Math.floor(Math.random() * ROLL_FEEDS.length), rarityId = null) {
        const maker = ROLL_MAKERS[makerIndex];
        const rarity = ROLL_RARITIES.find(item => item.id === rarityId) || (rarityId ? ROLL_RARITIES[0] : rollRarity());
        const behaviorPool = rarity.id === 'legendary'
            ? ['execution', 'skyfall', 'wardbreaker', 'echo', 'chain']
            : rarity.id === 'epic' ? ['execution', 'skyfall', 'echo', 'chain'] : [];
        const behaviorIndex = (makerIndex * 7 + barrel * 3 + feed + FPS_WEAPONS.indexOf(definition)) % Math.max(1, behaviorPool.length);
        const behavior = behaviorPool[behaviorIndex] || null;
        const magazine = Math.max(1, definition.magazine + feed - 2);
        const aimedProfile = definition.id === 'scattergun' && barrel < 2
            ? barrel === 0
                ? { label: 'Slug', pellets: 1, damageScale: 5.1, spreadScale: 0.38, cooldownScale: 1.16, falloffStart: 210 }
                : { label: 'Tight Choke', pellets: definition.pellets, damageScale: 0.92, spreadScale: 0.55, cooldownScale: 1.08, falloffStart: 160 }
            : null;
        const weapon = {
            ...definition,
            rollId: `9:${definition.id}:${makerIndex}:${barrel}:${feed}:${rarity.id}`,
            name: `${rarity.name} ${maker.name} ${ROLL_BARRELS[barrel]} ${definition.name} · ${ROLL_FEEDS[feed]}`,
            rarity: rarity.id,
            rarityName: rarity.name,
            rarityColor: rarity.color,
            trait: maker.trait,
            traitLabel: maker.label,
            behavior,
            behaviorLabel: behavior ? ROLL_BEHAVIORS[behavior].label : '',
            behaviorDescription: behavior ? ROLL_BEHAVIORS[behavior].description : '',
            element: maker.element,
            aimedProfile,
            parts: {
                barrel,
                feed,
                sight: definition.id === 'sniper' ? 'scope' : barrel < 2 ? 'prism' : 'open'
            },
            magazine,
            damage: definition.damage * maker.damage * (0.90 + barrel * 0.05),
            fireRate: definition.fireRate * maker.fireRate,
            spreadScale: definition.spreadScale * (0.64 + barrel * 0.18),
            adsFov: definition.adsFov - (definition.id !== 'sniper' && barrel < 2 ? 4 : 0),
            range: Math.round(definition.range * (1.16 - barrel * 0.08)),
            reload: definition.reload * (0.84 + feed * 0.08),
            shellReload: definition.shellReload && definition.shellReload * (0.84 + feed * 0.08)
        };
        // Keep every roll near its class baseline after magazine and reload
        // costs. Maker mechanics receive a small budget allowance, while
        // barrel/feed choices still create visible damage, range and handling
        // trades. This prevents one maker-part pair from winning on raw DPS.
        const targetDps = sustainedWeaponDps(definition) * (ROLL_TRAIT_BUDGET[maker.trait] || 1) *
            (ROLL_ELEMENT_BUDGET[maker.element] || 1) * rarity.budget;
        const rawBudget = sustainedWeaponDps(weapon) * (ROLL_BEHAVIOR_BUDGET[behavior] || 1) / Math.max(0.001, targetDps);
        const balancedBudget = Math.max(0.90, Math.min(1.10, rawBudget));
        weapon.damage *= balancedBudget / Math.max(0.001, rawBudget);
        weapon.rollBudget = Math.round(balancedBudget * 100) / 100;
        return weapon;
    }

    function weaponContractOptions() {
        const classNames = { smg: 'SMG', launcher: 'Mortar', rifle: 'Rifle', sidearm: 'Pistol', scattergun: 'Shotgun', sniper: 'Sniper', double_barrel: 'Double-Barrel', swift_bow: 'Swift Bow', longbow: 'Longbow', steam_cannon: 'Steam Cannon', flamethrower: 'Flamethrower', crossbow: 'Crossbow', throwing_rock: 'Throwing Rocks', throwing_cross: 'Throwing Crosses', throwing_spear: 'Throwing Spears' };
        return [
            ...ROLL_MAKERS.map((maker, makerIndex) => ({
                id: `maker:${makerIndex}`, label: maker.name, makerIndex
            })),
            ...FPS_WEAPONS.filter(w => classNames[w.id]).map(weapon => ({
                id: `class:${weapon.id}`, label: classNames[weapon.id] || weapon.name, weapon
            }))
        ];
    }

    function eliteWeaponSpecialty(enemy) {
        if (!enemy.elite || enemy.isBoss) return null;
        if (enemy.armorMax > 0 || enemy.variantKey === 'golem') return { maker: 'impact', classId: 'scattergun', label: 'Armor-break shotguns' };
        if (enemy.variantKey === 'titan') return { maker: 'heat', classId: 'rifle', label: 'Heat-drive rifles' };
        if (enemy.type === 'mage') return { maker: 'charged', classId: 'sniper', label: 'Frost-opener snipers' };
        if (enemy.variantKey === 'clint') return { maker: 'ricochet', classId: 'sidearm', label: 'Bank-shot pistols' };
        return { maker: 'handling', classId: 'smg', label: 'Quickdraw SMGs' };
    }

    // Pointer lock is optional (and commonly unavailable inside embedded game
    // players). Never let a rejected lock request break the rest of the game.
    function requestPointerLockSafely(element) {
        if (!element?.requestPointerLock || document.body.classList.contains('touch-enabled')) return;
        try {
            const request = element.requestPointerLock();
            if (request && typeof request.catch === 'function') request.catch(() => {});
        } catch (_) { /* Mouse-look simply remains unlocked. */ }
    }

    function exitPointerLockSafely() {
        if (!document.exitPointerLock || !document.pointerLockElement) return;
        try {
            const request = document.exitPointerLock();
            if (request && typeof request.catch === 'function') request.catch(() => {});
        } catch (_) { /* Already unlocked or unsupported by the host. */ }
    }

    // =========================================================================
    // 2. PROCEDURAL CANVAS TEXTURE GENERATOR
    // =========================================================================
    const ProceduralTextures = window.GraveGainProceduralTextures;

    // =========================================================================
    // 3. PROCEDURAL WEB AUDIO SYNTHESIZER
    // =========================================================================
    const SoundEngine = window.GraveGainSoundEngine;

    // =========================================================================
    // 4. FLOATING COMBAT TEXT & NOTIFICATIONS
    // =========================================================================
    const CombatTextManager = window.GraveGainCombatTextManager;

    // =========================================================================
    // 5. INPUT MANAGER & FULL MOBILE CONTROLS
    // =========================================================================
    const InputManager = window.GraveGainInputManager;

    // =========================================================================
    // 6. 3D FIRST-PERSON WEAPON BUILDER
    // =========================================================================
    const WeaponFactory = window.GraveGainWeaponFactory;

    // =========================================================================
    // 7. PROJECTILES & ENVIRONMENT PROPS
    // =========================================================================
    const Projectile = window.GraveGainProjectile;
    const DungeonProp = window.GraveGainDungeonProp;

    // =========================================================================
    // 8. ENTITIES: PLAYER, ENEMIES, LOOT
    // =========================================================================
    const PlayerEntity = window.GraveGainPlayerEntity;
    const EnemyEntity = window.GraveGainEnemyEntity;
    const LootItem = window.GraveGainLootItem;

    const ParticleSystem = window.GraveGainParticleSystem;

    // =========================================================================
    // 11. DUNGEON GENERATOR
    // =========================================================================
    const DungeonGenerator = window.GraveGainDungeonGenerator;

    // =========================================================================
    // 12. PHYSICS CONTROLLER
    // =========================================================================
    const PhysicsController = window.GraveGainPhysicsController;

    // =========================================================================
    // 13. CAMERA CONTROLLER
    // =========================================================================
    const CameraController = window.GraveGainCameraController;

    // =========================================================================
    // 14. SAVE SYSTEM
    // =========================================================================
    const SaveSystem = window.GraveGainSaveSystem;

    // =========================================================================
    // 15. MAIN GRAVEGAIN3D GAME ENGINE
    // =========================================================================
    class GraveGainGame {
        constructor() {
            this.canvas = document.getElementById('gameCanvas');
            this.container = document.getElementById('canvasContainer');

            const mobile = window.matchMedia('(pointer: coarse) and (max-width: 900px)').matches;
            this.renderer = new window.GraveGainBabylon.Renderer({ canvas: this.canvas, antialias: !mobile, powerPreference: 'high-performance' });
            this.renderer.setSize(this.container.clientWidth || 1000, this.container.clientHeight || 600, false);
            this.renderer.toneMappingExposure = 1.24;
            this.performance = new window.GraveGainPerformanceManager(this.renderer);
            this.cacheDialog = document.getElementById('starterWeaponCache');
            // Graphics preset (shared FourWeirdGraphics lib wins when present).
            // Shadows stay OFF until a high/ultra preset explicitly enables them.
            this.gfxPreset = GraveGainGame.resolveGraphicsPreset(
                (window.FourWeirdGraphics && (window.FourWeirdGraphics.preset || (typeof window.FourWeirdGraphics.getPreset === 'function' ? window.FourWeirdGraphics.getPreset() : null))) || null
            );
            this.renderer.shadowMap.enabled = !!this.gfxPreset.shadows;
            this.graphicsPoint = new THREE.Vector3();
            this.graphics = new window.GraveGainGraphicsBridge(
                document.getElementById('effectsCanvas'), this.container
            );

            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x04030a);
            this.scene.fog = new THREE.FogExp2(0x04030a, 0.0035);

            this.camera3d = new THREE.PerspectiveCamera(68, (this.container.clientWidth || 1000) / (this.container.clientHeight || 600), 2, 900);
            this.aimRaycaster = new THREE.Raycaster();
            this.aimHudTimer = 0;

            // Concept-art lighting: cool slate fill + warm torch/lantern contrast.
            this.ambientLight = new THREE.AmbientLight(0x1a2430, 0.42);
            this.scene.add(this.ambientLight);
            // Cool overhead light picks out silhouettes and floor edges in dark rooms.
            this.hemiLight = new THREE.HemisphereLight(0x7aa0b8, 0x12181e, 0.48);
            this.scene.add(this.hemiLight);
            // Directional rim light for crisp stone & enemy silhouettes
            this.rimLight = new THREE.DirectionalLight(0x6a8aaa, 0.55);
            this.rimLight.position.set(120, 240, 80);
            this.scene.add(this.rimLight);

            // Player lantern with subtle warm dynamic aura
            this.playerLantern = new THREE.PointLight(0xffc078, 3.2, 230, 1.15);
            this.scene.add(this.playerLantern);

            // Tactical flashlight with smooth penumbra & specular reach
            this.flashlight = new THREE.SpotLight(0xffe8c8, 4.8, 380, Math.PI / 5.5, 0.7, 1.05);
            this.scene.add(this.flashlight);
            this.flashlightTarget = new THREE.Object3D();
            this.scene.add(this.flashlightTarget);
            this.flashlight.target = this.flashlightTarget;
            this.configureFlashlightShadows();
            // Wandering will-o'-wisps: spooky drifting lights that haunt the
            // rooms around the player. Mesh sprites sell the source; the real
            // point lights are budget-gated like torches.
            this.wisps = [];
            this._wispTime = 0;
            try {
                if ((this.gfxPreset.lightCount || 0) >= 8) {
                    const wispCols = [0x66ffee, 0xa855f7, 0xff8a3d];
                    for (let i = 0; i < 3; i++) {
                        const wLight = new THREE.PointLight(wispCols[i], 1.15, 150, 1.8);
                        wLight.position.set(0, 40, 0);
                        this.scene.add(wLight);
                        const wSprite = ProceduralTextures.createTorchFlameSprite();
                        try { wSprite.material.color.setHex(wispCols[i]); wSprite.scale.set(6, 6, 1); } catch (_) {}
                        wSprite.position.set(0, 40, 0);
                        this.scene.add(wSprite);
                        this.wisps.push({ light: wLight, sprite: wSprite, seed: Math.random() * 10 + i * 2.1, base: 1.15 });
                    }
                }
            } catch (_) { this.wisps = []; }

            this.scene.add(this.camera3d);

            // Subsystems
            this.input = new InputManager();
            this.audio = new SoundEngine();
            this.cameraController = new CameraController();
            this.generator = new DungeonGenerator();
            this.physics = new PhysicsController();
            this.vfx = new ParticleSystem(this.scene);
            this.combatText = new CombatTextManager(document.getElementById('combatTextContainer'), this.camera3d);
            this.hubController = window.GraveGainHubQuartersController ? new window.GraveGainHubQuartersController(this) : null;

            // Textures cache
            this.textures = {
                wall: ProceduralTextures.createStoneBrickTexture(),
                floor: ProceduralTextures.createFloorFlagstoneTexture(),
                ceiling: ProceduralTextures.createCeilingTexture()
            };

            // Persistent State
            this.gold = 0;
            this.uusd = 250;
            this.quartersLevel = 1;
            this.floorIndex = 1;
            this.difficulty = 'normal';
            this.kills = 0;
            this.runCombatStats = { sprintSeconds: 0, elevatedKills: 0, weapons: new Map() };
            this.armoryRanks = {
                health: 0, shields: 0, armor: 0, potions: 0,
                damage: 0, attackRate: 0, crit: 0,
                reloadSpeed: 0, ammoPool: 0, grenades: 0, humanDoubleBarrel: 0,
                cooldown: 0, speed: 0, sprintSpeed: 0, jumpHeight: 0, greed: 0
            };
            const SkillTrees = window.GraveGainSkillTrees;
            this.pistolUpgrades = SkillTrees ? SkillTrees.defaultPistolUpgrades() : { ranks: {}, perks: [] };
            this.skillTrees = SkillTrees ? SkillTrees.defaultSkillTrees() : {};
            this.permanentBuild = null;
            this.maxGrenades = 5;

            this.botanyCrops = [
                { seedId: null, startTime: 0, growthTime: 0 },
                { seedId: null, startTime: 0, growthTime: 0 },
                { seedId: null, startTime: 0, growthTime: 0 },
                { seedId: null, startTime: 0, growthTime: 0 }
            ];

            // In-run Entities
            this.player = null;
            this.aiSpectator = false;
            this._injectAiSpectatorButton();
            this._injectUpgradeButton();
            this.weaponGroup = null;
            this.weaponInventory = [];
            this.activeWeaponIndex = 0;
            this.weaponCooldown = 0;
            this.weaponMeleeCooldown = 0;
            this.weaponBashTimer = 0;
            this.weaponSwapTimer = 0;
            this.weaponSwapDuration = 0.3;
            this.weaponBurstCount = 0;
            this.weaponLastShotAt = 0;
            this.weaponSpreadBloom = 0;
            this.weaponReloadTimer = 0;
            this.weaponRecoil = 0;
            this.weaponAimBlend = 0;
            this.weaponFlashTimer = 0;
            this.weaponFlashDuration = 0.075;
            // 3dB lighting-atmosphere state (all guarded at use; safe when WebGL is minimal).
            this._torchTime = 0;              // multi-octave flicker clock
            this._muzzlePool = null;           // one pooled muzzle-flash PointLight for all shots
            this._muzzlePoolTimer = 0;
            this._muzzlePoolDuration = 0.09;
            this._killFlash = 0;               // kill pulse 0..1, decayed in tick
            this._ambientBaseIntensity = 0.42; // matches the ambient light built above
            this._pulseMats = [];             // emissive materials animated in tick
            this._glowConeGeo = null;         // shared torch glow-cone resources
            this._glowConeMat = null;
            this._accentLights = [];          // per-area accent PointLights (visual only)
            this._lightPools = [];            // additive floor glow decals (visual only)
            this._lightPoolGeo = null;        // shared light-pool disc geometry
            this._lightPoolMats = {};         // glowColor-hex -> shared pool material
            this.weaponBoltTimer = 0;
            this.weaponBoltSoundPending = false;
            this.weaponAnimTime = 0;
            this.pendingWeaponEchoes = [];
            this.ads = false;
            this.cameraBobTime = 0;
            this.cameraBobX = 0;
            this.cameraBobY = 0;
            this.cameraEyeHeight = 20;
            this.orbGlaive = null;
            this.orbAngle = 0;
            this.enemies = [];
            this.props = [];
            this.loot = [];
            this.foodBuffs = [];
            this.projectiles = [];
            this.weaponTracers = [];
            this.mapMeshes = [];
            this.arenaMeshes = [];
            this.animatedRoomProps = [];
            this.torches = [];
            this.dungeon = null;
            this.activeBoss = null;

            // Campaign / story-mission state. Null/neutral = endless mode.
            this.currentMission = null;
            this.selectedStoryMissionId = null;
            this.dungeonTheme = null;
            this._campaignDmgMult = 1;
            this._campaignReqAppliedFor = null;
            this._missionStartTime = 0;
            this._missionDeaths = 0;

            // Combat timers & animations
            this.swingTime = 0;
            this.swingDuration = 0.26;
            this.swingCombo = 0;
            this.isPaused = false;
            this.lastFrameTime = performance.now();
            this.hordeTimer = 35.0;
            this.hordeEncounter = null;
            this.hordeEventsThisFloor = 0;

            // Game-feel state: hitstop freezes, kill-streak window, pickup
            // pitch ladder, low-HP heartbeat. All decayed in update().
            this.hitstopTimer = 0;
            this.killStreakCount = 0;
            this.killStreakTimer = 0;
            this.pickupCombo = 0;
            this.pickupComboT = 0;
            this.heartbeatT = 0;
            this.lowHpToastShown = false;

            // Control Modes & Game Speed
            this.controlMode = 'realtime'; // 'realtime' | 'chrono' | 'turnbased'
            this.gameSpeed = 1.0;
            this.chronoScale = 1.0;
            this.turnCount = 1;
            this.isTurnProcessing = false;
            this.joyTurnDebounce = false;

            // Minimap setup
            this.minimapCanvas = document.getElementById('hudMinimap');
            this.minimapCtx = this.minimapCanvas ? this.minimapCanvas.getContext('2d') : null;

            this.setupUI();
            this.loadSave();
            this.setupWindowResize();
            // Shared-lib graphics wiring: `fourweird-graphics` event + preset.
            try {
                window.addEventListener('fourweird-graphics', (ev) => {
                    try { this.applyGraphicsPreset(ev && ev.detail ? ev.detail : null); } catch (_) {}
                });
            } catch (_) {}
            try { this.applyGraphicsPreset(this.gfxPreset, { initial: true }); } catch (_) {}
            this.startLoop();
        }

        // Preset table shared with the FourWeirdGraphics lib. Potato stays
        // fast: no shadows, tiny pixel ratio, few torch lights, no postFX.
        static GRAPHICS_PRESETS = null;

        static resolveGraphicsPreset(input) {
            const TABLE = {
                potato:   { name: 'potato',   particleMult: 0.35, pixelRatioMax: 0.75, lightCount: 2,  shadows: false, postFX: false },
                low:      { name: 'low',      particleMult: 0.6,  pixelRatioMax: 1.0,  lightCount: 4,  shadows: false, postFX: false },
                balanced: { name: 'balanced', particleMult: 1.0,  pixelRatioMax: 1.25, lightCount: 8,  shadows: false, postFX: true },
                medium:   { name: 'medium',   particleMult: 1.0,  pixelRatioMax: 1.25, lightCount: 8,  shadows: false, postFX: true },
                high:     { name: 'high',     particleMult: 1.5,  pixelRatioMax: 1.5,  lightCount: 12, shadows: true,  postFX: true },
                ultra:    { name: 'ultra',    particleMult: 2.0,  pixelRatioMax: 2.0,  lightCount: 16, shadows: true,  postFX: true }
            };
            let p = null;
            if (typeof input === 'string' && TABLE[input]) p = TABLE[input];
            else if (input && typeof input === 'object') {
                const key = typeof input.name === 'string' ? input.name.toLowerCase() : '';
                const base = TABLE[key] || TABLE.balanced;
                p = {
                    name: TABLE[key] ? key : (base.name || 'balanced'),
                    particleMult: isFinite(Number(input.particleMult)) ? Number(input.particleMult) : base.particleMult,
                    pixelRatioMax: isFinite(Number(input.pixelRatioMax || input.pixelRatio)) ? Number(input.pixelRatioMax || input.pixelRatio) : base.pixelRatioMax,
                    lightCount: isFinite(Number(input.lightCount)) ? Math.floor(Number(input.lightCount)) : base.lightCount,
                    shadows: typeof input.shadows === 'boolean' ? input.shadows : base.shadows,
                    postFX: typeof input.postFX === 'boolean' ? input.postFX : base.postFX
                };
            }
            return Object.assign({}, TABLE.balanced, p || TABLE.balanced);
        }

        // Apply a graphics preset to renderer / particles / lights / postFX.
        // Never renames element IDs; endless + campaign flows untouched.
        configureFlashlightShadows() {
            try {
                if (!this.flashlight) return;
                const preset = this.gfxPreset || {};
                const on = !!preset.shadows;
                this.flashlight.castShadow = on;
                if (this.flashlight.shadow) {
                    const hi = preset.name === 'high' || preset.name === 'ultra';
                    const size = hi ? 1024 : 512;
                    if (this.flashlight.shadow.mapSize) this.flashlight.shadow.mapSize.set(size, size);
                    if (this.flashlight.shadow.camera) {
                        this.flashlight.shadow.camera.near = 10;
                        this.flashlight.shadow.camera.far = 400;
                        if (typeof this.flashlight.shadow.camera.updateProjectionMatrix === 'function') this.flashlight.shadow.camera.updateProjectionMatrix();
                    }
                    this.flashlight.shadow.bias = -0.0025;
                    if ('normalBias' in this.flashlight.shadow) this.flashlight.shadow.normalBias = 1.5;
                    if ('radius' in this.flashlight.shadow) this.flashlight.shadow.radius = 4;
                    if (this.flashlight.shadow.map) { this.flashlight.shadow.map.dispose(); this.flashlight.shadow.map = null; }
                }
                if (this.renderer && this.renderer.shadowMap) {
                    this.renderer.shadowMap.enabled = on;
                    if (on && this.renderer.shadowMap.type === undefined) { /* shim default */ }
                    try { this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; } catch (_) {}
                }
            } catch (_) {}
        }
        applyGraphicsPreset(input, opts = {}) {
            const preset = GraveGainGame.resolveGraphicsPreset(input || this.gfxPreset);
            this.gfxPreset = preset;
            try {
                if (this.vfx && typeof this.vfx.setParticleMult === 'function') {
                    this.vfx.setParticleMult(preset.particleMult);
                    if (typeof this.vfx.setBudget === 'function') {
                        this.vfx.setBudget(Math.floor(450 * preset.particleMult) + 250);
                    }
                }
            } catch (_) {}
            try {
                if (this.performance) {
                    const mobileCap = document.body.classList.contains('touch-enabled') ? this.input?.mobilePixelCap() ?? 1 : Infinity;
                    this.performance.maxPixelRatio = Math.min(preset.pixelRatioMax, mobileCap);
                    const pr = Math.min(window.devicePixelRatio || 1, this.performance.maxPixelRatio);
                    this.performance.pixelRatio = pr;
                    const w = this.container.clientWidth || 1000;
                    const h = this.container.clientHeight || 600;
                    if (this.canvas.width !== Math.round(w * pr) || this.canvas.height !== Math.round(h * pr)) {
                        this.renderer.setSize(w, h, false);
                    }
                    if (this.renderer.getPixelRatio() !== pr) this.renderer.setPixelRatio(pr);
                }
            } catch (_) {}
            try {
                // Shadows ONLY on high/ultra; toggling at runtime is safe.
                this.renderer.shadowMap.enabled = !!preset.shadows;
                this.configureFlashlightShadows();
            } catch (_) {}
            try {
                // Cap live torch PointLights to the preset budget (sprites stay).
                if (Array.isArray(this.torches) && this.torches.length) {
                    this.torches.forEach((t, i) => {
                        const lit = i < preset.lightCount;
                        if (t.light) t.light.visible = lit;
                        if (t.cone) t.cone.visible = lit && preset.name !== 'potato' && preset.name !== 'low';
                    });
                }
                // PostFX toggle: worker overlay + film grain overlay.
                if (this.graphics && typeof this.graphics.setActive === 'function') {
                    this.graphics.setActive(preset.postFX && !document.hidden);
                }
                const grain = document.getElementById('aaaGrain');
                if (grain) grain.style.display = preset.postFX ? '' : 'none';
            } catch (_) {}
            return preset;
        }

        setupWindowResize() {
            const onResize = () => {
                try {
                    const w = (this.container && this.container.clientWidth) || 1000;
                    const h = (this.container && this.container.clientHeight) || 600;
                    if (this.camera3d) {
                        this.camera3d.aspect = w / h;
                        if (typeof this.camera3d.updateProjectionMatrix === 'function') this.camera3d.updateProjectionMatrix();
                    }
                    if (this.renderer && typeof this.renderer.setSize === 'function') this.renderer.setSize(w, h, false);
                    if (this.graphics && typeof this.graphics.resize === 'function') this.graphics.resize();
                    if (this.isPaused && this.player && this.container.clientWidth) this.render();
                } catch (_) { /* pre-init resize must not throw */ }
            };
            window.addEventListener('resize', onResize);
            document.addEventListener('fullscreenchange', onResize);
            if (typeof ResizeObserver !== 'undefined' && this.container) {
                this.containerResizeObserver = new ResizeObserver(onResize);
                this.containerResizeObserver.observe(this.container);
            }
            onResize();
            document.addEventListener('visibilitychange', () => {
                this.graphics.setActive(this.gfxPreset.postFX && !document.hidden);
            });
        }

        loadSave() {
            const data = SaveSystem.load();
            const SkillTrees = window.GraveGainSkillTrees;
            this.favoriteWeapons = readFavoriteWeapons(data?.favoriteWeapons);
            if (data) {
                this.gold = data.gold || 0;
                this.uusd = data.uusd !== undefined ? data.uusd : 250;
                this.quartersLevel = data.quartersLevel || 1;
                if (data.armoryRanks) this.armoryRanks = { ...this.armoryRanks, ...data.armoryRanks };
                if (SkillTrees) {
                    this.pistolUpgrades = SkillTrees.normalizePistolUpgrades(data.pistolUpgrades);
                    this.skillTrees = SkillTrees.normalizeSkillTrees(data.skillTrees);
                }
                if (data.botanyCrops) this.botanyCrops = data.botanyCrops;
                if (DifficultyData[data.difficulty]) this.difficulty = data.difficulty;
            }
            const difficultySelect = document.getElementById('settingsDifficulty');
            if (difficultySelect) difficultySelect.value = this.difficulty;
            this.updateHubQuartersUI();
            this.renderArmory();
            this.renderPistolWorkshop();
            this.renderSkillTrees();
            this.refreshBossArmory();
        }

        saveSave() {
            return SaveSystem.save(this);
        }

        startLoop() {
            const frame = (t) => {
                const frameMs = t - this.lastFrameTime;
                const dt = Math.min(frameMs / 1000, 0.1);
                this.lastFrameTime = t;
                if (this.player && !this.isPaused && !this.cacheDialog.open && !document.hidden) {
                    this.performance.sample(frameMs);
                    this.update(dt);
                    if (!this.cacheDialog.open) window.GraveGainEnemyVoxels.update(this.scene, dt);
                    this.render();
                }

                requestAnimationFrame(frame);
            };
            requestAnimationFrame(frame);
        }

        prepareRunWeapon(weapon) {
            if (!weapon) return weapon;
            const SkillTrees = window.GraveGainSkillTrees;
            let out = weapon;
            if (SkillTrees && this.permanentBuild) {
                if (out.id === 'sidearm') out = SkillTrees.applyPistolUpgradesToWeapon(out, this.permanentBuild);
                out = SkillTrees.applyGlobalWeaponBonuses(out, this.permanentBuild);
            }
            return loadedWeapon(out);
        }

        isStartingWeaponUnlocked(race, weaponId) {
            if (weaponId === 'double_barrel') {
                return race === 'human' && ((this.armoryRanks?.humanDoubleBarrel || 0) >= 1 || (this.skillTrees?.human?.h_tactical || 0) >= 2);
            }
            return true;
        }

        getDefaultStartingWeaponId(race) {
            const list = GameData.RaceStartingWeapons?.[race];
            return list?.[0]?.id || 'sidearm';
        }

        initRun(race, classType, startingWeaponId = null) {
            this.isPaused = false;
            this.container.classList.remove('paused');
            const SkillTrees = window.GraveGainSkillTrees;
            this.permanentBuild = SkillTrees
                ? SkillTrees.computePermanentBuild(race, classType, this.armoryRanks, this.pistolUpgrades, this.skillTrees)
                : null;
            this.player = new PlayerEntity(race, classType, this.permanentBuild || this.armoryRanks);
            this.foodBuffs = [];
            this.foodBaseMaxHp = this.player.maxHp;
            this.runCombatStats = { sprintSeconds: 0, elevatedKills: 0, weapons: new Map() };
            const contractId = document.getElementById('weaponContract').value;
            this.weaponContract = weaponContractOptions().find(contract => contract.id === contractId) || null;
            const raceChoices = GameData.RaceStartingWeapons?.[race] || [];
            const chosenStarterId = startingWeaponId && raceChoices.some(w => w.id === startingWeaponId) && this.isStartingWeaponUnlocked(race, startingWeaponId)
                ? startingWeaponId
                : this.getDefaultStartingWeaponId(race);
            const starterDef = FPS_WEAPONS.find(weapon => weapon.id === chosenStarterId) || FPS_WEAPONS.find(weapon => FPS_STARTING_WEAPON_IDS.includes(weapon.id));
            this.weaponInventory = starterDef ? [this.prepareRunWeapon(starterDef)] : [];
            const signatureKey = document.getElementById('bossArmoryWeapon').value;
            const bonus = this.favoriteWeapons.find(weapon => weapon.rollId === signatureKey) ||
                (unlockedBossWeapons().includes(signatureKey) ? bossWeapon(signatureKey) : null);
            if (bonus) this.weaponInventory.push(this.prepareRunWeapon(bonus));
            this.maxGrenades = 5 + (this.permanentBuild?.maxGrenadesBonus || 0);
            this.grenades = 3 + (this.permanentBuild?.startingGrenadesBonus || 0);
            this.clearWeaponTracers();
            this.activeWeaponIndex = 0;
            this.weaponCooldown = 0;
            this.weaponMeleeCooldown = 0;
            this.weaponBashTimer = 0;
            this.weaponSwapTimer = 0;
            this.weaponBurstCount = 0;
            this.weaponLastShotAt = 0;
            this.weaponSpreadBloom = 0;
            this.weaponReloadTimer = 0;
            this.weaponRecoil = 0;
            this.weaponAimBlend = 0;
            this.weaponFlashTimer = 0;
            this.weaponBoltTimer = 0;
            this.weaponBoltSoundPending = false;
            this.weaponAnimTime = 0;
            this.pendingWeaponEchoes = [];
            this.ads = false;
            this.cameraBobTime = 0;
            this.cameraBobX = 0;
            this.cameraBobY = 0;
            this.cameraEyeHeight = 20;
            this.removeOrbitingGlaive();
            this.gigglesHelpUses = 3;
            this.gigglesHelpUsed = false;
            // Offer Giggles' help on demand instead of blocking deploy behind a
            // modal: the draft helper pauses the game while open, so auto-showing
            // it left every run starting paused. The pill reopens it any time.
            try {
                if (window.GigglesHelpDraft && !document.getElementById('gigglesHelpReopen')) {
                    const reopen = document.createElement('button');
                    reopen.id = 'gigglesHelpReopen';
                    reopen.type = 'button';
                    reopen.textContent = '▰ GG · HELP (3 left)';
                    reopen.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:99999;padding:9px 13px;border:2px solid #cba55c;border-radius:9px;background:#241d14;color:#f3d487;font-weight:bold;cursor:pointer';
                    reopen.addEventListener('click', () => {
                        try { window.GigglesHelpDraft.present('gravegain3d', this, () => this.updateHUD()); } catch (_) {}
                    });
                    document.body.appendChild(reopen);
                }
            } catch (_) {}
            this.floorIndex = 1;
            this.kills = 0;
            this.turnCount = 1;
            this.isTurnProcessing = false;
            this.chronoScale = 1.0;
            this._campaignDmgMult = 1;
            this._campaignReqAppliedFor = null;
            this._missionStartTime = 0;
            this._missionDeaths = 0;
            this.setControlMode(this.controlMode || 'realtime');

            // Attach 3D First-Person Weapon
            this.disposeWeaponViewmodel();
            this.buildWeaponViewmodel(classType, this.weaponInventory[this.activeWeaponIndex]);
            this.updateWeaponHUD();

            this.audio.startAmbientMusic();

            // Clone the selected story mission BEFORE deploying the dungeon so
            // the run can start at mission depth with requisition buffs live.
            // A missing/unresolvable mission falls through to endless mode.
            let mission = null;
            if (this.selectedStoryMissionId && window.GraveGainStoryMissions) {
                try {
                    const def = window.GraveGainStoryEngine.getMission(this.selectedStoryMissionId);
                    if (def) mission = JSON.parse(JSON.stringify(def)); // Clone mission
                } catch (_) { mission = null; }
            }
            if (mission) {
                // Carry the campaign extra (requisition/briefing/boss/lore) on
                // the clone whether the boot layer attached it or not.
                try {
                    if (!mission._campaign && window.GraveGainCampaign &&
                        typeof window.GraveGainCampaign.getExtra === 'function') {
                        const extra = window.GraveGainCampaign.getExtra(mission.id);
                        if (extra) mission._campaign = extra;
                    }
                } catch (_) { /* extra lookup is optional */ }
                this.currentMission = mission;
                // Start at mission depth.
                try {
                    const depth = Math.floor(Number(mission.minFloor));
                    if (isFinite(depth) && depth >= 1) this.floorIndex = depth;
                } catch (_) { /* keep floor 1 */ }
                // Remember the mission theme on the instance for FX/renderers.
                try {
                    this.dungeonTheme = mission.dungeonTheme ||
                        (mission._campaign && mission._campaign.dungeonTheme) || null;
                } catch (_) { this.dungeonTheme = mission.dungeonTheme || null; }
                this._missionStartTime = Date.now();
                this._missionDeaths = 0;
            } else {
                // Endless mode: no mission state may leak in from a past run.
                this.currentMission = null;
                this.dungeonTheme = null;
            }

            this.companion?.dispose(this);
            const chassis = document.getElementById('companionChassis').value;
            this.companion = chassis === 'none' ? null
                : new window.GraveGainCompanion(chassis, document.getElementById('companionSkin').value, this.permanentBuild);
            this.buildDungeonLayer();

            if (this.currentMission) {
                const m = this.currentMission;
                const extra = (m._campaign && typeof m._campaign === 'object') ? m._campaign : {};
                // Requisition: bonus HP (cap +300) + damage multiplier.
                try {
                    const req = (extra && extra.requisition) || {};
                    let bonusHp = Math.floor(Number(req.bonusHp)) || 0;
                    if (bonusHp > 300) bonusHp = 300;
                    if (bonusHp < 0) bonusHp = 0;
                    let dmgMult = Number(req.dmgMult);
                    if (!isFinite(dmgMult) || dmgMult <= 0) dmgMult = 1;
                    this._campaignDmgMult = dmgMult;
                    this._campaignReqAppliedFor = m.id;
                    if (bonusHp > 0 && this.player) {
                        this.player.maxHp = (Number(this.player.maxHp) || 0) + bonusHp;
                        this.player.hp = (Number(this.player.hp) || 0) + bonusHp;
                    }
                } catch (_) { /* buffs are garnish */ }
                // Intro titlecard override when the campaign pack provides one.
                try {
                    const titlecard = extra.introTitlecard || m.introTitlecard;
                    if (titlecard) this.combatText.showBanner(String(titlecard));
                    else this.combatText.showBanner(`STORY: ${m.title}`);
                } catch (_) { /* ignore */ }
                // Briefing in the HUD notification (queued after the title).
                try {
                    const briefing = extra.briefing || m.briefing;
                    if (briefing) {
                        setTimeout(() => {
                            try { this.combatText.showBanner(String(briefing), 4500); } catch (_) {}
                        }, 2600);
                    }
                } catch (_) { /* ignore */ }
                try {
                    const goal = (m.objectives && m.objectives[0]) ? m.objectives[0].desc : '';
                    this.playDialogueSequence(m.dialogueBefore, () => {
                        try { this.audio.speak(`Mission Goal: ${goal}`); } catch (_) {}
                    });
                } catch (_) { /* ignore */ }
            } else {
                this.currentMission = null;
                this.combatText.showBanner(`LAYER 1 - DEPLOYED`);
            }
            this.audio.playSfx('spell', 1.0);
            this.updateCamera(0, 0, 0);
            this.drawMinimap();
            this.render();
        }

        clearDungeon() {
            if (this.companion) this.scene.remove(this.companion.mesh);
            this.arenaEncounter = null;
            this.safeRoomUsed = false;
            this.starterCache?.marker.destroy();
            this.starterCache = null;
            this.cacheDialog.close();
            this.cacheDismissed = false;
            this.nextMobileHudAt = 0;
            window.LevelDecor.clearFloor(this.scene, this.mapMeshes);
            this.mapMeshes = [];
            this.exitPortal = null;
            this.lockedExitMarker = null;
            this.arenaMeshes = [];
            this.animatedRoomProps = [];

            this.torches.forEach(t => {
                if (t.light) this.scene.remove(t.light);
                if (t.sprite) this.scene.remove(t.sprite);
                if (t.cone) this.scene.remove(t.cone);
            });
            this.torches = [];
            // Accent lights are scene-owned here (pool decals ride in
            // mapMeshes and are disposed with the tile layer above).
            if (Array.isArray(this._accentLights)) {
                this._accentLights.forEach(l => { try { this.scene.remove(l); } catch (_) {} });
                this._accentLights = [];
            }
            if (Array.isArray(this._lightPools)) this._lightPools = [];

            this.enemies.forEach(e => e.destroy());
            window.GraveGainEnemyVoxels.clear(this.scene);
            this.enemies = [];

            this.props.forEach(p => p.destroy());
            this.props = [];

            this.loot.forEach(l => l.destroy());
            this.loot = [];

            this.projectiles.forEach(p => { this.scene.remove(p.mesh); p.dispose(); });
            this.projectiles = [];
            this.pendingWeaponEchoes = [];

            this.vfx.clear();
            this.activeBoss = null;

            const bossBar = document.getElementById('bossBarContainer');
            if (bossBar) bossBar.classList.add('hidden');
        }

        buildCastleDecorations(wallHeight) {
            const rooms = this.dungeon?.rooms || [];
            if (!rooms.length) return;
            const ts = 48;
            const dummy = new THREE.Object3D();
            const pillarTransforms = [];
            const capTransforms = [];
            const runeBandTransforms = [];
            const beamTransforms = [];
            const bannerTransforms = [];
            const vineTransforms = [];
            const fountainTransforms = [];
            const basinTransforms = [];
            const sigilTransforms = [];
            const plantTransforms = [];
            const plantLeafTransforms = [];
            const urnTransforms = [];
            const barricadeTransforms = [];
            const brazierTransforms = [];
            const flameTransforms = [];
            const parapetTransforms = [];
            const godRayTransforms = [];
            // 32+ additional Vermintide / temple-crypt architectural & prop details
            const buttressTransforms = [];
            const corniceTransforms = [];
            const floorTrimTransforms = [];
            const archLintelTransforms = [];
            const archJambTransforms = [];
            const ruinedPillarTransforms = [];
            const rubbleTransforms = [];
            const chainTransforms = [];
            const lanternCageTransforms = [];
            const lanternCoreTransforms = [];
            const scaffoldPlankTransforms = [];
            const scaffoldPostTransforms = [];
            const stakeTransforms = [];
            const barrelPropTransforms = [];
            const barrelHoopTransforms = [];
            const cratePropTransforms = [];
            const awningTransforms = [];
            const statuePlinthTransforms = [];
            const statueTorsoTransforms = [];
            const statueHeadTransforms = [];
            const gargoyleTransforms = [];
            const gargoyleEyeTransforms = [];
            const alcoveTransforms = [];
            const skullPileTransforms = [];
            const crystalShardTransforms = [];
            const grateTransforms = [];
            const mossPatchTransforms = [];
            const fungusTransforms = [];
            const rackTransforms = [];
            const portcullisTransforms = [];
            const stepTransforms = [];
            const obeliskTransforms = [];
            // Visual-only garnish: iron wall sconce plates flanking the torch
            // wall, thin glowing floor rings, hanging ceiling stalactites.
            const sconceTransforms = [];
            const glowRingTransforms = [];
            const stalactiteTransforms = [];

            this.levelInteractables = {
                chargePlants: [],
                braziers: [],
                sigils: [],
                urns: [],
                barricades: []
            };

            const decorStepH = (this.dungeon && this.dungeon.stepH) || 24;
            for (let rIdx = 0; rIdx < rooms.length; rIdx++) {
                const room = rooms[rIdx];
                const x0 = room.x * ts;
                const z0 = room.y * ts;
                const x1 = (room.x + room.w) * ts;
                const z1 = (room.y + room.h) * ts;
                const rcx = (x0 + x1) * 0.5;
                const rcz = (z0 + z1) * 0.5;
                // Terraced-floor decor lift (mirrors 3dA): every decor piece in
                // this room rises by the room's height level. Falls back to 0
                // when the generator provides no room levels yet.
                const roomH = (room.level || 0) * decorStepH;

                // Cornerstone carved temple pillars with glowing rune bands in larger rooms
                if (room.w >= 7 && room.h >= 7 && !room.spectacle) {
                    const inset = ts * 1.15;
                    const corners = [
                        [x0 + inset, z0 + inset],
                        [x1 - inset, z0 + inset],
                        [x0 + inset, z1 - inset],
                        [x1 - inset, z1 - inset]
                    ];
                    for (const [px, pz] of corners) {
                        pillarTransforms.push({ x: px, y: wallHeight * 0.5 + roomH, z: pz, sx: 1, sy: 1, sz: 1 });
                        capTransforms.push({ x: px, y: 5 + roomH, z: pz });
                        capTransforms.push({ x: px, y: wallHeight - 5 + roomH, z: pz });
                        runeBandTransforms.push({ x: px, y: 14 + roomH, z: pz });
                        runeBandTransforms.push({ x: px, y: wallHeight - 14 + roomH, z: pz });
                    }

                    // Central tiered temple fountain / glowing basin in large rooms
                    basinTransforms.push({ x: rcx, y: 1.5 + roomH, z: rcz });
                    fountainTransforms.push({ x: rcx, y: 18 + roomH, z: rcz, s: 1 });
                    fountainTransforms.push({ x: rcx, y: 36 + roomH, z: rcz, s: 0.68 });
                } else if (rIdx % 2 === 0) {
                    // Glowing carved floor sigil in smaller/medium rooms
                    sigilTransforms.push({ x: rcx, y: 0.35 + roomH, z: rcz });
                }

                // Overhead castle timber/stone ceiling beams + hanging moss vines
                if (room.w >= 6) {
                    for (let bz = z0 + ts * 1.5; bz < z1 - ts; bz += ts * 2) {
                        beamTransforms.push({ x: rcx, y: wallHeight - 7 + roomH, z: bz, w: room.w * ts * 0.96 });
                        vineTransforms.push({ x: rcx - ts * 0.9, y: wallHeight - 22 + roomH, z: bz });
                        vineTransforms.push({ x: rcx + ts * 0.9, y: wallHeight - 25 + roomH, z: bz });
                    }
                }

                // Bioluminescent "Charge Plants" & carved stone urns near corners
                const plantX = x0 + ts * 0.65;
                const plantZ = z0 + ts * 0.65;
                plantTransforms.push({ x: plantX, y: 6 + roomH, z: plantZ, s: 1 });
                plantTransforms.push({ x: plantX + 6, y: 4.5 + roomH, z: plantZ + 4, s: 0.72 });
                plantLeafTransforms.push({ x: plantX, y: 2 + roomH, z: plantZ });

                const urnX = x1 - ts * 0.65;
                const urnZ = z1 - ts * 0.65;
                urnTransforms.push({ x: urnX, y: 7 + roomH, z: urnZ, s: 1 });
                urnTransforms.push({ x: urnX - 9, y: 5.5 + roomH, z: urnZ - 4, s: 0.78 });

                // Hanging royal banners on north walls
                const bannerY = Math.min(wallHeight - 36, 92) + roomH;
                bannerTransforms.push({ x: rcx - 32, y: bannerY, z: z0 + 2 });
                bannerTransforms.push({ x: rcx + 32, y: bannerY, z: z0 + 2 });

                // Vermintide-inspired: wooden palisade barricades, fire braziers, low parapets & light shafts
                barricadeTransforms.push({ x: x0 + ts * 0.85, y: 9 + roomH, z: z1 - ts * 0.45, ry: 0.18 });
                brazierTransforms.push({ x: x1 - ts * 0.55, y: 6 + roomH, z: z0 + ts * 0.55 });
                flameTransforms.push({ x: x1 - ts * 0.55, y: 13.5 + roomH, z: z0 + ts * 0.55 });

                if (room.w >= 6 && room.h >= 6) {
                    parapetTransforms.push({ x: rcx - ts * 1.4, y: 6 + roomH, z: rcz, ry: 0 });
                    parapetTransforms.push({ x: rcx + ts * 1.4, y: 6 + roomH, z: rcz, ry: 0 });
                }
                if (rIdx % 2 === 1) {
                    godRayTransforms.push({ x: rcx, y: wallHeight * 0.5 + roomH, z: rcz });
                }

                // Register interactive nodes for the 5 gameplay features
                this.levelInteractables.chargePlants.push({ x: plantX, z: plantZ, cooldown: 0 });
                this.levelInteractables.braziers.push({ x: x1 - ts * 0.55, z: z0 + ts * 0.55, stoked: false, cooldown: 0 });
                if (rIdx % 2 === 0 && !(room.w >= 7 && room.h >= 7)) {
                    this.levelInteractables.sigils.push({ x: rcx, z: rcz, cooldown: 0 });
                }
                this.levelInteractables.urns.push({ x: urnX, z: urnZ, broken: false });
                this.levelInteractables.barricades.push({ x: x0 + ts * 0.85, z: z1 - ts * 0.45, hp: 3 });

                // Populate 32+ architectural & prop details per room
                buttressTransforms.push({ x: x0 + 4, y: wallHeight * 0.45 + roomH, z: rcz });
                buttressTransforms.push({ x: x1 - 4, y: wallHeight * 0.45 + roomH, z: rcz });
                corniceTransforms.push({ x: rcx, y: wallHeight - 3 + roomH, z: z0 + 3, w: room.w * ts * 0.9 });
                floorTrimTransforms.push({ x: rcx, y: 0.6 + roomH, z: z0 + 6, w: room.w * ts * 0.85 });
                archLintelTransforms.push({ x: rcx, y: 42 + roomH, z: z0 + 3 });
                archJambTransforms.push({ x: rcx - 18, y: 21 + roomH, z: z0 + 3 });
                archJambTransforms.push({ x: rcx + 18, y: 21 + roomH, z: z0 + 3 });
                portcullisTransforms.push({ x: rcx - 10, y: 34 + roomH, z: z0 + 3 });
                portcullisTransforms.push({ x: rcx, y: 34 + roomH, z: z0 + 3 });
                portcullisTransforms.push({ x: rcx + 10, y: 34 + roomH, z: z0 + 3 });
                // Grand hall showpiece: twin colonnade down the long axis,
                // hanging lantern chandeliers, braziers flanking the aisle,
                // and a glowing floor medallion at the crossing.
                if (room.epic === 'grandhall') {
                    const alongX = room.w >= room.h;
                    const halfFree = (alongX ? (x1 - x0) : (z1 - z0)) / 2 - ts * 1.2;
                    const colOff = 52;
                    for (let step = -halfFree; step <= halfFree + 1; step += 96) {
                        const cxp = alongX ? rcx + step : rcx;
                        const czp = alongX ? rcz : rcz + step;
                        if (alongX && (cxp < x0 + ts || cxp > x1 - ts)) continue;
                        if (!alongX && (czp < z0 + ts || czp > z1 - ts)) continue;
                        // Columns are solid DungeonProp pillars spawned with the
                        // room props (they collide); only hanging dressing here.
                        chainTransforms.push({ x: cxp, y: wallHeight - 14 + roomH, z: czp });
                        lanternCageTransforms.push({ x: cxp, y: wallHeight - 34 + roomH, z: czp });
                        lanternCoreTransforms.push({ x: cxp, y: wallHeight - 34 + roomH, z: czp });
                    }
                    sigilTransforms.push({ x: rcx, y: 0.45 + roomH, z: rcz });
                    // Runner carpet: a chain of trim slabs down the aisle.
                    {
                        const aisleLen = (alongX ? x1 - x0 : z1 - z0) - ts * 2.4;
                        const segs = Math.max(1, Math.floor(aisleLen / 7));
                        for (let sgi = 0; sgi < segs; sgi++) {
                            const off = -aisleLen / 2 + (sgi + 0.5) * (aisleLen / segs);
                            floorTrimTransforms.push({
                                x: alongX ? rcx + off : rcx,
                                y: 0.7 + roomH,
                                z: alongX ? rcz : rcz + off,
                                w: alongX ? aisleLen / segs + 1 : 26,
                            });
                        }
                    }
                    for (const s of [-1, 1]) {
                        const bx = alongX ? rcx + s * halfFree * 0.7 : rcx + s * colOff;
                        const bz = alongX ? rcz + s * colOff : rcz + s * halfFree * 0.7;
                        brazierTransforms.push({ x: bx, y: 6 + roomH, z: bz });
                        flameTransforms.push({ x: bx, y: 13.5 + roomH, z: bz });
                    }
                }
                ruinedPillarTransforms.push({ x: x0 + ts * 0.4, y: 11 + roomH, z: z1 - ts * 0.4 });
                rubbleTransforms.push({ x: x0 + ts * 0.55, y: 2.5 + roomH, z: z1 - ts * 0.35, ry: 0.5 });
                rubbleTransforms.push({ x: x0 + ts * 0.3, y: 2 + roomH, z: z1 - ts * 0.55, ry: 1.2 });
                chainTransforms.push({ x: rcx - 28, y: wallHeight - 24 + roomH, z: rcz });
                lanternCageTransforms.push({ x: rcx - 28, y: wallHeight - 44 + roomH, z: rcz });
                lanternCoreTransforms.push({ x: rcx - 28, y: wallHeight - 44 + roomH, z: rcz });
                scaffoldPlankTransforms.push({ x: x0 + 18, y: 24 + roomH, z: rcz + 24 });
                scaffoldPostTransforms.push({ x: x0 + 10, y: 12 + roomH, z: rcz + 12 });
                scaffoldPostTransforms.push({ x: x0 + 26, y: 12 + roomH, z: rcz + 36 });
                stakeTransforms.push({ x: x0 + ts * 0.72, y: 8 + roomH, z: z1 - ts * 0.45 });
                stakeTransforms.push({ x: x0 + ts * 0.98, y: 8 + roomH, z: z1 - ts * 0.45 });
                barrelPropTransforms.push({ x: x1 - ts * 0.4, y: 6.5 + roomH, z: z0 + ts * 0.85 });
                barrelHoopTransforms.push({ x: x1 - ts * 0.4, y: 9.5 + roomH, z: z0 + ts * 0.85 });
                cratePropTransforms.push({ x: x1 - ts * 0.6, y: 6 + roomH, z: z0 + ts * 0.9 });
                awningTransforms.push({ x: x1 - ts * 0.5, y: 28 + roomH, z: z0 + ts * 0.6 });
                if (room.w >= 6) {
                    statuePlinthTransforms.push({ x: rcx + 42, y: 6 + roomH, z: rcz - 36 });
                    statueTorsoTransforms.push({ x: rcx + 42, y: 19 + roomH, z: rcz - 36 });
                    statueHeadTransforms.push({ x: rcx + 42, y: 29 + roomH, z: rcz - 36 });
                }
                gargoyleTransforms.push({ x: rcx - 22, y: 46 + roomH, z: z0 + 6 });
                gargoyleEyeTransforms.push({ x: rcx - 22, y: 47 + roomH, z: z0 + 9 });
                alcoveTransforms.push({ x: x1 - 2, y: 20 + roomH, z: rcz });
                skullPileTransforms.push({ x: x0 + ts * 0.35, y: 2.2 + roomH, z: z0 + ts * 0.35 });
                crystalShardTransforms.push({ x: plantX + 10, y: 5 + roomH, z: plantZ - 6, ry: 0.4 });
                grateTransforms.push({ x: rcx, y: 0.25 + roomH, z: rcz + 26 });
                mossPatchTransforms.push({ x: x0 + ts * 0.5, y: 0.2 + roomH, z: z0 + ts * 0.5 });
                fungusTransforms.push({ x: x0 + ts * 0.45, y: 1.8 + roomH, z: z0 + ts * 0.6 });
                rackTransforms.push({ x: x0 + 3, y: 16 + roomH, z: rcz - 22 });
                stepTransforms.push({ x: rcx, y: 1.5 + roomH, z: z0 + 10 });
                obeliskTransforms.push({ x: x1 - ts * 0.35, y: 16 + roomH, z: z1 - ts * 0.35 });
                // Static garnish placement (no interactables, no gameplay).
                sconceTransforms.push({ x: rcx - ts * 1.2, y: 30 + roomH, z: z0 + 4 });
                sconceTransforms.push({ x: rcx + ts * 1.2, y: 30 + roomH, z: z0 + 4 });
                glowRingTransforms.push({ x: rcx, y: 0.5 + roomH, z: rcz });
                if (rIdx % 2 === 0) {
                    stalactiteTransforms.push({ x: rcx - ts * 0.5, y: wallHeight - 10 + roomH, z: rcz - ts * 0.5, s: 1 });
                    stalactiteTransforms.push({ x: rcx + ts * 0.7, y: wallHeight - 14 + roomH, z: rcz + ts * 0.4, s: 0.7 });
                }
            }

            const addInstanced = (geo, mat, items, setupFn) => {
                if (!items.length) return;
                const mesh = new THREE.InstancedMesh(geo, mat, items.length);
                mesh.frustumCulled = false;
                items.forEach((item, i) => {
                    setupFn(dummy, item);
                    dummy.updateMatrix();
                    mesh.setMatrixAt(i, dummy.matrix);
                });
                mesh.instanceMatrix.needsUpdate = true;
                this.scene.add(mesh);
                this.mapMeshes.push(mesh);
            };

            const stoneMat = new THREE.MeshStandardMaterial({ map: this.textures.wall, color: 0x6b7280, roughness: 0.88, metalness: 0.1 });
            const beamMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.9, metalness: 0.08 });
            const bannerMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85, side: THREE.DoubleSide });

            addInstanced(new THREE.CylinderGeometry(7, 8, wallHeight, 8), stoneMat, pillarTransforms, (d, p) => {
                d.position.set(p.x, p.y, p.z);
                d.rotation.set(0, 0, 0);
                d.scale.set(1, 1, 1);
            });
            addInstanced(new THREE.BoxGeometry(20, 10, 20), stoneMat, capTransforms, (d, c) => {
                d.position.set(c.x, c.y, c.z);
                d.rotation.set(0, 0, 0);
                d.scale.set(1, 1, 1);
            });
            addInstanced(new THREE.BoxGeometry(1, 12, 10), beamMat, beamTransforms, (d, b) => {
                d.position.set(b.x, b.y, b.z);
                d.rotation.set(0, 0, 0);
                d.scale.set(b.w, 1, 1);
            });
            addInstanced(new THREE.PlaneGeometry(18, 42), bannerMat, bannerTransforms, (d, b) => {
                d.position.set(b.x, b.y, b.z);
                d.rotation.set(0, 0, 0);
                d.scale.set(1, 1, 1);
            });

            // Bioluminescent rune bands, temple fountains, floor sigils, charge plants, vines & urns
            const runeGlowMat = new THREE.MeshStandardMaterial({
                color: 0xa3e635, emissive: 0x84cc16, emissiveIntensity: 1.35, roughness: 0.35
            });
            const basinMat = new THREE.MeshStandardMaterial({
                color: 0x65a30d, emissive: 0x4d7c0f, emissiveIntensity: 1.1, roughness: 0.15, transparent: true, opacity: 0.88
            });
            const vineMat = new THREE.MeshStandardMaterial({ color: 0x2d4a22, roughness: 0.92, side: THREE.DoubleSide });
            const plantPodMat = new THREE.MeshStandardMaterial({
                color: 0xbef264, emissive: 0x84cc16, emissiveIntensity: 1.2, roughness: 0.4
            });
            const urnMat = new THREE.MeshStandardMaterial({ map: this.textures.wall, color: 0x526570, roughness: 0.82 });

            addInstanced(new THREE.CylinderGeometry(8.2, 8.2, 2.2, 8), runeGlowMat, runeBandTransforms, (d, r) => {
                d.position.set(r.x, r.y, r.z);
                d.rotation.set(0, 0, 0);
                d.scale.set(1, 1, 1);
            });
            addInstanced(new THREE.BoxGeometry(58, 3, 58), basinMat, basinTransforms, (d, b) => {
                d.position.set(b.x, b.y, b.z);
                d.rotation.set(0, 0, 0);
                d.scale.set(1, 1, 1);
            });
            addInstanced(new THREE.CylinderGeometry(11, 14, 24, 8), stoneMat, fountainTransforms, (d, f) => {
                d.position.set(f.x, f.y, f.z);
                d.rotation.set(0, 0, 0);
                d.scale.set(f.s, 1, f.s);
            });
            addInstanced(new THREE.RingGeometry(16, 22, 16), runeGlowMat, sigilTransforms, (d, s) => {
                d.position.set(s.x, s.y, s.z);
                d.rotation.set(-Math.PI / 2, 0, 0);
                d.scale.set(1, 1, 1);
            });
            addInstanced(new THREE.PlaneGeometry(5, 22), vineMat, vineTransforms, (d, v) => {
                d.position.set(v.x, v.y, v.z);
                d.rotation.set(0, 0, 0);
                d.scale.set(1, 1, 1);
            });
            addInstanced(new THREE.SphereGeometry(4.2, 8, 8), plantPodMat, plantTransforms, (d, p) => {
                d.position.set(p.x, p.y, p.z);
                d.rotation.set(0, 0, 0);
                d.scale.set(p.s, p.s * 1.35, p.s);
            });
            addInstanced(new THREE.ConeGeometry(7, 4, 6), vineMat, plantLeafTransforms, (d, l) => {
                d.position.set(l.x, l.y, l.z);
                d.rotation.set(0, 0, 0);
                d.scale.set(1, 1, 1);
            });
            addInstanced(new THREE.CylinderGeometry(4.5, 5.5, 14, 8), urnMat, urnTransforms, (d, u) => {
                d.position.set(u.x, u.y, u.z);
                d.rotation.set(0, 0, 0);
                d.scale.set(u.s, u.s, u.s);
            });

            // Vermintide-inspired barricades, fire braziers, stone parapets & volumetric-style light shafts
            const ironMat = new THREE.MeshStandardMaterial({ color: 0x2c3034, roughness: 0.75, metalness: 0.45 });
            const emberMat = new THREE.MeshStandardMaterial({
                color: 0xff7b00, emissive: 0xff5500, emissiveIntensity: 1.8, roughness: 0.3
            });
            const godRayMat = new THREE.MeshBasicMaterial({
                color: 0xcbd5e1, transparent: true, opacity: 0.055,
                depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
            });

            addInstanced(new THREE.BoxGeometry(28, 18, 5), beamMat, barricadeTransforms, (d, b) => {
                d.position.set(b.x, b.y, b.z);
                d.rotation.set(0, b.ry, 0);
                d.scale.set(1, 1, 1);
            });
            addInstanced(new THREE.CylinderGeometry(7, 4.5, 12, 8), ironMat, brazierTransforms, (d, b) => {
                d.position.set(b.x, b.y, b.z);
                d.rotation.set(0, 0, 0);
                d.scale.set(1, 1, 1);
            });
            addInstanced(new THREE.ConeGeometry(5, 9, 6), emberMat, flameTransforms, (d, f) => {
                d.position.set(f.x, f.y, f.z);
                d.rotation.set(0, 0, 0);
                d.scale.set(1, 1, 1);
            });
            addInstanced(new THREE.BoxGeometry(8, 12, 36), stoneMat, parapetTransforms, (d, p) => {
                d.position.set(p.x, p.y, p.z);
                d.rotation.set(0, p.ry, 0);
                d.scale.set(1, 1, 1);
            });
            addInstanced(new THREE.CylinderGeometry(14, 38, wallHeight, 12, 1, true), godRayMat, godRayTransforms, (d, g) => {
                d.position.set(g.x, g.y, g.z);
                d.rotation.set(0.18, 0, 0.12);
                d.scale.set(1, 1, 1);
            });

            // 32+ additional architectural & prop instanced meshes
            const boneMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 });
            const crystalMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 1.4, roughness: 0.2 });
            // Emissive pulse registry: the tick animates these (gated off potato).
            try {
                this._pulseMats = [
                    { m: runeGlowMat, base: 1.35, amp: 0.35, speed: 2.1, phase: 0.0 },
                    { m: basinMat, base: 1.1, amp: 0.25, speed: 1.6, phase: 1.3 },
                    { m: plantPodMat, base: 1.2, amp: 0.30, speed: 2.6, phase: 2.1 },
                    { m: emberMat, base: 1.8, amp: 0.55, speed: 5.2, phase: 0.7 },
                    { m: crystalMat, base: 1.4, amp: 0.35, speed: 1.9, phase: 3.4 }
                ];
            } catch (_) { this._pulseMats = []; }
            const clothMat = new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.92, side: THREE.DoubleSide });
            const setPos = (d, item, rx = 0, ry = 0, rz = 0) => {
                d.position.set(item.x, item.y, item.z);
                d.rotation.set(rx, item.ry ?? ry, rz);
                d.scale.set(item.w || 1, 1, 1);
            };
            addInstanced(new THREE.BoxGeometry(10, wallHeight * 0.9, 14), stoneMat, buttressTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.BoxGeometry(1, 6, 8), stoneMat, corniceTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.BoxGeometry(1, 1.2, 6), stoneMat, floorTrimTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.BoxGeometry(44, 8, 10), stoneMat, archLintelTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.BoxGeometry(8, 42, 10), stoneMat, archJambTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.CylinderGeometry(2, 1.2, 10, 6), ironMat, portcullisTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.CylinderGeometry(6.5, 8, 22, 7), stoneMat, ruinedPillarTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.BoxGeometry(8, 5, 7), stoneMat, rubbleTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.CylinderGeometry(1, 1, 40, 5), ironMat, chainTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.BoxGeometry(7, 9, 7), ironMat, lanternCageTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.SphereGeometry(2.4, 6, 6), emberMat, lanternCoreTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.BoxGeometry(28, 2.5, 14), beamMat, scaffoldPlankTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.CylinderGeometry(2, 2.5, 24, 6), beamMat, scaffoldPostTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.ConeGeometry(2.5, 16, 5), beamMat, stakeTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.CylinderGeometry(6, 6, 13, 10), beamMat, barrelPropTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.TorusGeometry(6.2, 0.7, 6, 12), ironMat, barrelHoopTransforms, (d, i) => setPos(d, i, Math.PI / 2));
            addInstanced(new THREE.BoxGeometry(12, 12, 12), beamMat, cratePropTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.PlaneGeometry(28, 20), clothMat, awningTransforms, (d, i) => setPos(d, i, -Math.PI / 3));
            addInstanced(new THREE.BoxGeometry(18, 12, 18), stoneMat, statuePlinthTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.CylinderGeometry(4.5, 6, 16, 8), stoneMat, statueTorsoTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.SphereGeometry(4, 8, 8), stoneMat, statueHeadTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.BoxGeometry(8, 8, 10), stoneMat, gargoyleTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.SphereGeometry(1.1, 6, 6), crystalMat, gargoyleEyeTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.BoxGeometry(4, 28, 18), ironMat, alcoveTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.SphereGeometry(3.2, 6, 5), boneMat, skullPileTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.ConeGeometry(3, 12, 5), crystalMat, crystalShardTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.BoxGeometry(16, 0.5, 16), ironMat, grateTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.CircleGeometry(10, 8), vineMat, mossPatchTransforms, (d, i) => setPos(d, i, -Math.PI / 2));
            addInstanced(new THREE.ConeGeometry(3.5, 4, 6), plantPodMat, fungusTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.BoxGeometry(4, 18, 14), ironMat, rackTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.BoxGeometry(36, 3, 10), stoneMat, stepTransforms, (d, i) => setPos(d, i));
            addInstanced(new THREE.CylinderGeometry(2.5, 5, 32, 4), stoneMat, obeliskTransforms, (d, i) => setPos(d, i));
            // Visual-only garnish renders: sconce plates in iron, floor glow
            // rings tinted by the area accent, stalactites in wall stone.
            addInstanced(new THREE.BoxGeometry(6, 12, 2), ironMat, sconceTransforms, (d, i) => setPos(d, i));
            let glowRingMat = null;
            try {
                const atmG = this.dungeon && this.dungeon.atmosphere;
                const glowHex = (atmG && atmG.glowColor !== undefined) ? atmG.glowColor : 0x67e8f9;
                glowRingMat = new THREE.MeshStandardMaterial({
                    color: glowHex, emissive: glowHex, emissiveIntensity: 0.8,
                    roughness: 0.4, transparent: true, opacity: 0.85
                });
            } catch (_) {
                glowRingMat = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x67e8f9, emissiveIntensity: 0.8, roughness: 0.4 });
            }
            addInstanced(new THREE.TorusGeometry(26, 1.2, 6, 28), glowRingMat, glowRingTransforms, (d, i) => setPos(d, i, -Math.PI / 2));
            try {
                if (Array.isArray(this._pulseMats) && glowRingMat) {
                    this._pulseMats.push({ m: glowRingMat, base: 0.8, amp: 0.25, speed: 1.4, phase: 0.9 });
                }
            } catch (_) { /* ring pulse is garnish */ }
            addInstanced(new THREE.ConeGeometry(5, 22, 6), stoneMat, stalactiteTransforms, (d, i) => {
                d.position.set(i.x, i.y, i.z);
                d.rotation.set(Math.PI, 0, 0);
                d.scale.set(i.s || 1, i.s || 1, i.s || 1);
            });

            // Place shared 3D models from /models/ (window.GGG_MODEL_CATALOG) in rooms
            const catalog = Array.isArray(window.GGG_MODEL_CATALOG) ? window.GGG_MODEL_CATALOG : [];
            const propEntries = catalog.filter(m => m && typeof m.build === 'function' &&
                m.id !== 'gg-prop-safespace-portal' && ['prop', 'props'].includes(String(m.category).toLowerCase()));
            if (propEntries.length) {
                rooms.forEach((room, idx) => {
                    const entry = window.LevelDecor?.roomProp(propEntries, room, this.dungeon.theme, idx)
                        || propEntries[idx % propEntries.length];
                    try {
                        const mesh = entry.build(THREE);
                        if (mesh) {
                            mesh.position.set((room.x + 1.5) * ts, (room.level || 0) * decorStepH, (room.y + 1.5) * ts);
                            mesh.scale.setScalar(12);
                            this.scene.add(mesh);
                            this.mapMeshes.push(mesh);
                            if (typeof mesh.userData.animate === 'function') {
                                const animations = mesh.userData.animations || [];
                                const animation = animations.find(name => name === 'closed' || name === 'sealed') || animations[0];
                                this.animatedRoomProps.push({ model: mesh, animation });
                            }
                        }
                    } catch (_) {}
                });
            }
        }

        updateLevelInteractables(dt) {
            const li = this.levelInteractables;
            if (!li || !this.player) return;
            const px = this.player.x;
            const py = this.player.y;

            // 1. Charge Plant Overcharge Buff
            for (const cp of li.chargePlants) {
                if (cp.cooldown > 0) { cp.cooldown -= dt; continue; }
                if (Math.hypot(px - cp.x, py - cp.z) < 32) {
                    cp.cooldown = 15;
                    this.player.stamina = Math.min(this.player.maxStamina || 100, (this.player.stamina || 0) + 20);
                    this.combatText?.spawnText(px, 24, py, 'WARP-CHARGE +20 STAMINA', 'heal');
                }
            }

            // 2. Temple Brazier Stoking
            for (const br of li.braziers) {
                if (br.cooldown > 0) { br.cooldown -= dt; continue; }
                if (Math.hypot(px - br.x, py - br.z) < 36) {
                    br.cooldown = 20;
                    br.stoked = true;
                    this.player.hp = Math.min(this.player.maxHp || 100, (this.player.hp || 0) + 5);
                    this.combatText?.spawnText(px, 24, py, 'BRAZIER STOKED +5 HP', 'heal');
                }
            }

            // 3. Floor Sigil Shockwave
            for (const sg of li.sigils) {
                if (sg.cooldown > 0) { sg.cooldown -= dt; continue; }
                if (Math.hypot(px - sg.x, py - sg.z) < 34 && Array.isArray(this.enemies)) {
                    sg.cooldown = 12;
                    let hits = 0;
                    for (const e of this.enemies) {
                        if (!e || e.dead) continue;
                        const d = Math.hypot(e.x - sg.x, e.y - sg.z);
                        if (d < 160) {
                            e.hp = Math.max(0, (e.hp || 10) - 18);
                            hits++;
                        }
                    }
                    if (hits > 0) this.combatText?.spawnText(sg.x, 22, sg.z, `SIGIL PULSE (${hits})`, 'crit');
                }
            }

            // 4. Breakable Stone Urns (projectile or player dash/contact)
            for (const urn of li.urns) {
                if (urn.broken) continue;
                const hitByPlayer = Math.hypot(px - urn.x, py - urn.z) < 26;
                const hitByProj = Array.isArray(this.projectiles) && this.projectiles.some(p => !p.dead && Math.hypot(p.x - urn.x, p.y - urn.z) < 26);
                if (hitByPlayer || hitByProj) {
                    urn.broken = true;
                    this.gold = (this.gold || 0) + 15;
                    this.combatText?.spawnText(urn.x, 18, urn.z, '+15 GOLD (URN)', 'loot');
                }
            }

            // 5. Palisade Barricade Slow & Splinter
            for (const bar of li.barricades) {
                if (bar.hp <= 0 || !Array.isArray(this.enemies)) continue;
                for (const e of this.enemies) {
                    if (!e || e.dead) continue;
                    if (Math.hypot(e.x - bar.x, e.y - bar.z) < 26) {
                        e.vx = (e.vx || 0) * 0.85;
                        e.vy = (e.vy || 0) * 0.85;
                        bar.hp -= dt * 0.8;
                    }
                }
            }
        }

        buildDungeonLayer() {
            this.clearDungeon();
            // Theme hook: resolve the active story mission's dungeonTheme
            // (shared missions carry it; currentMission is set after the
            // first build, so read the selected id first). generate() falls
            // back to stone_crypt when no theme resolves (backward compat).
            var missionTheme = null;
            this.dungeonBossType = null;
            try {
                var mid = this.selectedStoryMissionId || (this.currentMission && this.currentMission.id);
                if (mid && window.GraveGainStoryEngine) {
                    var m = window.GraveGainStoryEngine.getMission(mid);
                    if (m) { missionTheme = m.dungeonTheme || null; this.dungeonBossType = m.bossType || null; }
                } else if (this.currentMission && this.currentMission.dungeonTheme) {
                    missionTheme = this.currentMission.dungeonTheme;
                    this.dungeonBossType = this.currentMission.bossType || null;
                }
            } catch (_) { /* offline/file:// without shared missions: classic crypt */ }
            this.dungeon = this.generator.generate(this.floorIndex, missionTheme);
            this.hordeTimer = 35;
            this.hordeEncounter = null;
            this.hordeEventsThisFloor = 0;
            this.dungeonTheme = this.dungeon.theme;
            // Atmosphere hook: fog + background + ambient follow the theme.
            try {
                var atm = this.dungeon.atmosphere;
                if (atm) {
                    if (this.scene.fog) { this.scene.fog.color.setHex(atm.fogColor); this.scene.fog.density = atm.fogDensity; }
                    this.scene.background = new THREE.Color(atm.fogColor);
                    if (this.ambientLight) this.ambientLight.color.setHex(atm.ambientColor);
                    // Per-area accent wash: rim light leans halfway toward
                    // the theme accent so silhouettes pick up area color.
                    try {
                        if (this.rimLight && atm.accentColor !== undefined) {
                            this.rimLight.color.setHex(0x88bbee).lerp(new THREE.Color(atm.accentColor), 0.45);
                        }
                    } catch (_) { /* rim tint is garnish */ }
                }
            } catch (_) {}
            // Depth grade: deeper layers run denser, blood-violet fog over the theme base.
            try { this.applyDepthFogGrade(); } catch (_) { /* theme fog stands */ }

            // Spawn player in spawn room
            this.player.x = this.dungeon.spawnRoom.cx * 48 + 24;
            this.player.y = this.dungeon.spawnRoom.cy * 48 + 24;
            this.player.vx = 0;
            this.player.vy = 0;
            this.player.yElevation = 0;
            this.player.platVy = 0;
            this.player.grounded = true;
            // Terraced-floor spawn height: mirrors 3dA (groundHeightAt when the
            // generator provides heights/stepH, else 0). Guarded: 3dB physics
            // exposes ceilingAt/arena helpers but may not define groundHeightAt.
            try {
                const PC = window.GraveGainPhysicsController;
                const gy = (PC && PC.groundHeightAt) ? PC.groundHeightAt(this.dungeon, this.player.x, this.player.y) : 0;
                this.player.gy = gy || 0;
                this.player.yElevation = this.player.gy;
            } catch (_) { this.player.gy = 0; }
            this.companion?.place(this);

            const wallHeight = this.dungeon.arena?.ceiling || this.dungeon.ceiling;
            const wallGeo = new THREE.BoxGeometry(48, wallHeight, 48);
            const wallMat = new THREE.MeshStandardMaterial({ map: this.textures.wall, roughness: 0.86, metalness: 0.06 });

            // Thick flagstone slabs (not paper planes) so floors read solid
            // and match the chunky concept-art masonry.
            const FLOOR_THICK = 6;
            const floorGeo = new THREE.BoxGeometry(48, FLOOR_THICK, 48);
            const floorMat = new THREE.MeshStandardMaterial({ map: this.textures.floor, roughness: 0.9, metalness: 0.04 });

            const ceilGeo = new THREE.PlaneGeometry(48, 48);
            const ceilMat = new THREE.MeshStandardMaterial({ map: this.textures.ceiling, roughness: 0.92, metalness: 0.04 });

            const waterMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x1e40af, emissiveIntensity: 0.55, transparent: true, opacity: 0.75, roughness: 0.12, metalness: 0.35 });
            const poisonMat = new THREE.MeshStandardMaterial({ color: 0x15803d, emissive: 0x16a34a, emissiveIntensity: 0.5, transparent: true, opacity: 0.7, roughness: 0.22, metalness: 0.2 });

            // Per-theme floor/wall tint (multiplied over the base stone maps).
            try {
                if (ProceduralTextures.themeTint && this.dungeon.theme) {
                    const tint = ProceduralTextures.themeTint(this.dungeon.theme);
                    if (tint) { wallMat.color.setHex(tint.wall); floorMat.color.setHex(tint.floor); }
                }
            } catch (_) {}

            // Instanced tile layer: one draw call per material instead of one
            // Mesh per tile (a 70x70 grid created thousands of meshes before).
            // frustumCulled is off because a single instanced mesh spans the
            // whole dungeon and r128 cannot compute its bounds reliably.
            let wallCount = 0, openCount = 0, waterCount = 0, poisonCount = 0;
            const hazardCodes = {};
            for (let x = 0; x < this.dungeon.gridSize; x++) {
                for (let y = 0; y < this.dungeon.gridSize; y++) {
                    const tile = this.dungeon.grid[x][y];
                    if (tile === 1) wallCount++;
                    else {
                        openCount++;
                        if (tile === 2) waterCount++;
                        else if (tile === 3) poisonCount++;
                        else if (tile >= 4) hazardCodes[tile] = (hazardCodes[tile] || 0) + 1;
                    }
                }
            }

            const overlayGeo = new THREE.PlaneGeometry(48, 48);
            const wallInst = wallCount > 0 ? new THREE.InstancedMesh(wallGeo, wallMat, wallCount) : null;
            const floorInst = openCount > 0 ? new THREE.InstancedMesh(floorGeo, floorMat, openCount) : null;
            const ceilInst = openCount > 0 ? new THREE.InstancedMesh(ceilGeo, ceilMat, openCount) : null;
            const waterInst = waterCount > 0 ? new THREE.InstancedMesh(overlayGeo, waterMat, waterCount) : null;
            const poisonInst = poisonCount > 0 ? new THREE.InstancedMesh(overlayGeo, poisonMat, poisonCount) : null;
            // Extended theme hazard overlays (tiles 4-9), colored from the
            // generator's hazardLegend export; emissive for lava/crystal/sparkite.
            const hazardLegend = this.dungeon.hazardLegend || {};
            const hazardInsts = [];
            Object.keys(hazardCodes).forEach((codeStr) => {
                const code = parseInt(codeStr, 10);
                const entry = hazardLegend[code] || { color: 0xffffff };
                const hMat = new THREE.MeshStandardMaterial({
                    color: entry.color, roughness: 0.32, metalness: 0.3,
                    emissive: entry.emissive ? entry.color : 0x000000,
                    emissiveIntensity: entry.emissive ? 0.9 : 0,
                    transparent: true, opacity: 0.85
                });
                const inst = new THREE.InstancedMesh(overlayGeo, hMat, hazardCodes[code]);
                inst.frustumCulled = false;
                hazardInsts.push({ code, inst, i: 0 });
            });
            [wallInst, floorInst, ceilInst, waterInst, poisonInst].forEach(inst => {
                if (inst) inst.frustumCulled = false;
            });

            const dummy = new THREE.Object3D();
            // Terraced floors plus vaulted ceilings. Walls grow to the highest
            // neighboring vault so nave crowns and corridor ribs stay sealed.
            const stepH = this.dungeon.stepH || 24;
            const gs = this.dungeon.gridSize;
            const tileH = (x, y) => {
                if (x < 0 || y < 0 || x >= gs || y >= gs) return 0;
                return (this.dungeon.heights ? (this.dungeon.heights[y * gs + x] || 0) : 0) * stepH;
            };
            const tileCeil = (x, y) => this.physics.ceilingAt(this.dungeon, x * 48 + 24, y * 48 + 24);
            const wallBaseAt = (x, y) => {
                let lo = Infinity, hiCeil = -Infinity;
                const nb = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
                for (const [dx, dy] of nb) {
                    const nx = x + dx, ny = y + dy;
                    if (nx < 0 || ny < 0 || nx >= gs || ny >= gs) continue;
                    if (this.dungeon.grid[nx][ny] === 1) continue;
                    const h = tileH(nx, ny);
                    const c = tileCeil(nx, ny);
                    if (h < lo) lo = h;
                    if (c > hiCeil) hiCeil = c;
                }
                if (lo === Infinity) { lo = 0; hiCeil = wallHeight; }
                return { base: lo - 4, top: Math.max(lo + wallHeight, hiCeil) + 4 };
            };
            const riserGeo = new THREE.BoxGeometry(48, 1, 5);
            const riserMat = new THREE.MeshStandardMaterial({
                map: this.textures.wall, color: 0x3a4550, roughness: 0.92, metalness: 0.05
            });
            const riserInst = openCount > 0 ? new THREE.InstancedMesh(riserGeo, riserMat, openCount * 4) : null;
            const soffitInst = openCount > 0 ? new THREE.InstancedMesh(riserGeo, wallMat, openCount * 4) : null;
            if (riserInst) { riserInst.frustumCulled = false; riserInst.count = 0; }
            if (soffitInst) { soffitInst.frustumCulled = false; soffitInst.count = 0; }
            let rii = 0, sii = 0;
            const faceDirs = [[1, 0, Math.PI / 2], [-1, 0, Math.PI / 2], [0, 1, 0], [0, -1, 0]];
            let wi = 0, oi = 0, wai = 0, poi = 0;
            for (let x = 0; x < this.dungeon.gridSize; x++) {
                for (let y = 0; y < this.dungeon.gridSize; y++) {
                    const tile = this.dungeon.grid[x][y];
                    const tx = x * 48 + 24;
                    const ty = y * 48 + 24;
                    const gh = tileH(x, y);

                    if (tile === 1) {
                        const span = wallBaseAt(x, y);
                        dummy.position.set(tx, span.base + (span.top - span.base) / 2, ty);
                        dummy.rotation.set(0, 0, 0);
                        dummy.scale.set(1, (span.top - span.base) / wallHeight, 1);
                        dummy.updateMatrix();
                        dummy.scale.set(1, 1, 1);
                        wallInst.setMatrixAt(wi++, dummy.matrix);
                    } else {
                        // Floor slab: top face sits on terrace height.
                        dummy.position.set(tx, gh - FLOOR_THICK / 2, ty);
                        dummy.rotation.set(0, 0, 0);
                        dummy.scale.set(1, 1, 1);
                        dummy.updateMatrix();
                        floorInst.setMatrixAt(oi, dummy.matrix);

                        // Vaulted ceiling (absolute world height, already includes the terrace).
                        const ch = tileCeil(x, y);
                        dummy.position.set(tx, ch, ty);
                        dummy.rotation.set(Math.PI / 2, 0, 0);
                        dummy.scale.set(1, 1, 1);
                        dummy.updateMatrix();
                        ceilInst.setMatrixAt(oi++, dummy.matrix);

                        for (let rd = 0; rd < faceDirs.length; rd++) {
                            const nx = x + faceDirs[rd][0];
                            const ny = y + faceDirs[rd][1];
                            if (nx < 0 || ny < 0 || nx >= gs || ny >= gs) continue;
                            if (this.dungeon.grid[nx][ny] === 1) continue;
                            const nh = tileH(nx, ny);
                            if (riserInst && nh > gh && rii < openCount * 4) {
                                const dh = nh - gh;
                                dummy.position.set(tx + faceDirs[rd][0] * 22.5, gh + dh / 2, ty + faceDirs[rd][1] * 22.5);
                                dummy.rotation.set(0, faceDirs[rd][2], 0);
                                dummy.scale.set(1, dh + 2, 1);
                                dummy.updateMatrix();
                                dummy.scale.set(1, 1, 1);
                                riserInst.setMatrixAt(rii++, dummy.matrix);
                            }
                            const nCeil = tileCeil(nx, ny);
                            if (soffitInst && nCeil > ch && sii < openCount * 4) {
                                const dCeil = nCeil - ch;
                                dummy.position.set(tx + faceDirs[rd][0] * 22.5, ch + dCeil / 2, ty + faceDirs[rd][1] * 22.5);
                                dummy.rotation.set(0, faceDirs[rd][2], 0);
                                dummy.scale.set(1, dCeil + 2, 1);
                                dummy.updateMatrix();
                                dummy.scale.set(1, 1, 1);
                                soffitInst.setMatrixAt(sii++, dummy.matrix);
                            }
                        }

                        if (tile === 2) {
                            dummy.position.set(tx, gh + 0.4, ty);
                            dummy.rotation.set(-Math.PI / 2, 0, 0);
                            dummy.updateMatrix();
                            waterInst.setMatrixAt(wai++, dummy.matrix);
                        } else if (tile === 3) {
                            dummy.position.set(tx, gh + 0.4, ty);
                            dummy.rotation.set(-Math.PI / 2, 0, 0);
                            dummy.updateMatrix();
                            poisonInst.setMatrixAt(poi++, dummy.matrix);
                        } else if (tile >= 4) {
                            for (let hi = 0; hi < hazardInsts.length; hi++) {
                                if (hazardInsts[hi].code === tile) {
                                    dummy.position.set(tx, gh + 0.4, ty);
                                    dummy.rotation.set(-Math.PI / 2, 0, 0);
                                    dummy.updateMatrix();
                                    hazardInsts[hi].inst.setMatrixAt(hazardInsts[hi].i++, dummy.matrix);
                                    break;
                                }
                            }
                        }
                    }
                }
            }
            if (riserInst) {
                riserInst.count = rii;
                riserInst.instanceMatrix.needsUpdate = true;
            }
            if (soffitInst) {
                soffitInst.count = sii;
                soffitInst.instanceMatrix.needsUpdate = true;
            }
            [wallInst, floorInst, ceilInst, waterInst, poisonInst, riserInst, soffitInst].forEach(inst => {
                if (!inst) return;
                inst.userData.babylonStaticTiles = !inst.material.transparent;
                inst.instanceMatrix.needsUpdate = true;
                this.scene.add(inst);
                this.mapMeshes.push(inst);
            });
            hazardInsts.forEach(h => {
                h.inst.instanceMatrix.needsUpdate = true;
                this.scene.add(h.inst);
                this.mapMeshes.push(h.inst);
            });

            // Bring the shared GraveGain temple flora, runework, rubble,
            // room silhouettes, and ambient motes into 3dB as well.
            if (window.LevelDecor?.build) {
                const decorStart = this.mapMeshes.length;
                try {
                    window.LevelDecor.build({
                        scene: this.scene,
                        dungeon: this.dungeon,
                        mapMeshes: this.mapMeshes,
                        gfxPreset: this.gfxPreset,
                        lightBudget: Math.max(4, Math.floor(((this.gfxPreset?.lightCount) || 8) * 0.7))
                    });
                    const heights = this.dungeon.heights;
                    const size = this.dungeon.gridSize;
                    const step = this.dungeon.stepH || 24;
                    for (const mesh of this.mapMeshes.slice(decorStart)) {
                        if (!mesh?.position || mesh.userData?.lifted || mesh.isInstancedMesh || mesh.isGridHelper || mesh.isLineSegments) continue;
                        const tx = Math.floor(mesh.position.x / 48), ty = Math.floor(mesh.position.z / 48);
                        if (heights && tx >= 0 && ty >= 0 && tx < size && ty < size) {
                            const elevation = (heights[ty * size + tx] || 0) * step;
                            if (elevation) mesh.position.y += elevation;
                        }
                    }
                } catch (_) { /* optional scenery must not prevent floor generation */ }
            }

            if (this.dungeon.arena) {
                // Weathered stone decks (no neon emissive boxes).
                const deckMats = [
                    new THREE.MeshStandardMaterial({ map: this.textures.floor, color: 0x6a7884, roughness: 0.9, metalness: 0.05 }),
                    new THREE.MeshStandardMaterial({ map: this.textures.floor, color: 0x7a6a58, roughness: 0.88, metalness: 0.06 }),
                    new THREE.MeshStandardMaterial({ map: this.textures.wall, color: 0x5c6570, roughness: 0.91, metalness: 0.05 })
                ];
                for (const surface of this.dungeon.arena.surfaces) {
                    const geometry = new THREE.BoxGeometry(
                        Math.max(2, surface.maxX - surface.minX),
                        Math.max(4, surface.top - surface.bottom),
                        Math.max(2, surface.maxZ - surface.minZ)
                    );
                    const material = deckMats[Math.max(0, (surface.level || 1) - 1) % deckMats.length];
                    const mesh = new THREE.Mesh(geometry, material);
                    mesh.position.set((surface.minX + surface.maxX) / 2, (surface.top + surface.bottom) / 2, (surface.minZ + surface.maxZ) / 2);
                    this.scene.add(mesh);
                    this.mapMeshes.push(mesh);
                    this.arenaMeshes.push(mesh);
                }
                const balcony = this.dungeon.arena.surfaces[1];
                this.spawnWeaponLoot((balcony.minX + balcony.maxX) / 2, (balcony.minZ + balcony.maxZ) / 2, balcony.top);
                for (const room of this.dungeon.arena.overlookRooms) {
                    const roomBase = (room.level || 0) * (this.dungeon.stepH || 24);
                    const x = (room.x + room.w / 2) * 48 + 100;
                    const z = (room.y + room.h / 2) * 48;
                    const supply = new LootItem(x, z, 'ammo', 28);
                    supply.elevation = 84 + roomBase;
                    supply.group3d.position.y = supply.elevation;
                    this.scene.add(supply.group3d);
                    this.loot.push(supply);
                }
                for (const [roomIndex, room] of this.dungeon.arena.overlookRooms.entries()) {
                    if (roomIndex % 4 === 2) continue;
                    const roomBase = (room.level || 0) * (this.dungeon.stepH || 24);
                    const roomX = (room.x + room.w / 2) * 48;
                    const roomZ = (room.y + room.h / 2) * 48;
                    const x = roomIndex % 2 === 0 ? roomX + 7 : roomX - 96;
                    const z = roomIndex % 2 === 0 ? roomZ - 88 : roomZ + 86;
                    const highSupply = new LootItem(x, z, 'ammo', 42);
                    highSupply.elevation = 126 + roomBase;
                    highSupply.verticalRouteSupply = true;
                    highSupply.group3d.position.y = highSupply.elevation;
                    this.scene.add(highSupply.group3d);
                    this.loot.push(highSupply);
                }
                const pad = this.dungeon.arena.launchPad;
                const padBase = pad.baseY || 0;
                const addPadMark = (geometry, x, y, z, color) => {
                    const marker = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
                    marker.rotation.x = -Math.PI / 2;
                    marker.position.set(x, y, z);
                    this.scene.add(marker);
                    this.mapMeshes.push(marker);
                };
                addPadMark(new THREE.RingGeometry(8, pad.radius, 24), pad.x, padBase + 1.2, pad.z, 0xc4a070);
                addPadMark(new THREE.CircleGeometry(5, 3, Math.PI / 2), pad.x, padBase + 1.3, pad.z, 0xc4a070);
                addPadMark(new THREE.RingGeometry(7, 10, 24), pad.landingX, pad.landingHeight + 0.35, pad.landingZ, 0xc4a070);
            }

            // Soft ceiling vignette only — skip the debug GridHelper so the
            // crypt reads like concept art instead of a greybox prototype.
            try {
                const presetName = (this.gfxPreset && this.gfxPreset.name) || 'balanced';
                if (presetName !== 'potato' && presetName !== 'low') {
                    try { ceilMat.color.setHex(0x4a4a58); } catch (_) {}
                }
            } catch (_) { /* garnish only */ }

            // Spawn Torches, Props & Enemies in rooms
            // Campaign curve is folded in here (endless = x1, untouched).
            // Soft cap: past depth 30 the curve plateaus so endless stays hard but finite.
            const diffScale = (1.0 + (Math.min(this.floorIndex, 30) * 0.18)) * this.getMissionScaleMult();
            const difficulty = DifficultyData[this.difficulty] || DifficultyData.normal;
            this.buildCastleDecorations(wallHeight);
            // Emissive pulse: theme hazard overlays (lava/crystal/sparkite)
            // breathe with the rune/basin/ember registry. Appended AFTER
            // buildCastleDecorations, which rebuilds the base registry.
            try {
                hazardInsts.forEach((h, hi) => {
                    const mat = h && h.inst && h.inst.material;
                    if (mat && mat.emissive && mat.emissiveIntensity > 0) {
                        this._pulseMats.push({ m: mat, base: mat.emissiveIntensity || 0.9, amp: 0.28, speed: 2.4 + hi * 0.5, phase: hi * 1.7 });
                    }
                });
            } catch (_) { /* hazard pulse is garnish */ }

            const spawnStepH = this.dungeon.stepH || 24;
            this.dungeon.rooms.forEach((room, roomIdx) => {
                // Spawn torch on room wall. PointLights are capped by the
                // graphics preset (lightCount); every room still gets its
                // flame sprite so potato keeps the look without the cost.
                const torchX = room.cx * 48 + 24;
                const torchZ = room.y * 48 + 4;
                // Torches ride the room's height level (mirrors 3dA).
                const torchY = 36 + (room.level || 0) * spawnStepH;
                const lightBudget = (this.gfxPreset && this.gfxPreset.lightCount) || 8;
                let torchLight = null;
                // Per-torch hue variance: each flame picks its own ember tone.
                const huePalette = [0xff9922, 0xffaa33, 0xff8822, 0xffb347, 0xff7b1a];
                const torchHue = huePalette[(Math.random() * huePalette.length) | 0];
                if (roomIdx < lightBudget) {
                    torchLight = new THREE.PointLight(torchHue, 1.8, 120, 1.6);
                    torchLight.position.set(torchX, torchY, torchZ + 12);
                    this.scene.add(torchLight);
                }

                const torchSprite = ProceduralTextures.createTorchFlameSprite();
                torchSprite.position.set(torchX, torchY, torchZ + 12);
                try { torchSprite.material.color.setHex(torchHue); } catch (_) {}
                this.scene.add(torchSprite);

                // Additive translucent glow cone under the flame: mesh-only,
                // no extra lights. Shared geometry/material; gated off
                // potato/low where every draw call counts.
                let glowCone = null;
                try {
                    const presetName = (this.gfxPreset && this.gfxPreset.name) || 'balanced';
                    if (torchLight && presetName !== 'potato' && presetName !== 'low') {
                        if (!this._glowConeGeo) {
                            this._glowConeGeo = new THREE.ConeGeometry(26, 64, 10, 1, true);
                        }
                        if (!this._glowConeMat) {
                            this._glowConeMat = new THREE.MeshBasicMaterial({
                                color: 0xff9a3c, transparent: true, opacity: 0.07,
                                depthWrite: false, blending: THREE.AdditiveBlending,
                                side: THREE.DoubleSide
                            });
                        }
                        glowCone = new THREE.Mesh(this._glowConeGeo, this._glowConeMat);
                        glowCone.position.set(torchX, torchY - 34, torchZ + 12);
                        this.scene.add(glowCone);
                        this.mapMeshes.push(glowCone);
                    }
                } catch (_) { glowCone = null; }

                this.torches.push({ light: torchLight, sprite: torchSprite, cone: glowCone, baseIntensity: 1.8, seed: Math.random() * 10, hue: torchHue, _flick: 0 });

                // Per-area accent light: one cool theme-tinted fill per large
                // room so areas read differently at a glance. Mesh-only
                // sprites/cones carry potato/low; real lights stay budgeted.
                try {
                    const presetName2 = (this.gfxPreset && this.gfxPreset.name) || 'balanced';
                    const atm2 = this.dungeon && this.dungeon.atmosphere;
                    if (presetName2 !== 'potato' && presetName2 !== 'low' && atm2 && room.w >= 8 && room.h >= 8) {
                        const budget = (this.gfxPreset && this.gfxPreset.lightCount) || 8;
                        if (this._accentLights.length < Math.max(2, Math.floor(budget / 2))) {
                            const accent = new THREE.PointLight(atm2.accentColor !== undefined ? atm2.accentColor : 0x88bbee, 1.1, 190, 1.7);
                            accent.position.set(rcx0(room), 52 + (room.level || 0) * spawnStepH, rcz0(room));
                            this.scene.add(accent);
                            this._accentLights.push(accent);
                        }
                    }
                } catch (_) { /* accent light is garnish */ }
                function rcx0(rm) { return (rm.x + rm.w / 2) * 48 + 24; }
                function rcz0(rm) { return (rm.y + rm.h / 2) * 48 + 24; }

                // Light pool: additive floor decal under the torch flame.
                // Mesh-only, shared geometry, one cached material per theme
                // glow color. Gated off potato/low where decals cost.
                try {
                    const presetName3 = (this.gfxPreset && this.gfxPreset.name) || 'balanced';
                    const atm3 = this.dungeon && this.dungeon.atmosphere;
                    if (presetName3 !== 'potato' && presetName3 !== 'low' && atm3) {
                        if (!this._lightPoolGeo) this._lightPoolGeo = new THREE.CircleGeometry(30, 20);
                        const glowHex = atm3.glowColor !== undefined ? atm3.glowColor : 0xff9a3c;
                        if (!this._lightPoolMats[glowHex]) {
                            this._lightPoolMats[glowHex] = new THREE.MeshBasicMaterial({
                                color: glowHex, transparent: true, opacity: 0.10,
                                depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
                            });
                        }
                        const pool = new THREE.Mesh(this._lightPoolGeo, this._lightPoolMats[glowHex]);
                        pool.rotation.x = -Math.PI / 2;
                        pool.position.set(torchX, torchY - 34 + 0.5, torchZ + 12);
                        this.scene.add(pool);
                        this.mapMeshes.push(pool);
                        this._lightPools.push({ mesh: pool, base: 0.10, seed: Math.random() * 10 });
                    }
                } catch (_) { /* pool decal is garnish */ }

                if (room.type === 'spawn' || room.type === 'safespace') return;

                if (room.type === 'boss') {
                    // Mission boss override: shared-mission bossType plus the
                    // campaign pack's bossHpMult / bossDisplay. The AAA boss FX
                    // (aaa/40-fx-boss.js) exposes no public API - it polls
                    // game.activeBoss on tick - so setting the boss plus the
                    // boss bar here IS the integration; its letterbox intro,
                    // name slam and slow-mo slay fire automatically.
                    let bossName = 'ANCIENT BONE GOLIATH';
                    let bossBanner = null;
                    let bossHpMult = 1;
                    try {
                        const m = this.currentMission || null;
                        let extra = (m && m._campaign && typeof m._campaign === 'object') ? m._campaign : null;
                        if (!extra && m && window.GraveGainCampaign &&
                            typeof window.GraveGainCampaign.getExtra === 'function') {
                            extra = window.GraveGainCampaign.getExtra(m.id) || null;
                        }
                        if (m && m.bossType) bossName = String(m.bossType).toUpperCase();
                        if (extra) {
                            if (extra.bossDisplay && extra.bossDisplay.name) {
                                bossName = String(extra.bossDisplay.name).toUpperCase();
                            }
                            const hm = Number(extra.bossHpMult);
                            if (isFinite(hm) && hm > 0) bossHpMult = hm;
                            if (extra.bossDisplay && extra.bossDisplay.banner) {
                                bossBanner = String(extra.bossDisplay.banner);
                            }
                        }
                    } catch (_) { /* defaults stand; endless keeps Goliath */ }
                    // Spawn Floor Boss via the enemy factory: mission bossType
                    // selects per-boss stats + visual variant (wings, tanks,
                    // rotor...). Unknown names fall back to the Goliath.
                    let boss = null;
                    if (EnemyEntity.spawnForBoss) {
                        boss = EnemyEntity.spawnForBoss(bossName, room.cx * 48 + 24, room.cy * 48 + 24, diffScale, difficulty);
                        if (bossHpMult !== 1) { boss.maxHp *= bossHpMult; boss.hp = boss.maxHp; }
                    } else {
                        boss = new EnemyEntity({
                            name: bossName,
                            hp: (450 + this.floorIndex * 150) * bossHpMult,
                            dmg: 35,
                            speed: 75,
                            scale: 2.5,
                            isBoss: true,
                            attackInterval: 1.4,
                            hpMultiplier: difficulty.hpMultiplier,
                            damageMultiplier: difficulty.damageMultiplier
                        }, room.cx * 48 + 24, room.cy * 48 + 24, diffScale);
                    }
                    // Boss spawns on the room's floor height (mirrors 3dA gy init).
                    try {
                        const PC = window.GraveGainPhysicsController;
                        const bgy = (PC && PC.groundHeightAt) ? PC.groundHeightAt(this.dungeon, boss.x, boss.y) : ((room.level || 0) * spawnStepH);
                        boss.gy = bgy || 0;
                        if (!boss.elevation) boss.yElevation = boss.gy;
                        if (boss.group3d) boss.group3d.position.y = boss.yElevation || boss.gy || 0;
                    } catch (_) { /* spawn height is best-effort */ }
                    this.scene.add(boss.group3d);
                    this.enemies.push(boss);
                    this.activeBoss = boss;
                    // Boss presence: emissive eye/glow garnish (skipped on
                    // potato). Traversal is guarded; unknown rigs keep their
                    // stock materials. A glow sprite + aura ring sell the
                    // encounter at range.
                    try {
                        const presetName = (this.gfxPreset && this.gfxPreset.name) || 'balanced';
                        if (presetName !== 'potato' && boss.group3d) {
                            boss.group3d.traverse((o) => {
                                try {
                                    if (o && o.isMesh && o.material && o.material.emissive) {
                                        if (o.material.emissiveIntensity !== undefined && o.material.emissiveIntensity < 0.35) {
                                            o.material.emissiveIntensity = 0.35;
                                        }
                                    }
                                } catch (_) {}
                            });
                            if (ProceduralTextures.createGlowSprite) {
                                const aura = ProceduralTextures.createGlowSprite('#a855f7');
                                aura.position.set(0, 44, 0);
                                boss.group3d.add(aura);
                            }
                            if (this.vfx && typeof this.vfx.spawnBossAuraRing === 'function') {
                                this.vfx.spawnBossAuraRing(room.cx * 48 + 24, room.cy * 48 + 24, 0x8b5cf6, 200);
                            }
                        }
                    } catch (_) { /* boss still fights without garnish */ }
                    try { boss._campaignBossApplied = true; } catch (_) {}

                    const bossBar = document.getElementById('bossBarContainer');
                    if (bossBar) bossBar.classList.remove('hidden');
                    try {
                        const bossNameEl = document.getElementById('bossName');
                        if (bossNameEl) bossNameEl.textContent = bossName;
                    } catch (_) { /* DOM may be missing */ }
                    this.audio.playSfx('boss_roar');
                    this.combatText.showBanner(bossBanner || `⚠️ BOSS ENCOUNTER: ${bossName} ⚠️`);
                    return;
                }

                // Spawn props: dressing sits on the room's floor height
                // (mirrors 3dA prop.group3d.position.y = level * stepH).
                const propBaseY = (room.level || 0) * spawnStepH;
                if (Math.random() < 0.6) {
                    const px = (room.x + 1) * 48 + 24;
                    const pz = (room.y + 1) * 48 + 24;
                    const prop = new DungeonProp(px, pz, 'crate');
                    prop.group3d.position.y = propBaseY;
                    this.scene.add(prop.group3d);
                    this.props.push(prop);
                }

                // Grand-hall colonnade: solid pillar props down both sides
                // of the long axis (they collide, so runs route around the
                // columns instead of clipping through them).
                if (room.epic === 'grandhall') {
                    const gx0 = room.x * 48;
                    const gx1 = (room.x + room.w) * 48;
                    const gz0 = room.y * 48;
                    const gz1 = (room.y + room.h) * 48;
                    const alongX = room.w >= room.h;
                    const span = (alongX ? gx1 - gx0 : gz1 - gz0) / 2 - 48 * 1.2;
                    const midx = (gx0 + gx1) / 2;
                    const midz = (gz0 + gz1) / 2;
                    for (let step = -span; step <= span + 1; step += 96) {
                        const cxp = alongX ? midx + step : midx;
                        const czp = alongX ? midz : midz + step;
                        if (alongX && (cxp < gx0 + 48 || cxp > gx1 - 48)) continue;
                        if (!alongX && (czp < gz0 + 48 || czp > gz1 - 48)) continue;
                        for (const s of [-1, 1]) {
                            const px = cxp + (alongX ? 0 : 52 * s);
                            const pz = czp + (alongX ? 52 * s : 0);
                            const pillar = new DungeonProp(px, pz, 'pillar');
                            pillar.group3d.position.y = propBaseY;
                            this.scene.add(pillar.group3d);
                            this.props.push(pillar);
                        }
                    }
                }

                if (room.type === 'treasury') {
                    const cx = room.cx * 48 + 24;
                    const cz = room.cy * 48 + 24;
                    const chest = new DungeonProp(cx, cz, 'chest');
                    chest.group3d.position.y = propBaseY;
                    this.scene.add(chest.group3d);
                    this.props.push(chest);
                }

                // Spawn enemies: per-theme mob pool (names route through the
                // enemy variant visuals); legacy random table as fallback.
                const mobCount = room.type === 'graveyard' ? 4 : 2;
                const mobPool = (EnemyEntity.mobsForTheme && this.dungeon.theme)
                    ? EnemyEntity.mobsForTheme(this.dungeon.theme) : null;
                const spawnPoints = window.LevelDecor.enemySpawnPoints(this.dungeon, room, mobCount, this.props);
                const roster = window.LevelDecor.roomEnemyRoster(mobPool, spawnPoints.length);
                for (const [index, { x: ex, y: ey }] of spawnPoints.entries()) {
                    let eData;
                    if (roster[index]) {
                        eData = { ...roster[index] };
                    } else {
                        const rand = Math.random();
                        eData = { name: 'Goblin Skeleton', hp: 25, dmg: 8, speed: 120, scale: 0.8, type: 'skeleton' };
                        if (rand < 0.3) {
                            eData = { name: 'Flying Fire Skull', hp: 16, dmg: 28, speed: 155, scale: 0.9, type: 'skull' };
                        } else if (rand < 0.6) {
                            eData = { name: 'Armored Skeleton', hp: 65, dmg: 14, speed: 85, scale: 1.1, armored: true, type: 'skeleton' };
                        } else if (rand < 0.85) {
                            eData = { name: 'Skeleton Necromancer', hp: 45, dmg: 18, speed: 70, scale: 1.0, type: 'mage' };
                        }
                    }

                    eData.hpMultiplier = difficulty.hpMultiplier;
                    eData.damageMultiplier = difficulty.damageMultiplier;

                    const enemy = new EnemyEntity(eData, ex, ey, diffScale);
                    // Enemies spawn on the room's floor height (mirrors 3dA
                    // groundHeightAt gy init; falls back to room level).
                    try {
                        const PC = window.GraveGainPhysicsController;
                        const egy = (PC && PC.groundHeightAt) ? PC.groundHeightAt(this.dungeon, ex, ey) : ((room.level || 0) * spawnStepH);
                        enemy.gy = egy || 0;
                        if (!enemy.elevation) enemy.yElevation = enemy.gy;
                        if (enemy.group3d) enemy.group3d.position.y = enemy.yElevation || enemy.gy || 0;
                    } catch (_) { /* spawn height is best-effort */ }
                    this.scene.add(enemy.group3d);
                    this.enemies.push(enemy);
                }
            });

            if (this.dungeon.arena) {
                const arena = this.dungeon.arena;
                if (arena.overlookRooms?.length) {
                    const perchIndex = Math.abs(this.floorIndex - 1) % arena.overlookRooms.length;
                    const room = arena.overlookRooms[perchIndex];
                    const roomX = (room.x + room.w / 2) * 48;
                    const roomZ = (room.y + room.h / 2) * 48;
                    const hasUpperPerch = perchIndex % 4 !== 2;
                    const perch = hasUpperPerch
                        ? (perchIndex % 2 === 0
                            ? { x: roomX + 7, z: roomZ - 88, elevation: 126 }
                            : { x: roomX - 96, z: roomZ + 86, elevation: 126 })
                        : { x: roomX + 100, z: roomZ, elevation: 84 };
                    const lookout = new EnemyEntity({
                        name: 'HIGH-GROUND WATCHER', type: 'mage', isLookout: true,
                        hp: 42, dmg: 10, speed: 0, scale: 0.94, elevation: perch.elevation,
                        hpMultiplier: difficulty.hpMultiplier, damageMultiplier: difficulty.damageMultiplier
                    }, perch.x, perch.z, diffScale);
                    this.scene.add(lookout.group3d);
                    this.enemies.push(lookout);
                }
                const entry = arena.pursuitRoute[0];
                const guard = new EnemyEntity({
                    name: 'BALCONY WARDEN', type: 'skeleton', elite: true, armored: true, arenaPursuer: true,
                    hp: 105, dmg: 16, speed: 145, scale: 1.05,
                    hpMultiplier: difficulty.hpMultiplier, damageMultiplier: difficulty.damageMultiplier
                }, entry.x, entry.z, diffScale);
                this.scene.add(guard.group3d);
                this.enemies.push(guard);
                const { room } = arena;
                this.arenaEncounter = {
                    phase: 'approach', room, guard, difficulty, diffScale,
                    waveNumber: 0, wave: [],
                    entrances: [
                        { x: (room.x + 1) * 48 + 24, z: (room.y + 1) * 48 + 24 },
                        { x: (room.x + room.w - 2) * 48 + 24, z: (room.y + room.h - 2) * 48 + 24 }
                    ]
                };
            }

            // Safespace exit portal
            const safespace = this.dungeon.rooms.find(r => r.type === 'safespace' || r.type === 'boss');
            if (safespace) {
                const sx = safespace.cx * 48 + 24;
                const sy = safespace.cy * 48 + 24;
                // Exit portal floats above the room's floor height (mirrors 3dA).
                const exitH = (safespace.level || 0) * spawnStepH;
                const arch = window.LevelDecor?.buildExitPortal(sx, exitH, sy, this.dungeon.rooms[0]);
                if (arch) {
                    this.scene.add(arch);
                    this.mapMeshes.push(arch);
                }
                const portal = ProceduralTextures.createEmojiSprite('🌀', 128);
                portal.position.set(sx, exitH + (arch ? 62 : 20), sy);
                this.exitPortal = portal;
                this.lockedExitMarker = ProceduralTextures.createEmojiSprite('🔒', 128);
                this.lockedExitMarker.position.copy(portal.position);
                this.lockedExitMarker.visible = Boolean(this.activeBoss?.hp > 0);
                portal.visible = !this.lockedExitMarker.visible;
                this.scene.add(this.lockedExitMarker);
                this.mapMeshes.push(this.lockedExitMarker);
                this.scene.add(portal);
                this.mapMeshes.push(portal);
                if (safespace.type === 'safespace') {
                    const refuge = ProceduralTextures.createEmojiSprite('✚', 64);
                    refuge.material.color.setHex(0x81f0ae);
                    refuge.position.set(sx, exitH + (arch ? 84 : 44), sy);
                    this.scene.add(refuge);
                    this.mapMeshes.push(refuge);
                }
            }

            if (this.floorIndex === 1) this.placeStarterCache();
            this.updateHUD();
            this.updateStarterCacheHUD();
        }

        refreshBossArmory() {
            const select = document.getElementById('bossArmoryWeapon');
            const selected = select.value;
            const unlocked = unlockedBossWeapons();
            select.replaceChildren(new Option('Standard loadout', ''));
            for (const key of unlocked) {
                const weapon = bossWeapon(key);
                select.add(new Option(`${weapon.name} · ${weapon.traitLabel}`, key));
            }
            for (const weapon of this.favoriteWeapons) {
                select.add(new Option(`★ ${weapon.name}`, weapon.rollId));
            }
            select.value = Array.from(select.options).some(option => option.value === selected) ? selected : '';
            select.disabled = unlocked.length === 0 && this.favoriteWeapons.length === 0;
            document.getElementById('bossArmoryHint').textContent = select.disabled
                ? 'Defeat a boss to unlock its weapon or save a field weapon to bring it on your next run.'
                : 'Bring one bonus weapon alongside your starting weapon.';
            const reroll = document.getElementById('rerollWeapon');
            const prior = reroll.value;
            reroll.replaceChildren(new Option('Choose a saved gun', ''));
            for (const weapon of this.favoriteWeapons) reroll.add(new Option(weapon.name, weapon.rollId));
            if (this.favoriteWeapons.some(weapon => weapon.rollId === prior)) reroll.value = prior;
        }

        updateCompanionDesignerPreview() {
            const chassis = document.getElementById('companionChassis').value;
            const skin = document.getElementById('companionSkin').value;
            const preview = document.getElementById('companionPreview');
            const name = document.getElementById('companionPreviewName');
            const role = document.getElementById('companionPreviewRole');
            const stats = document.getElementById('companionPreviewStats');
            const palettes = {
                glacier: ['#244363', '#6ff5ff'], ember: ['#6b322e', '#ffac57'],
                orchid: ['#4e2d68', '#f5a1ff'], moss: ['#30493c', '#a2f287'],
                void: ['#28264f', '#9b8cff'], sunflare: ['#674321', '#ffd166'],
                deepsea: ['#174e5f', '#55e6cf']
            };
            const [shell, glow] = palettes[skin] || palettes.glacier;
            preview.dataset.chassis = chassis;
            preview.dataset.skin = skin;
            preview.style.setProperty('--bot-shell', shell);
            preview.style.setProperty('--bot-glow', glow);
            preview.classList.toggle('solo', chassis === 'none');
            if (chassis === 'dog') {
                name.textContent = 'Bulwark';
                role.textContent = 'Flaming skull · heavy cannon attacks';
                stats.textContent = '112 integrity · 23 cannon damage · 1 revive';
            } else if (chassis === 'none') {
                name.textContent = 'No companion';
                role.textContent = 'Solo deployment · no bot support';
                stats.textContent = 'No ranged support · no emergency revive';
            } else {
                name.textContent = 'Pounce';
                role.textContent = 'Crystal moth · fast pulse attacks';
                stats.textContent = '72 integrity · 7 pulse damage · 1 revive';
            }
        }

        toggleFavoriteWeapon() {
            const weapon = this.weaponInventory[this.activeWeaponIndex];
            if (!weapon?.rollId || weapon.rollId.startsWith('boss:')) return;
            const selected = this.favoriteWeapons.some(saved => saved.rollId === weapon.rollId);
            if (!selected && this.favoriteWeapons.length >= FAVORITE_WEAPON_LIMIT) {
                this.combatText.showBanner('FAVORITES FULL · REMOVE A SAVED GUN FIRST');
                return;
            }
            const favorites = this.favoriteWeapons.filter(saved => saved.rollId !== weapon.rollId);
            if (!selected) {
                const { ammo, reserveAmmo, secondaryAmmo, secondaryReserveAmmo, secondaryNextFireAt, heat, heatShotAt, ...snapshot } = weapon;
                snapshot.automatic = FPS_WEAPONS.find(base => base.id === snapshot.id).automatic;
                favorites.push(snapshot);
            }
            const previous = this.favoriteWeapons;
            this.favoriteWeapons = favorites;
            if (!this.saveSave()) {
                this.favoriteWeapons = previous;
                this.combatText.showBanner('ARMORY STORAGE UNAVAILABLE');
                return;
            }
            this.refreshBossArmory();
            this.updateWeaponHUD();
            this.combatText.showBanner(selected ? 'FAVORITE REMOVED' : 'WEAPON SAVED TO ARMORY');
        }

        rerollFavoriteBarrel() {
            const select = document.getElementById('rerollWeapon');
            const result = document.getElementById('rerollWeaponResult');
            const index = this.favoriteWeapons.findIndex(weapon => weapon.rollId === select.value);
            if (index < 0) {
                result.textContent = 'Choose a saved gun first.';
                return;
            }
            if (this.gold < BARREL_REROLL_COST) {
                result.textContent = `Need ${BARREL_REROLL_COST} gold. You have ${this.gold}.`;
                return;
            }
            const original = this.favoriteWeapons[index];
            const [, , maker, barrel, feed] = original.rollId.split(':').map((part, i) => i > 1 ? Number(part) : part);
            const base = FPS_WEAPONS.find(weapon => weapon.id === original.id);
            if (!base || !ROLL_MAKERS[maker] || !ROLL_FEEDS[feed] || !ROLL_BARRELS[barrel]) return;
            const candidates = ROLL_BARRELS.flatMap((_, next) => {
                if (next === barrel) return [];
                const weapon = rollWeapon(base, maker, next, feed, original.rarity || 'common');
                return this.favoriteWeapons.some(saved => saved.rollId === weapon.rollId) ? [] : [weapon];
            });
            if (!candidates.length) {
                result.textContent = 'The other barrel rolls are already in your armory.';
                return;
            }
            const replacement = candidates[Math.floor(Math.random() * candidates.length)];
            const previous = this.favoriteWeapons;
            this.favoriteWeapons = previous.slice();
            this.favoriteWeapons[index] = replacement;
            this.gold -= BARREL_REROLL_COST;
            if (!this.saveSave()) {
                this.favoriteWeapons = previous;
                this.gold += BARREL_REROLL_COST;
                result.textContent = 'Armory storage unavailable. Gold refunded.';
                return;
            }
            this.refreshBossArmory();
            select.value = replacement.rollId;
            result.textContent = `New barrel: ${ROLL_BARRELS[replacement.parts.barrel]}. ${this.gold} gold left.`;
            this.audio.playSfx('loot', 1.2);
        }

        placeStarterCache() {
            const x = this.player.x;
            const z = this.player.y - 42;
            const options = STARTER_CACHE_CHOICES.map(({ id, role }) => ({
                weapon: rollWeapon(FPS_WEAPONS.find(weapon => weapon.id === id)),
                role
            }));
            const marker = new LootItem(x, z, 'weapon', 1, options[0]?.weapon || null);
            if (!marker.weaponModel) marker.sprite.scale.multiplyScalar(1.55);
            this.scene.add(marker.group3d);
            this.starterCache = {
                marker,
                options
            };
        }

        starterCacheInReach() {
            const marker = this.starterCache?.marker;
            return marker && !this.player.isDead && Math.abs(this.player.yElevation) <= 14 &&
                Math.hypot(this.player.x - marker.x, this.player.y - marker.y) <= 72 &&
                this.hasBlastLineOfSight(this.player.x, this.player.y, marker.x, marker.y, this.player.yElevation + 18, 8);
        }

        updateStarterCacheHUD() {
            const card = this.cacheDialog;
            if (!this.starterCacheInReach()) {
                this.cacheDismissed = false;
                card.close();
                return;
            }
            if (card.open || this.cacheDismissed || this.isPaused || this.isTurnProcessing || this.weaponSwapTimer > 0) return;
            const full = this.weaponInventory.length >= WEAPON_SLOT_LIMIT;
            card.firstElementChild.textContent = full ? 'Field Cache · Replace Equipped Weapon' : 'Field Cache · Choose One Weapon';
            this.starterCache.options.forEach(({ weapon, role }, index) => {
                const label = `${index + 5}. ${weapon.name} · ${role} · ${weapon.traitLabel}${weapon.behaviorLabel ? ` · ${weapon.behaviorLabel}` : ''}`;
                const button = card.children[index + 1];
                if (button.textContent !== label) button.textContent = label;
                button.title = [weapon.rarityName, weapon.traitLabel, weapon.behaviorDescription,
                    `Sustained budget ${Math.round((weapon.rollBudget || 1) * 100)}%`].filter(Boolean).join(' · ');
            });
            this.input.mouse.click = false;
            this.input.mouse.fireDown = false;
            this.input.mouse.lookDrag = false;
            exitPointerLockSafely();
            card.showModal();
        }

        claimStarterWeapon(index) {
            if (!this.cacheDialog.open || this.isTurnProcessing || this.weaponSwapTimer > 0 || !this.starterCacheInReach()) return false;
            const choice = this.starterCache.options[index];
            if (!choice) return false;
            const { marker } = this.starterCache;
            const full = this.weaponInventory.length >= WEAPON_SLOT_LIMIT;
            if (full && !this.weaponInventory[this.activeWeaponIndex]) return false;
            const loot = this.spawnLoadedWeapon(marker.x, marker.y, choice.weapon);
            if (full && !this.weaponInventory.some(weapon => weapon.rollId === choice.weapon.rollId)) {
                this.replaceEquippedWithDrop(loot);
            } else {
                this.collectLoot(loot);
            }
            marker.destroy();
            this.starterCache = null;
            this.updateStarterCacheHUD();
            return true;
        }

        updateArenaEncounter(dt) {
            const encounter = this.arenaEncounter;
            if (!encounter || encounter.phase === 'done' || dt <= 0) return;
            const { room, guard, entrances, difficulty, diffScale } = encounter;
            const { x, y } = this.player;
            const inside = x >= room.x * 48 && x < (room.x + room.w) * 48 &&
                y >= room.y * 48 && y < (room.y + room.h) * 48;
            if (encounter.phase === 'wave') {
                if (encounter.wave.some(enemy => enemy.hp > 0)) return;
                if (encounter.waveNumber < 2) {
                    encounter.phase = 'breather';
                    encounter.countdown = 2.8;
                    if (inside) {
                        this.combatText.showBanner('BREATHER · SECOND WAVE INBOUND');
                        this.audio.playSfx('loot', 0.72);
                    }
                } else {
                    encounter.phase = 'done';
                    if (inside) {
                        this.combatText.showBanner('REINFORCEMENTS CLEARED');
                        this.audio.playSfx('loot', 0.9);
                    }
                }
                return;
            }
            if (encounter.phase === 'breather') {
                if (!inside) return;
                encounter.countdown -= dt;
                if (encounter.countdown > 0) return;
                encounter.phase = 'warning';
                encounter.countdown = 1.5;
                this.combatText.showBanner('SECOND WAVE · HIGH GROUND + FLANKERS');
                this.audio.playSfx('boss_roar', 0.9);
            }
            if (!inside && encounter.phase !== 'warning') return;
            if (encounter.phase === 'approach') {
                encounter.phase = 'warden';
                this.combatText.showBanner(this.weaponContract
                    ? `WARDEN CONTRACT · ${this.weaponContract.label.toUpperCase()}`
                    : 'WARDEN TERRITORY');
            }
            if (encounter.phase === 'warden' && guard.hp <= 0) {
                encounter.phase = 'warning';
                encounter.countdown = 2.2;
                this.combatText.showBanner('REINFORCEMENTS INBOUND');
                this.audio.playSfx('boss_roar', 1.15);
            }
            if (encounter.phase !== 'warning') return;
            encounter.countdown -= dt;
            if (encounter.countdown > 0) return;
            encounter.phase = 'wave';
            const distance = point => Math.hypot(x - point.x, y - point.z);
            const entry = distance(entrances[0]) > distance(entrances[1]) ? entrances[0] : entrances[1];
            const balcony = this.dungeon.arena.surfaces[1];
            const perchZ = balcony.maxZ - 10;
            const leftPerch = { x: balcony.minX + 15, z: perchZ };
            const rightPerch = { x: balcony.maxX - 15, z: perchZ };
            const perch = distance(leftPerch) > distance(rightPerch) ? leftPerch : rightPerch;
            const wave = encounter.waveNumber === 0 ? [
                { x: entry.x - 18, z: entry.z, spec: { name: 'CRYPT RUNNER', type: 'skeleton', hp: 28, dmg: 8, speed: 180, scale: 0.8 } },
                { x: entry.x + 18, z: entry.z, spec: { name: 'CRYPT RUNNER', type: 'skeleton', hp: 28, dmg: 8, speed: 180, scale: 0.8 } },
                { ...perch, spec: { name: 'ASH LOOKOUT', type: 'mage', hp: 43, dmg: 11, speed: 0, scale: 0.95, isLookout: true, elevation: balcony.top } }
            ] : [
                { x: entry.x - 18, z: entry.z, spec: { name: 'CRYPT BREAKER', type: 'skeleton', hp: 78, dmg: 14, speed: 112, scale: 1.08, armored: true } },
                { x: entry.x + 18, z: entry.z, spec: { name: 'CRYPT RUNNER', type: 'skeleton', hp: 32, dmg: 9, speed: 188, scale: 0.82 } },
                { ...perch, spec: { name: 'ASH LOOKOUT', type: 'mage', hp: 52, dmg: 12, speed: 0, scale: 0.98, isLookout: true, elevation: balcony.top } }
            ];
            encounter.waveNumber++;
            encounter.wave = wave.map(({ x, z, spec }) => {
                const enemy = new EnemyEntity({ ...spec, hpMultiplier: difficulty.hpMultiplier,
                    damageMultiplier: difficulty.damageMultiplier }, x, z, diffScale);
                enemy.state = 'chase';
                this.scene.add(enemy.group3d);
                this.enemies.push(enemy);
                return enemy;
            });
        }

        updateHordeDirector(dt) {
            if (dt <= 0 || !this.player || this.player.isDead || this.isPaused ||
                this.controlMode === 'turnbased' || !this.dungeon) return;
            const encounter = this.hordeEncounter;
            if (encounter) {
                if (encounter.phase === 'wave') {
                    if (encounter.wave.some(enemy => enemy.hp > 0)) return;
                    if (encounter.wavesRemaining > 0) {
                        encounter.wavesRemaining--;
                        encounter.phase = 'breather';
                        encounter.countdown = 3.2;
                        this.combatText.showBanner('BREATHER · MOVEMENT INBOUND');
                        this.audio.playSfx('loot', 0.68);
                    } else {
                        this.combatText.showBanner('HORDE CLEARED · ROUTE OPEN');
                        this.audio.playSfx('loot', 0.86);
                        this.hordeEncounter = null;
                        return;
                    }
                }
                if (encounter.phase === 'breather') {
                    encounter.countdown -= dt;
                    if (encounter.countdown > 0) return;
                    encounter.phase = 'warning';
                    encounter.countdown = 1.8;
                    this.combatText.showBanner('HORDE SURGE · WATCH THE DOORWAYS');
                    this.audio.playSfx('horde_warning', 1.12);
                }
                if (encounter.phase === 'warning') {
                    encounter.countdown -= dt;
                    if (encounter.countdown > 0) return;
                    encounter.phase = 'wave';
                    const room = encounter.room;
                    const bounds = {
                        left: room.x * 48 + 48,
                        right: (room.x + room.w) * 48 - 48,
                        top: room.y * 48 + 48,
                        bottom: (room.y + room.h) * 48 - 48
                    };
                    const p = this.player;
                    const sides = [
                        { distance: p.x - bounds.left, point: i => ({ x: bounds.left, z: p.y + (i - 1.5) * 30 }) },
                        { distance: bounds.right - p.x, point: i => ({ x: bounds.right, z: p.y + (i - 1.5) * 30 }) },
                        { distance: p.y - bounds.top, point: i => ({ x: p.x + (i - 1.5) * 30, z: bounds.top }) },
                        { distance: bounds.bottom - p.y, point: i => ({ x: p.x + (i - 1.5) * 30, z: bounds.bottom }) }
                    ].sort((a, b) => b.distance - a.distance);
                    const entry = sides[0];
                    const mobPool = EnemyEntity.mobsForTheme?.(this.dungeon.theme) || [];
                    const runners = mobPool.filter(mob => mob.type === 'skeleton' && mob.speed >= 100 && !mob.elite && !mob.armored);
                    const fallback = { name: 'CRYPT RUNNER', type: 'skeleton', hp: 28, dmg: 8, speed: 180, scale: 0.8 };
                    const waveIndex = encounter.wavesSpawned || 0;
                    let specialists = waveIndex === 0
                        ? mobPool.filter(mob => mob.type === 'mage' && !mob.elite)
                        : mobPool.filter(mob => mob.armored && !mob.elite);
                    if (!specialists.length) specialists = mobPool.filter(mob => mob.type !== 'skeleton' && !mob.elite);
                    const specialist = specialists[0] || null;
                    encounter.wave = Array.from({ length: 4 }, (_, i) => {
                        let template = runners.length ? runners[(i + waveIndex) % runners.length] : fallback;
                        if (i === 3 && specialist) {
                            template = { ...specialist, hp: Math.max(22, Math.round(specialist.hp * 0.82)),
                                dmg: Math.max(7, Math.round(specialist.dmg * 0.72)) };
                        }
                        const point = entry.point(i);
                        point.z = Math.max(bounds.top + 12, Math.min(bounds.bottom - 12, point.z));
                        point.x = Math.max(bounds.left + 12, Math.min(bounds.right - 12, point.x));
                        const enemy = new EnemyEntity({ ...template,
                            hpMultiplier: encounter.difficulty.hpMultiplier,
                            damageMultiplier: encounter.difficulty.damageMultiplier
                        }, point.x, point.z, encounter.diffScale);
                        enemy.state = 'chase';
                        this.scene.add(enemy.group3d);
                        this.enemies.push(enemy);
                        return enemy;
                    });
                    encounter.wavesSpawned = waveIndex + 1;
                    const rangedSpecial = specialist && (specialist.type === 'mage' || specialist.type === 'skull');
                    const specialCue = specialist ? (rangedSpecial ? ' · RANGED SUPPORT' : ' · HEAVY SUPPORT') : '';
                    this.combatText.showBanner(`HORDE IN THE ROOM${specialCue} · KEEP MOVING`);
                    return;
                }
                return;
            }

            if (this.hordeEventsThisFloor >= 1 || this.activeBoss?.hp > 0) return;
            const arena = this.arenaEncounter;
            if (arena) {
                const inArena = this.player.x >= arena.room.x * 48 - 220 && this.player.x < (arena.room.x + arena.room.w) * 48 + 220 &&
                    this.player.y >= arena.room.y * 48 - 220 && this.player.y < (arena.room.y + arena.room.h) * 48 + 220;
                if (inArena || ['warden', 'warning', 'wave', 'breather'].includes(arena.phase)) return;
            }
            if (this.player.yElevation > 18) return;
            const room = this.dungeon.rooms.find(candidate =>
                this.player.x >= candidate.x * 48 && this.player.x < (candidate.x + candidate.w) * 48 &&
                this.player.y >= candidate.y * 48 && this.player.y < (candidate.y + candidate.h) * 48);
            if (!room || ['spawn', 'safespace', 'boss'].includes(room.type) || room === arena?.room) return;
            this.hordeTimer -= dt;
            if (this.hordeTimer > 0) return;
            const nearbyThreats = this.enemies.filter(enemy => enemy.hp > 0 &&
                Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y) < 270).length;
            if (nearbyThreats > 0) return;
            const difficulty = DifficultyData[this.difficulty] || DifficultyData.normal;
            const diffScale = (1 + Math.min(this.floorIndex, 30) * 0.18) * this.getMissionScaleMult();
            this.hordeEncounter = { room, phase: 'warning', countdown: 2.8,
                wave: [], wavesRemaining: 1, wavesSpawned: 0, difficulty, diffScale };
            this.hordeEventsThisFloor++;
            this.combatText.showBanner('DISTANT HORDE · CLEAR THE ROOM');
            this.audio.playSfx('horde_warning', 0.78);
        }

        tryDescend() {
            const room = this.dungeon.rooms.find(candidate => candidate.type === 'safespace' || candidate.type === 'boss');
            const player = this.player;
            if (!room || !player || player.isDead || this.activeBoss?.hp > 0) return false;
            const physics = window.GraveGainPhysicsController;
            const floorHeight = physics.inArenaComplex(this.dungeon, player.x, player.y)
                ? 0 : physics.groundHeightAt(this.dungeon, player.x, player.y);
            if (Math.abs(player.yElevation - floorHeight) > 14) return false;
            const inside = player.x >= room.x * 48 && player.x < (room.x + room.w) * 48 &&
                player.y >= room.y * 48 && player.y < (room.y + room.h) * 48;
            if (inside && room.type === 'safespace' && !this.safeRoomUsed) {
                this.safeRoomUsed = true;
                const healing = Math.ceil(player.maxHp * 0.25);
                player.hp = Math.min(player.maxHp, player.hp + healing);
                for (const weapon of this.weaponInventory) {
                    weapon.reserveAmmo = Math.min(weapon.reserve, weapon.reserveAmmo + Math.ceil(weapon.reserve * 0.2));
                }
                this.updateWeaponHUD();
                this.combatText.showBanner('SAFE ROOM · HEALTH AND AMMO RESTORED');
                this.audio.playSfx('loot', 0.85);
            }
            if (Math.hypot(player.x - (room.cx * 48 + 24), player.y - (room.cy * 48 + 24)) >= 45) return false;
            // Keep descent uninterrupted. Level-up boons stay queued until
            // the player explicitly opens the Upgrade button.
            this.doDescend();
            return true;
        }
        doDescend() {
            this.floorIndex++;
            if (this.player) this.player.immortalUsedFloor = false;
            this.buildDungeonLayer();
            this.combatText.showBanner(`DESCENDED TO LAYER ${this.floorIndex}`);
            this.audio.playSfx('spell', 1.3);
        }

        spawnProjectile(x, y, z, vx, vy, vz, dmg, isPlayer, color, type) {
            const p = new Projectile(x, y, z, vx, vy, vz, dmg, isPlayer, color, type);
            this.scene.add(p.mesh);
            this.projectiles.push(p);
            return p;
        }

        throwGrenade() {
            if (!this.player || this.player.isDead || this.isPaused || this.grenades <= 0) return false;
            const forward = new THREE.Vector3();
            this.camera3d.getWorldDirection(forward);
            const speed = 290;
            this.grenades--;
            this.spawnProjectile(
                this.player.x + forward.x * 18,
                this.player.yElevation + 18,
                this.player.y + forward.z * 18,
                forward.x * speed,
                Math.max(80, forward.y * speed + 100),
                forward.z * speed,
                90,
                true,
                0xf97316,
                'grenade'
            );
            this.audio.playSfx('spell', 0.75);
            this.combatText.spawnText(this.player.x, 24, this.player.y, `GRENADE · ${this.grenades} LEFT`, 'block');
            this.updateWeaponHUD();
            return true;
        }

        fireSecondaryWeapon() {
            const weapon = this.weaponInventory[this.activeWeaponIndex];
            if (!this.player || this.player.isDead || this.isPaused || this.controlMode === 'turnbased' ||
                !weapon || weapon.id !== 'rifle' || this.weaponSwapTimer > 0 || this.weaponReloadTimer > 0) return false;
            const now = this.weaponAnimTime * 1000;
            if (now < (weapon.secondaryNextFireAt || 0)) return false;
            if (weapon.secondaryAmmo <= 0) {
                this.combatText.spawnText(this.player.x, 20, this.player.y,
                    weapon.secondaryReserveAmmo > 0 ? 'UNDERBARREL EMPTY · RELOAD' : 'UNDERBARREL EMPTY', 'block');
                return false;
            }

            const forward = new THREE.Vector3();
            this.camera3d.getWorldDirection(forward);
            const speed = 420;
            const verticalSpeed = THREE.MathUtils.clamp(forward.y * speed, -150, 90);
            weapon.secondaryAmmo--;
            weapon.secondaryNextFireAt = now + weapon.secondaryFireRate * 1000;
            const projectile = this.spawnProjectile(
                this.player.x + forward.x * 20,
                this.player.yElevation + 14,
                this.player.y + forward.z * 20,
                forward.x * speed,
                verticalSpeed,
                forward.z * speed,
                weapon.secondaryDamage,
                true,
                0xff6b1a,
                'launcher'
            );
            projectile.blastRadius = weapon.secondaryRadius;
            projectile.element = weapon.element;
            if (this.weaponGroup?.muzzleFlash) {
                this.weaponFlashDuration = 0.11;
                this.weaponFlashTimer = this.weaponFlashDuration;
                this.weaponGroup.muzzleFlash.material.color.setHex(0xff6b1a);
                this.weaponGroup.muzzleFlash.scale.set(1.5, 1.5, 2.3);
                this.weaponGroup.muzzleLight?.color.setHex(0xff6b1a);
                try { this.flashPooledMuzzle(0xff6b1a); } catch (_) {}
            }
            this.cameraController.applyPunch(0.028, 0);
            this.audio.playSfx('gunshot', 0.62);
            this.combatText.spawnText(this.player.x, 20, this.player.y,
                `40MM · ${weapon.secondaryAmmo}/${weapon.secondaryReserveAmmo}`, 'crit');
            this.updateWeaponHUD();
            return true;
        }

        showDamageFeedback(amount) {
            const vignette = document.getElementById('damageVignette');
            if (!vignette) return;
            const strength = Math.min(0.78, 0.22 + Math.max(0, amount) * 0.014);
            vignette.style.setProperty('--damage-strength', strength.toFixed(2));
            vignette.classList.remove('active');
            void vignette.offsetWidth;
            vignette.classList.add('active');
            clearTimeout(this.damageFeedbackTimer);
            this.damageFeedbackTimer = setTimeout(() => vignette.classList.remove('active'), 280);
        }

        showDamageDirection(source) {
            if (!source || !this.player) return;
            const indicator = document.getElementById('damageDirection');
            if (!indicator) return;
            const dx = source.x - this.player.x;
            const dy = source.y - this.player.y;
            const incoming = Math.atan2(dy, dx);
            const cameraHeading = this.player.yaw - Math.PI / 2;
            let relative = incoming - cameraHeading;
            while (relative > Math.PI) relative -= Math.PI * 2;
            while (relative < -Math.PI) relative += Math.PI * 2;
            indicator.style.setProperty('--damage-angle', `${relative * 180 / Math.PI}deg`);
            indicator.classList.remove('active');
            void indicator.offsetWidth;
            indicator.classList.add('active');
            clearTimeout(this.damageDirectionTimer);
            this.damageDirectionTimer = setTimeout(() => indicator.classList.remove('active'), 680);
        }

        showHitMarker(isKill, isCrit, isHeadshot, armored = false) {
            const crosshair = document.getElementById('hudCrosshair');
            if (!crosshair) return;
            crosshair.classList.toggle('kill', !!isKill);
            crosshair.classList.toggle('crit', !!isCrit);
            crosshair.classList.toggle('headshot', !!isHeadshot);
            crosshair.classList.toggle('armor-hit', armored);
            crosshair.classList.add('hit');
            clearTimeout(this.hitMarkerTimer);
            this.hitMarkerTimer = setTimeout(() => {
                crosshair.classList.remove('hit', 'kill', 'crit', 'headshot', 'armor-hit');
            }, isKill ? 210 : 145);
        }

        updateAimTargetHUD(dt) {
            const readout = document.getElementById('hudTargetReadout');
            if (!readout) return;
            const crosshair = document.getElementById('hudCrosshair');
            if (!this.player || this.player.isDead) {
                readout.classList.add('hidden');
                crosshair?.classList.remove('target');
                return;
            }
            this.aimHudTimer -= dt;
            if (this.aimHudTimer > 0) return;
            this.aimHudTimer = 0.08;

            const activeWeapon = this.weaponInventory[this.activeWeaponIndex];
            this.aimRaycaster.far = Math.max(760, activeWeapon?.range || 760);
            this.aimRaycaster.setFromCamera({ x: 0, y: 0 }, this.camera3d);
            const targets = this.mapMeshes[0] ? [this.mapMeshes[0], ...this.arenaMeshes] : [];
            this.enemies.forEach(enemy => {
                if (enemy && enemy.hp > 0 && enemy.group3d) targets.push(enemy.group3d);
            });
            this.props.forEach(prop => {
                if (prop && !prop.broken && prop.group3d) targets.push(prop.group3d);
            });
            const firstHit = this.aimRaycaster.intersectObjects(targets, true)[0];
            let object = firstHit ? firstHit.object : null;
            let target = null;
            while (object && !target) {
                target = this.enemies.find(enemy => enemy.group3d === object) || null;
                object = object.parent;
            }
            if (!target || target.hp <= 0) {
                readout.classList.add('hidden');
                crosshair?.classList.remove('target');
                return;
            }

            const percent = Math.max(0, Math.min(100, (target.hp / target.maxHp) * 100));
            const name = document.getElementById('hudTargetName');
            const distance = document.getElementById('hudTargetDistance');
            const health = document.getElementById('hudTargetHealth');
            const bar = document.getElementById('hudTargetHpBar');
            if (name) {
                const specialty = eliteWeaponSpecialty(target);
                const reward = target === this.arenaEncounter?.guard && this.weaponContract
                    ? `Contract: ${this.weaponContract.label}` : specialty?.label;
                const label = target.name || (target.isBoss ? 'BOSS' : 'ENEMY');
                name.textContent = reward ? `${label} · ${reward}` : label;
            }
            if (distance) {
                const range = firstHit?.distance || 0;
                const outOfRange = activeWeapon && range > activeWeapon.range;
                const falloffStart = this.activeAimProfile(activeWeapon)?.falloffStart ?? activeWeapon?.falloffStart;
                const fallingOff = Number.isFinite(falloffStart) && range > falloffStart;
                const elevation = this.relativeElevation(target.yElevation);
                const heightLabel = elevation > 0 ? ' · ABOVE' : elevation < 0 ? ' · BELOW' : '';
                distance.textContent = `${Math.round(range)}u · ${outOfRange ? 'OUT OF RANGE' : (fallingOff ? 'FALLOFF' : 'OPTIMAL')}${heightLabel}`;
                distance.classList.toggle('falloff', !!fallingOff && !outOfRange);
                distance.classList.toggle('out-of-range', !!outOfRange);
            }
            if (health) health.textContent = target.wardHp > 0
                ? `${Math.ceil(percent)}% · Ward ${Math.ceil(target.wardHp / target.wardMax * 100)}%`
                : `${Math.ceil(percent)}%`;
            if (bar) {
                bar.style.width = `${percent}%`;
                bar.classList.toggle('low', percent <= 30);
            }
            readout.classList.remove('hidden');
            crosshair?.classList.add('target');
        }

        projectilePathDistance(projectile, targetX, targetZ, targetY = null) {
            const startX = Number.isFinite(projectile.previousX) ? projectile.previousX : projectile.x;
            const startZ = Number.isFinite(projectile.previousZ) ? projectile.previousZ : projectile.z;
            const startY = Number.isFinite(projectile.previousY) ? projectile.previousY : projectile.y;
            const dx = projectile.x - startX;
            const dz = projectile.z - startZ;
            const dy = projectile.y - startY;
            const useHeight = Number.isFinite(targetY);
            const lengthSq = dx * dx + dz * dz + (useHeight ? dy * dy : 0);
            const t = lengthSq > 0
                ? THREE.MathUtils.clamp(((targetX - startX) * dx + (targetZ - startZ) * dz +
                    (useHeight ? (targetY - startY) * dy : 0)) / lengthSq, 0, 1)
                : 0;
            const horizontalDistance = Math.hypot(targetX - (startX + dx * t), targetZ - (startZ + dz * t));
            return useHeight
                ? Math.hypot(horizontalDistance, targetY - (startY + dy * t))
                : horizontalDistance;
        }

        projectilePathHitTime(projectile, targetX, targetY, targetZ, radius) {
            const startX = Number.isFinite(projectile.previousX) ? projectile.previousX : projectile.x;
            const startY = Number.isFinite(projectile.previousY) ? projectile.previousY : projectile.y;
            const startZ = Number.isFinite(projectile.previousZ) ? projectile.previousZ : projectile.z;
            const dx = projectile.x - startX;
            const dy = projectile.y - startY;
            const dz = projectile.z - startZ;
            const mx = startX - targetX;
            const my = startY - targetY;
            const mz = startZ - targetZ;
            const a = dx * dx + dy * dy + dz * dz;
            const c = mx * mx + my * my + mz * mz - radius * radius;
            if (c <= 0) return 0;
            if (a <= 1e-9) return null;
            const b = mx * dx + my * dy + mz * dz;
            const discriminant = b * b - a * c;
            if (discriminant < 0) return null;
            const t = (-b - Math.sqrt(discriminant)) / a;
            return t >= 0 && t <= 1 ? t : null;
        }

        resolveProjectileHit(projectile) {
            if (projectile.type === 'grenade' || projectile.type === 'launcher') {
                if (!projectile.dead) {
                    const enemyImpact = this.enemies.some(enemy => enemy.hp > 0 &&
                        this.projectilePathDistance(projectile, enemy.x, enemy.y, enemy.yElevation + 20) < enemy.radius + projectile.radius &&
                        this.hasBlastLineOfSight(projectile.x, projectile.z, enemy.x, enemy.y, projectile.y, enemy.yElevation + 20));
                    const propImpact = this.props.some(prop => !prop.broken &&
                        this.projectilePathDistance(projectile, prop.x, prop.z, 10) < prop.radius + projectile.radius);
                    if (enemyImpact || propImpact) projectile.dead = true;
                }
                if (projectile.dead) this.detonateGrenade(projectile);
                return;
            }
            if (projectile.dead && !projectile.collisionImpact) return;
            if (projectile.isPlayer) {
                let nearestHit = null;
                this.enemies.forEach(enemy => {
                    if (enemy.hp <= 0) return;
                    const hitTime = this.projectilePathHitTime(
                        projectile, enemy.x, enemy.yElevation + 20, enemy.y, enemy.radius + projectile.radius
                    );
                    if (hitTime !== null && (!nearestHit || hitTime < nearestHit.time) &&
                        (!projectile.collisionImpact || this.hasBlastLineOfSight(projectile.previousX, projectile.previousZ,
                            enemy.x, enemy.y, projectile.previousY, enemy.yElevation + 20))) {
                        nearestHit = { time: hitTime, enemy };
                    }
                });
                this.props.forEach(prop => {
                    if (prop.broken) return;
                    const hitTime = this.projectilePathHitTime(
                        projectile, prop.x, 10, prop.z, prop.radius + projectile.radius
                    );
                    if (hitTime !== null && (!nearestHit || hitTime < nearestHit.time)) {
                        nearestHit = { time: hitTime, prop };
                    }
                });
                if (nearestHit) {
                    projectile.dead = true;
                    if (nearestHit.enemy) {
                        this.applyHitToEnemy(nearestHit.enemy, projectile.dmg,
                            new THREE.Vector3(projectile.vx, 0, projectile.vz).normalize(), 1, 0, null,
                            { x: projectile.x, y: projectile.y, z: projectile.z }, 'shot');
                    } else {
                        this.breakProp(nearestHit.prop);
                    }
                }
            } else {
                const playerHeight = this.player.yElevation + (this.cameraEyeHeight || 20);
                const hitTime = (!projectile.collisionImpact || this.hasBlastLineOfSight(projectile.previousX,
                    projectile.previousZ, this.player.x, this.player.y, projectile.previousY, playerHeight)) ? this.projectilePathHitTime(
                    projectile, this.player.x, playerHeight, this.player.y, this.player.radius + projectile.radius
                ) : null;
                const bot = this.companion;
                const at = bot?.mesh.position;
                const botExposed = bot?.hp > 0 && (!projectile.collisionImpact || this.hasBlastLineOfSight(
                    projectile.previousX, projectile.previousZ, at.x, at.z, projectile.previousY, at.y));
                const botHit = botExposed ? this.projectilePathHitTime(projectile, at.x, at.y, at.z, 9 + projectile.radius) : null;
                if (botHit !== null && (hitTime === null || botHit < hitTime)) {
                    projectile.dead = true;
                    bot.hp = Math.max(0, bot.hp - projectile.dmg);
                    this.vfx.spawnSparks(at.x, at.z, bot.glow, 5, at.y);
                } else if (hitTime !== null) {
                    projectile.dead = true;
                    this.player.takeDamage(projectile.dmg, 'normal', { x: projectile.x, y: projectile.z });
                }
            }
        }

        hasBlastLineOfSight(x1, z1, x2, z2, originHeight = 0, targetHeight = 20) {
            const grid = this.dungeon?.grid;
            if (!grid) return true;
            const dx = x2 - x1;
            const dz = z2 - z1;
            if (this.arenaMeshes.length) {
                const direction = new THREE.Vector3(dx, targetHeight - originHeight, dz);
                const distance = direction.length();
                if (distance > 0) {
                    const ray = new THREE.Raycaster(new THREE.Vector3(x1, originHeight, z1), direction.normalize(), 0, distance);
                    if (ray.intersectObjects(this.arenaMeshes, false).length) return false;
                }
            }
            const steps = Math.ceil(Math.hypot(dx, dz) / 12);
            const sourceX = Math.floor(x1 / 48);
            const sourceZ = Math.floor(z1 / 48);
            for (let i = 1; i < steps; i++) {
                const t = i / steps;
                const tx = Math.floor((x1 + dx * t) / 48);
                const tz = Math.floor((z1 + dz * t) / 48);
                if (tx === sourceX && tz === sourceZ) continue;
                const cell = grid[tx]?.[tz];
                const rayHeight = originHeight + (targetHeight - originHeight) * t;
                if ((cell === 1 || cell === 6) && rayHeight <= (this.dungeon.arena?.ceiling || this.dungeon.ceiling)) return false;
            }
            return true;
        }

        detonateGrenade(projectile) {
            if (projectile.exploded) return;
            projectile.exploded = true;
            projectile.dead = true;
            const radiusScale = this.permanentBuild?.blastRadiusMult || 1;
            const blastScale = this.permanentBuild?.blastDamageMult || 1;
            const baseRadius = projectile.type === 'launcher' ? (projectile.blastRadius || 96) : 132;
            const radius = baseRadius * radiusScale;
            this.vfx.spawnSparks(projectile.x, projectile.z, 0xff6b1a, projectile.type === 'launcher' ? 26 : 32, projectile.y);
            this.audio.playSfx('explode', 1.15);
            const shrapnelRank = this.player?.hasPermanentPerk('d_shrapnel') || 0;
            const concussRank = this.player?.hasPermanentPerk('t_concuss') || 0;
            this.enemies.forEach(enemy => {
                if (enemy.hp <= 0) return;
                const enemyHeight = enemy.yElevation + 24;
                const distance = Math.hypot(enemy.x - projectile.x, enemy.y - projectile.z, enemyHeight - projectile.y);
                if (distance > radius || !this.hasBlastLineOfSight(projectile.x, projectile.z, enemy.x, enemy.y, projectile.y, enemyHeight)) return;
                const falloff = 1 - distance / (radius * 1.5);
                if (projectile.shotStats) projectile.shotStats.hit = true;
                const hpBefore = enemy.hp;
                const rawBlastDmg = Math.round(projectile.dmg * blastScale * Math.max(0.35, falloff));
                this.applyHitToEnemy(enemy, rawBlastDmg, new THREE.Vector3(enemy.x - projectile.x, 0, enemy.y - projectile.z).normalize(),
                    1, 0, null, { x: projectile.x, y: projectile.y, z: projectile.z }, 'blast', projectile.trait, projectile.charged, null, projectile.element, projectile.behavior);
                if (shrapnelRank > 0) {
                    enemy.burnTimer = Math.max(enemy.burnTimer || 0, 3);
                    enemy.burnFxTimer = 0;
                }
                if (concussRank > 0) {
                    enemy.chillTimer = Math.max(enemy.chillTimer || 0, 2.5);
                }
                if (projectile.shotStats) {
                    projectile.shotStats.healthDamage = (projectile.shotStats.healthDamage || 0) +
                        Math.max(0, Math.min(hpBefore, hpBefore - enemy.hp));
                    if (hpBefore > 0 && enemy.hp <= 0) projectile.shotStats.kills = (projectile.shotStats.kills || 0) + 1;
                }
                if (projectile.shotStats && enemy.hp <= 0 && projectile.shooterElevation - enemy.yElevation >= 24) {
                    this.runCombatStats.elevatedKills++;
                }
            });
            this.props.forEach(prop => {
                if (!prop.broken && Math.hypot(prop.x - projectile.x, prop.z - projectile.z, 10 - projectile.y) < radius &&
                    this.hasBlastLineOfSight(projectile.x, projectile.z, prop.x, prop.z, projectile.y, 10)) {
                    prop.hp -= 45;
                    if (prop.hp <= 0) this.breakProp(prop);
                }
            });
        }

        _injectAiSpectatorButton() {
            if (document.getElementById('btnAiSpectator')) return;
            const button = document.createElement('button');
            button.id = 'btnAiSpectator'; button.type = 'button';
            button.textContent = '🤖 AI Spectator';
            button.hidden = true;
            button.setAttribute('aria-pressed', 'false');
            button.setAttribute('aria-keyshortcuts', 'L');
            button.title = 'Toggle AI Spectator (L)';
            button.style.cssText = 'position:fixed;right:16px;bottom:68px;z-index:90;padding:8px 14px;border-radius:8px;border:1px solid rgba(56,189,248,.55);background:rgba(12,10,24,.92);color:#e0f2fe;font:700 .74rem Orbitron,sans-serif;cursor:pointer;';
            button.addEventListener('click', () => this.toggleAiSpectator());
            document.body.appendChild(button);
        }

        toggleAiSpectator(force) {
            const live = this.player && !this.player.isDead &&
                !document.getElementById('gameMain')?.classList.contains('hidden');
            if (force !== false && (!live || this.isPaused || this.controlMode === 'turnbased')) return;
            this.aiSpectator = typeof force === 'boolean' ? force : !this.aiSpectator;
            const button = document.getElementById('btnAiSpectator');
            if (button) {
                button.textContent = this.aiSpectator ? '🤖 AI ON · Take Over' : '🤖 AI Spectator';
                button.style.borderColor = this.aiSpectator ? '#22c55e' : 'rgba(56,189,248,.55)';
                button.setAttribute('aria-pressed', String(this.aiSpectator));
            }
            this._aiRoute = null;
            this._aiThink = 0;
            this._aiTarget = null;
            if (live && !this.isPaused) this.combatText?.showBanner(this.aiSpectator ? 'AI PILOT ENGAGED' : 'MANUAL CONTROL');
        }

        _injectUpgradeButton() {
            if (document.getElementById('btnRunUpgrade')) return;
            const button = document.createElement('button');
            button.id = 'btnRunUpgrade'; button.type = 'button'; button.textContent = '⬆ Upgrade';
            button.setAttribute('aria-keyshortcuts', 'K');
            button.title = 'Open upgrades (K)';
            button.style.cssText = 'position:fixed;right:16px;top:16px;z-index:90;padding:9px 14px;border-radius:8px;border:1px solid #d4af37;background:rgba(12,10,24,.94);color:#fff1b8;font:700 .78rem Orbitron,sans-serif;cursor:pointer;display:none;';
            button.addEventListener('click', () => this.openRunUpgrade());
            document.getElementById('gameMain').appendChild(button);
        }

        updateUpgradeButton() {
            const button = document.getElementById('btnRunUpgrade');
            if (!button) return;
            const pending = this.player?.pendingLevelUps || 0;
            button.style.display = this.player && !this.player.isDead ? 'block' : 'none';
            button.disabled = pending <= 0;
            button.style.opacity = pending > 0 ? '1' : '.58';
            button.textContent = pending > 0 ? `⬆ Upgrade (${pending}) [K]` : '⬆ Upgrade';
        }

        openRunUpgrade() {
            if (!this.player || this.player.isDead || (this.player.pendingLevelUps || 0) <= 0 || this.isPaused ||
                document.getElementById('gameMain').classList.contains('hidden')) return;
            this.isPaused = true;
            exitPointerLockSafely();
            let overlay = document.getElementById('runUpgradeOverlay');
            if (!overlay) {
                overlay = document.createElement('div'); overlay.id = 'runUpgradeOverlay';
                overlay.style.cssText = 'position:fixed;inset:0;z-index:9997;display:none;align-items:center;justify-content:center;padding:24px;background:rgba(5,3,12,.88);';
                overlay.innerHTML = '<section style="width:min(920px,96vw);max-height:90vh;overflow:auto;padding:24px;border:1px solid #8a6b2d;border-radius:16px;background:#100c1c;color:#f7ead0"><header style="display:flex;justify-content:space-between;align-items:center;gap:16px"><h2 style="margin:0">Choose an Upgrade</h2><button id="closeRunUpgrade" class="btn-game">Resume</button></header><p id="runUpgradePending"></p><div id="runUpgradeDraft"></div></section>';
                document.body.appendChild(overlay);
                overlay.querySelector('#closeRunUpgrade').addEventListener('click', () => {
                    overlay.style.display = 'none'; this.isPaused = false; requestPointerLockSafely(this.container);
                });
            }
            overlay.querySelector('#runUpgradePending').textContent = `${this.player.pendingLevelUps} upgrade${this.player.pendingLevelUps === 1 ? '' : 's'} ready`;
            const draft = overlay.querySelector('#runUpgradeDraft'); draft.innerHTML = '';
            const offers = window.LevelDecor.runUpgradeOffers(this.player, RoguelikePerks);
            if (!offers.length) {
                this.player.pendingLevelUps = 0;
                overlay.style.display = 'none'; this.isPaused = false;
                this.updateUpgradeButton();
                requestPointerLockSafely(this.container);
                return;
            }
            this.draftPerkRow(draft, chosen => {
                if (chosen) {
                    this.player.pendingLevelUps = Math.max(0, this.player.pendingLevelUps - 1);
                    this.player.runUpgradeOffers = [];
                }
                overlay.style.display = 'none'; this.isPaused = false;
                this.updateUpgradeButton(); this.updateHUD();
                requestPointerLockSafely(this.container);
            }, offers);
            overlay.style.display = 'flex';
            window.LevelDecor.focusUpgradeDialog(overlay, overlay.querySelector('#closeRunUpgrade'));
        }

        _aiWalkable(tx, ty) {
            const grid = this.dungeon?.grid, size = this.dungeon?.gridSize || grid?.length || 0;
            if (!grid || tx < 0 || ty < 0 || tx >= size || ty >= size) return false;
            const cell = grid[tx]?.[ty];
            return cell !== undefined && cell !== 1 && cell !== 6;
        }

        _aiFindRoute(targets, avoidHazards = true, avoidProps = true) {
            const size = this.dungeon?.gridSize || 0;
            if (!size || !this.player || !targets.length) return [];
            const sx = Math.floor(this.player.x / 48), sy = Math.floor(this.player.y / 48);
            if (!this._aiWalkable(sx, sy)) return [];
            const goalSet = new Set(targets.map(t => `${t.x},${t.y}`));
            const blocked = new Uint8Array(size * size);
            if (avoidProps) {
                for (const prop of this.props || []) {
                    if (prop.broken) continue;
                    const z = Number.isFinite(prop.z) ? prop.z : prop.y;
                    const reach = (prop.radius || 16) + (this.player.radius || 14);
                    for (let x = Math.max(0, Math.floor((prop.x - reach) / 48));
                        x <= Math.min(size - 1, Math.floor((prop.x + reach) / 48)); x++) {
                        for (let y = Math.max(0, Math.floor((z - reach) / 48));
                            y <= Math.min(size - 1, Math.floor((z + reach) / 48)); y++) {
                            if (Math.hypot(x * 48 + 24 - prop.x, y * 48 + 24 - z) < reach) {
                                blocked[y * size + x] = 1;
                            }
                        }
                    }
                }
            }
            const seen = new Uint8Array(size * size), parent = new Int32Array(size * size).fill(-1);
            const start = sy * size + sx, queue = [start]; seen[start] = 1;
            const physics = window.GraveGainPhysicsController;
            const canStep = (fromX, fromY, toX, toY) => {
                if (blocked[toY * size + toX] || !this._aiWalkable(toX, toY)) return false;
                const tile = this.dungeon.grid[toX][toY];
                if (avoidHazards && (tile === 4 || (tile === 3 && this.player.race !== Race.DWARF))) return false;
                if (!physics || typeof physics.stepReachable !== 'function') return true;
                const fromWorldX = fromX * 48 + 24, fromWorldY = fromY * 48 + 24;
                const toWorldX = toX * 48 + 24, toWorldY = toY * 48 + 24;
                const fromHeight = physics.groundHeightAt
                    ? physics.groundHeightAt(this.dungeon, fromWorldX, fromWorldY) : undefined;
                return physics.stepReachable(this.dungeon, fromWorldX, fromWorldY, toWorldX, toWorldY, fromHeight);
            };
            let found = -1, head = 0;
            while (head < queue.length) {
                const cur = queue[head++], x = cur % size, y = (cur / size) | 0;
                if (goalSet.has(`${x},${y}`)) { found = cur; break; }
                for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                    const nx = x + dx, ny = y + dy;
                    if (nx < 0 || ny < 0 || nx >= size || ny >= size || !canStep(x, y, nx, ny)) continue;
                    const next = ny * size + nx;
                    if (seen[next]) continue;
                    seen[next] = 1; parent[next] = cur; queue.push(next);
                }
            }
            if (found < 0) {
                if (avoidProps && blocked.includes(1)) return this._aiFindRoute(targets, avoidHazards, false);
                return avoidHazards ? this._aiFindRoute(targets, false) : [];
            }
            const route = [];
            for (let at = found; at >= 0; at = parent[at]) { route.push({ x: at % size, y: (at / size) | 0 }); if (at === start) break; }
            return route.reverse();
        }

        updateAiSpectator(dt, realDt = dt) {
            if (!this.aiSpectator || !this.player || this.player.isDead || this.isPaused || this.controlMode === 'turnbased') return;
            const p = this.player;
            this._aiThink = (this._aiThink || 0) - realDt;
            if (this._aiThink <= 0 || this._aiDungeon !== this.dungeon) {
                const waypoint = this._aiDungeon === this.dungeon ? this._aiRoute?.[0] : null;
                this._aiThink = 0.28;
                this._aiDungeon = this.dungeon;
                const enemies = (this.enemies || []).filter(e => e.hp > 0);
                const enemyGoals = enemies.map(e => ({ x: Math.floor(e.x / 48), y: Math.floor(e.y / 48) }));
                this._aiRoute = enemyGoals.length ? this._aiFindRoute(enemyGoals) : [];
                const endpoint = this._aiRoute.length ? this._aiRoute[this._aiRoute.length - 1] : null;
                this._aiTarget = endpoint ? enemies
                    .filter(e => Math.floor(e.x / 48) === endpoint.x && Math.floor(e.y / 48) === endpoint.y)
                    .reduce((best, e) => !best || Math.hypot(e.x - p.x, e.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y) ? e : best, null)
                    : null;
                if (!this._aiRoute.length) {
                    const exits = (this.dungeon?.rooms || [])
                        .filter(r => r.type === 'safespace' || r.type === 'boss')
                        .map(r => ({ x: r.cx, y: r.cy }));
                    this._aiRoute = this._aiFindRoute(exits);
                }
                const next = this._aiRoute[1];
                if (waypoint && next && waypoint.x === next.x && waypoint.y === next.y) {
                    this._aiRoute.shift();
                }
            }
            const target = this._aiTarget && this._aiTarget.hp > 0 ? this._aiTarget : null;
            if (p.hp < p.maxHp * .35 && p.potions > 0) this.usePotion();
            if (target && this.weaponReloadTimer <= 0) {
                const weapon = this.weaponInventory[this.activeWeaponIndex];
                if (!weapon || (weapon.ammo <= 0 && weapon.reserveAmmo <= 0)) {
                    const usable = this.weaponInventory.findIndex(item => item.ammo > 0 || item.reserveAmmo > 0);
                    if (usable >= 0) this.selectWeapon(usable);
                }
            }
            let inMeleeRange = false;
            let aimingAtTarget = false;
            if (target) {
                const dx = target.x - p.x, dz = target.y - p.y, distance = Math.hypot(dx, dz);
                const eyeHeight = p.yElevation + (this.cameraEyeHeight || 20);
                const targetHeight = target.yElevation + 20;
                const clear = distance < 820 &&
                    this.hasBlastLineOfSight(p.x, p.y, target.x, target.y, eyeHeight, targetHeight);
                if (clear && distance > 1) {
                    aimingAtTarget = true;
                    p.yaw = Math.atan2(-dx, -dz);
                    p.pitch = Math.atan2(targetHeight - eyeHeight, Math.max(1, distance));
                    if (this.camera3d) this.camera3d.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
                }
                inMeleeRange = clear && distance < 58 && Math.abs(target.yElevation - p.yElevation) < 28;
                if (inMeleeRange) this.triggerMeleeAttack();
                else if (clear) {
                    const weapon = this.weaponInventory[this.activeWeaponIndex];
                    if (weapon?.ammo > 0) this.fireWeapon();
                    else if (weapon?.reserveAmmo > 0) this.reloadWeapon();
                }
            }
            if (inMeleeRange || !this._aiRoute?.length) return;
            const tile = this._aiRoute[0];
            const approachingTarget = this._aiRoute.length === 1 && target &&
                Math.floor(target.x / 48) === tile.x && Math.floor(target.y / 48) === tile.y;
            const dx = (approachingTarget ? target.x : tile.x * 48 + 24) - p.x;
            const dz = (approachingTarget ? target.y : tile.y * 48 + 24) - p.y;
            const distance = Math.hypot(dx, dz);
            if (distance < 4) {
                this._aiRoute.shift();
                return;
            }
            if (!aimingAtTarget) {
                const heading = Math.atan2(-dx, -dz);
                const turn = Math.atan2(Math.sin(heading - p.yaw), Math.cos(heading - p.yaw));
                const blend = 1 - Math.exp(-10 * realDt);
                p.yaw += turn * blend;
                p.pitch *= 1 - blend;
                this.camera3d?.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
            }
            const step = Math.min(distance, (p.speed || 150) * dt * (p.grounded ? 1 : .75));
            const stepX = dx / distance * step;
            const stepZ = dz / distance * step;
            const enemies = (this.enemies || []).filter(enemy => enemy.hp > 0 && Math.abs(p.yElevation - enemy.yElevation) < 26);
            const obstacles = [...(this.props || []), ...enemies];
            const blocker = obstacles.find(obstacle =>
                this.physics.isColliding(p.x + stepX, p.y + stepZ, p.radius, null, [obstacle], p));
            if (blocker && this.weaponMeleeCooldown <= 0) {
                const blockerZ = Number.isFinite(blocker.z) ? blocker.z : blocker.y;
                p.yaw = Math.atan2(p.x - blocker.x, p.y - blockerZ);
                p.pitch = 0;
                this.camera3d?.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
                this.performWeaponMeleeAttack();
            }
            this.physics.moveEntityWithCollision(p, stepX, stepZ, this.dungeon, obstacles, 26);
        }

        queueArrowDodge(code) {
            if (!this.player || this.player.isDead || this.isPaused) return;
            const dir = code === 'ArrowUp' ? { x: 0, z: -1 } : code === 'ArrowDown' ? { x: 0, z: 1 } : code === 'ArrowLeft' ? { x: -1, z: 0 } : { x: 1, z: 0 };
            this.player.arrowDodge = dir;
            this.player.arrowDodgeTimer = 0.25;
            this.player.dodgeRequested = true;
        }
        handleGameplayKey(code) {
            if (!this.player || this.player.isDead || this.isPaused) return;
            if (this.cacheDialog.open) {
                if (/^Digit[567]$/.test(code)) this.claimStarterWeapon(Number(code.slice(-1)) - 5);
                return;
            }
            if (code === 'KeyL') this.toggleAiSpectator();
            else if (code === 'KeyK') this.openRunUpgrade();
            else if (code === 'KeyR') this.reloadWeapon();
            else if (code === 'KeyE') this.companion?.pet(this);
            else if (code === 'KeyU') this.swapNearbyWeapon();
            else if (code === 'KeyJ') this.toggleFavoriteWeapon();
            else if (code === 'KeyM' && this.controlMode !== 'turnbased') this.player.dodgeRequested = true;
            else if ((code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') && this.controlMode !== 'turnbased') this.queueArrowDodge(code);
            else if (code === 'KeyT') this.toggleRifleFireMode();
            else if (code === 'KeyY') this.fireSecondaryWeapon();
            else if (code === 'Digit1' && this.weaponInventory.length > 0) this.selectWeapon(0);
            else if (code === 'Digit2' && this.weaponInventory.length > 1) this.selectWeapon(1);
            else if (code === 'Digit3' && this.weaponInventory.length > 2) this.selectWeapon(2);
            else if (code === 'Digit4' && this.weaponInventory.length > 3) this.selectWeapon(3);
            else if (code === 'KeyG') {
                if (this.controlMode === 'turnbased') this.executeTurnAction('grenade');
                else this.throwGrenade();
            } else if (code === 'KeyV') {
                if (this.controlMode === 'turnbased') this.executeTurnAction('melee');
                else this.triggerMeleeAttack();
            } else if (code === 'KeyH') {
                if (this.controlMode === 'turnbased') this.executeTurnAction('drop_weapon');
                else this.dropCurrentWeapon();
            } else if (code === 'KeyB' && this.controlMode === 'turnbased') {
                this.executeTurnAction('wait');
            } else if (code === 'KeyN') {
                if (this.controlMode === 'turnbased') this.executeTurnAction('weapon_melee');
                else this.performWeaponMeleeAttack();
            } else if (code === 'KeyC' && this.controlMode !== 'turnbased') {
                this.player.tryStartSlide(this.input);
            }
        }

        toggleRifleFireMode() {
            if (!this.player || this.player.isDead || this.isPaused || this.controlMode === 'turnbased') return false;
            const rifle = this.weaponInventory.find(weapon => weapon.id === 'rifle');
            if (!rifle) return false;
            rifle.automatic = !rifle.automatic;
            this.audio.playSfx('weapon_swap', rifle.automatic ? 1.16 : 0.82);
            this.combatText.spawnText(this.player.x, 20, this.player.y,
                `M4 · ${rifle.automatic ? 'FULL AUTO' : 'SEMI-AUTO'}`, 'block');
            this.updateWeaponHUD();
            return true;
        }

        disposeWeaponViewmodel() {
            this.weaponBoltTimer = 0;
            this.weaponBoltSoundPending = false;
            this.weaponBashTimer = 0;
            if (!this.weaponGroup) return;
            this.camera3d.remove(this.weaponGroup);
            this.weaponGroup.traverse(object => {
                if (object.geometry) object.geometry.dispose();
                if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
                else if (object.material) object.material.dispose();
            });
            this.weaponGroup = null;
        }

        resetWeaponPresentation() {
            this.weaponBurstCount = 0;
            this.weaponLastShotAt = 0;
            this.weaponSpreadBloom = 0;
            this.weaponReloadTimer = 0;
            this.weaponRecoil = 0;
            this.weaponAimBlend = 0;
            this.weaponFlashTimer = 0;
        }

        buildWeaponViewmodel(classType, weapon) {
            this.weaponGroup = WeaponFactory.buildWeapon(classType, weapon.id, weapon);
            // Keep the gun readable without letting the close camera mount
            // cover the center and lower half of the combat view.
            this.weaponGroup.scale.setScalar(0.78);
            const hand = this.weaponGroup.mainHand;
            if (hand) {
                hand.userData.idlePose = {
                    position: hand.position.clone(),
                    rotation: hand.rotation.clone()
                };
            }
            const supportHand = this.weaponGroup.supportHand;
            if (supportHand) {
                supportHand.userData.idlePose = {
                    position: supportHand.position.clone(),
                    rotation: supportHand.rotation.clone()
                };
            }
            this.camera3d.add(this.weaponGroup);
        }

        spawnWeaponTracer(start, end, color) {
            const geometry = new THREE.BufferGeometry().setFromPoints([start, end]);
            const material = new THREE.LineBasicMaterial({
                color,
                transparent: true,
                opacity: 0.95,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            });
            const line = new THREE.Line(geometry, material);
            line.renderOrder = 8;
            this.scene.add(line);
            this.weaponTracers.push({ line, life: 0.11, duration: 0.11 });
        }

        clearWeaponTracers() {
            (this.weaponTracers || []).forEach(tracer => {
                this.scene.remove(tracer.line);
                tracer.line.geometry.dispose();
                tracer.line.material.dispose();
            });
            this.weaponTracers = [];
        }

        updateWeaponTracers(dt) {
            for (let i = this.weaponTracers.length - 1; i >= 0; i--) {
                const tracer = this.weaponTracers[i];
                tracer.life -= dt;
                tracer.line.material.opacity = Math.max(0, tracer.life / tracer.duration);
                if (tracer.life <= 0) {
                    this.scene.remove(tracer.line);
                    tracer.line.geometry.dispose();
                    tracer.line.material.dispose();
                    this.weaponTracers.splice(i, 1);
                }
            }
        }

        // Fog color grading by floor depth: lerp the theme fog toward a deep
        // blood-violet and thicken it slightly as floorIndex rises. Purely
        // relative to the theme base, so atmosphere packs keep their identity.
        applyDepthFogGrade() {
            try {
                const fog = this.scene && this.scene.fog;
                if (!fog || !fog.isFogExp2) return;
                const depth = Math.min(Math.max(this.floorIndex || 1, 1), 30);
                const k = (depth - 1) / 29; // 0 on layer 1, 1 at layer 30+
                if (k <= 0) return;
                fog.density = fog.density * (1 + k * 0.55);
                // Theme-aware depth grade: blood-violet base deepens with
                // depth, leaned toward the area accent so each theme keeps
                // its identity instead of grading to one flat color.
                const target = new THREE.Color(0x140a26);
                try {
                    const accent = this.dungeon && this.dungeon.atmosphere && this.dungeon.atmosphere.accentColor;
                    if (accent !== undefined) target.lerp(new THREE.Color(accent), 0.28);
                } catch (_) { /* fixed violet stands */ }
                fog.color.lerp(target, Math.min(0.65, k * 0.65));
                if (this.scene.background && this.scene.background.isColor) {
                    this.scene.background.copy(fog.color);
                }
            } catch (_) { /* fog stays at theme base */ }
        }

        // Pooled muzzle-flash light: ONE scene PointLight reused for every
        // shot (viewmodel flash meshes are untouched). Fast decay in tick.
        // Skipped on potato where every light counts; the sprite still flashes.
        flashPooledMuzzle(colorHex) {
            try {
                const presetName = (this.gfxPreset && this.gfxPreset.name) || 'balanced';
                if (presetName === 'potato') return;
                if (!this.scene || !this.camera3d) return;
                if (!this._muzzlePool) {
                    this._muzzlePool = new THREE.PointLight(0xffc37a, 0, 95, 1.8);
                    this.scene.add(this._muzzlePool);
                }
                const fwd = new THREE.Vector3();
                try { this.camera3d.getWorldDirection(fwd); } catch (_) { fwd.set(0, 0, -1); }
                this._muzzlePool.position.copy(this.camera3d.position).addScaledVector(fwd, 26);
                try { this._muzzlePool.color.setHex(colorHex || 0xffc37a); } catch (_) {}
                this._muzzlePool.intensity = 3.2;
                this._muzzlePoolTimer = this._muzzlePoolDuration;
            } catch (_) { /* pooled flash is garnish */ }
        }

        enableOrbitingGlaive() {
            this.removeOrbitingGlaive();
            const group = new THREE.Group();
            const orb = new THREE.Mesh(
                new THREE.IcosahedronGeometry(5, 1),
                new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x7e22ce, emissiveIntensity: 2.2, metalness: 0.35, roughness: 0.18 })
            );
            group.add(orb);
            const ring = new THREE.Mesh(
                new THREE.TorusGeometry(8, 0.7, 6, 20),
                new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.9 })
            );
            ring.rotation.x = Math.PI / 2.4;
            group.add(ring);
            group.add(new THREE.PointLight(0xa855f7, 2.5, 75));
            this.scene.add(group);
            this.orbGlaive = group;
            this.orbAngle = 0;
        }

        removeOrbitingGlaive() {
            if (!this.orbGlaive) return;
            this.scene.remove(this.orbGlaive);
            this.orbGlaive.traverse(object => {
                if (object.geometry) object.geometry.dispose();
                if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
                else if (object.material) object.material.dispose();
            });
            this.orbGlaive = null;
        }

        updateOrbitingGlaive(dt) {
            if (!this.orbGlaive || !this.player || !this.player.hasPerk('orb_havoc')) return;
            this.orbAngle += dt * 2.7;
            const radius = 48;
            this.orbGlaive.position.set(
                this.player.x + Math.cos(this.orbAngle) * radius,
                this.player.yElevation + 26 + Math.sin(this.orbAngle * 2.0) * 7,
                this.player.y + Math.sin(this.orbAngle) * radius
            );
            this.orbGlaive.rotation.set(this.orbAngle * 0.8, this.orbAngle, this.orbAngle * 0.4);
            this.enemies.forEach(enemy => {
                const dist = Math.hypot(enemy.x - this.orbGlaive.position.x, enemy.y - this.orbGlaive.position.z);
                enemy.orbHitTimer = Math.max(0, (enemy.orbHitTimer || 0) - dt);
                if (dist < enemy.radius + 8 && enemy.orbHitTimer <= 0 && enemy.hp > 0) {
                    enemy.orbHitTimer = 0.8;
                    enemy.hp -= 25;
                    this.vfx.spawnSparks(enemy.x, enemy.y, 0xc084fc, 12);
                    this.combatText.spawnText(enemy.x, 23, enemy.y, '🔮 25', 'block');
                    this.audio.playSfx('spell', 1.7);
                }
            });
        }

        triggerAlchemicalBurst(source) {
            const radius = 120;
            let affected = 0;
            this.enemies.forEach(target => {
                if (target === source || target.hp <= 0) return;
                if (Math.hypot(target.x - source.x, target.y - source.y) <= radius) {
                    target.hp = Math.max(1, target.hp - 28);
                    target.poisonTimer = Math.max(target.poisonTimer || 0, 1.5);
                    target.poisonFxTimer = 0;
                    this.vfx.spawnSparks(target.x, target.y, 0x4ade80, 8);
                    affected++;
                }
            });
            this.vfx.spawnSparks(source.x, source.y, 0x4ade80, 30);
            if (affected) this.combatText.spawnText(source.x, 34, source.y, `☣ ${affected} EXPOSED`, 'heal');
        }

        triggerShockwaveCleave(origin, direction, directHits = new Set()) {
            if (!this.player?.hasPerk('cleave')) return;
            let affected = 0;
            const horizontalLength = Math.hypot(direction.x, direction.z) || 1;
            this.enemies.forEach(enemy => {
                if (enemy.hp <= 0 || directHits.has(enemy)) return;
                const dx = enemy.x - origin.x;
                const dy = enemy.y - origin.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 235 || dist < 1) return;
                const dot = (direction.x * dx + direction.z * dy) / (dist * horizontalLength);
                // A wider cone than the base melee check (0.45), so the
                // shockwave can catch enemies flanking the normal swing.
                if (dot < 0.32) return;
                this.applyHitToEnemy(enemy, ClassData[this.player.classType].baseDmg * 0.65, direction, 0);
                this.vfx.spawnSparks(enemy.x, enemy.y, 0x38bdf8, 10);
                affected++;
            });
            if (affected) {
                this.cameraController.applyShake(2.5);
                this.audio.playSfx('spell', 1.9);
            }
        }

        onEnemyKilled(enemy) {
            // Kill flash: brief ambient intensity pulse, decayed in tick.
            try { this._killFlash = 1.0; } catch (_) {}
            if (this.player.hasPerk('overclock')) {
                this.player.overclockTimer = 4;
                this.combatText.spawnText(this.player.x, 27, this.player.y, '⚡ OVERCLOCK', 'crit');
            }
            if (this.player.hasPerk('alchemical')) {
                this.audio.playSfx('explode', 1.4);
                this.triggerAlchemicalBurst(enemy);
            }
            if (this.player.hasPermanentPerk('o_bloodthirst')) {
                this.player.bloodthirstStacks = Math.min(3, (this.player.bloodthirstStacks || 0) + 1);
                this.player.bloodthirstTimer = 5.0;
            }
            if (this.player.hasPermanentPerk('h_capstone_ace') && !this.player.grounded) {
                this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 18);
                if (this.player.maxShield > 0) {
                    this.player.shieldBubble = Math.min(this.player.maxShield, this.player.shieldBubble + 10);
                }
            }
            if (enemy._lastHitWeapon === 'sidearm' && this.permanentBuild?.pistol?.perks?.has('pistol_executioner')) {
                const sidearm = this.weaponInventory.find(w => w.id === 'sidearm');
                if (sidearm && sidearm.reserveAmmo > 0 && sidearm.ammo < sidearm.magazine) {
                    const add = Math.min(2, sidearm.magazine - sidearm.ammo, sidearm.reserveAmmo);
                    sidearm.ammo += add;
                    sidearm.reserveAmmo -= add;
                    this.updateWeaponHUD();
                }
                this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 12);
            }
            if (enemy._lastHitKind === 'melee' && this.player.hasPermanentPerk('w_capstone_tempest')) {
                const w = this.weaponInventory[this.activeWeaponIndex];
                if (w && w.reserveAmmo > 0 && w.ammo < w.magazine) {
                    const add = Math.min(Math.ceil(w.magazine * 0.5), w.magazine - w.ammo, w.reserveAmmo);
                    w.ammo += add;
                    w.reserveAmmo -= add;
                    this.updateWeaponHUD();
                }
            }
            if (this.player.hasPermanentPerk('s_scavenger')) {
                const rank = this.player.hasPermanentPerk('s_scavenger');
                if (Math.random() < 0.25 * rank) {
                    const w = this.weaponInventory[this.activeWeaponIndex];
                    if (w && w.reserveAmmo < w.reserve) {
                        const add = Math.min(Math.max(1, Math.ceil(w.reserve * 0.15)), w.reserve - w.reserveAmmo);
                        w.reserveAmmo += add;
                        this.combatText.spawnText(this.player.x, 22, this.player.y, `+${add} FABRICATED AMMO`, 'block');
                        this.updateWeaponHUD();
                    }
                }
            }
            if (this.player.hasPermanentPerk('m_surge') && ((enemy.burnTimer || 0) > 0 || (enemy.chillTimer || 0) > 0)) {
                const surgeDmg = 30 * this.player.hasPermanentPerk('m_surge') * (this.permanentBuild?.spellDamageMult || 1);
                this.dealAoEDamage(enemy.x, enemy.y, 110, surgeDmg, 'nature');
                this.vfx.spawnSparks(enemy.x, enemy.y, 0xff6548, 18);
            }
            if (this.player.hasPermanentPerk('s_capstone_swarm') && (enemy.poisonTimer || 0) > 0) {
                this.dealAoEDamage(enemy.x, enemy.y, 125, 40 * (this.permanentBuild?.spellDamageMult || 1), 'nature');
                this.enemies.forEach(t => {
                    if (t !== enemy && t.hp > 0 && Math.hypot(t.x - enemy.x, t.y - enemy.y) <= 125) {
                        t.poisonTimer = Math.max(t.poisonTimer || 0, 2.5);
                    }
                });
            }
            if (this.player.hasPermanentPerk('d_capstone_bombardier')) {
                this.player.bombardierKills = (this.player.bombardierKills || 0) + 1;
                if (this.player.bombardierKills >= 4 && this.grenades < (this.maxGrenades || 5)) {
                    this.player.bombardierKills = 0;
                    this.grenades++;
                    this.combatText.spawnText(this.player.x, 24, this.player.y, '+1 GRENADE (BOMBARDIER)', 'block');
                    this.updateWeaponHUD();
                }
                if (enemy._lastHitKind === 'blast') {
                    this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.round(this.player.maxHp * 0.10));
                    const w = this.weaponInventory[this.activeWeaponIndex];
                    if (w) {
                        w.reserveAmmo = Math.min(w.reserve, w.reserveAmmo + Math.ceil(w.reserve * 0.15));
                        this.updateWeaponHUD();
                    }
                }
            }
        }

        announceLegendaryDrop(enemy, weapon) {
            if (!weapon || weapon.rarity !== 'legendary') return;
            this.combatText.showBanner('LEGENDARY DROP · GOLD BEAM MARKED');
            this.combatText.spawnText(enemy.x, enemy.yElevation + 38, enemy.y,
                `LEGENDARY · ${weapon.name}`, 'crit');
            this.vfx.spawnSparks(enemy.x, enemy.y, 0xfbbf24, 20, enemy.yElevation + 18);
            this.audio.playSfx('levelup', 1.2);
            this.cameraController.applyPunch(0.035, 0);
        }

        spawnEnemyLoot(enemy, goldValue) {
            const roll = Math.random();
            const type = enemy.isBoss || roll < 0.16 ? 'ammo' : (roll < 0.38 ? 'potion' : (roll < 0.56 ? 'food' : 'gold'));
            const value = type === 'ammo' ? (enemy.isBoss ? 60 : 30) : (type === 'potion' ? 1 : goldValue);
            const loot = type === 'food' ? this.spawnFoodLoot(enemy.x, enemy.y, enemy.yElevation) : new LootItem(enemy.x, enemy.y, type, value);
            if (type === 'food') return;
            loot.elevation = enemy.yElevation;
            loot.group3d.position.y = loot.elevation;
            this.scene.add(loot.group3d);
            this.loot.push(loot);
            const signature = enemy.isBoss ? bossWeapon(enemy.variantKey) : null;
            if (signature) {
                const unlocked = unlockedBossWeapons();
                if (!unlocked.includes(enemy.variantKey)) {
                    try { localStorage.setItem(BOSS_ARMORY_KEY, JSON.stringify([...unlocked, enemy.variantKey])); } catch (_) {}
                    this.refreshBossArmory();
                }
                this.spawnLoadedWeapon(enemy.x, enemy.y, signature, enemy.yElevation);
                this.combatText.spawnText(enemy.x, enemy.yElevation + 35, enemy.y, signature.name, 'crit');
            } else if (enemy === this.arenaEncounter?.guard && this.weaponContract) {
                const contract = this.weaponContract;
                const definition = contract.weapon || FPS_WEAPONS[Math.floor(Math.random() * FPS_WEAPONS.length)];
                const weapon = rollWeapon(definition, contract.makerIndex);
                this.spawnLoadedWeapon(enemy.x, enemy.y, weapon, enemy.yElevation);
                this.announceLegendaryDrop(enemy, weapon);
                this.weaponContract = null;
                this.combatText.spawnText(enemy.x, enemy.yElevation + 35, enemy.y, `CONTRACT COMPLETE · ${weapon.name}`, 'crit');
            } else if (enemy.isBoss) {
                this.spawnWeaponLoot(enemy.x, enemy.y, enemy.yElevation);
            } else if (enemy.elite && Math.random() < 0.45) {
                const specialty = eliteWeaponSpecialty(enemy);
                const definition = FPS_WEAPONS.find(weapon => weapon.id === specialty.classId);
                const makerIndex = ROLL_MAKERS.findIndex(maker => maker.trait === specialty.maker);
                const weapon = rollWeapon(definition, makerIndex);
                this.spawnLoadedWeapon(enemy.x, enemy.y, weapon, enemy.yElevation);
                this.announceLegendaryDrop(enemy, weapon);
            }
            if (enemy.isBoss || (enemy.elite && Math.random() < 0.25)) {
                this.spawnGrenadeLoot(enemy.x + 12, enemy.y + 8);
            }
        }

        spawnWeaponLoot(x, y, elevation = 0) {
            const ranked = FPS_WEAPONS.map(definition => {
                const owned = this.weaponInventory.find(weapon => weapon.id === definition.id);
                const primaryCapacity = definition.magazine + definition.reserve;
                const secondaryCapacity = definition.secondaryMagazine ? definition.secondaryMagazine + definition.secondaryReserve : 0;
                const primaryCount = owned ? owned.ammo + owned.reserveAmmo : 0;
                const secondaryCount = owned ? (owned.secondaryAmmo || 0) + (owned.secondaryReserveAmmo || 0) : 0;
                // Weight each 40mm round like four rifle rounds so caches can
                // recognize a depleted launcher when comparing weapon stocks.
                const ratio = owned
                    ? (primaryCount + secondaryCount * 4) / Math.max(1, primaryCapacity + secondaryCapacity * 4)
                    : -1;
                return { definition, ratio };
            }).sort((a, b) => a.ratio - b.ratio);
            const lowestRatio = ranked[0]?.ratio ?? 1;
            const candidates = ranked.filter(item => item.ratio <= lowestRatio + 0.15);
            const definition = candidates[(Math.random() * candidates.length) | 0]?.definition || FPS_WEAPONS[0];
            // Keep some standard caches available for replenishing starter guns.
            const weapon = elevation > 0 || Math.random() < 0.75
                ? rollWeapon(FPS_WEAPONS[Math.floor(Math.random() * FPS_WEAPONS.length)])
                : definition;
            return this.spawnLoadedWeapon(x, y, weapon, elevation);
        }

        spawnLoadedWeapon(x, y, weapon, elevation = 0) {
            const prepared = this.prepareRunWeapon ? this.prepareRunWeapon(weapon) : loadedWeapon(weapon);
            const loot = new LootItem(x, y, 'weapon', 1, prepared);
            loot.elevation = elevation;
            loot.group3d.position.y = elevation;
            this.scene.add(loot.group3d);
            this.loot.push(loot);
            return loot;
        }

        spawnGrenadeLoot(x, y) {
            const loot = new LootItem(x, y, 'grenade', 1);
            this.scene.add(loot.group3d);
            this.loot.push(loot);
        }

        spawnFoodLoot(x, y, elevation = 0) {
            const catalog = window.GraveGainFoodCatalog || [];
            if (!catalog.length) return null;
            const food = catalog[Math.floor(Math.random() * catalog.length)];
            const loot = new LootItem(x, y, 'food', 1, null, food);
            loot.elevation = elevation;
            loot.group3d.position.y = elevation;
            loot.radius = 11;
            this.scene.add(loot.group3d);
            this.loot.push(loot);
            return loot;
        }

        foodEffect(key, fallback = 1) {
            const now = performance.now() / 1000;
            this.foodBuffs = (this.foodBuffs || []).filter(buff => buff.until > now);
            if (this.player && this.foodBaseMaxHp) {
                const hpBonus = this.foodBuffs.filter(buff => buff.key === 'maxHp').reduce((best, buff) => Math.max(best, buff.value), 0);
                this.player.maxHp = this.foodBaseMaxHp + hpBonus;
                this.player.hp = Math.min(this.player.hp, this.player.maxHp);
            }
            const matching = this.foodBuffs.filter(buff => buff.key === key);
            if (!matching.length) return fallback;
            if (['staminaDrain', 'recoil', 'bloom', 'fallResist'].includes(key)) {
                return Math.min(fallback, ...matching.map(buff => buff.value));
            }
            return Math.max(fallback, ...matching.map(buff => buff.value));
        }

        consumeFoodPickup(loot) {
            const food = loot.foodData;
            const effects = food?.effects || {};
            const player = this.player;
            if (!player) return;
            if (effects.heal) player.hp = Math.min(player.maxHp, player.hp + effects.heal);
            if (effects.maxHp) {
                player.maxHp += effects.maxHp;
                player.hp = Math.min(player.maxHp, player.hp + effects.maxHp);
            }
            if (effects.stamina) player.stamina = Math.min(player.maxStamina, player.stamina + effects.stamina);
            if (effects.armor) {
                player.maxShield += effects.armor;
                player.shieldBubble = Math.min(player.maxShield, player.shieldBubble + effects.armor);
            }
            if (effects.heatCool) {
                const weapon = this.weaponInventory[this.activeWeaponIndex];
                if (weapon) weapon.heat = Math.max(0, (weapon.heat || 0) - effects.heatCool * 0.05);
            }
            const now = performance.now() / 1000;
            Object.entries(effects).forEach(([key, value]) => {
                if (['heal', 'stamina', 'armor', 'heatCool'].includes(key)) return;
                this.foodBuffs = this.foodBuffs.filter(buff => buff.key !== key);
                this.foodBuffs.push({ key, value, until: now + (food.duration || 16) });
            });
            this.audio.playSfx('loot', 1.1);
            this.combatText.spawnText(player.x, 22, player.y,
                `${food.emoji} ${food.name.toUpperCase()}`, `loot-${food.rarity || 'common'}`);
            this.updateWeaponHUD();
        }

        // Pickup pitch ladder: rapid grabs climb in pitch, then fall back.
        lootPickupSfx(basePitch) {
            const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
            if (now - (this.pickupComboT || 0) < 1200) this.pickupCombo = (this.pickupCombo || 0) + 1;
            else this.pickupCombo = 0;
            this.pickupComboT = now;
            try { this.audio.playSfx('loot', basePitch + Math.min(0.5, this.pickupCombo * 0.07)); } catch (_) {}
        }
        collectLoot(loot) {
            if (loot.type === 'food') {
                this.consumeFoodPickup(loot);
            } else if (loot.type === 'potion') {
                const maxPotions = this.player.maxPotions || 5;
                this.player.potions = Math.min(maxPotions, this.player.potions + 1);
                this.audio.playSfx('potion');
                this.combatText.spawnText(this.player.x, 20, this.player.y, '+1 POTION', 'heal');
            } else if (loot.type === 'grenade') {
                const maxNades = this.maxGrenades || 5;
                const gained = Math.min(loot.value, maxNades - this.grenades);
                if (gained > 0) {
                    this.grenades += gained;
                    this.lootPickupSfx(1.2);
                    this.combatText.spawnText(this.player.x, 20, this.player.y, `+${gained} GRENADE`, 'block');
                    this.updateWeaponHUD();
                } else {
                    this.gold += 15;
                    this.combatText.spawnText(this.player.x, 20, this.player.y, '+15 GOLD', 'crit');
                }
            } else if (loot.type === 'ammo') {
                let gained = 0;
                let launcherGained = 0;
                const perWeapon = Math.max(1, Math.ceil(loot.value / Math.max(1, this.weaponInventory.length)));
                this.weaponInventory.forEach(weapon => {
                    const amount = Math.min(perWeapon, weapon.reserve - weapon.reserveAmmo);
                    weapon.reserveAmmo += amount;
                    gained += amount;
                    if (weapon.secondaryMagazine && weapon.secondaryReserveAmmo < weapon.secondaryReserve) {
                        const secondaryAmount = Math.min(2, weapon.secondaryReserve - weapon.secondaryReserveAmmo);
                        weapon.secondaryReserveAmmo += secondaryAmount;
                        launcherGained += secondaryAmount;
                    }
                });
                if (gained > 0 || launcherGained > 0) {
                    this.lootPickupSfx(1.25);
                    const label = `${gained > 0 ? `+${gained} AMMO` : ''}${gained > 0 && launcherGained > 0 ? ' · ' : ''}${launcherGained > 0 ? `+${launcherGained} GL` : ''}`;
                    this.combatText.spawnText(this.player.x, 20, this.player.y, label, 'block');
                    this.updateWeaponHUD();
                } else {
                    this.gold += 20;
                    this.combatText.spawnText(this.player.x, 20, this.player.y, '+20 GOLD', 'crit');
                }
            } else if (loot.type === 'weapon' && loot.weaponData) {
                const picked = loot.weaponData;
                const existing = this.weaponInventory.find(weapon => (weapon.rollId || weapon.id) === (picked.rollId || picked.id));
                if (!existing && this.weaponInventory.length >= WEAPON_SLOT_LIMIT) return;
                if (existing) {
                    const oldTotal = existing.ammo + existing.reserveAmmo;
                    const incoming = (picked.ammo || 0) + (picked.reserveAmmo || 0);
                    const totalCap = existing.magazine + existing.reserve;
                    const newTotal = Math.min(totalCap, oldTotal + incoming);
                    existing.ammo = Math.min(existing.magazine, newTotal);
                    existing.reserveAmmo = Math.max(0, newTotal - existing.ammo);
                    const ammoGained = newTotal - oldTotal;
                    let launcherGained = 0;
                    if (existing.secondaryMagazine && picked.secondaryMagazine) {
                        const oldSecondary = existing.secondaryAmmo + existing.secondaryReserveAmmo;
                        const incomingSecondary = (picked.secondaryAmmo || 0) + (picked.secondaryReserveAmmo || 0);
                        const secondaryTotal = Math.min(existing.secondaryMagazine + existing.secondaryReserve, oldSecondary + incomingSecondary);
                        existing.secondaryAmmo = Math.min(existing.secondaryMagazine, secondaryTotal);
                        existing.secondaryReserveAmmo = Math.max(0, secondaryTotal - existing.secondaryAmmo);
                        launcherGained = secondaryTotal - oldSecondary;
                    }
                    if (ammoGained > 0 || launcherGained > 0) {
                        this.combatText.spawnText(this.player.x, 20, this.player.y,
                            `${picked.name} · ${ammoGained > 0 ? `+${ammoGained} AMMO` : ''}${ammoGained > 0 && launcherGained > 0 ? ' · ' : ''}${launcherGained > 0 ? `+${launcherGained} GL` : ''}`, 'block');
                    } else {
                        this.gold += 40;
                        this.combatText.spawnText(this.player.x, 20, this.player.y, 'WEAPON CACHE · +40 GOLD', 'crit');
                    }
                } else {
                    this.weaponInventory.push({ ...picked });
                    const weaponClasses = { smg: 'SMG', launcher: 'MORTAR', rifle: 'RIFLE', sidearm: 'PISTOL', scattergun: 'SHOTGUN', sniper: 'SNIPER' };
                    const tier = picked.rarityName || 'WEAPON';
                    const behavior = picked.behaviorLabel ? ` · ${picked.behaviorLabel}` : '';
                    this.combatText.spawnText(this.player.x, 20, this.player.y,
                        `${tier.toUpperCase()} · ${weaponClasses[picked.id] || 'WEAPON'} ACQUIRED${behavior}`, `loot-${picked.rarity || 'common'}`);
                    if (this.controlMode !== 'turnbased') this.selectWeapon(this.weaponInventory.length - 1);
                }
                this.audio.playSfx('weapon_swap', 0.9);
                this.updateWeaponHUD();
            } else {
                this.gold += loot.value;
                this.lootPickupSfx(1.0);
                this.combatText.spawnText(this.player.x, 20, this.player.y, `+${loot.value} Gold`, 'crit');
            }
            loot.picked = true;
            loot.destroy();
        }

        nearbyWeaponForSwap() {
            if (this.weaponInventory.length < WEAPON_SLOT_LIMIT || this.player.isDead) return null;
            const carried = new Set(this.weaponInventory.map(weapon => weapon.rollId || weapon.id));
            let closest = null;
            let range = 74;
            for (const loot of this.loot) {
                const weapon = loot.weaponData;
                if (!weapon || loot.picked || loot.pickupDelay > 0 || loot.waitForPlayerClear ||
                    carried.has(weapon.rollId || weapon.id) || Math.abs(this.player.yElevation - loot.pickupHeight) > 14) continue;
                const distance = Math.hypot(this.player.x - loot.x, this.player.y - loot.y);
                if (distance >= range || !this.hasBlastLineOfSight(this.player.x, this.player.y,
                    loot.x, loot.y, this.player.yElevation + 18, loot.pickupHeight + 8)) continue;
                closest = loot;
                range = distance;
            }
            return closest;
        }

        updateWeaponComparison() {
            const card = document.getElementById('weaponComparison');
            const loot = this.nearbyWeaponForSwap();
            const equipped = this.weaponInventory[this.activeWeaponIndex];
            card.hidden = !loot || !equipped;
            if (card.hidden) return;
            const metrics = weapon => {
                const shot = weapon.damage * weapon.pellets;
                const burst = shot / weapon.fireRate;
                const reload = weapon.continuousReload ? weapon.shellReload * weapon.magazine : weapon.reload;
                const sustained = shot * weapon.magazine / ((weapon.magazine - 1) * weapon.fireRate + Math.max(reload, weapon.fireRate));
                return { burst, reload, sustained };
            };
            const describe = (weapon, { burst, sustained }) => {
                const rarity = weapon.rarityName || weapon.rarity || 'Common';
                const alternate = weapon.aimedProfile ? ` · Aim: ${weapon.aimedProfile.label}` : '';
                const budget = `Budget ${Math.round((weapon.rollBudget || 1) * 100)}%`;
                const behavior = weapon.behaviorLabel ? ` · ${weapon.behaviorLabel}` : '';
                const element = weapon.element ? ` · ${weapon.element.toUpperCase()}` : '';
                return `${weapon.name} [${rarity}]${weapon.traitLabel ? ` · ${weapon.traitLabel}` : ''}${element}${behavior}${alternate} | ${Math.round(burst)} burst / ${Math.round(sustained)} sustained DPS | ${weapon.magazine} mag · ${weapon.spreadScale.toFixed(2)} spread · ${budget}`;
            };
            const incomingStats = metrics(loot.weaponData);
            const equippedStats = metrics(equipped);
            const incoming = `Drop: ${describe(loot.weaponData, incomingStats)}`;
            const current = `Equipped: ${describe(equipped, equippedStats)}`;
            const dpsChange = Math.round(incomingStats.sustained - equippedStats.sustained);
            const reloadChange = Math.round((incomingStats.reload - equippedStats.reload) * 100) / 100;
            const delta = `${dpsChange > 0 ? '+' : ''}${dpsChange} sustained DPS · ${reloadChange === 0 ? 'Same full reload' : Math.abs(reloadChange).toFixed(2) + 's ' + (reloadChange < 0 ? 'faster' : 'slower') + ' full reload'}`;
            if (card.children[2].textContent !== delta) card.children[2].textContent = delta;
            if (card.children[0].textContent !== incoming) card.children[0].textContent = incoming;
            if (card.children[1].textContent !== current) card.children[1].textContent = current;
            card.children[0].title = [loot.weaponData.element && `${loot.weaponData.element.toUpperCase()} element`, loot.weaponData.behaviorDescription, loot.weaponData.traitLabel].filter(Boolean).join(' · ');
            card.children[1].title = [equipped.element && `${equipped.element.toUpperCase()} element`, equipped.behaviorDescription, equipped.traitLabel].filter(Boolean).join(' · ');
        }

        swapNearbyWeapon() {
            if (this.isTurnProcessing || this.weaponSwapTimer > 0) return false;
            const loot = this.nearbyWeaponForSwap();
            if (!loot) return false;
            return this.replaceEquippedWithDrop(loot);
        }

        replaceEquippedWithDrop(loot) {
            const slot = this.activeWeaponIndex;
            const outgoing = this.weaponInventory[slot];
            if (!outgoing) return false;
            this.weaponInventory[slot] = loot.weaponData;
            loot.weaponData = outgoing;
            loot.waitForPlayerClear = true;
            this.activeWeaponIndex = -1;
            this.selectWeapon(slot);
            this.updateWeaponComparison();
            return true;
        }

        dropCurrentWeapon(turnAction = false) {
            if (!this.player || (!turnAction && this.isTurnProcessing)) return false;
            if (this.weaponInventory.length <= 1) {
                this.combatText.spawnText(this.player.x, 20, this.player.y, 'KEEP YOUR LAST WEAPON', 'block');
                return false;
            }
            if (this.weaponSwapTimer > 0) {
                this.combatText.spawnText(this.player.x, 20, this.player.y, 'WEAPON BUSY', 'block');
                return false;
            }
            const dropped = this.weaponInventory[this.activeWeaponIndex];
            if (!dropped) return false;
            const forwardX = this.player.x + Math.cos(this.player.yaw) * 48;
            const forwardY = this.player.y - Math.sin(this.player.yaw) * 48;
            const useFeet = this.player.yElevation > 0 || this.physics.isColliding(forwardX, forwardY, 12, this.dungeon);
            const loot = new LootItem(useFeet ? this.player.x : forwardX, useFeet ? this.player.y : forwardY, 'weapon', 1, { ...dropped });
            loot.elevation = this.player.yElevation;
            loot.group3d.position.y = loot.elevation;
            loot.pickupDelay = turnAction ? 0 : 1.25;
            loot.waitForPlayerClear = true;
            this.scene.add(loot.group3d);
            this.loot.push(loot);
            this.weaponInventory.splice(this.activeWeaponIndex, 1);
            const nextIndex = Math.min(this.activeWeaponIndex, this.weaponInventory.length - 1);
            this.weaponReloadTimer = 0;
            if (turnAction) {
                this.activeWeaponIndex = nextIndex;
                this.disposeWeaponViewmodel();
                this.resetWeaponPresentation();
                this.buildWeaponViewmodel(this.player.classType, this.weaponInventory[nextIndex]);
                this.updateWeaponHUD();
            } else {
                this.activeWeaponIndex = -1;
                this.selectWeapon(nextIndex);
            }
            this.combatText.spawnText(this.player.x, 20, this.player.y, `${dropped.name} DROPPED`, 'block');
            return true;
        }

        selectWeapon(index) {
            if (!this.weaponInventory.length || this.isTurnProcessing) return;
            const next = (index + this.weaponInventory.length) % this.weaponInventory.length;
            if (next === this.activeWeaponIndex) return;
            if (this.weaponReloadTimer > 0) {
                // Magazine ammo is committed only when its timer completes, so
                // swapping safely cancels an unfinished reload. Shotguns keep
                // any shells already inserted and interrupt the next shell.
                this.weaponReloadTimer = 0;
            }
            this.activeWeaponIndex = next;
            this.disposeWeaponViewmodel();
            this.resetWeaponPresentation();
            const nextWeapon = this.weaponInventory[next];
            this.buildWeaponViewmodel(this.player?.classType, nextWeapon);
            const hasQuickdraw = nextWeapon.id === 'sidearm' && this.permanentBuild?.pistol?.perks?.has('pistol_quickdraw');
            if (hasQuickdraw && this.player) this.player.quickdrawShots = 2;
            this.weaponSwapTimer = this.controlMode === 'turnbased' ? 0
                : this.weaponSwapDuration * (nextWeapon.trait === 'handling' ? 0.55 : 1) * (hasQuickdraw ? 0.5 : 1);
            this.audio.playSfx('weapon_swap', nextWeapon.id === 'scattergun' ? 0.88 : 1.08);
            this.updateWeaponHUD();
        }

        cycleWeapon(direction = 1) {
            this.selectWeapon(this.activeWeaponIndex + direction);
        }

        getEffectiveReloadDuration(weapon) {
            if (!weapon) return 1;
            const base = weapon.continuousReload ? (weapon.shellReload || weapon.reload) : weapon.reload;
            let reloadSpeed = this.permanentBuild?.reloadSpeedMult || 1;
            reloadSpeed *= this.foodEffect('reload', 1);
            if (this.player?.comboBuffTimer > 0) {
                reloadSpeed *= 1 + 0.15 * (this.player.hasPermanentPerk('w_combo') || 1);
            }
            return Math.max(0.2, base / reloadSpeed);
        }

        reloadWeapon() {
            const weapon = this.weaponInventory[this.activeWeaponIndex];
            const canReloadPrimary = !!weapon && weapon.ammo < weapon.magazine && weapon.reserveAmmo > 0;
            const canReloadSecondary = !!weapon && weapon.secondaryMagazine > 0 &&
                weapon.secondaryAmmo < weapon.secondaryMagazine && weapon.secondaryReserveAmmo > 0;
            if (!weapon || (!canReloadPrimary && !canReloadSecondary)) return;
            if (this.controlMode === 'turnbased') {
                if (!this.isTurnProcessing) this.executeTurnAction('reload');
                return;
            }
            if (this.weaponReloadTimer > 0) return;
            this.weaponReloadTimer = this.getEffectiveReloadDuration(weapon);
            this.audio.playSfx('reload', 0.75);
            const readout = document.getElementById('hudWeaponStatus');
            if (readout) readout.textContent = canReloadPrimary
                ? (weapon.continuousReload ? `LOADING SHELL · ${weapon.ammo}/${weapon.magazine}` : 'RELOADING')
                : 'RELOADING UNDERBARREL';
        }

        activeAimProfile(weapon) {
            return this.ads ? weapon?.aimedProfile : null;
        }

        getCurrentWeaponSpread() {
            const moving = Math.hypot(this.player?.vx || 0, this.player?.vy || 0) > (this.player?.speed || 0) * 0.45;
            const bloom = this.weaponSpreadBloom || 0;
            let baseSpread = this.ads ? (moving ? 0.006 : 0.002) : (moving ? 0.024 : 0.012);
            if (this.player?.sprinting && moving) baseSpread *= 1.25;
            if (this.player && !this.player.grounded) baseSpread *= 1.35;
            if (!this.ads && this.player && !this.player.grounded && Math.abs(this.player.platVy) <= 90) baseSpread *= 0.78;
            if (this.player?.grounded && this.player?.crouching && !this.player?.isSliding) baseSpread *= 0.72;
            const weapon = this.weaponInventory[this.activeWeaponIndex];
            if (moving && !this.ads && weapon?.trait === 'handling') baseSpread *= 0.62;
            return (baseSpread + bloom * (this.ads ? 0.55 : 1)) * this.foodEffect('bloom', 1) * this.foodEffect('recoil', 1) * (weapon?.spreadScale || 1) *
                (this.permanentBuild?.spreadMult || 1) *
                (this.activeAimProfile(weapon)?.spreadScale ?? 1);
        }

        getWeaponDamageScale(weapon, distance, falloffStart = weapon?.falloffStart) {
            if (!weapon || !Number.isFinite(falloffStart) || distance <= falloffStart) return 1;
            const range = Math.max(1, weapon.range - falloffStart);
            const progress = THREE.MathUtils.clamp((distance - falloffStart) / range, 0, 1);
            return 1 + ((weapon.minDamageScale ?? 1) - 1) * progress;
        }

        updateWeaponHUD() {
            const weapon = this.weaponInventory[this.activeWeaponIndex];
            if (!weapon) return;
            const name = document.getElementById('hudWeaponName');
            const favoriteButton = document.getElementById('hudFavoriteWeapon');
            const canSave = Boolean(weapon.rollId && !weapon.rollId.startsWith('boss:'));
            const saved = this.favoriteWeapons.some(item => item.rollId === weapon.rollId);
            favoriteButton.classList.toggle('hidden', !canSave);
            favoriteButton.setAttribute('aria-pressed', String(saved));
            favoriteButton.textContent = saved ? '★ Saved · J' : '☆ Save · J';
            const ammo = document.getElementById('hudWeaponAmmo');
            const status = document.getElementById('hudWeaponStatus');
            const fireModeButton = document.getElementById('hudFireModeToggle');
            const launcherAmmo = document.getElementById('hudLauncherAmmo');
            const launcherButton = document.getElementById('mobileLauncherBtn');
            const crosshair = document.getElementById('hudCrosshair');
            const scopeOverlay = document.getElementById('sniperScopeOverlay');
            const sniperScopeActive = this.ads && weapon.id === 'sniper';
            if (name) {
                name.textContent = `${weapon.name}  ·  ${this.activeWeaponIndex + 1}/${this.weaponInventory.length}`;
                name.style.color = weapon.rarityColor ? `#${weapon.rarityColor.toString(16).padStart(6, '0')}` : '';
                name.title = [weapon.rarityName, weapon.traitLabel, weapon.element && `${weapon.element.toUpperCase()} element`, weapon.behaviorDescription,
                    weapon.aimedProfile && `Aim: ${weapon.aimedProfile.label}`].filter(Boolean).join(' · ');
            }
            if (ammo) {
                ammo.textContent = `${weapon.ammo} / ${weapon.reserveAmmo}`;
                ammo.classList.toggle('low', weapon.ammo > 0 && weapon.ammo <= Math.max(2, Math.ceil(weapon.magazine * 0.2)));
                ammo.classList.toggle('empty', weapon.ammo <= 0);
            }
            const grenades = document.getElementById('hudGrenades');
            if (grenades) grenades.textContent = `GRENADES ${this.grenades ?? 3}/${this.maxGrenades ?? 5}`;
            const mobileGrenades = document.getElementById('mobileGrenadeCount');
            if (mobileGrenades) mobileGrenades.textContent = this.grenades ?? 3;
            const hasLauncher = weapon.id === 'rifle' && this.controlMode !== 'turnbased';
            if (launcherAmmo) {
                launcherAmmo.textContent = `40MM ${weapon.secondaryAmmo || 0}/${weapon.secondaryReserveAmmo || 0}`;
                launcherAmmo.classList.toggle('hidden', !hasLauncher);
            }
            if (launcherButton) {
                launcherButton.classList.toggle('hidden', !hasLauncher);
                const launcherCount = document.getElementById('mobileLauncherAmmo');
                if (launcherCount) launcherCount.textContent = weapon.secondaryAmmo || 0;
            }
            if (fireModeButton) {
                const hasFireMode = weapon.id === 'rifle' && this.controlMode !== 'turnbased';
                fireModeButton.classList.toggle('hidden', !hasFireMode);
                fireModeButton.textContent = weapon.automatic ? 'AUTO' : 'SEMI';
                fireModeButton.setAttribute('aria-label', `M4 fire mode: ${weapon.automatic ? 'full auto' : 'semi-auto'}. Tap to switch`);
                fireModeButton.setAttribute('aria-pressed', String(weapon.automatic));
                if (!fireModeButton.dataset.ggBound) {
                    fireModeButton.dataset.ggBound = '1';
                    fireModeButton.addEventListener('click', () => this.toggleRifleFireMode());
                }
            }
            if (status) {
                const modeLabel = weapon.id === 'rifle' && this.controlMode !== 'turnbased'
                    ? `${weapon.automatic ? 'AUTO' : 'SEMI'} · `
                    : '';
                const readyStatus = this.player?.overclockTimer > 0
                    ? `${modeLabel}OVERCLOCK ${this.player.overclockTimer.toFixed(1)}s`
                    : `${modeLabel}${this.activeAimProfile(weapon)?.label.toUpperCase() || (this.ads ? 'AIMING' : 'READY')}`;
                status.textContent = this.weaponSwapTimer > 0 ? 'SWAPPING' : (this.weaponReloadTimer > 0 ?
                    (weapon.continuousReload ? `LOADING SHELL · ${weapon.ammo}/${weapon.magazine}` :
                        (weapon.secondaryMagazine && weapon.ammo >= weapon.magazine && weapon.secondaryAmmo < weapon.secondaryMagazine ? 'RELOADING 40MM' : 'RELOADING')) :
                    (weapon.ammo <= 0 ? (weapon.reserveAmmo > 0 ? 'EMPTY · PRESS R' : 'EMPTY') :
                        readyStatus));
                status.classList.toggle('empty', weapon.ammo <= 0 && this.weaponReloadTimer <= 0 && this.weaponSwapTimer <= 0);
            }
            const slots = document.getElementById('hudWeaponSlots');
            if (slots) {
                const signature = this.weaponInventory.map((item, index) => `${item.rollId || item.id}:${item.ammo}:${item.reserveAmmo}:${item.secondaryAmmo || 0}:${item.secondaryReserveAmmo || 0}:${index === this.activeWeaponIndex}`).join('|');
                if (slots.dataset.signature !== signature) {
                    const shortNames = {
                        rifle: 'RIFLE', sidearm: 'PISTOL', scattergun: 'SHOTGUN', sniper: 'SNIPER',
                        double_barrel: 'DBL BARREL', swift_bow: 'SWIFT BOW', longbow: 'LONGBOW',
                        steam_cannon: 'STEAM CANNON', flamethrower: 'FLAMER', crossbow: 'CROSSBOW',
                        throwing_rock: 'ROCKS', throwing_cross: 'CROSSES', throwing_spear: 'SPEARS'
                    };
                    slots.replaceChildren(...this.weaponInventory.map((item, index) => {
                        const slot = document.createElement('button');
                        slot.type = 'button';
                        slot.className = `weapon-slot${index === this.activeWeaponIndex ? ' active' : ''}${item.ammo <= 0 ? ' empty' : ''}`;
                        const launcherLabel = item.secondaryMagazine
                            ? ` · 40MM ${item.secondaryAmmo}/${item.secondaryReserveAmmo} reserve`
                            : '';
                        slot.title = `${item.name} · ${item.ammo}/${item.reserveAmmo} reserve${launcherLabel}`;
                        const isActive = index === this.activeWeaponIndex;
                        slot.setAttribute('aria-label', `${index + 1}: ${item.name}, ${item.ammo} loaded, ${item.reserveAmmo} reserve${item.secondaryMagazine ? `, launcher ${item.secondaryAmmo} loaded, ${item.secondaryReserveAmmo} reserve` : ''}${isActive ? ', selected' : ''}`);
                        slot.setAttribute('aria-pressed', String(isActive));
                        if (isActive) slot.setAttribute('aria-current', 'true');
                        slot.addEventListener('click', () => this.selectWeapon(index));
                        const key = document.createElement('span');
                        key.className = 'weapon-slot-key';
                        key.textContent = String(index + 1);
                        const label = document.createElement('span');
                        label.className = 'weapon-slot-name';
                        label.textContent = shortNames[item.id] || item.name;
                        const amount = document.createElement('span');
                        amount.className = 'weapon-slot-ammo';
                        amount.textContent = String(item.ammo);
                        slot.append(key, label, amount);
                        return slot;
                    }));
                    slots.dataset.signature = signature;
                }
            }
            if (crosshair) {
                crosshair.classList.toggle('aiming', this.ads);
                crosshair.classList.toggle('sniper-scope', sniperScopeActive);
                crosshair.classList.toggle('flow', this.player.momentumShotTimer > 0);
                crosshair.title = this.player.momentumShotTimer > 0 ? 'Flow shot ready · +10% damage' : '';
                const spread = this.getCurrentWeaponSpread();
                const spreadPixels = spread * (this.container?.clientWidth || 1000) * 0.25;
                crosshair.style.setProperty('--crosshair-gap', `${(sniperScopeActive ? 3 : (this.ads ? 6 : 8)) + spreadPixels}px`);
            }
            if (scopeOverlay) scopeOverlay.classList.toggle('active', sniperScopeActive);
        }

        fireWeapon(ignoreCooldown = false) {
            if (!this.player || this.player.isDead || this.isPaused || this.weaponSwapTimer > 0 || (!ignoreCooldown && this.weaponCooldown > 0)) return false;
            const weapon = this.weaponInventory[this.activeWeaponIndex];
            if (!weapon) return false;
            if (this.weaponReloadTimer > 0) {
                if (!weapon.continuousReload || weapon.ammo <= 0) return false;
                this.weaponReloadTimer = 0;
            }
            if (weapon.ammo <= 0) {
                if (this.controlMode === 'turnbased') this.combatText.spawnText(this.player.x, 20, this.player.y, 'EMPTY · PRESS R', 'damage');
                else this.reloadWeapon();
                return false;
            }

            const charged = weapon.trait === 'charged' && weapon.ammo === weapon.magazine;
            const momentumShot = this.player.momentumShotTimer > 0;
            const aimed = this.activeAimProfile(weapon);
            if (momentumShot) this.player.momentumShotTimer = 0;
            weapon.ammo--;
            this.player.shotCounter = (this.player.shotCounter || 0) + 1;
            const quickdrawBoost = weapon.id === 'sidearm' && this.player.quickdrawShots > 0;
            if (quickdrawBoost) this.player.quickdrawShots--;
            const guaranteedCrit = this.player.hasPermanentPerk('w_capstone_champion') && (this.player.shotCounter % 4 === 0);
            const triggerChainArc = this.player.hasPermanentPerk('m_chain') && (this.player.shotCounter % 5 === 0);
            const triggerArtilleryBlast = this.player.hasPermanentPerk('t_capstone_artillery') && (this.player.shotCounter % 6 === 0);

            let attackSpeedMultiplier = (this.player.overclockTimer > 0 ? 1.4 : 1) * (this.permanentBuild?.attackRateMult || 1) * this.foodEffect('attackSpeed', 1);
            if (this.player.bloodthirstTimer > 0 && this.player.bloodthirstStacks > 0) {
                attackSpeedMultiplier *= 1 + this.player.bloodthirstStacks * 0.10 * (this.player.hasPermanentPerk('o_bloodthirst') || 1);
            }
            if (this.player.comboBuffTimer > 0) {
                attackSpeedMultiplier *= 1 + 0.18 * (this.player.hasPermanentPerk('w_combo') || 1);
            }
            if (this.player.stoneForm && this.player.hasPermanentPerk('d_capstone_colossus')) {
                attackSpeedMultiplier *= 1.25;
            }
            if (!this.player.grounded && this.player.hasPermanentPerk('h_capstone_ace')) {
                attackSpeedMultiplier *= 1.15;
            }
            if (this.player.hasPermanentPerk('o_capstone_juggernaut')) {
                attackSpeedMultiplier *= 1 + Math.floor(this.player.rage / 10) * 0.03;
            }
            this.weaponCooldown = weapon.fireRate * (aimed?.cooldownScale ?? 1) / attackSpeedMultiplier;
            if (weapon.trait === 'heat') {
                const elapsed = this.weaponAnimTime - (weapon.heatShotAt ?? this.weaponAnimTime);
                weapon.heat = Math.min(1, Math.max(0, (weapon.heat || 0) - elapsed * 0.25) + 0.17);
                weapon.heatShotAt = this.weaponAnimTime;
                this.weaponCooldown *= 1 - weapon.heat * 0.28;
            }
            if (weapon.id === 'sniper') {
                this.weaponBoltTimer = weapon.boltCycle || 0.28;
                this.weaponBoltSoundPending = true;
            }
            this.weaponFlashTimer = this.weaponFlashDuration;
            if (this.weaponGroup?.muzzleFlash) {
                this.weaponGroup.muzzleFlash.visible = true;
                this.weaponGroup.muzzleFlash.rotation.z = (Math.random() - 0.5) * 0.8;
                this.weaponGroup.muzzleFlash.scale.z = 1.4 + Math.random() * 1.0;
            }
            if (this.weaponGroup?.muzzleLight) this.weaponGroup.muzzleLight.intensity = 2.2;
            try { this.flashPooledMuzzle(0xffc37a); } catch (_) {}
            const cData = ClassData[this.player.classType];
            const classScale = (cData ? cData.baseDmg / 20 : 1) * (charged ? 1.35 : 1) * (momentumShot ? 1.1 : 1);
            const moving = Math.hypot(this.player.vx, this.player.vy) > this.player.speed * 0.45;
            const now = this.weaponAnimTime * 1000;
            if (now - this.weaponLastShotAt > 420) {
                this.weaponBurstCount = 0;
            }
            this.weaponBurstCount++;
            this.weaponLastShotAt = now;
            if (this.weaponBurstCount > 1) this.weaponSpreadBloom = Math.min(0.012, this.weaponSpreadBloom + 0.003);
            const spread = this.getCurrentWeaponSpread() * (weapon.trait === 'heat' ? 1 + weapon.heat * 0.4 : 1);
            const raycaster = new THREE.Raycaster();
            raycaster.far = weapon.range;
            const hits = new Map();
            const shotStats = { hit: false, weakPoint: false, healthDamage: 0, kills: 0 };
            const shooterElevation = this.player.yElevation;
            const tracerColor = momentumShot ? 0x67e8f9 : weapon.element === 'shock' ? 0xa9a2ff : weapon.element === 'fire' ? 0xff5a48 :
                weapon.element === 'rot' ? 0xa2df58 : weapon.blastRadius ? 0xff6b1a : (weapon.id === 'sniper' || weapon.id === 'steam_cannon') ? 0x7dd3fc :
                    (weapon.id === 'swift_bow' ? 0x4ade80 : weapon.id === 'longbow' ? 0xfef08a :
                        (weapon.id === 'scattergun' || weapon.id === 'double_barrel' ? 0xff8a3d :
                            (weapon.id === 'sidearm' || weapon.id === 'throwing_cross' ? 0x8be9fd : 0xffd166)));
            const targets = this.mapMeshes[0] ? [this.mapMeshes[0], ...this.arenaMeshes] : [];
            this.enemies.forEach(enemy => { if (enemy && enemy.hp > 0 && enemy.group3d) targets.push(enemy.group3d); });
            this.props.forEach(prop => { if (prop && !prop.broken && prop.group3d) targets.push(prop.group3d); });
            const pelletCount = aimed?.pellets ?? weapon.pellets;
            const adsSpreadMult = this.ads
                ? ((weapon.id === 'scattergun' || weapon.id === 'c_shotgun' || weapon.id === 'double_barrel') ? 0.42
                    : (weapon.id === 'sniper' || weapon.id === 'vortex' || weapon.id === 'longbow') ? 0.25
                    : 0.5)
                : 1;
            const effectiveSpread = spread * adsSpreadMult;
            const adsDmgMult = this.ads
                ? ((weapon.id === 'sniper' || weapon.id === 'vortex') ? 1.40
                    : (weapon.id === 'scattergun' || weapon.id === 'c_shotgun') ? 1.35
                    : (weapon.id === 'sidearm' || weapon.id === 'revolver') ? 1.30
                    : 1.25)
                : 1.0;
            for (let pellet = 0; pellet < pelletCount; pellet++) {
                raycaster.far = weapon.range;
                const volleyOffset = weapon.trait === 'triad' ? (pellet - 1) * 0.048 : 0;
                raycaster.setFromCamera({ x: volleyOffset + (Math.random() - 0.5) * effectiveSpread, y: (Math.random() - 0.5) * effectiveSpread }, this.camera3d);
                let intersections = raycaster.intersectObjects(targets, true);
                let traveled = 0;
                let tracerStart = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 9);
                const first = intersections[0];
                if (weapon.trait === 'ricochet' && first?.face && (first.object === this.mapMeshes[0] || this.arenaMeshes.includes(first.object))) {
                    this.spawnWeaponTracer(tracerStart, first.point, tracerColor);
                    this.vfx.spawnSparks(first.point.x, first.point.z, tracerColor, 5, first.point.y);
                    traveled = first.distance;
                    raycaster.ray.direction.reflect(first.face.normal);
                    tracerStart = first.point.clone().addScaledVector(raycaster.ray.direction, 0.25);
                    raycaster.ray.origin.copy(tracerStart);
                    raycaster.far = Math.max(0, weapon.range - traveled - 0.25);
                    intersections = raycaster.intersectObjects(targets, true);
                }
                const impact = intersections.length
                    ? intersections[0].point.clone()
                    : raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, raycaster.far);
                this.spawnWeaponTracer(tracerStart, impact, tracerColor);
                if (weapon.blastRadius) {
                    // Offset toward the shooter so a surface hit detonates on the exposed side.
                    const center = impact.clone().addScaledVector(raycaster.ray.direction, -2);
                    this.detonateGrenade({ x: center.x, y: center.y, z: center.z, type: 'launcher',
                        dmg: weapon.damage * classScale, blastRadius: weapon.blastRadius, trait: weapon.trait, charged, behavior: weapon.behavior,
                        shotStats, shooterElevation, element: weapon.element });
                    break;
                }
                if (!intersections.length) continue;
                const contact = intersections[0];
                const normal = contact.face
                    ? contact.face.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(contact.object.matrixWorld))
                    : raycaster.ray.direction.clone().negate();
                let object = contact.object;
                let enemy = null;
                let prop = null;
                while (object && !enemy && !prop) {
                    enemy = this.enemies.find(candidate => candidate.group3d === object) || null;
                    prop = this.props.find(candidate => candidate.group3d === object) || null;
                    object = object.parent;
                }
                if (enemy) {
                    const hit = hits.get(enemy) || { pellets: 0, headshots: 0, damageScale: 0, impact, normal };
                    hit.pellets++;
                    hit.damageScale += this.getWeaponDamageScale(weapon, traveled + intersections[0].distance, aimed?.falloffStart) * (traveled ? 0.8 : 1);
                    let hitPart = intersections[0].object;
                    let isHeadHit = false;
                    while (hitPart && hitPart !== enemy.group3d) {
                        if (hitPart === enemy.skull) {
                            isHeadHit = true;
                            break;
                        }
                        hitPart = hitPart.parent;
                    }
                    if (!isHeadHit && !enemy.skull && enemy.sharedModel && impact && impact.y >= enemy.yElevation + 16 * enemy.scale) {
                        isHeadHit = true;
                    }
                    if (isHeadHit) {
                        hit.headshots++;
                        hit.impact = impact;
                        hit.normal = normal;
                    }
                    hits.set(enemy, hit);
                } else if (prop) {
                    this.vfx.spawnMaterialImpact(impact, normal, 'wood', 5);
                    this.breakProp(prop);
                } else {
                    this.vfx.spawnMaterialImpact(impact, normal, this.arenaMeshes.includes(contact.object) ? 'steel' : 'stone', 3);
                }
            }

            const forward = new THREE.Vector3();
            this.camera3d.getWorldDirection(forward);
            let artilleryDetonated = false;
            hits.forEach((hit, enemy) => {
                shotStats.hit = true;
                shotStats.weakPoint ||= hit.headshots > 0;
                const wasAlive = enemy.hp > 0;
                const hpBefore = enemy.hp;
                if (momentumShot && hit.impact) this.vfx.spawnSparks(hit.impact.x, hit.impact.z, 0x67e8f9, 8, hit.impact.y);
                const shotDamage = weapon.damage * classScale * hit.damageScale * (aimed?.damageScale ?? 1) * (quickdrawBoost ? 1.3 : 1);
                this.applyHitToEnemy(
                    enemy,
                    shotDamage,
                    forward,
                    hit.pellets,
                    hit.headshots,
                    weapon.id,
                    hit.impact,
                    'shot',
                    weapon.trait,
                    charged,
                    hit.normal,
                    weapon.element,
                    weapon.behavior,
                    { forceCrit: guaranteedCrit }
                );
                if (triggerChainArc) {
                    const arcRank = this.player.hasPermanentPerk('m_chain');
                    const arcDmg = Math.round(22 * arcRank * (this.permanentBuild?.spellDamageMult || 1) *
                        (this.player.hasPermanentPerk('m_capstone_archon') && (enemy.wardMax > 0 || enemy.armorMax > 0) ? 2 : 1));
                    this.triggerChainLightning(enemy, arcDmg);
                }
                if (triggerArtilleryBlast && !artilleryDetonated && hit.impact) {
                    artilleryDetonated = true;
                    this.detonateGrenade({
                        x: hit.impact.x, y: hit.impact.y, z: hit.impact.z,
                        type: 'launcher', dmg: 45, blastRadius: 64,
                        shotStats, shooterElevation
                    });
                }
                shotStats.healthDamage += Math.max(0, Math.min(hpBefore, hpBefore - enemy.hp));
                if (wasAlive && enemy.hp <= 0) shotStats.kills++;
                if (wasAlive && enemy.hp <= 0 && shooterElevation - enemy.yElevation >= 24) this.runCombatStats.elevatedKills++;
            });
            const key = weapon.rollId || weapon.id;
            const weapons = this.runCombatStats.weapons;
            if (!weapons.has(key)) weapons.set(key, { name: weapon.name, shots: 0, hits: 0, weakPoints: 0, kills: 0, healthDamage: 0 });
            const stats = weapons.get(key);
            stats.shots++;
            if (shotStats.hit) stats.hits++;
            if (shotStats.weakPoint) stats.weakPoints++;
            stats.kills += shotStats.kills;
            stats.healthDamage += shotStats.healthDamage;
            this.triggerShockwaveCleave(this.player, forward, new Set(hits.keys()));
            const hasAdsRecoil = this.ads && Array.isArray(weapon.adsRecoilPattern);
            const recoilPattern = hasAdsRecoil ? weapon.adsRecoilPattern : (weapon.recoilPattern || [[0, this.ads ? 0.018 : 0.035]]);
            const recoilStep = recoilPattern[(this.weaponBurstCount - 1) % recoilPattern.length];
            const recoilScale = (this.ads && !hasAdsRecoil ? 0.62 : 1) * (moving ? 1.3 : 1);
            this.cameraController.applyPunch(recoilStep[1] * recoilScale, recoilStep[0] * recoilScale);
            if (weapon.id === 'steam_cannon') {
                this.vfx.spawnSparks(this.player.x + forward.x * 16, this.player.y + forward.z * 16, 0xe0f2fe, 10, this.player.yElevation + 16);
                this.audio.playSfx('gunshot', 0.65);
            } else if (weapon.id === 'flamethrower') {
                this.vfx.spawnSparks(this.player.x + forward.x * 22, this.player.y + forward.z * 22, 0xff6b1a, 7, this.player.yElevation + 16);
                this.audio.playSfx('spell', 0.65);
            } else if (weapon.id === 'swift_bow' || weapon.id === 'longbow' || weapon.id === 'crossbow' || weapon.id.startsWith('throwing_')) {
                this.audio.playSfx('swing', weapon.id === 'longbow' ? 1.1 : (weapon.id === 'throwing_rock' ? 0.72 : 1.55));
            } else {
                this.audio.playSfx('gunshot', (weapon.id === 'sniper') ? 0.72 : ((weapon.id === 'scattergun' || weapon.id === 'double_barrel') ? 0.75 : (weapon.id === 'sidearm' ? 1.25 : 1)));
            }
            this.weaponRecoil = 0.7;
            this.updateWeaponHUD();
            if (weapon.ammo === 0 && weapon.reserveAmmo > 0 && this.controlMode !== 'turnbased') this.reloadWeapon();
            return true;
        }

        triggerMeleeAttack(turnAction = false) {
            if ((!turnAction && this.swingTime > 0) || !this.player) return;

            const cData = ClassData[this.player.classType];
            const attackSpeedMultiplier = (this.player.overclockTimer > 0 ? 1.4 : 1) * (this.permanentBuild?.attackRateMult || 1) * this.foodEffect('attackSpeed', 1);
            this.swingDuration = cData.attackSpeed / attackSpeedMultiplier;
            this.swingTime = this.swingDuration;
            this.swingCombo = (this.swingCombo + 1) % 3;

            this.cameraController.applyPunch(0.04, -0.02);

            const forward = new THREE.Vector3();
            this.camera3d.getWorldDirection(forward);
            const directHits = new Set();

            if (this.player.classType === ClassType.MAGE) {
                // Cast projectile
                this.audio.playSfx('spell');
                const speed = 400;
                this.spawnProjectile(
                    this.player.x,
                    this.player.yElevation + 18,
                    this.player.y,
                    forward.x * speed,
                    forward.y * speed,
                    forward.z * speed,
                    cData.baseDmg * (this.permanentBuild?.spellDamageMult || 1),
                    true,
                    0xa855f7,
                    'magic'
                );
            } else if (this.player.classType === ClassType.SUPPORT) {
                // Rapid bio-needle
                this.audio.playSfx('spell', 1.6);
                const speed = 480;
                this.spawnProjectile(
                    this.player.x,
                    this.player.yElevation + 18,
                    this.player.y,
                    forward.x * speed,
                    forward.y * speed,
                    forward.z * speed,
                    cData.baseDmg * (this.permanentBuild?.spellDamageMult || 1),
                    true,
                    0x22c55e,
                    'chem'
                );
            } else {
                // Melee slash or hammer slam
                this.audio.playSfx('swing');
                const sweepRange = cData.range;

                // Check enemies
                this.enemies.forEach(e => {
                    if (e.hp <= 0) return;
                    const dx = e.x - this.player.x;
                    const dy = e.y - this.player.y;
                    const dist = Math.hypot(dx, dy);

                    if (dist <= sweepRange) {
                        const toEnemy = new THREE.Vector3(dx, 0, dy).normalize();
                        const dot = forward.x * toEnemy.x + forward.z * toEnemy.z;

                        if (dot > 0.45 && this.hasBlastLineOfSight(
                            this.player.x, this.player.y, e.x, e.y, this.cameraEyeHeight, 20
                        )) { // Forward melee cone, blocked by dungeon walls
                            const forceCrit = this.player.hasPermanentPerk('w_capstone_champion') && (((this.player.shotCounter = (this.player.shotCounter || 0) + 1) % 4) === 0);
                            this.applyHitToEnemy(e, cData.baseDmg, forward, 1, 0, null, undefined, 'melee',
                                this.player.hasPermanentPerk('t_concuss') ? 'impact' : undefined,
                                !!this.player.hasPermanentPerk('t_concuss'), null, undefined, undefined, { forceCrit });
                            directHits.add(e);
                        }
                    }
                });

                // Check breakable props
                this.props.forEach(prop => {
                    if (prop.broken) return;
                    const dx = prop.x - this.player.x;
                    const dz = prop.z - this.player.y;
                    const dist = Math.hypot(dx, dz);
                    if (dist <= sweepRange) {
                        const dot = (forward.x * dx + forward.z * dz) / Math.max(1, dist);
                        if (dot > 0.45 && this.hasBlastLineOfSight(
                            this.player.x, this.player.y, prop.x, prop.z, this.cameraEyeHeight, 10
                        )) this.breakProp(prop);
                    }
                });
            }
            if (directHits.size > 0 && this.player.hasPermanentPerk('w_combo')) {
                this.player.comboBuffTimer = 4.0;
            }
            if (this.player.hasPermanentPerk('w_capstone_tempest')) {
                this.enemies.forEach(enemy => {
                    if (enemy.hp <= 0 || directHits.has(enemy)) return;
                    const dx = enemy.x - this.player.x;
                    const dy = enemy.y - this.player.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist > 180 || dist < 1) return;
                    const dot = (forward.x * dx + forward.z * dy) / dist;
                    if (dot < 0.35) return;
                    this.applyHitToEnemy(enemy, cData.baseDmg * 0.85, forward, 1, 0, null, undefined, 'melee');
                });
            }
            this.triggerShockwaveCleave(this.player, forward, directHits);
        }

        performMeleeAttack() {
            return this.triggerMeleeAttack();
        }

        performWeaponMeleeAttack(turnAction = false) {
            if (!this.player || this.player.isDead || this.weaponSwapTimer > 0 ||
                (!turnAction && this.weaponMeleeCooldown > 0)) return false;
            if (!turnAction) {
                this.weaponMeleeCooldown = 0.72 / (this.permanentBuild?.attackRateMult || 1);
                if (this.weaponReloadTimer > 0) this.weaponReloadTimer = 0;
            }
            this.weaponBashTimer = 0.26;

            const forward = new THREE.Vector3();
            this.camera3d.getWorldDirection(forward);
            const horizontalLength = Math.hypot(forward.x, forward.z) || 1;
            const reach = 74;
            const directHits = new Set();
            const momentumBashScale = 1 + 0.4 * (this.player.hasPermanentPerk('o_momentum') || 0);
            this.enemies.forEach(enemy => {
                if (enemy.hp <= 0) return;
                const dx = enemy.x - this.player.x;
                const dz = enemy.y - this.player.y;
                const distance = Math.hypot(dx, dz);
                if (distance > reach + enemy.radius || distance < 1) return;
                if (!this.hasBlastLineOfSight(this.player.x, this.player.y, enemy.x, enemy.y,
                    this.player.yElevation + this.cameraEyeHeight, enemy.yElevation + 20)) return;
                const dot = (forward.x * dx + forward.z * dz) / (distance * horizontalLength);
                if (dot < 0.38) return;
                const weapon = this.weaponInventory[this.activeWeaponIndex];
                this.applyHitToEnemy(enemy, (weapon?.meleeDamage || 20) * momentumBashScale, forward, 1, 0, null, undefined, 'melee',
                    this.player.hasPermanentPerk('t_concuss') ? 'impact' : undefined,
                    !!this.player.hasPermanentPerk('t_concuss'));
                directHits.add(enemy);
            });

            this.props.forEach(prop => {
                if (prop.broken) return;
                const dx = prop.x - this.player.x;
                const dz = prop.z - this.player.y;
                const distance = Math.hypot(dx, dz);
                if (distance > reach + prop.radius || distance < 1) return;
                if (!this.hasBlastLineOfSight(this.player.x, this.player.y, prop.x, prop.z,
                    this.player.yElevation + this.cameraEyeHeight, (prop.group3d?.position.y || 0) + 10)) return;
                const dot = (forward.x * dx + forward.z * dz) / (distance * horizontalLength);
                if (dot >= 0.38) this.breakProp(prop);
            });

            this.cameraController.applyPunch(0.075, -0.025);
            this.weaponRecoil = -1.2;
            this.audio.playSfx('swing', 1.25);
            if (!directHits.size) this.combatText.spawnText(this.player.x, 20, this.player.y, 'WEAPON BASH', 'block');
            return directHits.size > 0;
        }

        updatePendingWeaponEchoes(dt) {
            if (!this.pendingWeaponEchoes?.length || !this.player || this.player.isDead || dt <= 0) return;
            const pending = [];
            for (const echo of this.pendingWeaponEchoes) {
                echo.remaining -= dt;
                if (echo.remaining > 0) {
                    pending.push(echo);
                    continue;
                }
                let enemy = echo.enemy;
                let start;
                if (echo.kind === 'chain') {
                    const origin = echo.origin;
                    enemy = this.enemies.filter(candidate => candidate && candidate !== echo.enemy && candidate.hp > 0)
                        .map(candidate => ({ candidate, distance: Math.hypot(candidate.x - origin.x, candidate.y - origin.z) }))
                        .filter(hit => hit.distance <= 190)
                        .sort((a, b) => a.distance - b.distance)[0]?.candidate;
                    if (!enemy) continue;
                    start = new THREE.Vector3(origin.x, origin.y, origin.z);
                } else {
                    if (!enemy || enemy.hp <= 0 || !this.enemies.includes(enemy)) continue;
                    start = new THREE.Vector3(this.player.x, this.player.yElevation + this.cameraEyeHeight, this.player.y);
                }
                const end = new THREE.Vector3(enemy.x, enemy.yElevation + 20, enemy.y);
                if (!this.hasBlastLineOfSight(start.x, start.z, end.x, end.z, start.y, end.y)) continue;
                const color = echo.kind === 'chain' ? 0x4dece0 : 0xc084fc;
                this.spawnWeaponTracer(start, end, color);
                const direction = echo.kind === 'chain'
                    ? new THREE.Vector3(end.x - start.x, end.y - start.y, end.z - start.z).normalize()
                    : echo.direction;
                this.applyHitToEnemy(enemy, echo.damage, direction, 1, 0, echo.sourceWeapon,
                    { x: end.x, y: end.y, z: end.z }, 'shot', echo.trait, echo.charged, null, echo.element);
                this.vfx.spawnSparks(end.x, end.z, color, 7, end.y);
            }
            this.pendingWeaponEchoes = pending;
        }

        applyHitToEnemy(enemy, baseDmg, dir, hitUnits = 1, headshotUnits = 0, sourceWeapon = null, impact, kind = sourceWeapon ? 'shot' : 'cut', trait, charged = false, normal = null, element, behavior, extra = {}) {
            if (!enemy || enemy.hp <= 0) return false;
            const perm = this.permanentBuild || {};
            let dmg = baseDmg * this.foodEffect('damage', 1);
            if (behavior === 'execution' && enemy.hp / Math.max(1, enemy.maxHp) <= 0.35) dmg *= 1.25;
            if (behavior === 'skyfall' && this.player.yElevation - enemy.yElevation >= 24) dmg *= 1.18;
            const isMelee = kind === 'melee' || kind === 'cut';
            const isSpell = element != null || kind === 'magic' || kind === 'chem';
            let dmgBonus = isMelee ? (perm.meleeDamageMult || 1) : (perm.damageMult || 1);
            if (isSpell && perm.spellDamageMult) dmgBonus = Math.max(dmgBonus, perm.spellDamageMult);
            if (element && perm.elementalBonusMult > 1) dmgBonus *= perm.elementalBonusMult;
            if (sourceWeapon === 'rifle' && perm.rifleDamageBonus) dmgBonus *= (1 + perm.rifleDamageBonus);
            if (this.ads && perm.adsDamageBonus) dmgBonus *= (1 + perm.adsDamageBonus);
            if (!this.player.grounded && perm.airborneDamageBonus) dmgBonus *= (1 + perm.airborneDamageBonus);
            if (this.player.riposteBuffTimer > 0 && kind === 'shot') {
                dmgBonus *= 1.35;
                this.player.riposteBuffTimer = 0;
            }
            if (this.player.stoneForm && this.player.hasPermanentPerk('d_capstone_colossus')) dmgBonus *= 1.35;
            if (this.player.mana >= 40 && this.player.hasPermanentPerk('e_arcane_ammo')) {
                dmgBonus *= 1 + 0.14 * this.player.hasPermanentPerk('e_arcane_ammo');
            }
            if ((enemy.chillTimer || 0) > 0 && this.player.hasPermanentPerk('m_frost')) {
                dmgBonus *= 1 + 0.12 * this.player.hasPermanentPerk('m_frost');
            }
            if ((enemy.poisonTimer || 0) > 0 && this.player.hasPermanentPerk('s_toxin')) {
                dmgBonus *= 1 + 0.15 * this.player.hasPermanentPerk('s_toxin');
            }
            if (enemy.hp / Math.max(1, enemy.maxHp) <= 0.45 && this.player.hasPermanentPerk('o_execute')) {
                dmgBonus *= 1 + 0.22 * this.player.hasPermanentPerk('o_execute');
            }
            if ((enemy.elite || enemy.isBoss) && this.player.hasPermanentPerk('w_bleed')) {
                dmgBonus *= 1 + 0.15 * this.player.hasPermanentPerk('w_bleed');
            }
            dmg *= dmgBonus;

            const isHeadshot = headshotUnits > 0;
            if (isHeadshot && hitUnits > 0) {
                const hsBonus = 0.65 + (perm.headshotMultBonus || 0) + (sourceWeapon === 'sidearm' ? (perm.pistol?.headshotBonus || 0) : 0);
                dmg *= 1 + hsBonus * Math.min(1, headshotUnits / hitUnits);
            }
            if (isHeadshot && sourceWeapon === 'sniper' && this.player.hasPerk('deadeye')) dmg *= 1.35;

            if (this.player.hasPerk('goldrush')) {
                dmg *= (1.0 + (this.gold / 20) * 0.01);
            }

            let critChance = ClassData[this.player.classType].critChance +
                (this.player.hasPerk('critfury') ? 0.20 : 0) +
                (perm.critChanceBonus || 0) +
                (sourceWeapon === 'sidearm' ? (perm.pistol?.critBonus || 0) : 0) +
                (this.player.dodgeCritTimer > 0 ? 0.15 * (this.player.hasPermanentPerk('e_feather') || 1) : 0) +
                (!this.player.grounded && this.player.hasPermanentPerk('h_capstone_ace') ? 0.20 : 0) +
                (kind === 'blast' && this.player.hasPermanentPerk('d_shrapnel') ? 0.15 * this.player.hasPermanentPerk('d_shrapnel') : 0);
            let isCrit = !!extra.forceCrit || Math.random() < critChance;
            if (isCrit) {
                const baseCritMultiplier = ClassData[this.player.classType].critMult + (perm.critDamageBonus || 0);
                const critBonusMultiplier = this.player.hasPerk('critfury') ? 1.5 : 1;
                dmg *= 1 + (baseCritMultiplier - 1) * critBonusMultiplier;
                if (extra.forceCrit) dmg *= 1.5;
            }

            const wasAlive = enemy.hp > 0;
            const warded = enemy.wardHp > 0;
            let wardBroke = false;
            if (warded) {
                const wardDrain = (element === 'shock' || behavior === 'wardbreaker' ? 2 : 1) *
                    (perm.wardShredMult || 1) * (sourceWeapon === 'sidearm' ? (perm.pistol?.armorShredMult || 1) : 1);
                const absorbed = Math.min(enemy.wardHp / wardDrain, dmg * 0.65);
                enemy.wardHp = Math.max(0, enemy.wardHp - absorbed * wardDrain);
                dmg -= absorbed;
                wardBroke = enemy.wardHp === 0;
                if (enemy.wardMesh) {
                    enemy.wardMesh.material.opacity = 0.1 + 0.18 * enemy.wardHp / enemy.wardMax;
                    if (wardBroke) enemy.wardBreakTimer = 0.2;
                }
            }
            const armored = enemy.armorHp > 0 && headshotUnits < hitUnits && kind !== 'blast';
            let armorBroke = false;
            if (armored) {
                const coveredDamage = dmg * (1 - headshotUnits / hitUnits);
                dmg -= Math.min(enemy.armorHp, coveredDamage) * 0.2;
                const shredMult = (trait === 'impact' ? 1.6 : 1) * (perm.armorShredMult || 1) *
                    (sourceWeapon === 'sidearm' ? (perm.pistol?.armorShredMult || 1) : 1);
                const armorWear = coveredDamage * shredMult;
                enemy.armorHp = Math.max(0, enemy.armorHp - armorWear);
                armorBroke = enemy.armorHp === 0;
                if (enemy.armorPlate) {
                    enemy.armorPlate.visible = !armorBroke;
                    if (armorBroke) enemy.armorPlate.raycast = () => {};
                    enemy.armorPlate.material.roughness = 0.34 + 0.5 * (1 - enemy.armorHp / enemy.armorMax);
                }
            }
            enemy._lastHitWeapon = sourceWeapon;
            enemy._lastHitKind = kind;
            enemy.hp -= dmg;
            window.GraveGainEnemyVoxels.fracture(enemy, this.scene, dmg, dir, kind, impact);
            const knockback = trait === 'impact' ? 290 : 160;
            enemy.kx = dir.x * knockback;
            enemy.ky = dir.z * knockback;
            enemy.hitReactTimer = enemy.hitReactDuration = isHeadshot || isCrit ? 0.2 : 0.15;
            if (enemy.state === 'idle') enemy.state = 'chase';
            enemy.hitReactSide = Math.sign(-Math.sin(enemy.angle) * dir.x + Math.cos(enemy.angle) * dir.z);
            enemy.hitReactStrength = Math.min(1, 0.32 + dmg / 110 + (isHeadshot ? 0.28 : 0) + (isCrit ? 0.2 : 0));
            enemy.hitReactHeadshot = isHeadshot;

            const hitX = impact?.x ?? enemy.x;
            const hitY = impact?.y ?? 16;
            const hitZ = impact?.z ?? enemy.y;
            const strongHit = isCrit || isHeadshot || enemy.hp <= 0;
            const point = new THREE.Vector3(hitX, hitY, hitZ);
            if (warded || armored || enemy.type === 'skeleton') {
                this.vfx.spawnMaterialImpact(point, normal || new THREE.Vector3(-dir.x, 0.25, -dir.z),
                    warded ? (element === 'shock' ? 'shock' : 'ward') : armored ? 'steel' : 'bone',
                    wardBroke || armorBroke ? 17 : strongHit ? 10 : 6);
            } else {
                this.vfx.spawnBlood(hitX, hitZ, enemy.bloodColor, strongHit ? 14 : 7, hitY, dir);
            }
            const elementFlash = { shock: 0x8f9fff, fire: 0xff6548, rot: 0xa7d85a }[element];
            if (elementFlash) this.vfx.spawnSparks(hitX, hitZ, elementFlash, strongHit ? 14 : 5, hitY);
            else if (strongHit) this.vfx.spawnSparks(hitX, hitZ, 0xffcc4c, 8, hitY);
            const impactFlash = elementFlash ?? (strongHit ? 0xfbbf24 : 0xef4444);
            this.emitGraphicsBurst(hitX, hitZ, `#${impactFlash.toString(16).padStart(6, '0')}`, strongHit ? 1.5 : 0.8);
            const hitSound = enemy.hp <= 0 ? 'hit_kill' : wardBroke ? 'ward_break' : warded ? 'ward_hit'
                : isCrit || isHeadshot ? 'crit' : armored ? 'hit_armor' : 'hit';
            this.audio.playSfx(hitSound, isHeadshot ? 1.2 : 1);

            const hitLabel = `${isHeadshot ? 'HEADSHOT! ' : ''}${isCrit ? 'CRIT! ' : ''}${Math.round(dmg)}`;
            this.combatText.spawnText(enemy.x, enemy.yElevation + 20, enemy.y, hitLabel, isCrit || isHeadshot ? 'crit' : 'damage', true);
            if (armorBroke) this.combatText.spawnText(enemy.x, hitY + 12, enemy.y, 'ARMOR BROKEN', 'crit');
            if (wardBroke) this.combatText.spawnText(enemy.x, hitY + 12, enemy.y, 'WARD SHATTERED', 'crit');

            // Perks triggers
            if (this.player.hasPerk('vampiric')) {
                const leech = Math.max(1, dmg * 0.15);
                this.player.hp = Math.min(this.player.maxHp, this.player.hp + leech);
            }
            if ((this.permanentBuild?.lifestealPct || 0) > 0) {
                const leech = Math.max(0.5, dmg * this.permanentBuild.lifestealPct);
                this.player.hp = Math.min(this.player.maxHp, this.player.hp + leech);
            }
            if ((isCrit || isHeadshot) && this.player.hasPermanentPerk('e_capstone_phantom')) {
                this.player.mana = Math.min(this.player.maxMana, this.player.mana + 12);
                if (sourceWeapon && Math.random() < 0.35) {
                    const active = this.weaponInventory[this.activeWeaponIndex];
                    if (active && active.id === sourceWeapon && active.ammo < active.magazine) {
                        active.ammo++;
                        this.updateWeaponHUD();
                    }
                }
            }
            if (isCrit && this.player.hasPermanentPerk('w_bleed')) {
                enemy.burnTimer = Math.max(enemy.burnTimer || 0, 2.5);
                enemy.burnFxTimer = 0;
            }
            if (kind === 'shot' && this.player.hasPermanentPerk('m_frost') && Math.random() < 0.12 * this.player.hasPermanentPerk('m_frost')) {
                enemy.chillTimer = Math.max(enemy.chillTimer || 0, 2.5);
            }
            if (kind === 'shot' && this.player.hasPermanentPerk('s_toxin') && Math.random() < 0.22 * this.player.hasPermanentPerk('s_toxin')) {
                enemy.poisonTimer = Math.max(enemy.poisonTimer || 0, 3);
                enemy.poisonFxTimer = 0;
            }

            if (this.player.hasPerk('lightning')) {
                this.triggerChainLightning(enemy, 18);
            }

            if (wasAlive && enemy.hp <= 0 && isHeadshot && sourceWeapon === 'sniper' && this.player.hasPerk('deadeye')) {
                const sniper = this.weaponInventory.find(weapon => weapon.id === 'sniper');
                if (sniper && sniper.ammo < sniper.magazine) {
                    sniper.ammo++;
                    this.combatText.spawnText(enemy.x, 27, enemy.y, '+1 SNIPER ROUND', 'crit');
                    this.updateWeaponHUD();
                }
            }

            if (trait === 'burn' || element === 'fire' || this.player.hasPerk('pyromancy')) {
                enemy.burnTimer = Math.max(enemy.burnTimer || 0, 3);
                enemy.burnFxTimer = 0;
            }
            if (trait === 'poison' || element === 'rot') {
                enemy.poisonTimer = Math.max(enemy.poisonTimer || 0, 3);
                enemy.poisonFxTimer = 0;
            }
            if (behavior === 'echo' && enemy.hp > 0) {
                this.pendingWeaponEchoes.push({
                    enemy,
                    remaining: 0.18,
                    damage: baseDmg * 0.3,
                    direction: new THREE.Vector3(dir.x, dir.y || 0, dir.z),
                    sourceWeapon,
                    trait,
                    charged,
                    element
                });
            }
            if (behavior === 'chain' && sourceWeapon && kind === 'shot') {
                this.pendingWeaponEchoes.push({
                    kind: 'chain', enemy, origin: { x: enemy.x, y: enemy.yElevation + 20, z: enemy.y },
                    remaining: 0.12, damage: baseDmg * 0.38, sourceWeapon
                });
            }
            if (charged || this.player.hasPerk('frostbite')) {
                enemy.chillTimer = Math.max(enemy.chillTimer || 0, charged ? 2 : 3);
                this.vfx.spawnSparks(enemy.x, enemy.y, 0x67e8f9, 7);
            }

            if (this.player.hasPerk('executioner') && !enemy.isBoss && (enemy.hp / enemy.maxHp < 0.25)) {
                enemy.hp = 0;
                this.combatText.spawnText(enemy.x, 25, enemy.y, 'EXECUTED!', 'crit');
            }

            this.showHitMarker(enemy.hp <= 0, isCrit, isHeadshot, armored);
        }

        triggerChainLightning(sourceEnemy, dmg) {
            let hits = 0;
            this.enemies.forEach(target => {
                if (target !== sourceEnemy && target.hp > 0 && hits < 2) {
                    const dist = Math.hypot(target.x - sourceEnemy.x, target.y - sourceEnemy.y);
                    if (dist < 200) {
                        target.hp -= dmg;
                        window.GraveGainEnemyVoxels.fracture(target, this.scene, dmg);
                        this.vfx.spawnSparks(target.x, target.y, 0x38bdf8, 15);
                        this.combatText.spawnText(target.x, 20, target.y, `⚡${dmg}`, 'block');
                        hits++;
                    }
                }
            });
            if (hits > 0) this.audio.playSfx('spell', 1.8);
        }

        breakProp(prop) {
            prop.broken = true;
            this.scene.remove(prop.group3d);
            this.vfx.spawnSparks(prop.x, prop.z, 0xb45309, 20);
            this.audio.playSfx('hit', 1.2);

            if (prop.type === 'chest') {
                this.audio.playSfx('loot');
                for (let i = 0; i < 4; i++) {
                    const ox = prop.x + (Math.random() * 20 - 10);
                    const oz = prop.z + (Math.random() * 20 - 10);
                    const item = new LootItem(ox, oz, 'gold', 35);
                    this.scene.add(item.group3d);
                    this.loot.push(item);
                }
                if (Math.random() < 0.5) {
                    const pot = new LootItem(prop.x, prop.z, 'potion', 1);
                    this.scene.add(pot.group3d);
                    this.loot.push(pot);
                }
                if (Math.random() < 0.7) {
                    const ammo = new LootItem(prop.x + 8, prop.z - 8, 'ammo', 45);
                    this.scene.add(ammo.group3d);
                    this.loot.push(ammo);
                }
                if (Math.random() < 0.45) this.spawnFoodLoot(prop.x + 10, prop.z - 10);
                if (Math.random() < 0.35) this.spawnGrenadeLoot(prop.x - 10, prop.z + 8);
            } else {
                if (Math.random() < 0.5) {
                    const item = new LootItem(prop.x, prop.z, 'gold', 15);
                    this.scene.add(item.group3d);
                    this.loot.push(item);
                }
                if (Math.random() < 0.14) {
                    const ammo = new LootItem(prop.x, prop.z, 'ammo', 30);
                    this.scene.add(ammo.group3d);
                    this.loot.push(ammo);
                }
                if (Math.random() < 0.12) this.spawnFoodLoot(prop.x, prop.z);
                if (Math.random() < 0.05) this.spawnGrenadeLoot(prop.x + 8, prop.z - 8);
            }
            // Campaign: cracked caches count toward collect_ore objectives
            // (chests hold power crystals; crates may hide raw ore).
            try {
                if (this.currentMission && this.currentMission.objectives) {
                    let oreHit = false;
                    this.currentMission.objectives.forEach(o => {
                        if (!o || o.id !== 'collect_ore') return;
                        if ((Number(o.current) || 0) >= (Number(o.count) || 0)) return;
                        if (prop.type === 'chest' || (prop.type === 'crate' && Math.random() < 0.5)) {
                            o.current = (Number(o.current) || 0) + 1;
                            oreHit = true;
                            try {
                                this.combatText.spawnText(this.player.x, 25, this.player.y,
                                    `Ore: ${o.current}/${o.count}`, 'xp');
                            } catch (_) { /* ignore */ }
                        }
                    });
                    if (oreHit) this.checkMissionComplete();
                }
            } catch (_) { /* never break prop loot */ }
        }

        // Kill feel: streak announcements with bonus XP plus a hitstop
        // freeze (bosses hit hardest). Called from every kill path.
        registerKill(e) {
            this.killStreakCount = (this.killStreakTimer > 0 ? this.killStreakCount : 0) + 1;
            this.killStreakTimer = 4;
            const streakTiers = { 2: ['DOUBLE KILL', 25], 3: ['TRIPLE KILL', 50], 4: ['RAMPAGE', 100] };
            const tier = streakTiers[this.killStreakCount] || (this.killStreakCount >= 5 ? ['ULTRA KILL', 200] : null);
            if (tier) {
                try { this.combatText.showBanner(`${tier[0]} · +${tier[1]} XP`); } catch (_) {}
                try { this.audio.playSfx('crit'); } catch (_) {}
                try { this.player.addXp(tier[1]); } catch (_) {}
            }
            const freeze = e && e.isBoss ? 0.22 : (e && e.hitReactHeadshot ? 0.09 : 0.05);
            this.hitstopTimer = Math.max(this.hitstopTimer || 0, freeze);
        }
        dealAoEDamage(x, y, radius, dmg, type) {
            let totalDealt = 0;
            this.enemies.forEach(e => {
                if (e.hp <= 0) return;
                const dist = Math.hypot(e.x - x, e.y - y);
                if (dist <= radius) {
                    e._lastHitKind = 'blast';
                    e.hp -= dmg;
                    totalDealt += dmg;
                    window.GraveGainEnemyVoxels.fracture(e, this.scene, dmg, null, 'blast', { x, y: 12, z: y });
                    e.kx = (e.x - x) * 1.5;
                    e.ky = (e.y - y) * 1.5;
                    this.combatText.spawnText(e.x, 20, e.y, `${Math.round(dmg)}`, 'crit');
                    this.vfx.spawnSparks(e.x, e.y, type === 'nature' ? 0x4cff7f : (type === 'shock' ? 0x38bdf8 : 0xff4c4c), 15);
                }
            });
            return totalDealt;
        }

        usePotion(fromTurnAction = false) {
            if (!this.player || this.player.isDead) return;
            if (this.controlMode === 'turnbased' && !fromTurnAction) {
                if (this.isTurnProcessing || this.player.potions <= 0 || this.player.hp >= this.player.maxHp) return;
                this.executeTurnAction('potion');
                return;
            }
            if (this.player.potions > 0 && this.player.hp < this.player.maxHp) {
                this.player.potions--;
                const healAmt = Math.round(this.player.maxHp * 0.5 * (this.permanentBuild?.potionHealMult || 1));
                this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmt);
                if (this.player.hasPermanentPerk('s_medmist')) {
                    const rank = this.player.hasPermanentPerk('s_medmist');
                    this.player.shieldBubble = Math.min(Math.max(this.player.maxShield, this.player.shieldBubble + 20 * rank), this.player.shieldBubble + 20 * rank);
                    this.player.medMistTimer = 5.0;
                }
                if (this.player.hasPermanentPerk('s_capstone_panacea')) {
                    const w = this.weaponInventory[this.activeWeaponIndex];
                    if (w && w.reserveAmmo > 0 && w.ammo < w.magazine) {
                        const add = Math.min(Math.ceil(w.magazine * 0.25), w.magazine - w.ammo, w.reserveAmmo);
                        w.ammo += add;
                        w.reserveAmmo -= add;
                        this.updateWeaponHUD();
                    }
                }
                this.audio.playSfx('potion');
                this.vfx.spawnSparks(this.player.x, this.player.y, 0x4ade80, 20);
                this.combatText.spawnText(this.player.x, 20, this.player.y, `+${healAmt} HP`, 'heal');
                this.updateHUD();
            }
        }

        applyPerkChoice(perk) {
            if (!perk || !this.player) return;
            this.player.perks.push(perk);
            if (perk.id === 'titan') {
                this.player.maxHp += 50;
                this.player.hp = this.player.maxHp;
            }
            if (perk.id === 'orb_havoc') this.enableOrbitingGlaive();
            try { this.updateHUD(); } catch (_) {}
        }
        // Renders one 3-card boon draft into a container. onPick fires after
        // a choice is applied. Exhausted pools resolve with no cards (the
        // caller treats it as auto-consumed so nothing softlocks).
        draftPerkRow(container, onPick, offers) {
            const pool = RoguelikePerks.filter(p => !this.player.hasPerk(p.id));
            if (pool.length === 0) { if (onPick) onPick(null); return; }
            const selected = offers || [...pool].sort(() => 0.5 - Math.random()).slice(0, 3);
            const row = document.createElement('div');
            row.className = 'perk-cards-grid descent-draft';
            row.innerHTML = selected.map(perk => `
                <div class="perk-card" data-perk="${perk.id}">
                    <span class="perk-rarity perk-rarity-${perk.rarity}">${perk.rarity}</span>
                    <span class="perk-icon">${perk.icon}</span>
                    <div class="perk-name">${perk.name}</div>
                    <div class="perk-desc">${perk.desc}</div>
                    <button class="btn-game btn-primary" style="font-size:0.8rem; padding:8px 16px; margin-top:auto;">Select Boon</button>
                </div>
            `).join('');
            container.appendChild(row);
            row.querySelectorAll('.perk-card').forEach(card => {
                card.addEventListener('click', () => {
                    const perkId = card.dataset.perk;
                    const chosen = RoguelikePerks.find(p => p.id === perkId);
                    if (chosen) {
                        this.applyPerkChoice(chosen);
                        this.combatText.showBanner(`BOON ACQUIRED: ${chosen.name}`);
                        this.audio.playSfx('levelup');
                    }
                    row.querySelectorAll('.perk-card').forEach(c => c.classList.add('picked'));
                    if (onPick) onPick(chosen || null);
                }, { once: true });
            });
        }
        fillDescentSheet() {
            const p = this.player;
            if (!p) return 0;
            const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
            const raceName = (window.GraveGainRaceData && window.GraveGainRaceData[p.race]?.name) || String(p.race || '—').toUpperCase();
            const className = (window.GraveGainClassData && window.GraveGainClassData[p.classType]?.name) || String(p.classType || '—').toUpperCase();
            set('dscRace', raceName);
            set('dscClass', className);
            set('dscLevel', `LV ${p.level}`);
            set('dscHp', `${Math.round(p.hp)} / ${p.maxHp}`);
            set('dscXp', `${p.xp} / ${p.xpNext}`);
            set('dscGold', `${this.gold || 0}`);
            set('dscFloor', `LAYER ${this.floorIndex}`);
            const w = this.weaponInventory && this.weaponInventory[this.activeWeaponIndex];
            set('dscWeapon', w ? `${w.name} · ${w.damage || '?'} DMG` : '—');
            set('dscKills', `${p.kills || 0}`);
            const perkNames = (p.perks || []).map(x => x.name || x.id).filter(Boolean);
            set('dscPerks', perkNames.length ? perkNames.join(' · ') : 'No boons yet');
            set('dscPending', `${p.pendingLevelUps || 0}`);
            return p.pendingLevelUps || 0;
        }
        // Descent upgrade screen: character sheet + one 3-card draft per
        // queued level-up. Unpicked drafts roll forward to the next descent;
        // the descend button always works.
        openDescentSheet(onDescend) {
            const screen = document.getElementById('descentScreen');
            const drafts = document.getElementById('descentDrafts');
            const goBtn = document.getElementById('btnDescendGo');
            const stayBtn = document.getElementById('btnDescendStay');
            if (!screen || !drafts) { if (onDescend) onDescend(); return; }
            this.isPaused = true;
            this.audio.playSfx('levelup');
            const pending = this.fillDescentSheet();
            drafts.innerHTML = '';
            let remaining = pending;
            const refreshGo = () => {
                if (goBtn) goBtn.textContent = remaining > 0 ? `DESCEND ▼ (${remaining} BOON${remaining === 1 ? '' : 'S'} UNCLAIMED)` : 'DESCEND ▼';
            };
            const renderNext = () => {
                if (remaining <= 0) { refreshGo(); return; }
                this.draftPerkRow(drafts, () => {
                    remaining--;
                    this.player.pendingLevelUps = Math.max(0, (this.player.pendingLevelUps || 1) - 1);
                    try { this.updateHUD(); } catch (_) {}
                    try { this.fillDescentSheet(); } catch (_) {}
                    refreshGo();
                });
                refreshGo();
            };
            // Render every queued draft upfront so all picks are visible.
            for (let i = 0; i < pending; i++) renderNext();
            if (goBtn) {
                goBtn.onclick = () => {
                    screen.classList.add('hidden');
                    this.isPaused = false;
                    requestPointerLockSafely(this.container);
                    if (onDescend) onDescend();
                };
            }
            if (stayBtn) {
                stayBtn.onclick = () => {
                    screen.classList.add('hidden');
                    this.isPaused = false;
                    requestPointerLockSafely(this.container);
                };
            }
            screen.classList.remove('hidden');
            exitPointerLockSafely();
        }

        setControlMode(mode) {
            if (mode === 'turnbased' && this.aiSpectator) this.toggleAiSpectator(false);
            this.controlMode = mode;
            if (mode === 'turnbased' && this.weaponSwapTimer > 0) {
                this.weaponSwapTimer = 0;
                this.updateWeaponHUD();
            }
            if (mode === 'turnbased' && this.weaponReloadTimer > 0) {
                const weapon = this.weaponInventory[this.activeWeaponIndex];
                if (weapon) {
                    const amount = Math.min(weapon.continuousReload ? 1 : weapon.magazine - weapon.ammo, weapon.magazine - weapon.ammo, weapon.reserveAmmo);
                    weapon.ammo += amount;
                    weapon.reserveAmmo -= amount;
                    if (weapon.secondaryMagazine) {
                        const secondaryAmount = Math.min(weapon.secondaryMagazine - weapon.secondaryAmmo, weapon.secondaryReserveAmmo);
                        weapon.secondaryAmmo += secondaryAmount;
                        weapon.secondaryReserveAmmo -= secondaryAmount;
                    }
                }
                this.weaponReloadTimer = 0;
                this.updateWeaponHUD();
            }

            // Update Mode Buttons in HUD
            document.querySelectorAll('.btn-mode').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.mode === mode);
            });

            // Update Mode Cards in Char Select
            document.querySelectorAll('.char-mode-card').forEach(card => {
                card.classList.toggle('selected', card.dataset.mode === mode);
            });

            // Update Mobile Mode Panel buttons
            document.querySelectorAll('.mmp-mode-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.mode === mode);
            });

            const speedGroup = document.getElementById('speedSelectorGroup');
            const turnGroup = document.getElementById('turnDisplayGroup');
            const chronoGroup = document.getElementById('chronoDisplayGroup');
            const mobileWait = document.getElementById('mobileWaitBtn');
            const controlsHint = document.getElementById('controlsHint');
            const mmpSpeeds = document.getElementById('mmpSpeeds');
            const mmhModeBadge = document.getElementById('mmhModeBadge');
            const mobileStatusBar = document.getElementById('mobileStatusBar');
            const mobileStatusText = document.getElementById('mobileStatusText');

            if (mode === 'realtime') {
                if (speedGroup) speedGroup.classList.remove('hidden');
                if (turnGroup) turnGroup.classList.add('hidden');
                if (chronoGroup) chronoGroup.classList.add('hidden');
                if (mobileWait) mobileWait.classList.add('hidden');
                if (mmpSpeeds) mmpSpeeds.style.display = 'flex';
                if (mmhModeBadge) mmhModeBadge.textContent = '⚡ RT';
                if (mobileStatusBar) mobileStatusBar.classList.add('hidden');
                if (controlsHint) controlsHint.textContent = 'Controls: WASD Move | Mouse Look (RMB drag if lock unavailable) | LMB Fire | RMB Aim | Z/X Lean | T M4 AUTO/SEMI | Y M4 40MM | V Class Attack | G Grenade | B Block | R Reload | 1–4 / Wheel Swap | H Drop Weapon | Shift Sprint | tap C to Slide / Ctrl Crouch | Space Jump | F Ability | Q Potion';
            } else if (mode === 'chrono') {
                if (speedGroup) speedGroup.classList.add('hidden');
                if (turnGroup) turnGroup.classList.add('hidden');
                if (chronoGroup) chronoGroup.classList.remove('hidden');
                if (mobileWait) mobileWait.classList.add('hidden');
                if (mmpSpeeds) mmpSpeeds.style.display = 'none';
                if (mmhModeBadge) mmhModeBadge.textContent = '⏳ CHR';
                if (mobileStatusBar) {
                    mobileStatusBar.classList.remove('hidden');
                    if (mobileStatusText) mobileStatusText.textContent = 'TIME FROZEN';
                }
                if (controlsHint) controlsHint.textContent = 'Chrono-Lock: WASD Move | Mouse Look (RMB drag if lock unavailable) | RMB Aim | Z/X Lean | LMB Fire | T M4 AUTO/SEMI | Y M4 40MM | R Reload | 1–4 / Wheel Swap | H Drop Weapon | Freeze still to dodge.';
            } else if (mode === 'turnbased') {
                if (speedGroup) speedGroup.classList.add('hidden');
                if (turnGroup) turnGroup.classList.remove('hidden');
                if (chronoGroup) chronoGroup.classList.add('hidden');
                if (mobileWait) mobileWait.classList.remove('hidden');
                if (mmpSpeeds) mmpSpeeds.style.display = 'none';
                if (mmhModeBadge) mmhModeBadge.textContent = '🎲 TB';
                if (mobileStatusBar) {
                    mobileStatusBar.classList.remove('hidden');
                    if (mobileStatusText) mobileStatusText.textContent = 'YOUR TURN';
                }
                if (controlsHint) controlsHint.textContent = 'Turn-Based: WASD Step | LMB Fire | N Weapon Bash | V Class Attack | G Grenade | R Reload (shotgun one shell per turn) | 1–4 / Wheel Swap | H Drop Weapon | B / Space Defend or Wait | F Ability | Q Potion';
                this.turnCount = 1;
                const turnCounter = document.getElementById('hudTurnCounter');
                if (turnCounter) turnCounter.textContent = `Turn ${this.turnCount}`;
                const turnPhase = document.getElementById('hudTurnPhase');
                if (turnPhase) {
                    turnPhase.textContent = 'YOUR TURN';
                    turnPhase.className = 'turn-phase-badge player-phase';
                }
            }
            this.updateWeaponHUD();
        }

        setGameSpeed(speed) {
            this.gameSpeed = parseFloat(speed) || 1.0;
            document.querySelectorAll('.btn-speed').forEach(btn => {
                btn.classList.toggle('active', parseFloat(btn.dataset.speed) === this.gameSpeed);
            });
        }

        executeTurnAction(action) {
            if (this.controlMode !== 'turnbased' || this.isTurnProcessing || !this.player || this.player.isDead) return;
            if (action === 'drop_weapon' && this.weaponInventory.length <= 1) {
                this.combatText.spawnText(this.player.x, 20, this.player.y, 'KEEP YOUR LAST WEAPON', 'block');
                return;
            }

            this.isTurnProcessing = true;
            const phaseBadge = document.getElementById('hudTurnPhase');
            if (phaseBadge) {
                phaseBadge.textContent = 'PLAYER ACTION';
                phaseBadge.className = 'turn-phase-badge player-phase';
            }

            // 1. Execute Player Action
            if (action === 'step_forward' || action === 'step_backward' || action === 'step_left' || action === 'step_right') {
                const stepDist = 48;
                let nx = 0, nz = 0;
                if (action === 'step_forward') nz = -1;
                else if (action === 'step_backward') nz = 1;
                else if (action === 'step_left') nx = -1;
                else if (action === 'step_right') nx = 1;

                const cosYaw = Math.cos(this.player.yaw);
                const sinYaw = Math.sin(this.player.yaw);
                const dx = (nx * cosYaw + nz * sinYaw) * stepDist;
                const dy = (-nx * sinYaw + nz * cosYaw) * stepDist;

                const turnObstacles = [...this.props, ...this.enemies.filter(enemy => enemy && enemy.hp > 0)];
                this.physics.moveEntityWithCollision(this.player, dx, dy, this.dungeon, turnObstacles, 26);
                const surfaces = this.physics.arenaSurfacesAt(this.dungeon, this.player.x, this.player.y);
                this.player.yElevation = surfaces.reduce((floor, s) => s.top <= this.player.yElevation ? Math.max(floor, s.top) : floor, 0);
                this.audio.playSfx('swing', 2.0);
            } else if (action === 'attack') {
                this.fireWeapon(true);
            } else if (action === 'grenade') {
                this.throwGrenade();
            } else if (action === 'melee') {
                this.triggerMeleeAttack(true);
            } else if (action === 'weapon_melee') {
                this.performWeaponMeleeAttack(true);
            } else if (action === 'reload') {
                const weapon = this.weaponInventory[this.activeWeaponIndex];
                if (weapon) {
                    const amount = Math.min(weapon.continuousReload ? 1 : weapon.magazine - weapon.ammo, weapon.magazine - weapon.ammo, weapon.reserveAmmo);
                    weapon.ammo += amount;
                    weapon.reserveAmmo -= amount;
                    const secondaryAmount = weapon.secondaryMagazine
                        ? Math.min(weapon.secondaryMagazine - weapon.secondaryAmmo, weapon.secondaryReserveAmmo)
                        : 0;
                    weapon.secondaryAmmo += secondaryAmount;
                    weapon.secondaryReserveAmmo -= secondaryAmount;
                    if (amount > 0 || secondaryAmount > 0) {
                        this.audio.playSfx('reload', 0.75);
                        const label = weapon.continuousReload ? 'SHELL LOADED' : 'RELOADED';
                        this.combatText.spawnText(this.player.x, 20, this.player.y,
                            `${label} · ${weapon.ammo}/${weapon.reserveAmmo}${secondaryAmount > 0 ? ` · GL +${secondaryAmount}` : ''}`, 'block');
                        this.updateWeaponHUD();
                    }
                }
            } else if (action === 'drop_weapon') {
                this.dropCurrentWeapon(true);
            } else if (action === 'ability') {
                this.player.triggerAbility();
            } else if (action === 'wait') {
                // Recover stamina & defensive posture
                this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 35);
                if (this.player.race === Race.HUMAN) {
                    this.player.shieldBubble = Math.min(25, this.player.shieldBubble + 8);
                }
                this.combatText.spawnText(this.player.x, 20, this.player.y, 'DEFENDING / WAITING', 'block');
                this.audio.playSfx('block', 0.9);
            } else if (action === 'potion') {
                this.usePotion(true);
            }

            // Check loot pickups
            const pickupRange = this.player.hasPerk('magnet') ? 110 : 55;
            this.loot.forEach(l => {
                if (Math.abs(this.player.yElevation - l.pickupHeight) > 14) return;
                const dist = Math.hypot(this.player.x - l.x, this.player.y - l.y);
                if (l.waitForPlayerClear) {
                    if (dist > this.player.radius + l.radius + 55) {
                        l.waitForPlayerClear = false;
                        l.waitForPlayerReturn = true;
                    }
                    return;
                }
                if (l.waitForPlayerReturn) {
                    if (dist > this.player.radius + l.radius + 55) return;
                    l.waitForPlayerReturn = false;
                }
                if (l.pickupDelay <= 0 && dist < this.player.radius + l.radius + (l.type === 'food' ? 0 : pickupRange) &&
                    this.hasBlastLineOfSight(this.player.x, this.player.y, l.x, l.y,
                        this.player.yElevation + 8, l.pickupHeight + 8)) {
                    this.collectLoot(l);
                }
            });
            this.loot = this.loot.filter(l => !l.picked);

            // Hazard checks on current tile
            const tx = Math.floor(this.player.x / 48);
            const ty = Math.floor(this.player.y / 48);
            if (this.dungeon && this.dungeon.grid && this.dungeon.grid[tx]) {
                const cell = this.dungeon.grid[tx][ty];
                if (cell === 3 && this.player.race !== Race.DWARF) {
                    this.player.takeDamage(12, 'poison');
                } else if (cell === 4) {
                    this.player.takeDamage(16, 'fire');
                }
            }

            if (this.tryDescend()) {
                this.isTurnProcessing = false;
                return;
            }

            // 2. Enemy Phase
            if (phaseBadge) {
                phaseBadge.textContent = 'ENEMY TURN';
                phaseBadge.className = 'turn-phase-badge enemy-phase';
            }
            const mobileStatusText2 = document.getElementById('mobileStatusText');
            if (mobileStatusText2) mobileStatusText2.textContent = 'ENEMY TURN ⚔️';

            setTimeout(() => {
                if (!this.player || this.player.isDead) {
                    this.isTurnProcessing = false;
                    return;
                }
                this.player.advanceTurn(0.35);
                this.companion?.update(0.35, this);
                this.updateArenaEncounter(0.35);

                // Advance projectiles: one turn equals 0.35s of realtime
                // flight, stepped through the same update() the realtime
                // loop uses so gravity, wall collision, and lifetime expiry
                // behave identically in both modes.
                this.projectiles.forEach(p => {
                    p.update(0.35, this.dungeon);
                    this.resolveProjectileHit(p);
                });
                this.projectiles.filter(p => p.dead).forEach(p => { this.scene.remove(p.mesh); p.dispose(); });
                this.projectiles = this.projectiles.filter(p => !p.dead);
                if (typeof this.updateLevelInteractables === 'function') {
                    this.updateLevelInteractables(0.35);
                }

                // Enemies take turn
                this.enemies.forEach(e => {
                    if (e.hp <= 0) return;
                    // Reuse realtime AI in 0.35s turns so status effects,
                    // attack telegraphs, and boss-specific moves stay active
                    // in every combat mode.
                    e.update(0.35, this.player, this.physics, this.dungeon, this);
                });
                this.updatePendingWeaponEchoes(0.35);

                this.updateOrbitingGlaive(0.35);

                // Clean dead enemies & drop loot
                this.enemies.forEach(e => {
                    if (e.hp <= 0) {
                        const greedMult = this.permanentBuild?.greedMult || (this.armoryRanks.greed ? (1.0 + this.armoryRanks.greed * 0.20) : 1.0);
                        const difficulty = DifficultyData[this.difficulty] || DifficultyData.normal;
                        const perkDropMult = this.player.hasPerk('magnet') ? 1.4 : 1.0;
                        const goldGain = Math.round((e.isBoss ? 150 : 15) * greedMult * difficulty.lootMultiplier * perkDropMult);
                        const xpGain = Math.round((e.isBoss ? 120 : 25) * difficulty.xpMultiplier * this.getMissionScaleMult() * perkDropMult);

                        this.gold += goldGain;
                        this.kills++;
                        this.registerKill(e);
                        this.onEnemyKilled(e);
                        this.player.addXp(xpGain);
                        this.vfx.spawnBlood(e.x, e.y, e.bloodColor);
                        if (e.isBoss && this.vfx.spawnDeathBurst) this.vfx.spawnDeathBurst(e.x, e.y, e.name, 30);

                        this.spawnEnemyLoot(e, goldGain);

                        // Check Story Mission objectives
                        if (this.currentMission) {
                            this.checkStoryObjectives(e);
                        }

                        if (e.isBoss) {
                            this.activeBoss = null;
                            this.audio.playSfx('levelup');
                            this.combatText.showBanner('🏆 BOSS DEFEATED! 🏆');
                            const bossBar = document.getElementById('bossBarContainer');
                            if (bossBar) bossBar.classList.add('hidden');
                        }
                        e.destroy();
                    }
                });
                this.enemies = this.enemies.filter(e => e.hp > 0);

                // End of turn
                this.turnCount++;
                const turnCounter = document.getElementById('hudTurnCounter');
                if (turnCounter) turnCounter.textContent = `Turn ${this.turnCount}`;
                if (phaseBadge) {
                    phaseBadge.textContent = 'YOUR TURN';
                    phaseBadge.className = 'turn-phase-badge player-phase';
                }
                const mobileStatusTextEnd = document.getElementById('mobileStatusText');
                if (mobileStatusTextEnd) mobileStatusTextEnd.textContent = `YOUR TURN (T${this.turnCount})`;
                this.isTurnProcessing = false;
                this.updateHUD();
                this.drawMinimap();
                this.updateStarterCacheHUD();
            }, 130);
        }

        update(dt) {
            if (!this.player || this.cacheDialog.open) return;
            const shakeIntensity = (Number(document.getElementById('settingsShakeIntensity')?.value) || 0) / 100;

            // 1. Determine effectiveDt based on controlMode
            let effectiveDt = dt;
            if (this.controlMode === 'realtime') {
                effectiveDt = dt * this.gameSpeed;
            } else if (this.controlMode === 'chrono') {
                // Chrono-Lock (SUPERHOT style): Time moves ONLY when you move, look, or attack
                const movementKeysDown = !!(this.input.keys['KeyW'] || this.input.keys['KeyS'] ||
                    this.input.keys['KeyA'] || this.input.keys['KeyD'] ||
                    this.input.keys['ArrowUp'] || this.input.keys['ArrowDown'] ||
                    this.input.keys['ArrowLeft'] || this.input.keys['ArrowRight'] ||
                    this.input.keys['Space']);
                const isMoving = this.player.isSliding || this.player.dodgeRequested || this.player.dodgeTimer > 0 ||
                    !this.player.grounded || movementKeysDown;
                const isJoyMoving = this.input.joystick.active && Math.hypot(this.input.joystick.x, this.input.joystick.y) > 0.08;
                const isLooking = (this.input.lastLookDelta || 0) > 0.8;
                const activeWeaponForTime = this.weaponInventory[this.activeWeaponIndex];
                const launcherCooldownActive = (activeWeaponForTime?.secondaryNextFireAt || 0) > this.weaponAnimTime * 1000;
                const isAttacking = this.swingTime > 0 || this.weaponCooldown > 0 || this.weaponMeleeCooldown > 0 || this.projectiles.length > 0 ||
                    launcherCooldownActive || this.input.mouse.click || this.input.mouse.fireDown || this.input.mouse.aiming || this.input.mouse.isBlocking ||
                    this.weaponReloadTimer > 0 || this.weaponSwapTimer > 0;
                const isAbilOrPot = !!(this.input.keys['KeyF'] || this.input.keys['KeyQ']);

                const pilotActive = this.aiSpectator && !this.player.isDead &&
                    (this._aiDungeon !== this.dungeon || this._aiRoute?.length > 0 || this._aiTarget?.hp > 0);
                const hasActivity = isMoving || isJoyMoving || isLooking || isAttacking || isAbilOrPot || pilotActive;
                const targetScale = hasActivity ? 1.0 : 0.035;
                this.chronoScale = THREE.MathUtils.lerp(this.chronoScale, targetScale, 0.22);
                effectiveDt = dt * this.chronoScale;

                if (this.input.lastLookDelta) {
                    this.input.lastLookDelta *= 0.65;
                }

                const badge = document.getElementById('chronoStatusBadge');
                const mobileSt = document.getElementById('mobileStatusText');
                if (badge) {
                    if (this.chronoScale > 0.25) {
                        badge.textContent = `TIME FLOWING (${Math.round(this.chronoScale * 100)}%)`;
                        badge.className = 'chrono-badge flowing';
                        if (mobileSt) mobileSt.textContent = `⏩ ${Math.round(this.chronoScale * 100)}%`;
                    } else {
                        badge.textContent = 'TIME FROZEN';
                        badge.className = 'chrono-badge frozen';
                        if (mobileSt) mobileSt.textContent = '❄️ FROZEN';
                    }
                }
            } else if (this.controlMode === 'turnbased') {
                // Turn-based mode: continuous physics paused, discrete actions drive turns
                effectiveDt = 0;

                if (!this.isTurnProcessing) {
                    if (this.input.keys['KeyW'] || this.input.keys['ArrowUp']) {
                        this.input.keys['KeyW'] = false;
                        this.input.keys['ArrowUp'] = false;
                        this.executeTurnAction('step_forward');
                    } else if (this.input.keys['KeyS'] || this.input.keys['ArrowDown']) {
                        this.input.keys['KeyS'] = false;
                        this.input.keys['ArrowDown'] = false;
                        this.executeTurnAction('step_backward');
                    } else if (this.input.keys['KeyA'] || this.input.keys['ArrowLeft']) {
                        this.input.keys['KeyA'] = false;
                        this.input.keys['ArrowLeft'] = false;
                        this.executeTurnAction('step_left');
                    } else if (this.input.keys['KeyD'] || this.input.keys['ArrowRight']) {
                        this.input.keys['KeyD'] = false;
                        this.input.keys['ArrowRight'] = false;
                        this.executeTurnAction('step_right');
                    } else if (this.input.keys['Space']) {
                        this.input.keys['Space'] = false;
                        this.executeTurnAction('wait');
                    } else if (this.input.mouse.click) {
                        this.input.mouse.click = false;
                        this.executeTurnAction('attack');
                    } else if (this.input.keys['KeyF']) {
                        this.input.keys['KeyF'] = false;
                        this.executeTurnAction('ability');
                    } else if (this.input.joystick.active && Math.hypot(this.input.joystick.x, this.input.joystick.y) > 0.6) {
                        if (!this.joyTurnDebounce) {
                            this.joyTurnDebounce = true;
                            const jx = this.input.joystick.x;
                            const jy = this.input.joystick.y;
                            if (Math.abs(jy) > Math.abs(jx)) {
                                this.executeTurnAction(jy < 0 ? 'step_forward' : 'step_backward');
                            } else {
                                this.executeTurnAction(jx < 0 ? 'step_left' : 'step_right');
                            }
                            setTimeout(() => { this.joyTurnDebounce = false; }, 260);
                        }
                    }
                }
            }

            // Game feel: hitstop freezes the world for a beat on kills
            // (realtime only — turnbased/chrono own their pacing), the kill
            // streak window decays on raw time, and low HP throbs the
            // damage vignette like a heartbeat.
            if (this.hitstopTimer > 0 && this.controlMode === 'realtime' && !this.isPaused && !this.player.isDead) {
                this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
                effectiveDt *= 0.06;
            }
            if (this.killStreakTimer > 0) {
                this.killStreakTimer = Math.max(0, this.killStreakTimer - dt);
                if (this.killStreakTimer === 0) this.killStreakCount = 0;
            }
            if (this.player && !this.player.isDead && this.controlMode !== 'turnbased') {
                const hpFrac = this.player.hp / Math.max(1, this.player.maxHp);
                if (hpFrac < 0.3) {
                    this.heartbeatT -= dt;
                    if (this.heartbeatT <= 0) {
                        this.heartbeatT = 0.55 + hpFrac;
                        try { this.showDamageFeedback(0.35); } catch (_) {}
                    }
                    if (!this.lowHpToastShown) {
                        this.lowHpToastShown = true;
                        try { this.combatText.showBanner('CRITICAL · FIND COVER', 2200); } catch (_) {}
                    }
                } else {
                    this.heartbeatT = 0;
                    if (hpFrac > 0.5) this.lowHpToastShown = false;
                }
            }
            this.weaponCooldown = Math.max(0, this.weaponCooldown - effectiveDt);
            this.weaponMeleeCooldown = Math.max(0, this.weaponMeleeCooldown - effectiveDt);
            if (this.weaponSwapTimer > 0) {
                const previousSwapTimer = this.weaponSwapTimer;
                this.weaponSwapTimer = Math.max(0, this.weaponSwapTimer - effectiveDt);
                if (previousSwapTimer > 0 && this.weaponSwapTimer === 0) this.updateWeaponHUD();
            }
            if (this.weaponReloadTimer > 0) {
                this.weaponReloadTimer = Math.max(0, this.weaponReloadTimer - effectiveDt);
                if (this.weaponReloadTimer === 0) {
                    const weapon = this.weaponInventory[this.activeWeaponIndex];
                    if (weapon) {
                        const amount = weapon.ammo < weapon.magazine && weapon.reserveAmmo > 0
                            ? Math.min(weapon.continuousReload ? 1 : weapon.magazine - weapon.ammo, weapon.magazine - weapon.ammo, weapon.reserveAmmo)
                            : 0;
                        weapon.ammo += amount;
                        weapon.reserveAmmo -= amount;
                        if (weapon.secondaryMagazine) {
                            const secondaryAmount = Math.min(weapon.secondaryMagazine - weapon.secondaryAmmo, weapon.secondaryReserveAmmo);
                            weapon.secondaryAmmo += secondaryAmount;
                            weapon.secondaryReserveAmmo -= secondaryAmount;
                        }
                        if (weapon.continuousReload && weapon.ammo < weapon.magazine && weapon.reserveAmmo > 0) {
                            this.weaponReloadTimer = this.getEffectiveReloadDuration(weapon);
                        }
                        this.audio.playSfx('reload', weapon.continuousReload ? 0.55 : 0.75);
                    }
                    this.updateWeaponHUD();
                }
            }
            this.ads = !!this.input.mouse.aiming && !this.player.sprinting;

            // 2. Realtime/Chrono updates
            if (this.controlMode !== 'turnbased') {
                this.player.isBlocking = this.input.mouse.isBlocking || !!this.input.keys['KeyB'];

                // Handle primary attack
                const activeWeapon = this.weaponInventory[this.activeWeaponIndex];
                if (this.input.mouse.click || (activeWeapon?.automatic && this.input.mouse.fireDown)) {
                    if (this.fireWeapon()) this.input.mouse.click = false;
                }

                // Handle ability
                if (this.input.keys['KeyF']) {
                    this.player.triggerAbility();
                    this.input.keys['KeyF'] = false;
                }

                if (this.aiSpectator && this.input) {
                    for (const key of ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space']) {
                        this.input.keys[key] = false;
                    }
                    if (this.input.joystick) this.input.joystick.active = false;
                    if (this.input.mouse) { this.input.mouse.click = false; this.input.mouse.fireDown = false; this.input.mouse.aiming = false; }
                }
                this.player.update(effectiveDt, this.input, this.physics, this.dungeon);
                this.updateAiSpectator(effectiveDt, dt);
                if (this.player.sprinting && this.player.sprintBlend >= 0.98 && this.player.grounded) {
                    this.runCombatStats.sprintSeconds += effectiveDt;
                }
                this.companion?.update(effectiveDt, this);
                this.updateArenaEncounter(effectiveDt);
                this.updateHordeDirector(effectiveDt);

                // Update enemies
                this.enemies.forEach(e => e.update(effectiveDt, this.player, this.physics, this.dungeon, this));
                this.updatePendingWeaponEchoes(effectiveDt);
                this.updateOrbitingGlaive(effectiveDt);

                // Clean dead enemies & drop loot
                this.enemies.forEach(e => {
                    if (e.hp <= 0) {
                        const greedMult = this.permanentBuild?.greedMult || (this.armoryRanks.greed ? (1.0 + this.armoryRanks.greed * 0.20) : 1.0);
                        const difficulty = DifficultyData[this.difficulty] || DifficultyData.normal;
                        const perkDropMult = this.player.hasPerk('magnet') ? 1.4 : 1.0;
                        const goldGain = Math.round((e.isBoss ? 150 : 15) * greedMult * difficulty.lootMultiplier * perkDropMult);
                        const xpGain = Math.round((e.isBoss ? 120 : 25) * difficulty.xpMultiplier * this.getMissionScaleMult() * perkDropMult);

                        this.gold += goldGain;
                        this.kills++;
                        this.registerKill(e);
                        this.onEnemyKilled(e);
                        this.player.addXp(xpGain);
                        this.vfx.spawnBlood(e.x, e.y, e.bloodColor);
                        if (e.isBoss && this.vfx.spawnDeathBurst) this.vfx.spawnDeathBurst(e.x, e.y, e.name, 30);

                        this.spawnEnemyLoot(e, goldGain);

                        // Check Story Mission objectives (all modes, not just turn-based)
                        if (this.currentMission) {
                            this.checkStoryObjectives(e);
                        }

                        if (e.isBoss) {
                            this.activeBoss = null;
                            this.audio.playSfx('levelup');
                            this.combatText.showBanner('🏆 BOSS DEFEATED! 🏆');
                            const bossBar = document.getElementById('bossBarContainer');
                            if (bossBar) bossBar.classList.add('hidden');
                        }

                        e.destroy();
                    }
                });
                this.enemies = this.enemies.filter(e => e.hp > 0);

                // Update Boss health bar
                if (this.activeBoss) {
                    const percent = Math.max(0, (this.activeBoss.hp / this.activeBoss.maxHp) * 100);
                    document.getElementById('bossHpBar').style.width = `${percent}%`;
                    document.getElementById('bossHpText').textContent = `${Math.round(this.activeBoss.hp)} / ${Math.round(this.activeBoss.maxHp)}`;
                }

                // Update Projectiles
                this.projectiles.forEach(p => {
                    p.update(effectiveDt, this.dungeon);
                    this.resolveProjectileHit(p);
                });
                this.projectiles.filter(p => p.dead).forEach(p => { this.scene.remove(p.mesh); p.dispose(); });
                this.projectiles = this.projectiles.filter(p => !p.dead);
                if (typeof this.updateLevelInteractables === 'function') {
                    this.updateLevelInteractables(effectiveDt);
                }

                // Update Loot Pickups
                const pickupBaseRange = parseFloat(document.getElementById('settingsPickupRange').value) * 24 || 120;
                const pickupRange = pickupBaseRange * (this.player.hasPerk('magnet') ? 2 : 1) * (this.permanentBuild?.pickupRangeMult || 1) + this.foodEffect('pickupMagnet', 0) * 24;
                this.loot.forEach(l => {
                    const dist = Math.hypot(this.player.x - l.x, this.player.y - l.y);
                    const releaseRange = this.player.radius + l.radius + 55;
                    if (l.waitForPlayerClear) {
                        if (dist > releaseRange) {
                            l.waitForPlayerClear = false;
                            l.waitForPlayerReturn = true;
                        }
                        return;
                    }
                    if (l.waitForPlayerReturn) {
                        if (dist > releaseRange) return;
                        l.waitForPlayerReturn = false;
                    }
                    l.update(effectiveDt, this.player, l.type === 'food' ? 0 : pickupRange);
                    const updatedDist = Math.hypot(this.player.x - l.x, this.player.y - l.y);
                    if (l.pickupDelay <= 0 && Math.abs(this.player.yElevation - l.pickupHeight) <= 14 &&
                        updatedDist < this.player.radius + l.radius && this.hasBlastLineOfSight(
                            this.player.x, this.player.y, l.x, l.y, this.player.yElevation + 8, l.pickupHeight + 8)) {
                        this.collectLoot(l);
                    }
                });
                this.loot = this.loot.filter(l => !l.picked);

                this.tryDescend();
            }

            // Update weapon viewmodel animation
            if (this.weaponGroup) {
                const animDt = effectiveDt > 0 ? effectiveDt : dt * 1.5;
                this.weaponAnimTime += animDt;
                this.weaponSpreadBloom = Math.max(0, this.weaponSpreadBloom - animDt * 0.012);
                this.weaponRecoil = THREE.MathUtils.lerp(this.weaponRecoil, 0, Math.min(1, animDt * 14));
                this.weaponFlashTimer = Math.max(0, this.weaponFlashTimer - animDt);
                if (this.weaponGroup.muzzleFlash) {
                    const flashStrength = this.weaponFlashDuration > 0 ? this.weaponFlashTimer / this.weaponFlashDuration : 0;
                    this.weaponGroup.muzzleFlash.visible = flashStrength > 0;
                    this.weaponGroup.muzzleFlash.material.opacity = flashStrength * 0.95;
                    if (this.weaponGroup.muzzleLight) this.weaponGroup.muzzleLight.intensity = flashStrength * 2.2;
                }
                // Pooled muzzle light: fast exponential decay, then park at 0.
                try {
                    if (this._muzzlePool && this._muzzlePoolTimer > 0) {
                        this._muzzlePoolTimer = Math.max(0, this._muzzlePoolTimer - animDt);
                        const k = this._muzzlePoolDuration > 0 ? this._muzzlePoolTimer / this._muzzlePoolDuration : 0;
                        this._muzzlePool.intensity = 3.2 * k * k;
                        if (this._muzzlePoolTimer <= 0) this._muzzlePool.intensity = 0;
                    }
                } catch (_) {}
                const swapProgress = 1 - this.weaponSwapTimer / this.weaponSwapDuration;
                const swapDip = this.weaponSwapTimer > 0 ? Math.sin(swapProgress * Math.PI) : 0;
                this.weaponAimBlend = THREE.MathUtils.lerp(this.weaponAimBlend, this.ads ? 1 : 0, Math.min(1, animDt * 12));
                const weaponId = this.weaponGroup.weaponId;
                const aimX = weaponId === 'scattergun' ? -2.75 : (weaponId ? -2.25 : 0);
                const aimY = weaponId === 'sidearm' ? 2.2 : (weaponId ? 1.35 : 0);
                const activeWeapon = this.weaponInventory[this.activeWeaponIndex];
                const boltDuration = activeWeapon?.boltCycle || 0.28;
                const previousBoltTimer = this.weaponBoltTimer;
                this.weaponBoltTimer = Math.max(0, this.weaponBoltTimer - animDt);
                if (this.weaponBoltSoundPending && previousBoltTimer > boltDuration * 0.55 && this.weaponBoltTimer <= boltDuration * 0.55) {
                    this.audio.playSfx('bolt_cycle', 0.95);
                    this.weaponBoltSoundPending = false;
                }
                const reloadDuration = this.getEffectiveReloadDuration(activeWeapon);
                const reloadProgress = this.weaponReloadTimer > 0 && reloadDuration
                    ? THREE.MathUtils.clamp(1 - this.weaponReloadTimer / reloadDuration, 0, 1)
                    : 0;
                const reloadDip = Math.sin(reloadProgress * Math.PI);
                const firearm = !!weaponId;
                let baseX = -swapDip * 1.25 + aimX * this.weaponAimBlend;
                let baseY = -swapDip * 8 + aimY * this.weaponAimBlend - reloadDip * 4;
                const hand = this.weaponGroup.mainHand;
                const pose = hand?.userData.idlePose;
                const supportHand = this.weaponGroup.supportHand;
                const supportPose = supportHand?.userData.idlePose;
                const moving = Math.hypot(this.player.vx, this.player.vy) > 8;
                const sprinting = moving && this.player.sprinting;
                const bobRate = sprinting ? 0.015 : (moving ? 0.011 : 0.003);
                this.adsBlend = THREE.MathUtils.lerp(this.adsBlend || 0, this.ads ? 1 : 0, Math.min(1, animDt * 14));
                const adsSlide = this.adsBlend;
                const aimStability = 1 - adsSlide * 0.8;
                baseX = THREE.MathUtils.lerp(baseX, 0.0, adsSlide);
                baseY = THREE.MathUtils.lerp(baseY, -1.6, adsSlide);
                const bobAmount = (sprinting ? 0.28 : (moving ? 0.16 : 0.07)) * aimStability;
                this.weaponBobPhase = ((this.weaponBobPhase || 0) + animDt * bobRate * 1000) % (Math.PI * 4);
                const sway = moving ? Math.cos(this.weaponBobPhase * 0.5) * (sprinting ? 0.14 : 0.08) * aimStability : 0;
                const idleBob = Math.sin(this.weaponBobPhase) * bobAmount;
                const bashDuration = 0.26;
                this.weaponBashTimer = Math.max(0, this.weaponBashTimer - animDt);
                const bashProgress = this.weaponBashTimer > 0
                    ? THREE.MathUtils.clamp(1 - this.weaponBashTimer / bashDuration, 0, 1)
                    : 0;
                const bashArc = Math.sin(bashProgress * Math.PI);
                if (this.weaponGroup.pistolSlide) {
                    const slideKick = this.weaponReloadTimer > 0 ? 1.8 : Math.min(2.1, (this.weaponRecoil || 0) * 1.15);
                    this.weaponGroup.pistolSlide.position.z = -7.2 + slideKick;
                }
                if (this.weaponBashTimer > 0 && firearm) {
                    this.weaponGroup.position.set(baseX + sway + bashArc * 1.6, baseY + idleBob - bashArc * 1.4, this.weaponRecoil - bashArc * 2.4);
                    this.weaponGroup.rotation.set(0, -bashArc * 0.28, reloadDip * 0.08 + bashArc * 0.16);
                } else if (this.swingTime > 0) {
                    this.swingTime = Math.max(0, this.swingTime - animDt);
                    const progress = (this.swingDuration - this.swingTime) / this.swingDuration;
                    const arc = Math.sin(progress * Math.PI);

                    if (firearm) {
                        this.weaponGroup.position.set(baseX + sway, baseY + idleBob + arc * 1.8, this.weaponRecoil);
                        this.weaponGroup.rotation.set(0, -arc * 0.22, reloadDip * 0.08 - arc * 0.18);
                    } else {
                        this.weaponGroup.position.set(baseX, baseY, 0);
                        this.weaponGroup.rotation.z = reloadDip * 0.08;
                    }
                    if (!firearm && hand && pose) {
                        hand.position.x = pose.position.x - arc * 4.5;
                        hand.position.y = pose.position.y + arc * 1.8;
                        hand.rotation.z = pose.rotation.z - arc * 1.5;
                    }
                } else {
                    if (firearm) {
                        // Move every firearm part together so the barrel, flash, and support hand stay aligned.
                        this.weaponGroup.position.set(baseX + sway, baseY + idleBob, this.weaponRecoil);
                        this.weaponGroup.rotation.set(0, 0, reloadDip * 0.08);
                        if (hand && pose) {
                            hand.position.copy(pose.position);
                            hand.rotation.copy(pose.rotation);
                        }
                        if (supportHand && supportPose) {
                            supportHand.position.copy(supportPose.position);
                            supportHand.rotation.copy(supportPose.rotation);
                        }
                    } else {
                        this.weaponGroup.position.set(baseX, baseY, 0);
                        this.weaponGroup.rotation.z = reloadDip * 0.08;
                    }
                    if (!firearm && hand && pose) {
                        hand.position.x = pose.position.x + sway;
                        hand.position.y = pose.position.y + idleBob;
                        hand.rotation.copy(pose.rotation);
                    }
                }
                if (this.weaponGroup.offHand) {
                    const hand = this.weaponGroup.offHand;
                    const blocking = this.player.isBlocking;
                    const blend = 1 - Math.exp(-16 * animDt);
                    hand.position.x += ((blocking ? -1 : -3.2) - hand.position.x) * blend;
                    hand.position.y += ((blocking ? -1.8 : -3.2) - hand.position.y) * blend;
                    hand.position.z += ((blocking ? -4.5 : -6) - hand.position.z) * blend;
                    hand.rotation.y += ((blocking ? 0 : Math.PI / 6) - hand.rotation.y) * blend;
                }
                if (this.weaponGroup.boltHandle?.userData.idlePosition) {
                    const boltProgress = 1 - this.weaponBoltTimer / boltDuration;
                    const boltCycle = Math.sin(THREE.MathUtils.clamp(boltProgress, 0, 1) * Math.PI);
                    const home = this.weaponGroup.boltHandle.userData.idlePosition;
                    this.weaponGroup.boltHandle.position.copy(home);
                    this.weaponGroup.boltHandle.position.x += boltCycle * 0.75;
                    this.weaponGroup.boltHandle.position.z -= boltCycle * 0.35;
                }
            }

            // Multi-octave torch flicker: two sines + deterministic noise, with
            // sprite scale pulse and per-torch hue baked at creation. Ember
            // spawn is tied to flicker peaks. Sprites pulse even in unlit
            // rooms; lights/cones follow the preset budget.
            let dynamicLights = true;
            try { dynamicLights = document.getElementById('settingsDynamicLights').checked; } catch (_) {}
            const gfxName = (this.gfxPreset && this.gfxPreset.name) || 'balanced';
            try {
                this._torchTime = (this._torchTime || 0) + dt;
                const tt = this._torchTime;
                let peakTorch = null;
                let peakValue = 0.55; // embers only on real peaks
                this.torches.forEach(t => {
                    const seed = t.seed || 0;
                    const f = Math.sin(tt * 7.3 + seed * 2.1) * 0.55
                        + Math.sin(tt * 13.7 + seed * 4.3) * 0.30
                        + Math.sin(tt * 23.0 + seed * 9.1) * Math.sin(tt * 5.1 + seed * 1.3) * 0.25;
                    t._flick = f;
                    if (t.light && t.light.visible !== false) {
                        t.light.intensity = dynamicLights
                            ? Math.max(0.4, t.baseIntensity + f * 0.55)
                            : t.baseIntensity;
                    }
                    if (t.sprite) {
                        if (!t.baseSpriteScale) t.baseSpriteScale = t.sprite.scale.x || 16;
                        const sp = 1 + f * 0.10;
                        t.sprite.scale.set(t.baseSpriteScale * sp, t.baseSpriteScale * sp * 1.08, 1);
                    }
                    if (t.cone && t.cone.visible !== false) {
                        const cs = 1 + f * 0.06;
                        t.cone.scale.set(cs, 1, cs);
                    }
                    if (f > peakValue && t.sprite) { peakValue = f; peakTorch = t; }
                });
                if (gfxName !== 'potato' && peakTorch && this.vfx && typeof this.vfx.spawnTorchEmber === 'function') {
                    this.vfx.spawnTorchEmber(peakTorch.sprite.position.x, peakTorch.sprite.position.y, peakTorch.sprite.position.z, peakValue > 0.85 ? 2 : 1);
                }
            } catch (_) { /* flicker is garnish */ }
            // Kill flash: brief ambient pulse, decayed with raw dt so it
            // reads even in chrono freeze / pause-adjacent frames.
            try {
                if (this._killFlash > 0 && this.ambientLight) {
                    this._killFlash = Math.max(0, this._killFlash - dt * 2.4);
                    this.ambientLight.intensity = this._ambientBaseIntensity + this._killFlash * 0.9;
                    if (this._killFlash <= 0) this.ambientLight.intensity = this._ambientBaseIntensity;
                }
            } catch (_) {}
            // Emissive pulse on rune/basin/plant/ember/crystal materials.
            try {
                if (gfxName !== 'potato' && Array.isArray(this._pulseMats) && this._pulseMats.length) {
                    const tt = this._torchTime || 0;
                    for (const p of this._pulseMats) {
                        if (p && p.m) p.m.emissiveIntensity = p.base + Math.sin(tt * p.speed + p.phase) * p.amp;
                    }
                }
            } catch (_) { /* pulse is garnish */ }
            // Accent-light sway + light-pool shimmer: slow breathing so
            // per-area fills feel alive. Mesh pools shimmer even when the
            // settings toggle freezes real light flicker.
            try {
                if (gfxName !== 'potato' && gfxName !== 'low') {
                    const tt = this._torchTime || 0;
                    if (Array.isArray(this._accentLights)) {
                        for (let ai = 0; ai < this._accentLights.length; ai++) {
                            const a = this._accentLights[ai];
                            if (a && a.visible !== false) a.intensity = 1.1 + Math.sin(tt * 0.9 + ai * 2.2) * 0.22;
                        }
                    }
                    // Pool materials are shared per theme glow color, so
                    // shimmer each unique material once (not per decal).
                    if (this._lightPoolMats) {
                        let mi = 0;
                        for (const key in this._lightPoolMats) {
                            const pm = this._lightPoolMats[key];
                            if (pm) pm.opacity = 0.10 + Math.sin(tt * 1.7 + mi * 1.3) * 0.02;
                            mi++;
                        }
                    }
                }
            } catch (_) { /* sway is garnish */ }

            // Camera orientation & follow
            const cameraAnimDt = this.controlMode === 'turnbased' ? dt : effectiveDt;
            this.updateCamera(dt, cameraAnimDt, shakeIntensity);
            this.updateAimTargetHUD(dt);

            this.vfx.update(effectiveDt > 0 ? effectiveDt : dt * 0.1);
            if (window.LevelDecor?.tick) {
                const locked = this.activeBoss?.hp > 0;
                if (this.exitPortal) this.exitPortal.visible = !locked;
                if (this.lockedExitMarker) this.lockedExitMarker.visible = locked;
                try { window.LevelDecor.tick(effectiveDt > 0 ? effectiveDt : dt * 0.1, locked, this.animatedRoomProps); } catch (_) {}
            }
            this.updateWeaponTracers(dt);
            this.updateStarterCacheHUD();
            const now = performance.now();
            if (!document.body.classList.contains('touch-enabled') || now >= this.nextMobileHudAt) {
                this.nextMobileHudAt = now + 100;
                this.updateHUD();
                this.updateWeaponHUD();
                this.drawMinimap();
            }
        }

        updateCamera(dt, cameraAnimDt, shakeIntensity) {
            this.cameraController.update(cameraAnimDt);
            this.camera3d.rotation.order = 'YXZ';
            this.camera3d.rotation.y = this.player.yaw + this.cameraController.punchX;
            this.camera3d.rotation.x = this.player.pitch + this.cameraController.punchY;
            this.camera3d.rotation.z = -this.player.lean * 0.12;

            let shakeOffset = new THREE.Vector3(0, 0, 0);
            if (shakeIntensity > 0 && this.cameraController.shake > 0) {
                const s = this.cameraController.shake * 0.15 * shakeIntensity;
                shakeOffset.set((Math.random() * 2 - 1) * s, (Math.random() * 2 - 1) * s, (Math.random() * 2 - 1) * s);
            }

            const sprinting = this.player.sprinting && Math.hypot(this.player.vx, this.player.vy) > 8;
            const aimedWeapon = this.weaponInventory[this.activeWeaponIndex];
            const sprintFovStrength = (Number(document.getElementById('settingsSprintFov')?.value) || 0) / 100;
            const baseFov = this.player.isWallRunning ? 80 : this.player.jetting ? 74 : this.player.isSliding ? 78 : (this.player.crouching ? 62 : 68);
            const sprintFov = !this.player.crouching && !this.player.isSliding
                ? 8 * (this.player.sprintBlend || 0) * sprintFovStrength : 0;
            const targetFov = this.ads ? (aimedWeapon?.adsFov || 58) : baseFov + sprintFov;
            this.camera3d.fov = THREE.MathUtils.lerp(this.camera3d.fov, targetFov, Math.min(1, dt * 12));
            this.camera3d.updateProjectionMatrix();
            const targetEyeHeight = this.player.isSliding ? 9 : (this.player.crouching ? 13 : 20);
            this.cameraEyeHeight = THREE.MathUtils.lerp(this.cameraEyeHeight, targetEyeHeight, Math.min(1, dt * 14));
            const leanOffset = this.player.lean * 9;
            const horizontalSpeed = Math.hypot(this.player.vx, this.player.vy);
            const bobbing = this.player.grounded && !this.player.isSliding && horizontalSpeed > 2;
            const sprintFeedback = !this.player.crouching
                ? THREE.MathUtils.clamp(this.player.sprintBlend || 0, 0, 1) : 0;
            const bobScale = this.ads ? 0.28 : (this.player.crouching ? 0.38 : 0.75 + 0.45 * sprintFeedback);
            if (bobbing) this.cameraBobTime += dt * (9.5 + 4.5 * sprintFeedback);
            const targetBobX = bobbing ? Math.cos(this.cameraBobTime) * 0.45 * bobScale : 0;
            const targetBobY = bobbing ? Math.sin(this.cameraBobTime * 2) * 0.55 * bobScale : 0;
            const bobBlend = Math.min(1, dt * 10);
            this.cameraBobX += (targetBobX - this.cameraBobX) * bobBlend;
            this.cameraBobY += (targetBobY - this.cameraBobY) * bobBlend;
            this.camera3d.position.set(
                this.player.x + Math.cos(this.player.yaw) * (leanOffset + this.cameraBobX),
                this.player.yElevation + this.cameraEyeHeight + this.cameraBobY,
                this.player.y - Math.sin(this.player.yaw) * (leanOffset + this.cameraBobX)
            ).add(shakeOffset);
            this.camera3d.updateMatrixWorld(true);

            // Synchronize player lantern and flashlight
            this.playerLantern.position.copy(this.camera3d.position);
            this.flashlight.position.copy(this.camera3d.position);
            // Will-o'-wisp drift: spooky lights wandering the dark near you.
            if (this.wisps && this.wisps.length && this.player && !this.player.isDead) {
                this._wispTime = (this._wispTime || 0) + dt;
                const wispOn = (this.gfxPreset.lightCount || 0) >= 8;
                for (let wi = 0; wi < this.wisps.length; wi++) {
                    const w = this.wisps[wi];
                    const vis = wispOn && !this.isPaused;
                    try { w.light.visible = vis; w.sprite.visible = vis; } catch (_) {}
                    if (!vis) continue;
                    const s = w.seed, t = this._wispTime;
                    const px = this.player.x + Math.cos(t * 0.5 + s) * 70 + Math.cos(t * 1.7 + s * 2.0) * 14;
                    const pz = this.player.y + Math.sin(t * 0.42 + s * 1.3) * 70 + Math.sin(t * 1.3 + s) * 14;
                    const py = this.player.yElevation + 26 + Math.sin(t * 0.9 + s * 3.0) * 10;
                    w.light.position.set(px, py, pz);
                    const flick = 0.75 + 0.25 * Math.sin(t * 7 + s * 5.0) * Math.sin(t * 3.1 + s);
                    w.light.intensity = w.base * flick;
                    w.sprite.position.set(px, py, pz);
                    const sc = 5 + flick * 2;
                    try { w.sprite.scale.set(sc, sc, 1); } catch (_) {}
                }
            }

            const forward = new THREE.Vector3();
            this.camera3d.getWorldDirection(forward);
            this.flashlightTarget.position.copy(this.camera3d.position).add(forward.multiplyScalar(100));
        }

        relativeElevation(elevation = 0) {
            const difference = elevation - this.player.yElevation;
            return Math.abs(difference) < 24 ? 0 : Math.sign(difference);
        }

        drawMinimap() {
            if (!this.minimapCtx || !this.dungeon || !this.player) return;
            const ctx = this.minimapCtx;
            const w = this.minimapCanvas.width;
            const h = this.minimapCanvas.height;

            ctx.clearRect(0, 0, w, h);

            // Centered on player
            const scale = 0.45;
            const cx = w / 2;
            const cy = h / 2;

            ctx.save();
            ctx.translate(cx, cy);
            const mapX = x => (x - this.player.x) * scale;
            const mapY = z => (z - this.player.y) * scale;
            const minTile = (position, span) => Math.max(0, Math.floor((position - span / (2 * scale)) / 48));
            const maxTile = (position, span) => Math.min(this.dungeon.gridSize - 1, Math.floor((position + span / (2 * scale)) / 48));
            const mark = (x, z, elevation, color, radius) => {
                const px = mapX(x);
                const py = mapY(z);
                if (Math.abs(px) > cx + radius || Math.abs(py) > cy + radius) return;
                const height = this.relativeElevation(elevation);
                ctx.fillStyle = color;
                ctx.beginPath();
                if (height) {
                    ctx.moveTo(px, py - radius * height);
                    ctx.lineTo(px + radius, py + radius * height);
                    ctx.lineTo(px - radius, py + radius * height);
                    ctx.closePath();
                } else {
                    ctx.arc(px, py, radius, 0, Math.PI * 2);
                }
                ctx.fill();
            };

            // Draw rooms & corridors
            const endX = maxTile(this.player.x, w);
            const endZ = maxTile(this.player.y, h);
            for (let x = minTile(this.player.x, w); x <= endX; x++) {
                for (let y = minTile(this.player.y, h); y <= endZ; y++) {
                    const tile = this.dungeon.grid[x][y];
                    if (tile === 1) continue;
                    const level = this.dungeon.heights?.[y * this.dungeon.gridSize + x] || 0;
                    ctx.fillStyle = window.LevelDecor.mapTileColor(tile, level);
                    ctx.fillRect(mapX(x * 48), mapY(y * 48), 48 * scale + 0.5, 48 * scale + 0.5);
                }
            }

            const arena = this.dungeon.arena;
            for (const surface of arena?.surfaces || []) {
                ctx.fillStyle = surface.level === 2 ? '#b88b535c' : '#5397a65c';
                ctx.fillRect(mapX(surface.minX), mapY(surface.minZ),
                    (surface.maxX - surface.minX) * scale, (surface.maxZ - surface.minZ) * scale);
            }
            if (arena?.launchPad) {
                const pad = arena.launchPad;
                mark(pad.x, pad.z, 0, '#7df5dd', 4);
                mark(pad.landingX, pad.landingZ, pad.landingHeight, '#7df5dd', 3);
            }
            const safespace = this.dungeon.rooms.find(r => r.type === 'safespace' || r.type === 'boss');
            if (this.aiSpectator && this._aiDungeon === this.dungeon && this._aiRoute?.length) {
                ctx.beginPath();
                ctx.moveTo(0, 0);
                for (const tile of this._aiRoute) ctx.lineTo(mapX(tile.x * 48 + 24), mapY(tile.y * 48 + 24));
                ctx.strokeStyle = '#7df5ddaa';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
            if (safespace) {
                const exitHeight = (safespace.level || 0) * (this.dungeon.stepH || 24);
                mark(safespace.cx * 48 + 24, safespace.cy * 48 + 24, exitHeight,
                    this.activeBoss?.hp > 0 ? '#f97373' : '#38bdf8', 5);
            }
            for (const loot of this.loot) {
                if (loot.picked) continue;
                if (loot.type === 'weapon') mark(loot.x, loot.y, loot.pickupHeight, '#f7c46c', 4);
                else if (loot.verticalRouteSupply) mark(loot.x, loot.y, loot.pickupHeight, '#7df5dd', 3);
            }
            const cache = this.starterCache?.marker;
            if (cache) mark(cache.x, cache.y, 0, '#f7c46c', 4);
            for (const enemy of this.enemies) {
                if (enemy.hp > 0) mark(enemy.x, enemy.y, enemy.yElevation, '#ef4444', enemy.isBoss ? 6 : 3);
            }

            // Draw player arrow in center
            ctx.restore();
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(-this.player.yaw + Math.PI / 2);

            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.moveTo(0, -7);
            ctx.lineTo(5, 5);
            ctx.lineTo(0, 2);
            ctx.lineTo(-5, 5);
            ctx.closePath();
            ctx.fill();

            ctx.restore();
            ctx.fillStyle = '#d0deec';
            ctx.font = 'bold 9px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('▲ Above · ▼ Below', w / 2, 16);
            ctx.textAlign = 'left';
        }

        updateHUD() {
            const spectatorButton = document.getElementById('btnAiSpectator');
            if (spectatorButton) {
                spectatorButton.hidden = !this.player || this.player.isDead || this.controlMode === 'turnbased' ||
                    document.getElementById('gameMain')?.classList.contains('hidden');
                if (this.aiSpectator) {
                    const validRoute = this._aiDungeon === this.dungeon;
                    const target = validRoute && this._aiTarget?.hp > 0 ? this._aiTarget : null;
                    const goal = target?.name || (validRoute && this._aiRoute?.length ? 'Descent portal' : null);
                    const label = goal ? `🤖 AI → ${goal} · Take Over [L]` : '🤖 AI ON · Take Over [L]';
                    if (spectatorButton.textContent !== label) spectatorButton.textContent = label;
                }
            }
            this.updateUpgradeButton();
            if (!this.player) return;
            this.updateWeaponComparison();
            const dodge = document.getElementById('hudDodge');
            dodge.hidden = this.controlMode === 'turnbased';
            const cooldown = this.player.dodgeCooldown;
            const ready = cooldown <= 0 && this.player.grounded && !this.player.crouching && !this.player.isBlocking;
            dodge.disabled = !ready;
            const dodgeLabel = ready ? 'Dodge · M' : cooldown > 0 ? `Dodge · ${(Math.ceil(cooldown * 10) / 10).toFixed(1)}s` : 'Dodge unavailable';
            if (dodge.textContent !== dodgeLabel) dodge.textContent = dodgeLabel;
            const bot = this.companion;
            const petButton = document.getElementById('petCompanion');
            petButton.classList.toggle('hidden', !bot);
            if (bot) {
                const mood = bot.mood > bot.time ? ' · HAPPY ♥' : '';
                const status = `${bot.name} · ${Math.ceil(bot.hp)}/${bot.maxHp} · ${bot.revives} revive${mood} · E Pet`;
                if (petButton.textContent !== status) petButton.textContent = status;
                petButton.classList.toggle('happy', bot.mood > bot.time);
                petButton.setAttribute('aria-label', `${bot.name}, ${Math.ceil(bot.hp)} of ${bot.maxHp} health, ${bot.revives} revive${bot.mood > bot.time ? ', happy' : ''}. Press E to pet.`);
            }

            document.getElementById('hudHpBar').style.width = `${Math.max(0, (this.player.hp / this.player.maxHp) * 100)}%`;
            const shieldSuffix = this.player.race !== Race.HUMAN && this.player.maxShield > 0
                ? ` · 🛡️${Math.round(this.player.shieldBubble)}/${this.player.maxShield}`
                : '';
            document.getElementById('hudHpText').textContent = `${Math.round(this.player.hp)}/${this.player.maxHp}${shieldSuffix}`;

            document.getElementById('hudStaminaBar').style.width = `${(this.player.stamina / this.player.maxStamina) * 100}%`;
            document.getElementById('hudStaminaText').textContent = `${Math.round(this.player.stamina)}/${this.player.maxStamina}`;

            document.getElementById('hudXpBar').style.width = `${Math.min(100, (this.player.xp / this.player.xpNext) * 100)}%`;
            document.getElementById('hudXpText').textContent = `${this.player.xp}/${this.player.xpNext}`;
            const pendingBoons = this.player.pendingLevelUps || 0;
            document.getElementById('hudLevelBadge').textContent = `LV ${this.player.level}${pendingBoons > 0 ? ` +${pendingBoons}⬆` : ''}`;

            document.getElementById('hudPotionCount').textContent = this.player.potions;
            const mobPot = document.getElementById('mobilePotionCount');
            if (mobPot) mobPot.textContent = this.player.potions;

            const resBar = document.getElementById('hudResourceBar');
            const resLabel = document.getElementById('hudResourceLabel');
            const resText = document.getElementById('hudResourceText');

            if (this.player.race === Race.ELF) {
                resLabel.textContent = '🔮 Mana';
                resBar.style.width = `${(this.player.mana / this.player.maxMana) * 100}%`;
                resText.textContent = `${Math.round(this.player.mana)}/${this.player.maxMana}`;
            } else if (this.player.race === Race.ORC) {
                resLabel.textContent = '🔥 Rage';
                resBar.style.width = `${this.player.rage}%`;
                resText.textContent = `${Math.round(this.player.rage)}/100`;
            } else if (this.player.race === Race.HUMAN) {
                const maxSh = Math.max(1, this.player.maxShield || 25);
                resLabel.textContent = '🛡️ Shield';
                resBar.style.width = `${Math.min(100, (this.player.shieldBubble / maxSh) * 100)}%`;
                resText.textContent = `${Math.round(this.player.shieldBubble)}/${maxSh}`;
            } else {
                resLabel.textContent = '💎 Stone';
                resBar.style.width = this.player.stoneForm ? '100%' : '0%';
                resText.textContent = this.player.stoneForm ? 'IMMUNE' : 'READY';
            }

            document.getElementById('hudGoldText').textContent = this.gold;
            document.getElementById('hudUusdText').textContent = this.uusd;
            document.getElementById('hudFloorText').textContent = `Layer ${this.floorIndex}`;

            // === Mobile Mini-HUD Updates ===
            const hpPct = Math.max(0, (this.player.hp / this.player.maxHp) * 100);
            const staPct = (this.player.stamina / this.player.maxStamina) * 100;
            const mmhHp = document.getElementById('mmhHpBar');
            const mmhSta = document.getElementById('mmhStaBar');
            const mmhHpTxt = document.getElementById('mmhHpText');
            const mmhStaTxt = document.getElementById('mmhStaText');
            const mmhGold = document.getElementById('mmhGold');
            const mmhFloor = document.getElementById('mmhFloor');

            if (mmhHp) mmhHp.style.width = `${hpPct}%`;
            if (mmhSta) mmhSta.style.width = `${staPct}%`;
            if (mmhHpTxt) mmhHpTxt.textContent = Math.round(this.player.hp);
            if (mmhStaTxt) mmhStaTxt.textContent = Math.round(this.player.stamina);
            if (mmhGold) mmhGold.textContent = this.gold;
            if (mmhFloor) mmhFloor.textContent = `L${this.floorIndex}`;
        }

        render() {
            this.renderer.render(this.scene, this.camera3d);
        }

        emitGraphicsBurst(worldX, worldZ, color = '#ffcc4c', strength = 1) {
            if (!this.graphics.enabled) return;
            const flashIntensity = (Number(document.getElementById('settingsHitFlash')?.value) || 0) / 100;
            if (flashIntensity <= 0) return;
            const point = this.graphicsPoint.set(worldX, 16, worldZ).project(this.camera3d);
            if (point.z < -1 || point.z > 1) return;
            this.graphics.burst(
                (point.x * 0.5 + 0.5) * this.graphics.width,
                (-point.y * 0.5 + 0.5) * this.graphics.height,
                color,
                strength * flashIntensity
            );
        }

        togglePause() {
            if (this.isPaused) {
                document.getElementById('pauseScreen').classList.add('hidden');
                this.container.classList.remove('paused');
                this.isPaused = false;
                // Only request pointer lock on desktop (not touch devices)
                if (!document.body.classList.contains('touch-enabled')) {
                    requestPointerLockSafely(this.container);
                }
            } else {
                this.isPaused = true;
                this.container.classList.add('paused');
                document.getElementById('pauseScreen').classList.remove('hidden');
                exitPointerLockSafely();
            }
        }

        gameOver(victory = false) {
            document.getElementById('btnAiSpectator')?.setAttribute('hidden', '');
            // Campaign death tracking feeds the 1-3 star rating. Endless
            // (no currentMission) is untouched.
            try {
                if (!victory && this.currentMission && !this.currentMission.completed) {
                    this._missionDeaths = (Number(this._missionDeaths) || 0) + 1;
                }
            } catch (_) { /* ignore */ }
            this.isPaused = true;
            if (this.aiSpectator) this.toggleAiSpectator(false);
            document.getElementById('gameMain').classList.add('hidden');
            document.getElementById('gameOverScreen').classList.remove('hidden');

            document.getElementById('gameOverTitle').textContent = victory ? 'RUN COMPLETED' : 'RUN TERMINATED';
            document.getElementById('gameOverSub').textContent = victory ? 'Extraction beacon established' : 'Vitals flatlined';

            const greedMult = this.permanentBuild?.greedMult || 1;
            const uusdEarned = Math.round(((this.floorIndex * 20) + (this.kills * 3) + (victory ? 100 : 0)) * greedMult);
            this.uusd += uusdEarned;
            document.getElementById('goRaceClass').textContent = `${this.player.race.toUpperCase()} ${this.player.classType.toUpperCase()}`;
            document.getElementById('goFloor').textContent = `Layer ${this.floorIndex}`;
            document.getElementById('goKills').textContent = this.kills;
            document.getElementById('goGold').textContent = this.gold;
            const goUusd = document.getElementById('goUusd');
            if (goUusd) goUusd.textContent = `+${uusdEarned} $UUSD (Total: ${this.uusd})`;
            document.getElementById('goXp').textContent = this.player.xp;
            document.getElementById('goSprintTime').textContent = `${this.runCombatStats.sprintSeconds.toFixed(1)}s`;
            document.getElementById('goElevatedKills').textContent = this.runCombatStats.elevatedKills;
            const weaponReport = document.getElementById('goWeaponReport');
            weaponReport.replaceChildren(...Array.from(this.runCombatStats.weapons.values(), stats => {
                const row = document.createElement('li');
                const accuracy = stats.shots > 0 ? `${Math.round(stats.hits / stats.shots * 100)}%` : '—';
                row.textContent = `${stats.name} · ${stats.kills || 0} kills · ${Math.round(stats.healthDamage || 0)} health damage · ${stats.hits}/${stats.shots} hits (${accuracy}) · ${stats.weakPoints} weak-point shots`;
                return row;
            }));
            weaponReport.hidden = this.runCombatStats.weapons.size === 0;

            this.audio.speak(victory ? 'Run Completed. Returning to Starship.' : 'Game Over. Run Terminated.');
            this.audio.stopAmbientMusic();
            this.clearDungeon();
            this.saveSave();
        }

        // =========================================================================
        // 16. UI SETUP & LUCKYSTARSHIP HUB INTEGRATION
        // =========================================================================
        setupUI() {
            // Main menu buttons
            const btnStoryMode = document.getElementById('btnStoryMode');
            if (btnStoryMode) {
                btnStoryMode.addEventListener('click', () => {
                    document.getElementById('mainMenuScreen').classList.add('hidden');
                    document.getElementById('storyMissionScreen').classList.remove('hidden');
                    this.renderStoryMissionsList();
                });
            }

            const btnStoryBack = document.getElementById('btnStoryBack');
            if (btnStoryBack) {
                btnStoryBack.addEventListener('click', () => {
                    document.getElementById('storyMissionScreen').classList.add('hidden');
                    document.getElementById('mainMenuScreen').classList.remove('hidden');
                });
            }

            const btnStartStoryMission = document.getElementById('btnStartStoryMission');
            if (btnStartStoryMission) {
                btnStartStoryMission.addEventListener('click', () => {
                    if (!this.selectedStoryMissionId) return;
                    document.getElementById('storyMissionScreen').classList.add('hidden');
                    document.getElementById('charSelectScreen').classList.remove('hidden');
                    this.renderCharSelect();
                });
            }

            document.getElementById('btnPlay').addEventListener('click', () => {
                this.selectedStoryMissionId = null; // Standard Endless Run
                document.getElementById('mainMenuScreen').classList.add('hidden');
                document.getElementById('charSelectScreen').classList.remove('hidden');
                this.renderCharSelect();
            });

            document.getElementById('btnEnterHub').addEventListener('click', () => {
                this.openHub('quarters', 'mainMenuScreen');
            });
            const btnCharHub = document.getElementById('btnCharSelectHub');
            if (btnCharHub) {
                btnCharHub.addEventListener('click', () => {
                    this.openHub('skills', 'charSelectScreen');
                });
            }
            const btnGoHub = document.getElementById('btnGoToHub');
            if (btnGoHub) {
                btnGoHub.addEventListener('click', () => {
                    this.openHub('skills', 'gameOverScreen');
                });
            }

            document.getElementById('btnOpenSettings').addEventListener('click', () => {
                document.getElementById('settingsScreen').classList.remove('hidden');
            });

            document.getElementById('btnSaveSettings').addEventListener('click', () => {
                this.audio.masterVolume = document.getElementById('settingsMasterVol').value / 100;
                if (typeof this.audio.setVolumes === 'function') {
                    const musicEl = document.getElementById('settingsMusicVol');
                    const sfxEl = document.getElementById('settingsSfxVol');
                    const mix = {};
                    if (musicEl) mix.music = Number(musicEl.value) / 100;
                    if (sfxEl) mix.sfx = Number(sfxEl.value) / 100;
                    this.audio.setVolumes(mix);
                }
                const requestedDifficulty = document.getElementById('settingsDifficulty').value;
                this.difficulty = DifficultyData[requestedDifficulty] ? requestedDifficulty : 'normal';
                this.input.lookSensitivity = (parseFloat(document.getElementById('settingsMouseSens').value) || 3.5) * 0.00065;
                this.input.invertY = document.getElementById('settingsInvertY').checked;
                try {
                    localStorage.setItem('gravegain3dB:accessibility', JSON.stringify({
                        shake: document.getElementById('settingsShakeIntensity').value,
                        hitFlash: document.getElementById('settingsHitFlash').value,
                        sprintFov: document.getElementById('settingsSprintFov').value,
                        damageNumbers: document.getElementById('settingsDamageNumbers').checked
                    }));
                } catch (_) { /* settings remain usable if storage is unavailable */ }

                const touchMode = document.getElementById('settingsTouchMode').value;
                if (touchMode === 'always') {
                    document.body.classList.add('touch-enabled');
                } else if (touchMode === 'never') {
                    document.body.classList.remove('touch-enabled');
                } else {
                    const shouldUseTouchUi = ('ontouchstart' in window) ||
                        navigator.maxTouchPoints > 0 ||
                        window.innerWidth <= 900 ||
                        (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
                    if (shouldUseTouchUi) {
                        document.body.classList.add('touch-enabled');
                    } else {
                        document.body.classList.remove('touch-enabled');
                    }
                }

                document.getElementById('settingsScreen').classList.add('hidden');
                this.saveSave();
            });

            try {
                const accessibility = JSON.parse(localStorage.getItem('gravegain3dB:accessibility') || '{}');
                const shake = document.getElementById('settingsShakeIntensity');
                const hitFlash = document.getElementById('settingsHitFlash');
                const sprintFov = document.getElementById('settingsSprintFov');
                const damageNumbers = document.getElementById('settingsDamageNumbers');
                if (shake && accessibility.shake !== undefined) shake.value = accessibility.shake;
                if (hitFlash && accessibility.hitFlash !== undefined) hitFlash.value = accessibility.hitFlash;
                if (sprintFov && accessibility.sprintFov !== undefined) sprintFov.value = accessibility.sprintFov;
                if (damageNumbers && accessibility.damageNumbers !== undefined) damageNumbers.checked = accessibility.damageNumbers;
            } catch (_) { /* keep accessible defaults if storage is unavailable */ }

            document.getElementById('petCompanion').addEventListener('click', () => this.handleGameplayKey('KeyE'));
            document.getElementById('hudDodge').addEventListener('click', () => this.handleGameplayKey('KeyM'));
            document.getElementById('hudFavoriteWeapon').addEventListener('click', () => this.handleGameplayKey('KeyJ'));
            document.getElementById('btnRerollWeapon').addEventListener('click', () => this.rerollFavoriteBarrel());
            const weaponContractSelect = document.getElementById('weaponContract');
            for (const contract of weaponContractOptions()) {
                weaponContractSelect.add(new Option(contract.label, contract.id));
            }
            try {
                const saved = localStorage.getItem('gravegain3dB:weaponContract');
                if (weaponContractOptions().some(contract => contract.id === saved)) weaponContractSelect.value = saved;
            } catch (_) {}
            weaponContractSelect.addEventListener('change', () => {
                try { localStorage.setItem('gravegain3dB:weaponContract', weaponContractSelect.value); } catch (_) {}
            });
            document.getElementById('weaponComparison').addEventListener('click', () => this.handleGameplayKey('KeyU'));
            Array.from(this.cacheDialog.querySelectorAll('button:not(#starterCacheLeave)')).forEach((button, index) => {
                button.addEventListener('click', () => this.claimStarterWeapon(index));
            });
            const leaveCache = () => {
                this.cacheDismissed = true;
                this.cacheDialog.close();
            };
            document.getElementById('starterCacheLeave').addEventListener('click', leaveCache);
            this.cacheDialog.addEventListener('cancel', event => {
                event.preventDefault();
                leaveCache();
            });
            this.cacheDialog.addEventListener('click', event => event.stopPropagation());
            for (const id of ['companionChassis', 'companionSkin']) {
                const select = document.getElementById(id);
                const saveKey = `gravegain3dB:${id}`;
                try {
                    const saved = localStorage.getItem(saveKey);
                    if (Array.from(select.options).some(option => option.value === saved)) select.value = saved;
                } catch (_) {}
                select.addEventListener('change', () => {
                    try { localStorage.setItem(saveKey, select.value); } catch (_) {}
                    this.updateCompanionDesignerPreview();
                });
            }
            this.updateCompanionDesignerPreview();
            document.getElementById('btnCharSelectBack').addEventListener('click', () => {
                document.getElementById('charSelectScreen').classList.add('hidden');
                document.getElementById('mainMenuScreen').classList.remove('hidden');
            });

            const deployButton = document.getElementById('btnCharSelectStart');
            const loading = document.getElementById('deploymentLoading');
            loading.addEventListener('cancel', event => event.preventDefault());
            deployButton.addEventListener('click', async () => {
                if (loading.open) return;
                const selRace = document.querySelector('.char-card.selected')?.dataset.race || 'human';
                const selClass = document.querySelector('.class-btn.selected')?.dataset.class || 'warrior';
                const selWeapon = document.querySelector('.starting-weapon-card.selected')?.dataset.weapon || null;
                const selMode = document.querySelector('.char-mode-card.selected')?.dataset.mode || this.controlMode || 'realtime';
                const armory = document.getElementById('charSelectScreen');
                const gameMain = document.getElementById('gameMain');
                const errorMessage = document.getElementById('deploymentError');
                errorMessage.hidden = true;
                loading.showModal();
                try {
                    // Give the browser a paint before synchronous scene setup and GPU uploads.
                    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                    this.setControlMode(selMode);
                    armory.classList.add('hidden');
                    gameMain.classList.remove('hidden');
                    this.initRun(selRace, selClass, selWeapon);
                } catch (error) {
                    this.isPaused = true;
                    gameMain.classList.add('hidden');
                    armory.classList.remove('hidden');
                    errorMessage.textContent = 'Deployment failed. Try deploying again.';
                    errorMessage.hidden = false;
                    console.error('Dungeon deployment failed', error);
                } finally {
                    loading.close();
                }
            });

            // Control Mode Buttons
            document.querySelectorAll('.btn-mode').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const mode = e.currentTarget.dataset.mode;
                    this.setControlMode(mode);
                });
            });

            // Variable Speed Buttons
            document.querySelectorAll('.btn-speed').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const speed = e.currentTarget.dataset.speed;
                    this.setGameSpeed(speed);
                });
            });

            // Turn-Based Wait Button
            const waitBtn = document.getElementById('btnWaitTurn');
            if (waitBtn) {
                waitBtn.addEventListener('click', () => {
                    this.executeTurnAction('wait');
                });
            }

            // Character Select Mode Cards
            document.querySelectorAll('.char-mode-card').forEach(card => {
                card.addEventListener('click', (e) => {
                    const mode = e.currentTarget.dataset.mode;
                    this.setControlMode(mode);
                });
            });

            // === MOBILE PANEL UI WIRING ===
            const mobileModePanel = document.getElementById('mobileModePanel');
            const mmhSettingsBtn = document.getElementById('mmhSettingsBtn');
            const mmpCloseBtn = document.getElementById('mmpCloseBtn');
            const mobilePauseBtn = document.getElementById('mobilePauseBtn');

            if (mmhSettingsBtn && mobileModePanel) {
                mmhSettingsBtn.addEventListener('click', () => {
                    mobileModePanel.classList.toggle('hidden');
                });
                mmhSettingsBtn.addEventListener('touchstart', (e) => {
                    e.preventDefault();
                    mobileModePanel.classList.toggle('hidden');
                });
            }

            if (mmpCloseBtn && mobileModePanel) {
                mmpCloseBtn.addEventListener('click', () => {
                    mobileModePanel.classList.add('hidden');
                });
                mmpCloseBtn.addEventListener('touchstart', (e) => {
                    e.preventDefault();
                    mobileModePanel.classList.add('hidden');
                });
            }

            // Mobile mode buttons
            document.querySelectorAll('.mmp-mode-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const mode = e.currentTarget.dataset.mode;
                    this.setControlMode(mode);
                    if (mobileModePanel) mobileModePanel.classList.add('hidden');
                });
                btn.addEventListener('touchstart', (e) => {
                    e.preventDefault();
                    const mode = e.currentTarget.dataset.mode;
                    this.setControlMode(mode);
                    if (mobileModePanel) mobileModePanel.classList.add('hidden');
                });
            });

            // Mobile speed buttons
            document.querySelectorAll('.mmp-speed-btn').forEach(btn => {
                const applySpeed = (e) => {
                    e.preventDefault();
                    const speed = e.currentTarget.dataset.speed;
                    this.setGameSpeed(speed);
                    // sync mmp-speed-btn active states
                    document.querySelectorAll('.mmp-speed-btn').forEach(b => {
                        b.classList.toggle('active', parseFloat(b.dataset.speed) === this.gameSpeed);
                    });
                };
                btn.addEventListener('click', applySpeed);
                btn.addEventListener('touchstart', applySpeed);
            });

            // Mobile pause button
            if (mobilePauseBtn) {
                mobilePauseBtn.addEventListener('click', () => this.togglePause());
                mobilePauseBtn.addEventListener('touchstart', (e) => {
                    e.preventDefault();
                    this.togglePause();
                });
            }

            document.getElementById('btnLeaveHub').addEventListener('click', () => {
                document.getElementById('hubScreen').classList.add('hidden');
                const returnScreen = this._hubReturnScreen || 'mainMenuScreen';
                this._hubReturnScreen = 'mainMenuScreen';
                document.getElementById(returnScreen).classList.remove('hidden');
                if (returnScreen === 'charSelectScreen') this.renderCharSelect();
                this.saveSave();
            });

            // Hub Navigation Tabs
            const tabBtns = document.querySelectorAll('.hub-tab-btn');
            tabBtns.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const targetTab = e.currentTarget.dataset.tab;
                    this.activateHubTab(targetTab);
                });
            });

            // Exchange Buttons
            document.getElementById('btnBuyUusd').addEventListener('click', () => {
                if (this.gold >= 10) {
                    this.gold -= 10;
                    this.uusd += 100;
                    this.audio.playSfx('loot');
                    document.getElementById('exchangeGoldBalance').textContent = `${this.gold} Gold`;
                    document.getElementById('exchangeUusdBalance').textContent = `${this.uusd} $UUSD`;
                }
            });

            document.getElementById('btnBuyGold').addEventListener('click', () => {
                if (this.uusd >= 100) {
                    this.uusd -= 100;
                    this.gold += 10;
                    this.audio.playSfx('loot');
                    document.getElementById('exchangeGoldBalance').textContent = `${this.gold} Gold`;
                    document.getElementById('exchangeUusdBalance').textContent = `${this.uusd} $UUSD`;
                }
            });

            // Quarters Upgrade
            document.getElementById('btnUpgradeQuarters').addEventListener('click', () => {
                if (this.quartersLevel < 6) {
                    // The displayed next-level cost belongs to the next entry,
                    // not the current level's historical purchase price.
                    const cost = QuartersUpgrades[this.quartersLevel].cost;
                    if (this.uusd >= cost) {
                        this.uusd -= cost;
                        this.quartersLevel++;
                        this.audio.playSfx('levelup');
                        this.updateHubQuartersUI();
                        this.saveSave();
                    }
                }
            });

            document.getElementById('btnGenerateCircuit').addEventListener('click', () => {
                this.generateRepairMiniGame();
            });

            // Potion Drink Buttons
            const potBtn = document.getElementById('btnUsePotion');
            if (potBtn) potBtn.addEventListener('click', () => this.usePotion());

            // Pause & Return Buttons
            document.getElementById('btnPause').addEventListener('click', () => this.togglePause());
            document.getElementById('btnResume').addEventListener('click', () => this.togglePause());
            document.getElementById('btnAbandon').addEventListener('click', () => {
                this.isPaused = false;
                this.clearDungeon();
                this.audio.stopAmbientMusic();
                document.getElementById('pauseScreen').classList.add('hidden');
                document.getElementById('gameMain').classList.add('hidden');
                document.getElementById('mainMenuScreen').classList.remove('hidden');
                exitPointerLockSafely();
                this.saveSave();
            });

            document.getElementById('btnReturnToHub').addEventListener('click', () => {
                this.isPaused = false;
                this.clearDungeon();
                this.audio.stopAmbientMusic();
                document.getElementById('gameMain').classList.add('hidden');
                document.getElementById('mainMenuScreen').classList.remove('hidden');
                exitPointerLockSafely();
                this.saveSave();
            });

            document.getElementById('btnGoToMenu').addEventListener('click', () => {
                document.getElementById('gameOverScreen').classList.add('hidden');
                document.getElementById('mainMenuScreen').classList.remove('hidden');
            });
        }

        renderCharSelect() {
            if (this.hubController) return this.hubController.renderCharSelect();
        }

        updateHubQuartersUI() {
            if (this.hubController) return this.hubController.updateHubQuartersUI();
        }

        renderArmory() {
            if (this.hubController) return this.hubController.renderArmory();
        }

        buyArmoryUpgrade(upgradeId) {
            if (this.hubController) return this.hubController.buyArmoryUpgrade(upgradeId);
        }

        renderPistolWorkshop() {
            if (this.hubController) return this.hubController.renderPistolWorkshop();
        }

        buyPistolUpgrade(upgradeId) {
            if (this.hubController) return this.hubController.buyPistolUpgrade(upgradeId);
        }

        buyPistolPerk(perkId) {
            if (this.hubController) return this.hubController.buyPistolPerk(perkId);
        }

        renderSkillTrees() {
            if (this.hubController) return this.hubController.renderSkillTrees();
        }

        selectSkillTree(treeId) {
            if (this.hubController) return this.hubController.selectSkillTree(treeId);
        }

        buySkillTreeNode(treeId, nodeId) {
            if (this.hubController) return this.hubController.buySkillTreeNode(treeId, nodeId);
        }

        respecSkillTree(treeId) {
            if (this.hubController) return this.hubController.respecSkillTree(treeId);
        }

        openHub(tabName = 'quarters', returnScreen = 'mainMenuScreen') {
            this._hubReturnScreen = returnScreen;
            document.getElementById(returnScreen)?.classList.add('hidden');
            document.getElementById('hubScreen').classList.remove('hidden');
            this.renderBotany();
            this.renderArmory();
            this.renderPistolWorkshop();
            this.renderSkillTrees();
            this.generateRepairMiniGame();
            this.activateHubTab(tabName);
        }

        activateHubTab(targetTab) {
            document.querySelectorAll('.hub-tab-btn').forEach(b => {
                b.classList.toggle('active', b.dataset.tab === targetTab);
            });
            document.querySelectorAll('.hub-pane').forEach(p => {
                p.classList.toggle('active', p.id === `tab-${targetTab}`);
            });
            this.hubController?.updateHubBalances?.();
            if (targetTab === 'exchange') {
                document.getElementById('exchangeGoldBalance').textContent = `${this.gold} Gold`;
                document.getElementById('exchangeUusdBalance').textContent = `${this.uusd} $UUSD`;
            } else if (targetTab === 'lore') {
                this.renderLoreList();
            } else if (targetTab === 'armory') {
                this.renderArmory();
            } else if (targetTab === 'pistol') {
                this.renderPistolWorkshop();
            } else if (targetTab === 'skills') {
                this.renderSkillTrees();
            }
        }

        renderBotany() {
            if (this.hubController) return this.hubController.renderBotany();
        }

        plantSeed(slotIndex, seedId) {
            if (this.hubController) return this.hubController.plantSeed(slotIndex, seedId);
        }

        harvestCrop(slotIndex) {
            if (this.hubController) return this.hubController.harvestCrop(slotIndex);
        }

        generateRepairMiniGame() {
            if (this.hubController) return this.hubController.generateRepairMiniGame();
        }

        renderLoreList() {
            if (this.hubController) return this.hubController.renderLoreList();
        }

        renderStoryMissionsList() {
            if (this.hubController) return this.hubController.renderStoryMissionsList();
        }

        // Campaign difficulty curve: +15% enemy power per mission id.
        // Endless mode (no currentMission) always returns 1 - untouched.
        getMissionScaleMult() {
            try {
                const m = this.currentMission;
                if (!m) return 1;
                const id = Math.floor(Number(m.id));
                if (!isFinite(id) || id < 1) return 1;
                return 1 + (id - 1) * 0.15;
            } catch (_) {
                return 1;
            }
        }

        // Star rating 1-3 from clear time vs parSeconds plus deaths.
        computeMissionStars() {
            try {
                let stars = 3;
                const m = this.currentMission;
                const extra = (m && m._campaign && typeof m._campaign === 'object') ? m._campaign :
                    ((window.GraveGainCampaign && typeof window.GraveGainCampaign.getExtra === 'function')
                        ? (window.GraveGainCampaign.getExtra(m && m.id) || {}) : {});
                const par = Number(extra && extra.parSeconds);
                if (isFinite(par) && par > 0 && (Number(this._missionStartTime) || 0) > 0) {
                    const elapsed = (Date.now() - this._missionStartTime) / 1000;
                    if (elapsed > par * 2) stars -= 2;
                    else if (elapsed > par) stars -= 1;
                }
                const deaths = Number(this._missionDeaths) || 0;
                if (deaths > 0) stars -= Math.min(deaths, 2);
                if (stars < 1) stars = 1;
                if (stars > 3) stars = 3;
                return stars;
            } catch (_) {
                return 3;
            }
        }

        checkStoryObjectives(enemyKilled) {
            if (!this.currentMission || !this.currentMission.objectives) return;
            if (!enemyKilled) return;
            try {
                this.currentMission.objectives.forEach(obj => {
                    if (!obj || (Number(obj.current) || 0) >= (Number(obj.count) || 0)) return;
                    const id = obj.id;
                    let hit = false;
                    if (id === 'slay_boss') hit = !!enemyKilled.isBoss;
                    else if (id === 'slay_skulls') hit = enemyKilled.type === 'skull';
                    else if (id === 'slay_elites') hit = (Number(enemyKilled.scale) || 0) >= 1.1;
                    else if (id === 'collect_ore') {
                        // Sparkite pried from armored remains and wardens
                        // (prop caches also feed this - see breakProp).
                        hit = !!(enemyKilled.isBoss || (Number(enemyKilled.scale) || 0) >= 1.1);
                    }
                    else hit = true; // slay_all, slay_minions, survive_waves + generic secondaryObjective
                    if (hit) {
                        obj.current = (Number(obj.current) || 0) + 1;
                        try {
                            this.combatText.spawnText(this.player.x, 25, this.player.y,
                                `Goal: ${obj.current}/${obj.count}`, 'xp');
                        } catch (_) { /* ignore */ }
                    }
                });
            } catch (_) { /* never break the kill loop */ }
            this.checkMissionComplete();
        }

        // Shared completion gate: called after kill progress AND ore progress.
        // No-ops in endless mode (no currentMission) and when already done.
        checkMissionComplete() {
            const m = this.currentMission;
            if (!m || !m.objectives || m.completed) return;
            let allComplete = true;
            try {
                allComplete = m.objectives.every(o => !o ||
                    (Number(o.current) || 0) >= (Number(o.count) || 0));
            } catch (_) { return; }
            if (!allComplete) return;
            m.completed = true;
            // Rewards (guarded numbers so a bad def can't NaN the economy).
            try {
                const gold = Math.floor(Number(m.rewardGold)) || 0;
                const uusd = Math.floor(Number(m.rewardUusd)) || 0;
                if (gold > 0) this.gold += gold;
                if (uusd > 0) this.uusd += uusd;
            } catch (_) { /* ignore */ }
            const stars = this.computeMissionStars();
            try {
                if (window.GraveGainStoryEngine &&
                    typeof window.GraveGainStoryEngine.completeMission === 'function') {
                    window.GraveGainStoryEngine.completeMission(m.id, stars);
                }
            } catch (_) { /* ignore */ }
            // Lore unlock persistence (same store the codex layer reads), so
            // unlocks land even if the AAA bus / campaign scripts are absent.
            try {
                const extra = (m._campaign && typeof m._campaign === 'object') ? m._campaign :
                    ((window.GraveGainCampaign && typeof window.GraveGainCampaign.getExtra === 'function')
                        ? (window.GraveGainCampaign.getExtra(m.id) || {}) : {});
                const unlocks = (extra && Array.isArray(extra.loreUnlocks)) ? extra.loreUnlocks : [];
                if (unlocks.length && window.localStorage) {
                    const key = 'gravegain_campaign_codex_v1';
                    let have = [];
                    try {
                        const raw = window.localStorage.getItem(key);
                        if (raw) have = (JSON.parse(raw) || {}).unlocked || [];
                        if (!Array.isArray(have)) have = [];
                    } catch (_) { have = []; }
                    const set = new Set(have.map(String));
                    let changed = false;
                    unlocks.forEach(id => {
                        const lid = String(id);
                        if (!set.has(lid)) { set.add(lid); changed = true; }
                    });
                    if (changed) {
                        try { window.localStorage.setItem(key, JSON.stringify({ unlocked: [...set] })); } catch (_) {}
                    }
                }
            } catch (_) { /* ignore */ }
            // Notify campaign UI layers (codex toasts, MISSION COMPLETE card).
            try {
                if (window.GraveGainAAA && typeof window.GraveGainAAA.emit === 'function') {
                    window.GraveGainAAA.emit('missionComplete', { id: m.id, stars });
                }
            } catch (_) { /* ignore */ }
            try { this.saveSave(); } catch (_) { /* ignore */ }
            try { this.combatText.showBanner(`🏆 MISSION COMPLETED! 🏆 ★${stars}`); } catch (_) { /* ignore */ }
            // dialogueAfter, then the game-over screen - where the campaign UI
            // injects the return-to-hub / next-mission prompt (20-campaign-ui).
            try {
                this.playDialogueSequence(m.dialogueAfter, () => {
                    try { this.gameOver(true); } catch (_) {}
                });
            } catch (_) {
                try { this.gameOver(true); } catch (_) {}
            }
        }

        selectStoryMission(missionId) {
            if (this.hubController) return this.hubController.selectStoryMission(missionId);
        }

        playDialogueSequence(dialogueList, onComplete) {
            if (this.hubController) return this.hubController.playDialogueSequence(dialogueList, onComplete);
            if (onComplete) onComplete();
        }

        viewLoreEntry(id) {
            if (this.hubController) return this.hubController.viewLoreEntry(id);
        }
    }

    window.addEventListener('DOMContentLoaded', () => {
        if (!window.THREE || !window.GraveGainBabylon) {
            const msg = document.createElement('div');
            msg.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#04030a;color:#f5e6c8;font-family:sans-serif;font-size:1rem;text-align:center;padding:2rem;z-index:9999;';
            msg.textContent = 'GraveGain3D could not load its 3D libraries. Reload the game to try again.';
            document.body.appendChild(msg);
            return;
        }
        try {
            window.GraveGainGame = new GraveGainGame();
        } catch (err) {
            const msg = document.createElement('div');
            msg.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#04030a;color:#f5e6c8;font-family:sans-serif;font-size:1rem;text-align:center;padding:2rem;z-index:9999;';
            msg.textContent = 'GraveGain3D failed to start WebGL (' + (err && err.message ? err.message : err) + '). Try a browser with hardware acceleration enabled.';
            document.body.appendChild(msg);
            throw err;
        }
    });

    // Universal VibeCodeWorker & Game Runner integration bindings
    Object.defineProperty(window, 'game', {
        configurable: true,
        get: () => {
            const gg = window.GraveGainGame;
            if (!gg) return null;
            return {
                instance: gg,
                get score() { return gg.gold || 0; },
                get isGameOver() {
                    const goScreen = document.getElementById('gameOverScreen');
                    return (goScreen && !goScreen.classList.contains('hidden')) || (gg.player ? gg.player.isDead : false);
                },
                get player() {
                    if (!gg.player) return null;
                    return {
                        x: gg.player.x,
                        y: gg.player.y,
                        hp: gg.player.hp,
                        maxHp: gg.player.maxHp,
                        stamina: gg.player.stamina,
                        level: gg.player.level,
                        xp: gg.player.xp,
                        race: gg.player.race,
                        classType: gg.player.classType
                    };
                },
                get floor() { return gg.floorIndex || 1; },
                get kills() { return gg.kills || 0; },
                get inDungeon() {
                    const gameMain = document.getElementById('gameMain');
                    return gameMain && !gameMain.classList.contains('hidden') && !gg.isPaused;
                },
                startQuickRun: (race = 'human', classType = 'warrior', mode = 'realtime') => {
                    const mainMenu = document.getElementById('mainMenuScreen');
                    const charSelect = document.getElementById('charSelectScreen');
                    const gameMain = document.getElementById('gameMain');
                    if (mainMenu) mainMenu.classList.add('hidden');
                    if (charSelect) charSelect.classList.add('hidden');
                    if (gameMain) gameMain.classList.remove('hidden');
                    gg.setControlMode(mode);
                    gg.initRun(race, classType);
                    return true;
                },
                attack: () => {
                    if (gg.player && !gg.isPaused) {
                        if (typeof gg.triggerMeleeAttack === 'function') {
                            gg.triggerMeleeAttack();
                        } else if (typeof gg.performMeleeAttack === 'function') {
                            gg.performMeleeAttack();
                        }
                        return true;
                    }
                    return false;
                },
                // ---- Virtual bot-mouse API (routed via GraveGainBotInput) ----
                look: (dx = 0, dy = 0) => {
                    if (window.GraveGainBotInput) return window.GraveGainBotInput.look(dx, dy);
                    return false;
                },
                attackAt: (nx = 500, ny = 500) => {
                    // Aim the view at a normalized screen point, then attack.
                    if (window.GraveGainBotInput) return window.GraveGainBotInput.click(nx, ny, 'attack');
                    return false;
                },
                setBotControl: (on) => {
                    if (window.GraveGainBotInput) window.GraveGainBotInput.setBotControl(on);
                    if (window.GraveGainBotCursor) window.GraveGainBotCursor.setBotControl(on);
                    return true;
                },
                ability: () => {
                    if (gg.player && !gg.isPaused) {
                        gg.player.triggerAbility();
                        return true;
                    }
                    return false;
                },
                usePotion: () => {
                    if (gg.usePotion) {
                        gg.usePotion();
                        return true;
                    }
                    return false;
                }
            };
        }
    });

    Object.defineProperty(window, 'gameState', {
        configurable: true,
        get: () => {
            const gg = window.GraveGainGame;
            return {
                title: document.title,
                url: window.location.href,
                canvas: !!document.querySelector('#gameCanvas'),
                score: gg ? gg.gold : 0,
                isGameOver: window.game ? window.game.isGameOver : false,
                playerState: window.game ? window.game.player : null,
                floor: gg ? gg.floorIndex : 1,
                enemiesCount: gg && gg.enemies ? gg.enemies.length : 0,
                activeMode: gg ? gg.controlMode : 'realtime'
            };
        }
    });

    window.gameDebug = {
        name: "GraveGain 3d B: Dungeon Gunner",
        getScore: () => window.GraveGainGame ? window.GraveGainGame.gold : 0,
        setScore: (g) => { if (window.GraveGainGame) window.GraveGainGame.gold = g; },
        getHealth: () => window.GraveGainGame && window.GraveGainGame.player ? window.GraveGainGame.player.hp : 0,
        setHealth: (h) => { if (window.GraveGainGame && window.GraveGainGame.player) window.GraveGainGame.player.hp = h; },
        addXp: (x) => { if (window.GraveGainGame && window.GraveGainGame.player) window.GraveGainGame.player.addXp(x); },
        win: () => { if (window.GraveGainGame) window.GraveGainGame.gameOver(true); },
        lose: () => { if (window.GraveGainGame) window.GraveGainGame.gameOver(false); },
        godMode: false,
        toggleGodMode: function() {
            this.godMode = !this.godMode;
            return this.godMode;
        }
    };
})();
