import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = fileURLToPath(new URL('../../', import.meta.url));
const chrome = process.argv[2] || process.env.CHROME_BIN;
assert(chrome, 'Pass a Chromium executable as the first argument.');
const profile = await mkdtemp(join(tmpdir(), 'gravegain-qa-'));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer(async (req, res) => {
    const path = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    try {
        if (!path.startsWith(resolve(root) + sep)) throw new Error('outside repository');
        const contents = await readFile(path);
        res.writeHead(200, { 'Content-Type': mime[extname(path)] || 'application/octet-stream' });
        res.end(contents);
    } catch {
        if (!res.headersSent) res.writeHead(404);
        res.end();
    }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = spawn(chrome, [
    '--headless=new', '--remote-debugging-port=0', '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader', '--disable-background-networking', '--no-first-run',
    ...(process.env.GG3D_CHROME_NO_SANDBOX === '1' ? ['--no-sandbox'] : []),
    '--user-data-dir=' + profile, 'about:blank'
], { windowsHide: true });
let diagnostics = '';
browser.stderr.on('data', chunk => { diagnostics += chunk; });
let ws;
try {
    let port;
    for (let i = 0; i < 150 && !port && browser.exitCode === null; i++) {
        port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')).split('\n')[0];
        if (!port) await delay(100);
    }
    assert(port, 'Chromium DevTools failed to start.\n' + diagnostics);
    const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    const page = targets.find(target => target.type === 'page' && target.url === 'about:blank');
    assert(page, 'Expected the blank game test tab');
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((done, fail) => {
        ws.addEventListener('open', done, { once: true });
        ws.addEventListener('error', fail, { once: true });
    });
    let serial = 0;
    const pending = new Map();
    const errors = [];
    const failures = [];
    const requests = new Map();
    const consoleErrors = [];
    ws.addEventListener('message', event => {
        const msg = JSON.parse(event.data);
        if (msg.id) {
            const callback = pending.get(msg.id);
            pending.delete(msg.id);
            callback?.(msg);
        }
        if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails);
        if (msg.method === 'Runtime.consoleAPICalled') {
            const message = msg.params.args.map(arg => arg.value || arg.description || '').join(' ');
            if (msg.params.type === 'error' || /\[(AAA|Campaign)\]/.test(message)) consoleErrors.push(message);
        }
        if (msg.method === 'Network.requestWillBeSent') requests.set(msg.params.requestId, msg.params.request.url);
        if (msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) failures.push(msg.params.response.url);
        if (msg.method === 'Network.loadingFailed' && !msg.params.canceled) {
            failures.push(requests.get(msg.params.requestId) + ' ' + msg.params.errorText);
        }
    });
    const command = (method, params = {}) => new Promise((done, fail) => {
        const id = ++serial;
        const timer = setTimeout(() => {
            pending.delete(id);
            fail(new Error('Timed out: ' + method));
        }, 20000);
        pending.set(id, msg => {
            clearTimeout(timer);
            if (msg.error) fail(new Error(JSON.stringify(msg.error)));
            else done(msg.result);
        });
        ws.send(JSON.stringify({ id, method, params }));
    });
    const evaluate = async (fn, ...args) => {
        const expression = '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
        const result = await command('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
        return result.result.value;
    };
    const waitForGame = async () => {
        for (let i = 0; i < 100; i++) {
            if (await evaluate(() => !!window.GraveGainGame && !!window.GraveGainAAA?._game)) return;
            await delay(100);
        }
        throw new Error('GraveGain boot timed out: ' + JSON.stringify({
            errors, consoleErrors, failures,
            page: await evaluate(() => ({ url: location.href, title: document.title, three: !!window.THREE }))
        }));
    };
    const check = async (name, fn) => {
        assert.equal(await evaluate(fn), true, name);
        console.log('PASS ' + name);
    };
    await command('Runtime.enable');
    await command('Network.enable');
    await command('Network.setBlockedURLs', { urls: ['https://*'] });
    await command('Emulation.setDeviceMetricsOverride', { width: 1280, height: 850, deviceScaleFactor: 1, mobile: false });
    await command('Page.navigate', { url: origin + '/games/html/gravegain3d/index.html' });
    await waitForGame();

    await check('GG3D-07/08/13 menu pause guard, settings save, locked campaign', () => {
        const g = window.GraveGainGame;
        const field = id => document.getElementById(id);
        for (const code of ['KeyP', 'Escape']) window.dispatchEvent(new KeyboardEvent('keydown', { code }));
        field('btnOpenSettings').click();
        field('settingsMasterVol').value = '42';
        field('settingsMouseSens').value = '8';
        field('settingsPickupRange').value = '7';
        field('settingsInvertY').checked = true;
        field('settingsCameraShake').checked = false;
        field('settingsDynamicLights').checked = false;
        field('settingsTouchMode').value = 'never';
        field('btnSaveSettings').click();
        return field('pauseScreen').classList.contains('hidden') &&
            g.isStoryMissionUnlocked(1) && !g.isStoryMissionUnlocked(2) &&
            !document.querySelector('#settingsElevenLabsKey, #settingsOpenAIKey, #dailyChallengesList');
    });

    await command('Page.reload');
    await delay(400);
    await waitForGame();
    await check('GG3D-08 settings reload and runtime application', () => {
        const g = window.GraveGainGame;
        const field = id => document.getElementById(id);
        return g.audio.masterVolume === 0.42 && g.input.invertY &&
            Math.abs(g.input.lookSensitivity - 0.0052) < 1e-9 &&
            field('settingsPickupRange').value === '7' && !field('settingsCameraShake').checked &&
            !field('settingsDynamicLights').checked && !document.body.classList.contains('touch-enabled');
    });
    await check('GG3D-01 active audio bus, speech mute, zero volume and unmute', () => {
        const a = window.GraveGainGame.audio;
        const synth = window.speechSynthesis;
        const original = { speak: synth.speak, cancel: synth.cancel };
        let spoken = 0, canceled = 0;
        synth.speak = () => { spoken++; };
        synth.cancel = () => { canceled++; };
        try {
            a.initCtx();
            a.speak('test');
            a.setMuted(true);
            a.speak('silent');
            const muted = a.output.gain.value === 0 && spoken === 1 && canceled === 2;
            a.setMuted(false);
            a.speak('resumed');
            const restored = Math.abs(a.output.gain.value - 0.42) < 1e-6 && spoken === 2;
            a.masterVolume = 0;
            a.speak('silent');
            const zero = spoken === 2 && a.output.gain.value === 0 && canceled === 4;
            a.masterVolume = 0.42;
            return muted && restored && zero;
        } finally {
            Object.assign(synth, original);
        }
    });
    await check('GG3D-09 repair pointer capture and repeat rejection', () => {
        const field = id => document.getElementById(id);
        const g = window.GraveGainGame;
        field('btnEnterHub').click();
        document.querySelector('[data-tab=repair]').click();
        const area = field('repairCircuitArea');
        const part = area.querySelector('.component');
        const target = area.querySelector('.terminal');
        part.setPointerCapture = () => {};
        const drag = () => {
            part.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 3 }));
            const bounds = area.getBoundingClientRect();
            part.dispatchEvent(new PointerEvent('pointermove', {
                pointerId: 3, clientX: bounds.left + target.offsetLeft, clientY: bounds.top + target.offsetTop
            }));
        };
        const initial = g.uusd;
        drag();
        drag();
        g.generateRepairMiniGame();
        return g.uusd === initial + 50 && field('btnGenerateCircuit').disabled &&
            window.GraveGainSaveSystem.load().repairCalibrated === true && !area.querySelector('.component');
    });
    await command('Page.reload');
    await delay(400);
    await waitForGame();
    await check('GG3D-09 reward stays claimed across reload', () => {
        document.getElementById('btnEnterHub').click();
        return window.GraveGainGame.uusd === 300 && document.getElementById('btnGenerateCircuit').disabled;
    });

    await evaluate(() => {
        const g = window.GraveGainGame;
        window.ggTestHelp = window.GigglesHelpDraft;
        window.GigglesHelpDraft = undefined;
        document.getElementById('mainMenuScreen').classList.add('hidden');
        document.getElementById('hubScreen').classList.add('hidden');
        document.getElementById('gameMain').classList.remove('hidden');
        g.initRun('human', 'mage');
        g.isPaused = true;
    });

    await check('GG3D-02 sand, wall and out-of-map classification', () => {
        const physics = new window.GraveGainPhysicsController();
        const tilemap = { gridSize: 3, grid: [[0, 0, 0], [0, 6, 0], [0, 1, 0]] };
        const entity = { x: 24, y: 72, radius: 7 };
        physics.moveEntityWithCollision(entity, 48, 0, tilemap);
        const shot = new window.GraveGainProjectile(24, 18, 72, 480, 0, 0, 20, true);
        shot.update(0.1, tilemap);
        const passed = !shot.dead && entity.x === 72;
        shot.update(0.1, tilemap);
        const blocked = shot.dead && physics.isColliding(-1, 72, 0, tilemap);
        shot.dispose();
        return passed && blocked;
    });
    await check('GG3D-05 ranged props, enemy projectile exclusion and disposal', () => {
        const g = window.GraveGainGame;
        const crate = new window.GraveGainDungeonProp(-240, -240);
        const chest = new window.GraveGainDungeonProp(-340, -340, 'chest');
        let textureDisposals = 0;
        crate.group3d.children[0].material.map.addEventListener('dispose', () => { textureDisposals++; });
        g.props.push(crate, chest);
        const shot = (x, dmg, isPlayer, type) => ({ x, y: 18, z: x, radius: 8, dmg, isPlayer, type });
        g.checkProjectileImpact(shot(-240, 50, false, 'magic'));
        if (crate.hp !== 15) return false;
        const dart = shot(-240, 14, true, 'chem');
        g.checkProjectileImpact(dart);
        if (!dart.dead || crate.broken || crate.hp !== 1) return false;
        g.checkProjectileImpact(shot(-240, 14, true, 'chem'));
        g.checkProjectileImpact(shot(-340, 26, true, 'magic'));
        crate.destroy();
        return crate.broken && chest.broken && textureDisposals === 1;
    });
    await check('GG3D-04 Arcane Bolt steers toward visible enemies and preserves aim at props', () => {
        const g = window.GraveGainGame;
        const saved = { enemies: g.enemies, props: g.props, dungeon: g.dungeon };
        try {
            g.dungeon = { gridSize: 5, grid: Array.from({ length: 5 }, () => Array(5).fill(0)) };
            g.enemies = [{ x: 120, y: 91, hp: 20 }];
            g.props = [{ x: 90, z: 72, radius: 16, broken: false }];
            const shot = { x: 24, y: 18, z: 72, vx: 400, vy: 0, vz: 0, radius: 8 };
            g.steerArcaneBolt(shot, 0.1);
            if (shot.vz !== 0) return false;
            g.props = [];
            g.dungeon.grid[1][1] = 1;
            g.steerArcaneBolt(shot, 0.1);
            if (shot.vz !== 0) return false;
            g.dungeon.grid[1][1] = 0;
            g.steerArcaneBolt(shot, 0.1);
            return shot.vz > 0 && Math.abs(Math.hypot(shot.vx, shot.vz) - 400) < 0.0001;
        } finally {
            Object.assign(g, saved);
        }
    });
    await check('GG3D-04 advertised class actions with resource and cooldown', () => {
        const g = window.GraveGainGame;
        const player = g.player;
        const enemy = { x: player.x, y: player.y - 40, hp: 1000, maxHp: 1000 };
        const original = g.enemies;
        const fracture = window.GraveGainEnemyVoxels.fracture;
        g.enemies = [enemy];
        window.GraveGainEnemyVoxels.fracture = () => {};
        try {
            for (const type of ['warrior', 'mage', 'support', 'tank']) {
                player.classType = type;
                player.classCooldown = 0;
                player.stamina = 100;
                const hp = enemy.hp;
                if (!g.triggerClassAbility() || player.stamina !== 70 || enemy.hp >= hp || g.triggerClassAbility()) return false;
                if (type === 'mage') {
                    const afterFirstMeteor = enemy.hp;
                    g.updateCombatEffects(0.25);
                    if (enemy.hp !== afterFirstMeteor - 15 || g.meteorImpacts.length !== 1) return false;
                    g.updateCombatEffects(0.25);
                    if (enemy.hp !== afterFirstMeteor - 30 || g.meteorImpacts.length !== 0) return false;
                }
            }
            player.classType = 'mage';
            player.secondaryCooldown = 0;
            if (!g.triggerClassAbility(true) || enemy.stunTime < 1.5) return false;
            player.classType = 'support';
            player.hp = 40;
            player.secondaryCooldown = 0;
            return g.triggerClassAbility(true) && player.hp === 60 && enemy.poisonTime === 3;
        } finally {
            g.enemies = original;
            window.GraveGainEnemyVoxels.fracture = fracture;
        }
    });
    await check('GG3D-03 and GG3D-10 damage perks, buffs, campaign multiplier and impact', () => {
        const g = window.GraveGainGame;
        const enemy = { hp: 250, maxHp: 250, x: 0, y: 0 };
        const random = Math.random;
        const saved = window.GraveGainEnemyVoxels.fracture;
        const impact = { x: 1, y: 18, z: 2 };
        const player = g.player;
        let passedImpact;
        try {
            window.GraveGainEnemyVoxels.fracture = (...args) => { passedImpact = args[5]; };
            Math.random = () => 0;
            g.currentMission = { id: 1 };
            g._campaignDmgMult = 2;
            player.classType = 'warrior';
            player.hp = 60;
            player.perks = ['vampiric', 'critfury', 'pyromancy', 'frostbite', 'magnet'].map(id => ({ id }));
            g.applyHitToEnemy(enemy, 10, { x: 1, z: 0 }, impact);
            return enemy.hp === 190 && player.hp === 69 && enemy.chillTime === 3 && enemy.burnTime === 3 &&
                passedImpact === impact && g.pickupRange() === 336;
        } finally {
            Math.random = random;
            g.currentMission = null;
            player.perks = [];
            window.GraveGainEnemyVoxels.fracture = saved;
        }
    });
    await check('GG3D-03 remaining perks and level-up acquisition', () => {
        const g = window.GraveGainGame;
        const p = g.player;
        const worldEnemies = g.enemies;
        const random = Math.random;
        const fracture = window.GraveGainEnemyVoxels.fracture;
        const perks = window.GraveGainGameData.RoguelikePerks;
        const equip = (...ids) => { p.perks = perks.filter(perk => ids.includes(perk.id)); };
        try {
            Math.random = () => 0.99;
            window.GraveGainEnemyVoxels.fracture = () => {};
            g.enemies = [];
            p.classType = 'warrior';
            const damage = { hp: 100, maxHp: 100, x: 0, y: 0 };
            equip('goldrush');
            g.gold = 200;
            g.applyHitToEnemy(damage, 20, { x: 1, z: 0 });
            if (damage.hp !== 78) return false;

            equip('executioner', 'lightning');
            const nearby = { hp: 100, maxHp: 100, x: 0, y: 10 };
            damage.hp = 28;
            g.enemies = [nearby];
            g.applyHitToEnemy(damage, 10, { x: 1, z: 0 });
            if (damage.hp !== 0 || nearby.hp !== 82) return false;
            damage.hp = 28;
            damage.isBoss = true;
            g.applyHitToEnemy(damage, 10, { x: 1, z: 0 });
            if (damage.hp !== 18) return false;

            equip('orb_havoc', 'alchemical', 'overclock', 'magnet');
            nearby.x = p.x + 45;
            nearby.y = p.y;
            nearby.radius = 12;
            nearby.hp = 100;
            g.updateCombatEffects(0.01);
            if (!g.perkOrb || nearby.hp !== 75) return false;
            g.updateCombatEffects(0.01);
            if (nearby.hp !== 75) return false;
            const defeated = { hp: 0, x: nearby.x, y: nearby.y, destroy() {} };
            g.enemies.push(defeated);
            const before = g.gold;
            g.collectDefeatedEnemies();
            if (p.overclockTime !== 4 || nearby.poisonTime !== 3 || g.gold !== before + 21) return false;
            g.updateCombatEffects(1);
            if (p.overclockTime !== 3 || nearby.hp !== 69) return false;

            const normal = new window.GraveGainPlayerEntity('elf', 'warrior');
            const buffed = new window.GraveGainPlayerEntity('elf', 'warrior');
            buffed.perks = perks.filter(perk => ['swift', 'ironclad'].includes(perk.id));
            const input = { keys: { KeyW: true, ShiftLeft: true } };
            const physics = new window.GraveGainPhysicsController();
            normal.update(0.1, input, physics);
            buffed.update(0.1, input, physics);
            if (Math.abs(buffed.vy / normal.vy - 1.25) > 1e-6 || buffed.stamina <= normal.stamina) return false;
            normal.takeDamage(20);
            buffed.takeDamage(20);
            if (Math.abs((buffed.maxHp - buffed.hp) / (normal.maxHp - normal.hp) - 0.8) > 1e-6) return false;

            p.perks = perks.filter(perk => perk.id !== 'titan');
            const maxHp = p.maxHp;
            g.triggerLevelUp();
            const titan = document.querySelector('[data-perk=titan]');
            if (!titan) return false;
            titan.click();
            titan.click();
            return p.maxHp === maxHp + 50 && p.hp === p.maxHp &&
                p.perks.filter(perk => perk.id === 'titan').length === 1;
        } finally {
            Math.random = random;
            g.enemies = worldEnemies;
            p.perks = [];
            window.GraveGainEnemyVoxels.fracture = fracture;
        }
    });
    await check('GG3D-03/04 Warrior combo finisher and Cleave wider arc', () => {
        const g = window.GraveGainGame;
        const p = g.player;
        const old = { enemies: g.enemies, props: g.props, hit: g.applyHitToEnemy };
        const near = { x: p.x, y: p.y - 50 };
        const flank = { x: p.x + 75, y: p.y - 15 };
        const hits = [];
        try {
            p.classType = 'warrior';
            g.camera3d.rotation.set(0, 0, 0);
            g.lastSwingAt = -Infinity;
            g.enemies = [near, flank];
            g.props = [];
            g.applyHitToEnemy = (enemy, damage) => { hits.push({ enemy, damage }); };
            for (let i = 0; i < 3; i++) {
                g.swingTime = 0;
                g.triggerMeleeAttack();
            }
            if (hits.length !== 3 || hits[0].damage !== 20 || hits[2].damage !== 30) return false;
            p.perks = [{ id: 'cleave' }];
            g.swingTime = 0;
            g.triggerMeleeAttack();
            return hits.some(hit => hit.enemy === flank);
        } finally {
            g.enemies = old.enemies;
            g.props = old.props;
            g.applyHitToEnemy = old.hit;
            p.perks = [];
        }
    });
    await check('GG3D-12 hold-to-jetpack, glide and edge-triggered dwarf double jump', () => {
        const input = { keys: { Space: true } };
        const physics = new window.GraveGainPhysicsController();
        const p = race => new window.GraveGainPlayerEntity(race, 'warrior');
        const human = p('human');
        human.update(0.016, input, physics);
        if (!input.keys.Space || human.grounded) return false;
        const stamina = human.stamina;
        human.update(0.016, input, physics);
        if (human.stamina >= stamina) return false;
        const elf = p('elf');
        elf.grounded = false;
        elf.yElevation = 100;
        elf.platVy = -200;
        elf.update(0.016, input, physics);
        if (elf.platVy !== -88) return false;
        const dwarf = p('dwarf');
        dwarf.update(0.016, input, physics);
        dwarf.update(0.016, input, physics);
        if (dwarf.doubleJumpsLeft !== 1) return false;
        input.keys.Space = false;
        dwarf.update(0.016, input, physics);
        input.keys.Space = true;
        dwarf.update(0.016, input, physics);
        return dwarf.doubleJumpsLeft === 0 && dwarf.platVy > 200;
    });
    await check('GG3D-06/07 boss event, teardown restoration, level-up blocks pause', () => {
        const g = window.GraveGainGame;
        const aaa = window.GraveGainAAA;
        let slain = 0;
        aaa.on('bossDown', () => { slain++; });
        g.setGameSpeed(1.5);
        g.activeBoss = { hp: 25 };
        g.clearDungeon();
        if (slain || g.gameSpeed !== 1.5) return false;
        const boss = { hp: 0, isBoss: true, x: g.player.x, y: g.player.y, destroy() {} };
        g.player.xpNext = 10000;
        g.activeBoss = boss;
        g.enemies.push(boss);
        g.collectDefeatedEnemies();
        if (slain !== 1 || g.gameSpeed !== 0.3) return false;
        g.clearDungeon();
        if (g.gameSpeed !== 1.5) return false;
        g.initRun('human', 'mage');
        g.triggerLevelUp();
        for (const code of ['KeyP', 'Escape', 'KeyW', 'KeyQ', 'KeyF']) {
            window.dispatchEvent(new KeyboardEvent('keydown', { code }));
        }
        const blocked = g.isPaused && document.getElementById('pauseScreen').classList.contains('hidden') &&
            !g.input.keys.KeyW && !g.input.keys.KeyQ && !g.input.keys.KeyF;
        document.querySelector('.perk-card')?.click();
        return blocked && !g.isPaused;
    });

    await check('GG3D-06 boss slow motion restores after its normal timer', async () => {
        const g = window.GraveGainGame;
        g.setGameSpeed(1.25);
        window.GraveGainAAA.emit('bossDefeated', { boss: { hp: 0, isBoss: true } });
        if (g.gameSpeed !== 0.3) return false;
        await new Promise(done => setTimeout(done, 1450));
        return g.gameSpeed === 1.25;
    });

    await check('GG3D-10/13 dialogue pauses and mission completion persists once', () => {
        const g = window.GraveGainGame;
        let events = 0;
        window.GraveGainAAA.on('missionComplete', () => { events++; });
        g.currentMission = {
            id: 1, objectives: [{ current: 1, count: 1 }], rewardGold: 30,
            dialogueAfter: [{ speaker: 'Guide', text: 'Extraction' }]
        };
        const before = g.gold;
        g.checkMissionComplete();
        g.checkMissionComplete();
        const blocked = !g.canPlay();
        g.togglePause();
        if (!blocked || !document.getElementById('pauseScreen').classList.contains('hidden')) return false;
        document.getElementById('btnSkipAllDialogue').click();
        return events === 1 && g.gold === before + 30 && g.isStoryMissionUnlocked(2) &&
            !g.isStoryMissionUnlocked(3) && !document.getElementById('gameOverScreen').classList.contains('hidden');
    });
    await check('GG3D-13 campaign boss floor selection, mission unlock on the campaign UI', () => {
        const g = window.GraveGainGame;
        const generator = g.generator;
        const first = generator.generate(3, 'stone_crypt', false);
        const second = generator.generate(2, 'stone_crypt', true);
        g.renderStoryMissionsList();
        return first.rooms.every(room => room.type !== 'boss') &&
            second.rooms.some(room => room.type === 'boss') &&
            document.querySelector('[data-mission-id="2"]').classList.contains('mission-unlocked') &&
            document.querySelector('[data-mission-id="3"]').classList.contains('mission-locked');
    });
    const geometryCounts = [];
    for (const [width, height] of [[320, 568], [390, 844], [667, 375]]) {
        await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
        await command('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
        await evaluate(() => {
            const g = window.GraveGainGame;
            document.getElementById('settingsTouchMode').value = 'always';
            g.applyPlayerSettings();
            document.getElementById('gameOverScreen').classList.add('hidden');
            document.getElementById('gameMain').classList.remove('hidden');
            g.selectedStoryMissionId = null;
            g.initRun('dwarf', 'tank');
        });
        await check('GG3D-11 mobile Help and HUD at ' + width + 'x' + height, () => {
            const bounds = id => document.getElementById(id).getBoundingClientRect();
            const help = bounds('ggHelpButton');
            const mini = bounds('mobileMiniHud');
            const pause = bounds('mobilePauseBtn');
            const fits = [...document.getElementById('mobileMiniHud').children].every(child => {
                const rect = child.getBoundingClientRect();
                return rect.width === 0 || (rect.left >= mini.left && rect.right <= mini.right);
            });
            const klass = bounds('mobileClassAbilityBtn');
            const potion = bounds('mobilePotionBtn');
            const pass = help.width > 0 && mini.height > 0 && pause.width > 0 && fits &&
                help.top >= mini.bottom && help.right < pause.left && help.bottom <= innerHeight &&
                klass.width >= 44 && potion.right <= klass.left;
            if (!pass) throw new Error(JSON.stringify({ mini, help, pause, klass, potion, fits,
                childRects: [...document.getElementById('mobileMiniHud').children].map(child => child.getBoundingClientRect())
            }));
            return true;

        });
        if (width === 390) {
            await check('Portrait collision blocks a long step and allows wall sliding', () => {
                const g = window.GraveGainGame;
                const dungeon = { gridSize: 4, grid: [
                    [0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]
                ] };
                const player = { x: 31, y: 72, radius: g.player.radius };
                g.physics.moveEntityWithCollision(player, 96, 12, dungeon);
                return player.x < 48 && player.y === 84;
            });
            await evaluate(() => document.getElementById('aaaTitlecard').click());
            const start = { x: 350, y: 290 };
            const yaw = await evaluate(({ x, y }) => {
                if (document.elementFromPoint(x, y)?.id !== 'mobileTouchLookZone') {
                    throw new Error('Swipe start hit ' + document.elementFromPoint(x, y)?.outerHTML.slice(0, 200));
                }
                return window.GraveGainGame.player.yaw;
            }, start);
            await command('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
            await command('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 165, y: start.y }] });
            await command('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            assert(await evaluate(initial => window.GraveGainGame.player.yaw - initial > 2.5, yaw),
                'A half-screen portrait swipe can turn to face a rear attacker');
            console.log('PASS portrait touch swipe');

            await check('Portrait shield parry shows a distinct guard cue', () => {
                const g = window.GraveGainGame;
                const hp = g.player.hp;
                g.player.isBlocking = true;
                g.player.parryWindow = 0.2;
                g.player.takeDamage(20);
                const crosshair = document.getElementById('hudCrosshair');
                g.player.isBlocking = false;
                return g.player.hp === hp && crosshair.classList.contains('guard') &&
                    !crosshair.classList.contains('hit');
            });

            await check('Endless portal descends and leaves campaign state empty', () => {
                const g = window.GraveGainGame;
                const dungeon = g.dungeon;
                const room = g.getDescentRoom();
                g.player.x = room.cx * 48 + 24;
                g.player.y = room.cy * 48 + 24;
                g.update(0.016);
                return g.floorIndex === 2 && g.dungeon !== dungeon && g.currentMission === null &&
                    g.player.x === g.dungeon.spawnRoom.cx * 48 + 24 &&
                    g.player.y === g.dungeon.spawnRoom.cy * 48 + 24;
            });
            const point = await evaluate(() => {
                window.GigglesHelpDraft = window.ggTestHelp;
                const rect = document.getElementById('ggHelpButton').getBoundingClientRect();
                return { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) };
            });
            await command('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
            await command('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            await check('GG3D-11 actual emulated touch opens Help', () => !!document.getElementById('gigglesHelpDraft'));
            await evaluate(() => { window.GigglesHelpDraft = undefined; });
        }
        geometryCounts.push(await evaluate(() => {
            const g = window.GraveGainGame;
            const sprite = new window.GraveGainLootItem(g.player.x, g.player.y);
            g.scene.add(sprite.group3d);
            g.loot.push(sprite);
            g.render();
            g.gameOver(false);
            g.render();
            if (g.enemies.length || g.props.length || g.loot.length || g.projectiles.length || g.weaponGroup) {
                throw new Error('stale entities after game over');
            }
            return g.renderer.info.memory.geometries;
        }));

    }
    assert(Math.max(...geometryCounts) - Math.min(...geometryCounts) <= 2, 'GPU geometries accumulated: ' + geometryCounts);
    console.log('PASS three run/restart teardown cycles, renderer geometry counts ' + geometryCounts.join(', '));
    await command('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await check('GG3D-13 actual campaign menu deployment, dialogue, and return to hub', () => {
        const g = window.GraveGainGame;
        const field = id => document.getElementById(id);
        field('btnGoToMenu').click();
        field('btnStoryMode').click();
        g.selectStoryMission(1);
        field('btnStartStoryMission').click();
        document.querySelector('.race-btn[data-race=human]')?.click();
        field('btnRaceNext').click();
        document.querySelector('.class-btn[data-class=warrior]')?.click();
        field('btnClassNext').click();
        const banners = [];
        const showBanner = g.combatText.showBanner;
        g.combatText.showBanner = function (text, ...args) {
            banners.push(text);
            return showBanner.call(this, text, ...args);
        };
        try {
            field('btnCharSelectStart').click();
        } finally {
            g.combatText.showBanner = showBanner;
        }
        if (!banners.some(text => text.includes('LZ CRASH SITE')) ||
            banners.some(text => text.includes('[object Object]'))) return false;
        if (g.currentMission?.id !== 1 || g.activeBoss || g.canPlay() ||
            field('dialogueSpeaker').textContent !== 'Valley Net' || g.enemies.length !== 15) return false;
        if (g.currentMission.secondaryObjective?.id !== 'tutorial_flawless') return false;
        field('btnSkipAllDialogue').click();
        if (!g.canPlay()) return false;
        const objective = g.currentMission.objectives[0];
        objective.current = 2;
        const portal = g.dungeon.rooms.find(room => room.type === 'safespace');
        g.player.x = portal.cx * 48 + 24;
        g.player.y = portal.cy * 48 + 24;
        g.update(0.016);
        g.setControlMode('turnbased');
        g.executeTurnAction('wait');
        if (g.floorIndex !== 1 || objective.current !== 2 || g.getDescentRoom()) return false;
        field('btnReturnToHub').click();
        return !field('hubScreen').classList.contains('hidden') &&
            field('btnGenerateCircuit').disabled && g.dungeon === null;
    });
    await check('GG3D-13 field and combat secondary objectives are distinct', () => {
        const g = window.GraveGainGame;
        const field = id => document.getElementById(id);
        field('hubScreen').classList.add('hidden');
        field('gameMain').classList.remove('hidden');
        g.selectedStoryMissionId = null;
        g.initRun('human', 'warrior');
        const layer = g.secondaryObjectives;
        const configure = (id, count) => {
            g.currentMission = { id: 1, secondaryObjective: { id, desc: id, count, current: 0 } };
            layer.build();
            return g.currentMission.secondaryObjective;
        };
        for (const id of ['anchor_breaker', 'forge_cache', 'vent_sealer', 'memorial_lights', 'laser_designation']) {
            const goal = configure(id, 2);
            const target = g.props.find(prop => prop.objectiveId === id);
            if (!target) return false;
            g.player.x = target.x;
            g.player.y = target.z;
            if (id === 'anchor_breaker') {
                if (layer.interact()) return false;
                g.breakProp(target);
            } else if (!layer.interact()) return false;
            g.breakProp(target);
            if (goal.current !== 1) return false;
        }
        let goal = configure('skull_hunter', 8);
        layer.onKill({ type: 'skull', detonated: true });
        layer.onKill({ type: 'skeleton' });
        layer.onKill({ type: 'skull' });
        if (goal.current !== 1) return false;
        goal = configure('siege_breaker', 10);
        layer.onKill({ elite: true, isBoss: true });
        layer.onKill({ elite: true, isBoss: false });
        if (goal.current !== 1) return false;
        g.leaveRun(false);
        return layer.waves.length === 0 && field('btnMissionInteract').classList.contains('hidden');
    });
    await check('GG3D-13 optional Titan waves and Lucifer conduit phases', () => {
        const g = window.GraveGainGame;
        const layer = g.secondaryObjectives;
        const progress = window.GraveGainStoryEngine.getProgress();
        progress.completedMissions = [1, 2, 3, 4, 5, 6, 7, 8, 9];
        window.GraveGainStoryEngine.saveProgress(progress);
        document.getElementById('mainMenuScreen').classList.add('hidden');
        document.getElementById('gameMain').classList.remove('hidden');
        g.selectedStoryMissionId = 9;
        g.initRun('human', 'warrior');
        document.getElementById('btnSkipAllDialogue').click();
        const titan = g.activeBoss;
        const gate = g.props.find(prop => prop.interaction?.gauntlet);
        if (!titan || titan.campaignShield || !gate) return false;
        g.player.x = gate.x;
        g.player.y = gate.z;
        if (!layer.interact() || !titan.campaignShield) return false;
        g.player.x = titan.x;
        g.player.y = titan.y;
        layer.updateGauntlet();
        for (let i = 0; i < 3; i++) {
            if (layer.waves.length !== 3 + i) return false;
            layer.waves.forEach(enemy => { enemy.hp = 0; });
            layer.updateGauntlet();
        }
        if (g.currentMission.secondaryObjective.current !== 3 || titan.campaignShield) return false;
        g.selectedStoryMissionId = 10;
        g.initRun('human', 'warrior');
        document.getElementById('btnSkipAllDialogue').click();
        if (!g.activeBoss) return false;
        layer.onBossPhase(1);
        layer.onBossPhase(2);
        const conduits = g.props.filter(prop => prop.objectiveId === 'conduit_overload');
        conduits.forEach(prop => g.breakProp(prop));
        const success = conduits.length === 3 && g.currentMission.secondaryObjective.current === 3;
        g.leaveRun(false);
        return success;
    });
    await check('GG3D-06 abandon cancels an allocated turn and clears the weapon', () => {
        const g = window.GraveGainGame;
        document.getElementById('mainMenuScreen').classList.add('hidden');
        document.getElementById('gameMain').classList.remove('hidden');
        g.selectedStoryMissionId = null;
        g.initRun('elf', 'mage');
        g.setControlMode('turnbased');
        g.executeTurnAction('wait');
        if (!g.turnTimer || !g.isTurnProcessing) return false;
        document.getElementById('btnAbandon').click();
        return g.turnTimer === null && !g.isTurnProcessing && g.weaponGroup === null &&
            document.getElementById('gameMain').classList.contains('hidden');
    });
    assert.deepEqual(errors, [], 'uncaught browser exceptions');
    assert.deepEqual(consoleErrors, [], 'game console errors');
    assert.deepEqual(failures, [], 'failed browser requests');
    console.log('PASS browser exception, console, and request audit');
} finally {
    ws?.close();
    browser.kill();
    server.close();
    await delay(500);
    await rm(profile, { recursive: true, force: true, maxRetries: 3 }).catch(() => {});
}
