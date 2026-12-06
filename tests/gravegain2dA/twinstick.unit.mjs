// GraveGain2DA Twin-Stick Shooter unit tests (Node, headless).
// Run: node tests/gravegain2dA/twinstick.unit.mjs
import { strict as assert } from 'node:assert';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Weapons = require('../../games/gravegain2dA/src/core/weapons-catalog.js');
const { createGameEngine } = require('../../games/gravegain2dA/src/core/game-engine.js');

function spawnTestDummy(engine, x, z, opts = {}) {
    const st = engine.getState();
    const terrain = engine.getTerrain();
    const y = terrain.getWorldHeightAt(x, z);
    const enemy = {
        id: opts.id || ('dummy_' + (st.enemies.length + 1) + '_' + Math.random()),
        name: opts.name || 'Test Dummy',
        emoji: '💀',
        type: opts.type || 'standard',
        bloodColor: 'red',
        armored: !!opts.armored,
        ranged: !!opts.ranged,
        summoner: false,
        x, y, z,
        vx: 0, vy: 0, vz: 0,
        spawnX: x, spawnZ: z,
        radius: opts.radius || 0.65,
        angle: 0,
        maxHp: opts.hp || 200,
        hp: opts.hp || 200,
        dmg: opts.dmg || 15,
        speed: opts.speed || 0,
        state: opts.state || 'idle',
        flash: 0,
        knockdownTimer: 0,
        staggerTimer: 0,
        suppression: 0,
        isDead: false,
        fallenIntoChasm: false,
        attackCooldown: 0,
        telegraphTimer: 0,
        telegraphType: null,
        blightStacks: 0,
        patternIndex: 0
    };
    st.enemies.push(enemy);
    return enemy;
}

function clearOpenRoom(engine, cx, cz, halfTiles = 5) {
    const terrain = engine.getTerrain();
    for (let gz = cz - halfTiles; gz <= cz + halfTiles; gz++) {
        for (let gx = cx - halfTiles; gx <= cx + halfTiles; gx++) {
            const cell = terrain.getCell(gx, gz);
            if (cell) {
                cell.type = 'floor';
                cell.elevation = 0;
                cell.hazard = null;
                cell.coverHp = 0;
                cell.cover = { n: 'none', e: 'none', s: 'none', w: 'none' };
            }
        }
    }
    terrain.props = [];
}

// 1. Weapons catalog & class loadouts
{
    const list = Weapons.listWeapons();
    assert.equal(list.length, 9, 'expected 9 distinct twin-stick weapons');
    for (const cls of ['warrior', 'tank', 'support', 'mage']) {
        const loadout = Weapons.getClassLoadout(cls);
        assert.equal(loadout.length, 3, `${cls} must have 3 weapons`);
        for (const wid of loadout) {
            const w = Weapons.getWeapon(wid);
            assert.equal(w.id, wid);
            assert.ok(w.magSize > 0 && w.baseDamage > 0);
        }
    }
}

// 2. Firing, ammo consumption, weapon swap & bloom
{
    const engine = createGameEngine({ seed: 42 });
    engine.startMission({ race: 'human', classType: 'warrior', floorIndex: 1 });
    const st = engine.getState();
    const p = st.player;
    assert.equal(p.loadout.length, 3);
    assert.equal(p.loadout[0].id, 'bolter');
    const startAmmo = p.loadout[0].ammo;

    let firedEvents = 0;
    engine.on('weapon:fired', () => { firedEvents++; });
    assert.equal(engine.fireActiveWeapon(), true);
    assert.equal(p.loadout[0].ammo, startAmmo - 1);
    assert.equal(firedEvents, 1);
    assert.ok(p.bloom > 0, 'firing increases bloom');

    engine.cycleWeapon(1);
    assert.equal(p.activeWeaponIdx, 1);
    assert.equal(engine.getActiveWeaponDef().id, 'scattergun');

    engine.selectWeapon(2);
    assert.equal(p.activeWeaponIdx, 2);
    assert.equal(engine.getActiveWeaponDef().id, 'railgun');
}

