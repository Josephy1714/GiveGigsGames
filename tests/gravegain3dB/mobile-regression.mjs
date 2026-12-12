import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.ARCADE_PLAYWRIGHT_PATH || 'playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    const path = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
    try {
        const data = await readFile(new URL('../..' + path, import.meta.url));
        response.setHeader('Content-Type', types[extname(path)] || 'application/octet-stream');
        response.end(data);
    } catch {
        response.writeHead(404).end();
    }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
    browser = await chromium.launch({
        channel: process.env.ARCADE_CHROMIUM_CHANNEL,
        args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
    page.on('pageerror', error => console.error(error.message));
    page.on('console', message => {
        if (message.text().startsWith('Dungeon deployment failed')) console.error(message.text());
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/games/gravegain3dB/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.GraveGainGame);
    await page.locator('#btnPlay').tap();
    const bonus = page.locator('#bossArmoryWeapon');
    assert.equal(await bonus.isDisabled(), true);
    assert.deepEqual(await bonus.locator('option').allTextContents(), ['Standard loadout']);
    assert.match(await page.locator('#bossArmoryHint').innerText(), /Defeat a boss/);

    await page.evaluate(() => {
        localStorage.setItem('gravegain3dB:bossArmory:v1', JSON.stringify(['goblin']));
        window.GraveGainGame.refreshBossArmory();
    });
    assert.equal(await bonus.isEnabled(), true);
    assert.ok((await bonus.boundingBox()).height >= 44);
    await bonus.scrollIntoViewIfNeeded();
    assert.equal(await bonus.evaluate(select => {
        const rect = select.getBoundingClientRect();
        return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === select;
    }), true);
    await bonus.selectOption('goblin');
    await bonus.selectOption('');
    assert.equal(await bonus.inputValue(), '');
    await bonus.selectOption('goblin');
    await page.evaluate(() => window.GraveGainGame.refreshBossArmory());
    assert.equal(await bonus.inputValue(), 'goblin');
    await page.evaluate(() => {
        const game = window.GraveGainGame;
        window.deployProfile = {};
        for (const key of ['initRun', 'buildDungeonLayer', 'render', 'update']) {
            window.deployProfile[key] = [];
            const original = game[key];
            game[key] = function (...args) {
                if (key === 'initRun') {
                    window.loadingBeforeInit = document.getElementById('deploymentLoading').open;
                }
                const start = performance.now();
                try { return original.apply(this, args); }
                finally { window.deployProfile[key].push(performance.now() - start); }
            };
        }
    });
    await page.locator('#btnCharSelectStart').tap({ timeout: 60000 });
    await page.waitForFunction(() => !document.getElementById('deploymentLoading').open);
    assert.equal(await page.locator('#deploymentError').isVisible(), false, 'Deployment should succeed');
    await page.waitForFunction(() => window.deployProfile.initRun?.length === 1);
    assert.equal(await page.evaluate(() => window.loadingBeforeInit), true);
    assert.equal(await page.locator('#deploymentLoading').isVisible(), false);
    assert.ok(await page.evaluate(() => window.GraveGainGame.weaponInventory.some(weapon => weapon.rollId === 'boss:1:goblin')));
    const frozen = await page.evaluate(async () => {
        const game = window.GraveGainGame;
        const { marker } = game.starterCache;
        Object.assign(game.player, { x: marker.x, y: marker.y, yElevation: 0 });
        game.updateStarterCacheHUD();
        const visible = game.cacheDialog.open;
        const before = window.deployProfile.update.length;
        const x = game.player.x;
        game.input.keys.KeyW = true;
        await new Promise(resolve => setTimeout(resolve, 400));
        game.input.keys.KeyW = false;
        return { visible, simulationTicks: window.deployProfile.update.length - before, x, finalX: game.player.x };
    });
    assert.equal(frozen.visible, true);
    assert.equal(frozen.simulationTicks, 0);
    assert.equal(frozen.x, frozen.finalX);
    const potions = await page.evaluate(() => window.GraveGainGame.player.potions);
    await page.keyboard.press('q');
    assert.equal(await page.evaluate(() => window.GraveGainGame.player.potions), potions);
    await page.locator('#starterCacheLeave').tap();
    await page.waitForFunction(() => !window.GraveGainGame.cacheDialog.open);
    const ticks = await page.evaluate(() => window.deployProfile.update.length);
    await page.waitForFunction(previous => window.deployProfile.update.length >= previous + 5, ticks);
    console.log(await page.evaluate(() => Object.fromEntries(Object.entries(window.deployProfile).map(([key, values]) => [key, values.slice(0, 8)]))));
    await page.locator('.mobile-extra-actions summary').tap();
    assert.equal(await page.locator('#mobileWeaponNextBtn').isVisible(), true);
    await page.locator('.mobile-extra-actions summary').tap();
    assert.equal(await page.locator('#mobileWeaponNextBtn').isVisible(), false);
    await page.evaluate(() => {
        const game = window.GraveGainGame;
        game.player.x += 80;
        game.updateStarterCacheHUD();
        game.player.x -= 80;
        game.updateStarterCacheHUD();
    });
    const inventory = await page.evaluate(() => window.GraveGainGame.weaponInventory.length);
    await page.locator('#starterWeaponCache button').first().tap();
    assert.equal(await page.evaluate(() => window.GraveGainGame.weaponInventory.length), inventory + 1);
    assert.equal(await page.locator('#starterWeaponCache').isVisible(), false);
    console.log('Dungeon Gunner mobile regressions passed.');
} finally {
    await browser?.close();
    server.close();
}
