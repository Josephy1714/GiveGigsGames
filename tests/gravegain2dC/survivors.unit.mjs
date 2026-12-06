import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const DATA = require('../../games/gravegain2dC/src/data.js');
const EngineMod = require('../../games/gravegain2dC/src/engine.js');

function createStorage() {
    const map = Object.create(null);
    return {
        getItem: (k) => (Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null),
        setItem: (k, v) => { map[k] = String(v); }
    };
}

// 1. Verify catalog counts & structure (base + expansion)
{
    assert.ok(DATA.HEROES.length >= 40, 'Must include expanded hero roster');
    assert.ok(DATA.WEAPONS.length >= 100, 'Must include expanded weapon arsenal');
    assert.ok(DATA.PASSIVES.length >= 50, 'Must include expanded passive relics');
    assert.ok(DATA.EVOLUTIONS.length >= 100, 'Must include expanded weapon evolutions');
    assert.ok(DATA.STAGES.length >= 40, 'Must include expanded MoonRock stages');
    assert.ok(DATA.ENEMY_TYPES.length >= 180, 'Must include expanded enemy archetypes');
    assert.ok(DATA.ARMORY_UPGRADES.length >= 30, 'Must include expanded Armory upgrades');
    assert.ok((DATA.ACHIEVEMENTS || []).length >= 80, 'Must include achievements');
    assert.ok((DATA.CHALLENGES || []).length >= 30, 'Must include challenge modifiers');
    assert.ok((DATA.FEATURES || []).length >= 90, 'Must expose feature registry');
    assert.equal(DATA.IMPROVEMENT_COUNT, 1000, 'Improvement count must be 1000');
    console.log('[PASS] MoonRock Survivors data catalog completeness check');
}

// 2. Auto-weapons fire, kill enemies, drop XP, vacuum & trigger Level-Up draft
{
    const engine = EngineMod.create({ data: DATA, storage: createStorage() });
    const state = engine.startRun({ heroId: 'lisa', stageId: 'crater_alpha', stageDuration: 25 });
    assert.equal(state.phase, 'playing');
    assert.equal(state.weapons.pulse_rifle, 1);

    // Spawn a weak swarmer close to player so auto-weapon fires and kills it
    const enemy = engine.spawnEnemy('swarmer', state.x + 80, state.y);
    enemy.hp = 5;
    for (let i = 0; i < 60 && state.phase === 'playing'; i++) {
        engine.step(0.05, { moveX: 0, moveY: 0 });
    }
    assert.ok(state.kills >= 1, 'Auto-firing pulse rifle should eliminate nearby enemy');
    assert.ok(state.pickups.length > 0 || state.xp > 0 || state.level > 1, 'Killed enemy must drop XP');

    // Grant enough XP to guarantee Level-Up draft
    engine.grantXp(50);
    assert.equal(state.phase, 'levelup', 'Exceeding xpToNext must open level-up draft');
    assert.ok(state.draftChoices.length >= 2, 'Level-up draft must offer upgrade choices');
    const picked = engine.selectUpgrade(0);
    assert.equal(picked, true);
    assert.equal(state.phase, 'playing', 'Selecting upgrade returns to playing phase');
    console.log('[PASS] Auto-weapons, XP vacuum, and Level-Up draft check');
}

// 3. Weapon Evolution via Boss Chest (Lv.5 weapon + paired Passive Relic)
{
    const engine = EngineMod.create({ data: DATA, storage: createStorage() });
    const state = engine.startRun({ heroId: 'lisa', stageId: 'crater_alpha' });
    state.weapons.pulse_rifle = 5;
    state.passives.overclock_coil = 1;

    const reward = engine.openChest();
    assert.equal(reward.isEvolution, true, 'Boss Chest must trigger Weapon Evolution when eligible');
    assert.equal(reward.item.id, 'hyperstorm_gatling');
    assert.equal(state.evolved.hyperstorm_gatling, 1);
    assert.equal(state.weapons.pulse_rifle, undefined, 'Base weapon should be replaced by evolved form');
    engine.closeChest();
    assert.equal(state.phase, 'playing');
    console.log('[PASS] Weapon Evolution from Boss Chest check');
}

// 4. Cryo-Pod squad recruitment up to max 3 heroes
{
    const engine = EngineMod.create({ data: DATA, storage: createStorage() });
    const state = engine.startRun({ heroId: 'lisa', stageId: 'crater_alpha' });
    assert.equal(state.squad.length, 1);

    engine.spawnCryoPod(state.x, state.y);
    for (let i = 0; i < 60; i++) engine.step(0.05, {});
    assert.equal(state.squad.length, 2, 'Standing in Cryo-Pod radius rescues 2nd hero');

    engine.spawnCryoPod(state.x, state.y);
    for (let i = 0; i < 60; i++) engine.step(0.05, {});
    assert.equal(state.squad.length, 3, 'Standing in Cryo-Pod radius rescues 3rd hero');

    const extra = engine.spawnCryoPod(state.x, state.y);
    assert.equal(extra, null, 'Squad size caps at 3 heroes');
    console.log('[PASS] Cryo-Pod 3-hero squad recruitment check');
}