// 3. Active Reload sweet-spot -> instant refill + overcharged 1.35x damage
{
    const engine = createGameEngine({ seed: 77 });
    engine.startMission({ race: 'human', classType: 'warrior', floorIndex: 1 });
    const st = engine.getState();
    const p = st.player;
    p.loadout[0].ammo = 10;

    assert.equal(engine.triggerReload(), 'started');
    assert.equal(p.reloading, true);

    const def = engine.getActiveWeaponDef();
    // Step in small increments into the middle of the sweet spot (step clamps dt <= 0.1)
    const midSweetTime = p.reloadDuration * ((def.sweetSpotStart + def.sweetSpotEnd) * 0.5);
    const steps = Math.round(midSweetTime / 0.02);
    for (let s = 0; s < steps; s++) engine.step(0.02, { force: true });
    assert.equal(p.reloading, true);

    let perfectFired = false;
    engine.on('weapon:reload-perfect', () => { perfectFired = true; });
    assert.equal(engine.triggerReload(), 'perfect');
    assert.equal(perfectFired, true);
    assert.equal(p.reloading, false);
    assert.equal(p.loadout[0].ammo, p.loadout[0].magSize);
    assert.equal(p.overchargedShots, p.loadout[0].magSize);

    st.fireCooldown = 0;
    engine.fireActiveWeapon();
    const lastProj = st.projectiles[st.projectiles.length - 1];
    assert.equal(lastProj.damage, Math.round(def.baseDamage * 1.35));
}

// 4. Ricochet Rail-Spike (pierce + wall bounce) and Void Sawblade wall bounce
{
    const engine = createGameEngine({ seed: 101 });
    engine.startMission({ race: 'human', classType: 'warrior', floorIndex: 1 });
    const terrain = engine.getTerrain();
    const st = engine.getState();
    clearOpenRoom(engine, 20, 20, 6);
    // Place a solid wall at gx=23 (x = 46..48)
    for (let gz = 15; gz <= 25; gz++) {
        terrain.getCell(23, gz).type = 'wall';
    }
    const center = terrain.gridToWorld(20, 20);
    engine.teleportPlayer(center.x, 0, center.z);
    st.enemies = [];
    const e1 = spawnTestDummy(engine, center.x + 2.5, center.z, { hp: 200 });
    const e2 = spawnTestDummy(engine, center.x + 4.2, center.z, { hp: 200 });

    engine.selectWeapon(2); // railgun: pierce 3, bounces 2
    st.player.angle = 0; // +X toward enemies and wall
    let beamCount = 0;
    engine.on('combat:beam', () => { beamCount++; });
    engine.fireActiveWeapon();
    assert.ok(beamCount >= 1, 'railgun emits beam trail');

    for (let i = 0; i < 20; i++) engine.step(1 / 60, { force: true });
    assert.ok(e1.hp < 200 && e2.hp < 200, 'railgun pierces through both enemies');
    // Check at least one projectile bounced backward (-X) off wall at x=46
    const bounced = st.projectiles.some((pr) => pr.vx < 0);
    assert.ok(bounced || beamCount >= 2, 'railgun bounces off wall');
}

// 5. Arc Lightning Coil chaining to secondary nearby enemy
{
    const engine = createGameEngine({ seed: 202 });
    engine.startMission({ race: 'elf', classType: 'mage', floorIndex: 1 });
    const terrain = engine.getTerrain();
    const st = engine.getState();
    clearOpenRoom(engine, 20, 20, 6);
    const center = terrain.gridToWorld(20, 20);
    engine.teleportPlayer(center.x, 0, center.z);
    st.enemies = [];

    const primary = spawnTestDummy(engine, center.x + 3.0, center.z, { hp: 200 });
    const secondary = spawnTestDummy(engine, center.x + 3.0, center.z + 3.5, { hp: 200 });

    engine.selectWeapon(0); // arc_coil
    st.player.angle = 0;
    let chainEvents = 0;
    engine.on('combat:chain-lightning', () => { chainEvents++; });
    engine.fireActiveWeapon();

    for (let i = 0; i < 15; i++) engine.step(1 / 60, { force: true });
    assert.ok(primary.hp < 200, 'primary enemy takes arc damage');
    assert.ok(secondary.hp < 200, 'secondary enemy takes chained arc damage');
    assert.ok(chainEvents >= 1, 'chain lightning event emitted');
}

