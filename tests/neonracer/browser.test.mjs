import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
let playwright;
try {
    playwright = require('playwright');
} catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    playwright = require('../../../GiveGigs/v7/node_modules/playwright');
}

const root = fileURLToPath(new URL('../../', import.meta.url));
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };

test('Neon Racer browser regressions', async t => {
    const server = createServer(async (req, res) => {
        const file = resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
        try {
            assert.ok(file.startsWith(resolve(root) + sep));
            const body = await readFile(file);
            res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream');
            res.end(body);
        } catch {
            res.writeHead(404).end();
        }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => server.close());

    const browser = await playwright.chromium.launch({
        executablePath: process.env.NEON_CHROMIUM || undefined,
        args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    });
    t.after(() => browser.close());

    async function open(options = {}, forceFallback = false) {
        const page = await browser.newPage(options);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
        page.on('requestfailed', request => errors.push(request.url() + ' ' + request.failure().errorText));
        if (forceFallback === 'missing') {
            await page.route('**/three-r128.min.js', route =>
                route.fulfill({ contentType: 'text/javascript', body: '' }));
        } else if (forceFallback) {
            await page.addInitScript(() => {
                const getContext = HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext = function (type, ...args) {
                    if (type.includes('webgl')) return null;
                    return getContext.call(this, type, ...args);
                };
            });
        }
        // Advance simulation explicitly inside each assertion when deterministic steps are needed.
        await page.addInitScript(() => {
            window.requestAnimationFrame = () => 1;
            window.cancelAnimationFrame = () => {};
        });
        await page.goto('http://127.0.0.1:' + server.address().port + '/games/neonracer/index.html');
        return { page, errors };
    }

    await t.test('Focused start button supports native Space activation', async () => {
        const { page, errors } = await open({}, true);
        await page.locator('#TEMPLATE-4weird-start-btn').focus();
        await page.keyboard.press('Space');
        assert.equal(await page.evaluate(() => gameState), 'playing');
        assert.deepEqual(errors.filter(message => !message.includes('Error creating WebGL context')), []);
        await page.close();
    });

    await t.test('Nitro readiness cues once per transition', async () => {
        const { page, errors } = await open({}, true);
        await page.locator('#TEMPLATE-4weird-start-btn').click();
        const result = await page.evaluate(() => {
            const sounds = [];
            const original = playSfx;
            playSfx = kind => sounds.push(kind);
            nitroCharge = 0.44;
            updateHudDOM();
            nitroCharge = 0.45;
            updateHudDOM();
            updateHudDOM();
            const ready = buffNitroEl.classList.contains('ready');
            const readyLabel = buffNitroLabel.textContent;
            const touchReady = touchNitroBtn.getAttribute('aria-disabled');
            touchNitroBtn.click();
            const spent = nitroTimer > 0 && nitroCharge === 0;
            updateHudDOM();
            const activeLabel = buffNitroLabel.textContent;
            const touchActive = touchNitroBtn.getAttribute('aria-disabled');
            nitroTimer = 0;
            nitroCharge = 0.5;
            updateHudDOM();
            playSfx = original;
            return { ready, spent, readyLabel, activeLabel, touchReady, touchActive, cues: sounds.filter(kind => kind === 'nitroReady').length };
        });
        assert.deepEqual(result, { ready: true, spent: true, readyLabel: '🔥 NITRO READY', activeLabel: '🔥 NITRO ACTIVE', touchReady: 'false', touchActive: 'true', cues: 2 });
        assert.deepEqual(errors.filter(message => !message.includes('Error creating WebGL context')), []);
        await page.close();
    });

    await t.test('WebGL resources, shield cleanup, fair spawns and crash lifecycle', async () => {
        const { page, errors } = await open({ viewport: { width: 1100, height: 720 } });
        const result = await page.evaluate(() => {
            const check = (value, detail) => { if (!value) throw new Error(detail); };
            check(useWebGL, 'Expected a real WebGL renderer');
            renderScene(1 / 60);
            const memory = () => JSON.stringify(renderer.info.memory);
            // Upload shared assets on demand before measuring steady-state counts.
            const layer = [createEnemyMesh('swapper', 0xff2a85), createEnemyMesh('van', 0xff2a85),
                createCoinMesh(), ...['speed', 'slow', 'shield', 'magnet'].map(createPowerUpMesh)];
            for (const mesh of layer) scene.add(mesh);
            renderer.render(scene, camera);
            for (const mesh of layer) removeEntityMesh(mesh);
            const oldGlow = playerUnderglow.material.map;
            let glowDisposed = 0, sharedDisposed = 0;
            oldGlow.addEventListener('dispose', () => glowDisposed++);
            for (const resource of [sharedGeo.enemyBody, sharedGeo.spark, sharedMat.headlightBeam, spriteTextures.puShield]) {
                resource.addEventListener('dispose', () => sharedDisposed++);
            }
            const round = () => {
                openGarage('start');
                const cards = document.querySelectorAll('.garage-cars-grid button');
                cards[1].click();
                check(garageState.equippedCar === CAR_SKINS[1].id, 'Garage swap failed');
                renderScene(1 / 60);
                document.querySelector('.garage-cars-grid button').click();
                check(garageState.equippedCar === CAR_SKINS[0].id, 'Garage swap back failed');
                closeGarage();
                startGame();
                spawnEnemy(); spawnCoinLine(); spawnPowerUp();
                const enemy = enemies[0];
                enemy.x = player.x;
                enemy.z = PLAYER_Z;
                shieldActive = true;
                update();
                check(enemy.blasted && !shieldActive, 'Shield must absorb the impact');
                renderScene(1 / 60);
                const firstBurst = burstParticles[0].batch.material;
                let disposed = 0;
                firstBurst.addEventListener('dispose', () => disposed++);
                spawnBurst(0, 1, PLAYER_Z, 0xffffff, 70);
                check(disposed === 0, 'Partial eviction disposed a live burst material');
                spawnBurst(0, 1, PLAYER_Z, 0xffffff, 22);
                check(disposed === 1 && burstParticles.length === 90, 'Fully evicted burst must dispose once');
                updateBurstParticles(0, 40);
                check(!burstParticles.length, 'Expired burst particles remained');
                for (let i = 0; i < 62; i++) update();
                check(!enemies.includes(enemy), 'Shield-blasted enemy leaked');
                startGame();
                renderScene(1 / 60);
                gameState = 'start';
                startScreenEl.classList.remove('hidden');
            };
            garageState.ownedCars.push(CAR_SKINS[1].id);
            Math.random = () => 0.1;
            round();
            const initial = memory();
            for (let i = 0; i < 8; i++) round();
            check(glowDisposed === 1 && sharedDisposed === 0, 'Wrong ownership across repeated resets');
            const final = memory();
            check(final === initial, 'WebGL memory grew: ' + initial + ' to ' + final);
            check(!document.querySelector('#gg-game-select'), 'Unexpected game-select overlay');
            const sunStart = sunMesh.position.y;
            currentZoneIdx = 1;
            renderScene(1 / 60);
            check(sunMesh.position.y < sunStart, 'Zone sun height no longer applies');

            startGame();
            distance = 500;
            check(pathsOverlap(SPAWN_Z, PICKUP_SPEED_RATIO, SPAWN_Z + 30, 0.56, SPAWN_CLEARANCE),
                'A faster pickup can catch a slower car before the player');
            check(!pathsOverlap(SPAWN_Z, 0.56, SPAWN_Z + 30, PICKUP_SPEED_RATIO, SPAWN_CLEARANCE),
                'A separating pair should leave the lane open');
            for (let lane = 0; lane < laneCount; lane++) {
                enemies.push({ lane, targetLane: lane, z: SPAWN_Z, speedRatio: 0.56 });
            }
            spawnCoinLine(); spawnPowerUp(); spawnRoadFeature();
            check(!coinItems.length && !powerUps.length && !roadFeatures.length, 'Spawns entered a blocked lane');
            enemies.pop();
            spawnCoinLine();
            check(coinItems.length && coinItems.every(coin => coin.lane === laneCount - 1), 'No valid coin spawn');
            enemies = [];
            spawnPowerUp(); spawnRoadFeature(); spawnEnemy();
            const occupied = [coinItems[0].lane, powerUps[0].lane, roadFeatures[0].lane, enemies[0].lane];
            check(new Set(occupied).size === occupied.length, 'Spawned objects share a lane');

            coins = 3;
            const bank = garageState.bank;
            gameOver();
            check(gameState === 'crashing' && miamiHudEl.classList.contains('hidden'), 'Crash HUD still visible');
            for (let i = 0; i < 299; i++) updateCrash(1 / 60, 1 / 60);
            check(gameState === 'crashing', 'Crash cut short');
            updateCrash(0.02, 0.02);
            check(gameState === 'gameOver' && garageState.bank === bank + 3, 'Crash did not finish and bank the run');
            restartGame();
            check(gameState === 'playing' && !miamiHudEl.classList.contains('hidden'), 'HUD missing on restart');
            return { initial: JSON.parse(initial), final: JSON.parse(final) };
        });
        t.diagnostic('Three.js memory baseline and repeated-cycle result ' + JSON.stringify(result));
        assert.deepEqual(errors, []);
        await page.close();
    });

    await t.test('portrait touch hit testing, keyboard repeat and host bridge', async () => {
        const { page, errors } = await open({
            viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true
        });
        const gas = page.getByRole('button', { name: 'Accelerate', exact: true });
        const left = page.getByRole('button', { name: 'Steer left', exact: true });
        await page.locator('#open-garage-start-btn').tap();
        assert.equal(await gas.isVisible(), false);
        assert.equal(await page.locator('.tilt-dock').isVisible(), false);
        await page.locator('.neon-racer-btns .steer button').first().dispatchEvent('touchstart');
        assert.equal(await page.evaluate(() => gameState), 'start');
        await page.locator('#close-garage-btn').tap();
        await page.locator('#TEMPLATE-4weird-start-btn').tap();
        assert.equal(await gas.isVisible(), true);
        assert.equal(await page.locator('#hud-speed').innerText(), '137 MPH');
        const before = await page.evaluate(() => player.lane);
        await left.tap();
        assert.equal(await page.evaluate(() => player.lane), before - 1);
        await gas.dispatchEvent('touchstart');
        assert.equal(await page.evaluate(() => gasHeld), true);
        await page.evaluate(() => {
            canvas.dispatchEvent(new TouchEvent('touchstart', { changedTouches: [
                new Touch({ identifier: 5, target: canvas, clientX: 100 })
            ] }));
        });
        assert.equal(await page.evaluate(() => steeringTouch), 5);
        await page.evaluate(() => gameOver());
        assert.equal(await gas.isVisible(), false);
        assert.deepEqual(await page.evaluate(() => [gasHeld, brakeHeld, steeringTouch]), [false, false, null]);
        await page.evaluate(() => updateCrash(0.05, CRASH_DURATION));
        await page.locator('#TEMPLATE-4weird-play-again-btn').tap();
        assert.deepEqual(await page.evaluate(() => [gasHeld, brakeHeld, steeringTouch]), [false, false, null]);

        await page.keyboard.down('w');
        await page.keyboard.down('w');
        assert.deepEqual(await page.evaluate(() => [manualSpeedOffset, keys.KeyW]), [0.5, true]);
        assert.ok(await page.evaluate(() => { update(); return manualSpeedOffset > 0.5; }));
        await page.keyboard.up('w');
        await page.keyboard.down('ArrowDown');
        const braking = await page.evaluate(() => manualSpeedOffset);
        await page.keyboard.down('ArrowDown');
        assert.deepEqual(await page.evaluate(() => [manualSpeedOffset, keys.ArrowDown]), [braking, true]);
        assert.ok(await page.evaluate(previous => { update(); return manualSpeedOffset < previous; }, braking));
        await page.keyboard.up('ArrowDown');

        const host = data => page.evaluate(data => window.postMessage({ version: 1, ...data }, location.origin), data);
        await host({ type: 'pause' });
        await page.waitForFunction(() => hostPaused, null, { polling: 20 });
        assert.equal(await page.evaluate(() => hostPaused), true);
        assert.equal(await gas.isVisible(), false);
        await host({ type: 'resume' });
        await page.waitForFunction(() => !hostPaused, null, { polling: 20 });
        assert.equal(await gas.isVisible(), true);
        await host({ type: 'mute', muted: true });
        await page.waitForFunction(() => muted, null, { polling: 20 });
        assert.deepEqual(await page.evaluate(() => [muted, musicTimer]), [true, null]);
        await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', { data: { type: 'SET_MUTED', muted: false } })));
        assert.equal(await page.evaluate(() => muted), false);
        await page.keyboard.press('p');
        await page.evaluate(() => {
            window.dispatchEvent(new CustomEvent('fourweird-pause'));
            window.dispatchEvent(new CustomEvent('fourweird-resume'));
        });
        assert.equal(await page.evaluate(() => gameState), 'paused');
        assert.equal(await gas.isVisible(), false);
        assert.deepEqual(errors, []);
        await page.close();
    });

    await t.test('offline 2D fallback draws every object and remains playable', async () => {
        for (const mode of ['missing', 'no-context']) {
            const { page, errors } = await open({}, mode);
            await page.locator('#TEMPLATE-4weird-start-btn').click();
            const drawn = await page.evaluate(() => {
                if (useWebGL || !fallbackCtx) throw new Error('Fallback did not boot');
                coinItems = [{ lane: 0, x: -5, z: -22, y: 1, rot: 0 }];
                powerUps = [{ type: 'magnet', lane: 1, x: -2, z: -22, y: 1 }];
                roadFeatures = [
                    { kind: 'speedpad', lane: 3, x: 2, z: -22 },
                    { kind: 'oil', lane: 4, x: 5, z: -22, triggered: true }
                ];
                spawnBurst(0, 1, -22, 0xffffff, 2, 0);
                const result = [];
                for (const method of ['fill', 'stroke', 'fillRect', 'fillText']) {
                    const draw = fallbackCtx[method].bind(fallbackCtx);
                    fallbackCtx[method] = (...args) => {
                        result.push([method, fallbackCtx.fillStyle, fallbackCtx.strokeStyle, fallbackCtx.globalAlpha]);
                        draw(...args);
                    };
                }
                renderFallback2D();
                const initial = distance;
                update();
                if (distance <= initial) throw new Error('Fallback gameplay did not advance');
                if (burstParticles[0].life >= 38) throw new Error('Burst did not advance');
                updateBurstParticles(0, 40);
                if (burstParticles.length) throw new Error('Fallback particles did not expire');
                for (const item of [coinItems[0], powerUps[0], roadFeatures[0]]) {
                    item.x = player.x;
                    item.z = PLAYER_Z;
                }
                update();
                if (coinItems.length || powerUps.length || coins !== 1 || magnetTimer <= 0 || turboTimer <= 0) {
                    throw new Error('Fallback pickup or speed pad did not activate');
                }
                Object.assign(roadFeatures[1], { x: player.x, z: PLAYER_Z, triggered: false });
                update();
                if (oilWobbleTimer <= 0) throw new Error('Fallback oil did not activate');
                return result;
            });
            assert.ok(drawn.some(([op, fill]) => op === 'fill' && fill === '#ffd166'));
            assert.ok(drawn.some(([op, fill]) => op === 'fillText' && fill === '#18102e'));
            assert.ok(drawn.some(([op, , stroke]) => op === 'stroke' && stroke === '#00f5d4'));
            assert.ok(drawn.some(([op, fill, , alpha]) => op === 'fill' && fill === '#080618' && alpha < 1));
            assert.ok(drawn.some(([op, fill, , alpha]) => op === 'fillRect' && fill === '#ffffff' && alpha < 1));
            assert.deepEqual(errors.filter(message => !message.includes('Error creating WebGL context')), []);
            await page.close();
        }
    });
});