// 5. Ore vein mining & Supply Pod deployment
{
    const engine = EngineMod.create({ data: DATA, storage: createStorage() });
    const state = engine.startRun({ heroId: 'borin', stageId: 'crater_alpha' });
    const startGold = state.runGold;
    const startMoon = state.runMoonstone;

    engine.spawnOreVeinNear(0, 0, 'moonstone');
    for (let i = 0; i < 60; i++) engine.step(0.05, {});
    assert.ok(state.runGold > startGold, 'Mining vein must award Gold');
    assert.ok(state.runMoonstone > startMoon, 'Mining Moonstone vein must award Moonstone');

    engine.spawnSupplyPod(state.x, state.y);
    for (let i = 0; i < 80; i++) {
        if (state.phase === 'levelup') engine.selectUpgrade(0);
        if (state.phase === 'chest') engine.closeChest();
        engine.step(0.05, {});
    }
    assert.equal(state.supplyPods.length, 0, 'Standing in Supply Pod landing zone deploys the pod');
    console.log('[PASS] Ore mining & Supply Pod deployment check');
}

// 6. Stage Boss defeat -> Extraction Drop-Pod -> Victory + Stage 2 unlock + Armory persistence
{
    const sharedStorage = createStorage();
    const engine = EngineMod.create({ data: DATA, storage: sharedStorage });
    const state = engine.startRun({ heroId: 'groknak', stageId: 'crater_alpha', bossSpawnSec: 1.0 });

    // Advance past 1.0s to spawn stage boss
    for (let i = 0; i < 30; i++) engine.step(0.05, {});
    const boss = state.enemies.find((e) => e.isBoss);
    assert.ok(boss, 'Stage boss must spawn after bossSpawnSec');

    // Finish boss cleanly
    boss.hp = 1;
    engine.triggerUltimate(); // Groknak Warcry Nova hits around squad; move boss in range first
    boss.x = state.x + 20;
    boss.y = state.y;
    engine.ultCooldown = 0;
    // Wait a tick or step after clearing ult cooldown on state
    state.ultCooldown = 0;
    engine.triggerUltimate();

    assert.equal(state.bossDefeated, true, 'Killing stage boss marks bossDefeated');
    assert.ok(state.extractionPod, 'Killing stage boss spawns Extraction Drop-Pod');

    // Move squad into Extraction Drop-Pod
    state.x = state.extractionPod.x;
    state.y = state.extractionPod.y;
    engine.step(0.02, {});
    assert.equal(state.phase, 'victory', 'Reaching Extraction Drop-Pod triggers victory');

    // Armory purchase & persistence across new engine instance
    const meta1 = engine.getMeta();
    assert.ok(meta1.unlockedStages.includes('ley_caverns'), 'Clearing Stage 1 unlocks Stage 2');
    const preGold = meta1.gold;
    const cost = engine.getArmoryCost('might');
    assert.ok(preGold >= cost, 'Victory + Boss gold should afford Armory Rank 1');
    const res = engine.buyArmoryUpgrade('might');
    assert.equal(res.ok, true);

    const engine2 = EngineMod.create({ data: DATA, storage: sharedStorage });
    const meta2 = engine2.getMeta();
    assert.equal(meta2.armory.might, 1, 'Purchased Armory rank must persist across engine reloads');
    assert.equal(meta2.gold, preGold - cost, 'Remaining Gold must persist accurately');
    console.log('[PASS] Boss defeat, Extraction Drop-Pod victory, and Armory persistence check');
}

// Returning players can continue past the former final sector.
{
    const storage = createStorage();
    storage.setItem('gravegain2dC_survivors_v1', JSON.stringify({
        gold: 350,
        unlockedStages: ['crater_alpha', 'ley_caverns', 'ash_citadel'],
        clearedStages: ['crater_alpha', 'ley_caverns', 'ash_citadel']
    }));
    const engine = EngineMod.create({ data: DATA, storage });
    assert.ok(engine.getMeta().unlockedStages.includes('iron_wastes'));
    assert.ok(!engine.getMeta().unlockedStages.includes('grotto_deep'));
    assert.equal(engine.getMeta().gold, 350);
    console.log('[PASS] Legacy campaign progression reaches Ironwake Wastes');
}

// A new boss warns the player before a strike and a dash clears the impact area.
{
    const engine = EngineMod.create({ data: DATA, storage: createStorage() });
    const state = engine.startRun({ stageId: 'iron_wastes' });
    state.weapons = {};
    const boss = engine.spawnEnemy('boss_thane', 300, 0);
    boss.speed = 0;
    boss.strikeTimer = 0;
    engine.step(0.05, {});
    assert.equal(state.strikes.length, 1);
    assert.equal(state.hp, state.maxHp);
    for (let i = 0; i < 23; i++) engine.step(0.05, { moveX: -1, dash: i === 0 });
    assert.equal(state.strikes.length, 0);
    assert.equal(state.hp, state.maxHp);
    console.log('[PASS] Boss attack telegraph and evasion');
}

// Grimoire runes apply damage only after their visible countdown.
{
    const engine = EngineMod.create({ data: DATA, storage: createStorage() });
    const state = engine.startRun({ stageId: 'crater_alpha' });
    state.weapons = { rift_grimoire: 1 };
    const enemy = engine.spawnEnemy('golem', 140, 0);
    enemy.speed = 0;
    engine.step(0.05, {});
    assert.equal(state.strikes.length, 1);
    assert.equal(enemy.hp, enemy.maxHp);
    for (let i = 0; i < 14; i++) engine.step(0.05, {});
    assert.equal(state.strikes.length, 0);
    assert.ok(enemy.hp < enemy.maxHp);
    console.log('[PASS] Grimoire delayed area damage');
}

console.log('All GraveGain2DC: MoonRock Survivors unit tests passed!');