// 6. Plague Needler 5-stack Volatile Blight nova
{
    const engine = createGameEngine({ seed: 303 });
    engine.startMission({ race: 'human', classType: 'support', floorIndex: 1 });
    const terrain = engine.getTerrain();
    const st = engine.getState();
    clearOpenRoom(engine, 20, 20, 6);
    const center = terrain.gridToWorld(20, 20);
    engine.teleportPlayer(center.x, 0, center.z);
    st.enemies = [];

    const mainTarget = spawnTestDummy(engine, center.x + 3.0, center.z, { hp: 400 });
    const bystander = spawnTestDummy(engine, center.x + 3.0, center.z + 2.5, { hp: 200 });

    let novaCount = 0;
    engine.on('combat:blight-nova', () => { novaCount++; });
    engine.selectWeapon(0); // needler (2 needles per shot)
    st.player.angle = 0;

    for (let s = 0; s < 3; s++) {
        st.fireCooldown = 0;
        engine.fireActiveWeapon();
        for (let f = 0; f < 10; f++) engine.step(1 / 60, { force: true });
    }
    assert.ok(novaCount >= 1, '5 blight stacks trigger Volatile Blight Nova');
    assert.ok(bystander.hp < 200, 'bystander damaged by corrosive Blight Nova AoE');
}

// 7. Directional Phase-Dash i-frames + Bullet Graze + Enemy projectile hitting player
{
    const engine = createGameEngine({ seed: 404 });
    engine.startMission({ race: 'human', classType: 'warrior', floorIndex: 1 });
    const terrain = engine.getTerrain();
    const st = engine.getState();
    clearOpenRoom(engine, 20, 20, 6);
    const center = terrain.gridToWorld(20, 20);
    engine.teleportPlayer(center.x, 0, center.z);
    st.enemies = [];

    // 7a. Unblocked/undashed enemy projectile hits player
    const startHp = st.player.hp;
    engine.fireProjectile({ x: center.x + 1.5, y: 1.0, z: center.z }, { x: -1, y: 0, z: 0 }, {
        owner: 'enemy', fromEnemy: true, damage: 25, speed: 20, life: 1.0
    });
    for (let i = 0; i < 10; i++) engine.step(1 / 60, { force: true });
    assert.ok(st.player.hp < startHp, 'enemy projectile damages player');

    // 7b. Phase-Dash grants i-frames & triggers Graze bonus
    st.player.hp = st.player.maxHp;
    st.player.stamina = 60;
    st.player.loadout[0].ammo = 10;
    let grazed = 0;
    engine.on('combat:graze', () => { grazed++; });

    assert.equal(engine.triggerDash(0, 1), true);
    assert.ok(st.player.dodgeTime > 0);
    assert.ok(st.player.dashAfterimages.length >= 1);

    engine.fireProjectile({ x: st.player.x + 0.8, y: 1.0, z: st.player.z }, { x: -1, y: 0, z: 0 }, {
        owner: 'enemy', fromEnemy: true, damage: 30, speed: 25, life: 1.0
    });
    for (let i = 0; i < 6; i++) engine.step(1 / 60, { force: true });
    assert.equal(st.player.hp, st.player.maxHp, 'dash i-frames protect player');
    assert.ok(grazed >= 1, 'bullet graze triggered during dash');
    assert.ok(st.player.overdrive > 0, 'graze charges overdrive');
    assert.ok(st.player.loadout[0].ammo > 10, 'graze refunds ammo');
}

// 8. Bullet-Deflect Pulse reverses enemy bullet at 2.5x damage and hits enemy
{
    const engine = createGameEngine({ seed: 505 });
    engine.startMission({ race: 'human', classType: 'warrior', floorIndex: 1 });
    const terrain = engine.getTerrain();
    const st = engine.getState();
    clearOpenRoom(engine, 20, 20, 6);
    const center = terrain.gridToWorld(20, 20);
    engine.teleportPlayer(center.x, 0, center.z);
    st.enemies = [];

    const shooter = spawnTestDummy(engine, center.x + 5.0, center.z, { hp: 50 });
    st.player.angle = 0; // facing +X toward shooter

    engine.fireProjectile({ x: center.x + 2.0, y: 1.0, z: center.z }, { x: -1, y: 0, z: 0 }, {
        owner: shooter, fromEnemy: true, damage: 20, speed: 12, life: 2.0
    });

    const count = engine.triggerDeflect();
    assert.equal(count, 1, 'deflect pulse catches incoming enemy bullet');
    assert.equal(st.projectiles[0].fromEnemy, false);
    assert.equal(st.projectiles[0].deflected, true);
    assert.equal(st.projectiles[0].damage, 50);

    for (let i = 0; i < 20; i++) engine.step(1 / 60, { force: true });
    assert.ok(shooter.isDead || shooter.hp <= 0, 'deflected 2.5x bullet slays shooter');
}

// 9. Arrow-key twin-stick aiming & Chrono-Lock unfreezing + Enemy Telegraph pattern
{
    const engine = createGameEngine({ seed: 606 });
    engine.startMission({ race: 'human', classType: 'warrior', floorIndex: 1 });
    engine.setTemporalMode('chrono');
    const st = engine.getState();
    const startAmmo = st.player.loadout[0].ammo;

    engine.setInputState({ keys: { ArrowRight: true } });
    for (let i = 0; i < 6; i++) engine.step(1 / 60);
    assert.ok(st.chronoScale > 0.25, 'Chrono-Lock unfreezes on arrow twin-stick input');
    assert.ok(st.player.loadout[0].ammo < startAmmo, 'arrow keys fire active weapon');
    assert.equal(st.player.aimMode, 'arrows');

    // Boss telegraph & radial bullet pattern
    engine.setTemporalMode('realtime');
    engine.setInputState({ keys: { ArrowRight: false } });
    clearOpenRoom(engine, 20, 20, 7);
    const center = engine.getTerrain().gridToWorld(20, 20);
    engine.teleportPlayer(center.x, 0, center.z);
    st.enemies = [];
    st.projectiles = [];
    const boss = spawnTestDummy(engine, center.x + 6.0, center.z, { type: 'boss', hp: 500, dmg: 20, state: 'chase' });
    engine.step(0.05, { force: true });
    assert.ok(boss.telegraphTimer > 0, 'boss starts telegraphing');
    for (let i = 0; i < 45; i++) engine.step(0.02, { force: true });
    const enemyShots = st.projectiles.filter((pr) => pr.fromEnemy);
    assert.ok(enemyShots.length >= 3, 'boss releases multi-orb pattern after telegraph');
}

// 10. Killstreak Combo & Overdrive infinite ammo
{
    const engine = createGameEngine({ seed: 707 });
    engine.startMission({ race: 'human', classType: 'warrior', floorIndex: 1 });
    const st = engine.getState();
    for (let k = 0; k < 7; k++) {
        const d = spawnTestDummy(engine, st.player.x + 2, st.player.z, { hp: 10 });
        engine.applyDamage({ attacker: st.player, target: d, rawDamage: 20 });
    }
    assert.equal(st.player.combo, 7);
    assert.equal(st.player.comboMult, 3);
    assert.equal(st.player.overdrive, 100);
    assert.equal(engine.activateOverdrive(), true);
    assert.equal(st.player.overdriveActive, true);

    const ammoBefore = st.player.loadout[0].ammo;
    st.fireCooldown = 0;
    engine.fireActiveWeapon();
    assert.equal(st.player.loadout[0].ammo, ammoBefore, 'Overdrive grants unlimited ammo');
}

console.log('All 10 GraveGain2DA twin-stick unit test suites passed!');
