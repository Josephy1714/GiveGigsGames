import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.ARCADE_PLAYWRIGHT_PATH || 'playwright');
const root = fileURLToPath(new URL('../../', import.meta.url));
const browser = await chromium.launch({ channel: process.env.ARCADE_BROWSER_CHANNEL });
try {
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2
    });
    page.setDefaultTimeout(5000);
    await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        const file = resolve(root, '.' + decodeURIComponent(url.pathname));
        if (url.hostname !== 'localhost' || relative(root, file).startsWith('..')) return route.abort();
        try { await route.fulfill({ path: file }); }
        catch { await route.fulfill({ status: 404 }); }
    });
    await page.goto('http://localhost/games/html/gravegain1d/index.html');
    const tap = selector => page.locator(selector).tap();
    const action = name => tap('[data-act=' + name + ']');
    const status = () => page.locator('#gg1dFeedback').textContent();
    const state = () => page.evaluate(() => {
        const { run } = GraveGain1D.getState();
        const canvas = document.getElementById('gg1dCanvas');
        const controls = document.getElementById('gg1dTouch').getBoundingClientRect();
        return {
            width: canvas.clientWidth, height: canvas.clientHeight,
            bitmap: [canvas.width, canvas.height], fullscreen: document.fullscreenElement?.id,
            controlBottom: controls.bottom, ticks: run.ticks, x: run.x, hp: run.hp,
            potion: run.potions
        };
    });
    await tap('#gg1dGoBtn');
    await page.getByRole('button', { name: 'Maybe later' }).tap();
    if (await page.locator('#gg1dBannerCard').isVisible()) await tap('#gg1dBannerCard');
    await page.evaluate(() => { GraveGain1D.getState().run.enemies = []; });
    const ready = await state();
    await action('attack');
    const initial = await state();
    await tap('#gg1dFsBtn');
    await page.waitForFunction(() => document.fullscreenElement);
    await page.waitForFunction(() => document.getElementById('gg1dWrap').classList.contains('is-fullscreen'));
    await page.waitForFunction(() => {
        const canvas = document.getElementById('gg1dCanvas');
        return Math.abs(canvas.width / canvas.height - canvas.clientWidth / canvas.clientHeight) < 0.01;
    });
    const fullscreen = await state();
    assert.ok(initial.height >= 380 && initial.controlBottom <= 844, 'Portrait stage and controls fit');
    assert.equal(initial.ticks, ready.ticks + 1);
    assert.match(await status(), /No target in range/i);
    assert.equal(fullscreen.fullscreen, 'gg1dWrap');
    assert.ok(fullscreen.height > initial.height);
    assert.ok(fullscreen.controlBottom <= 844);
    assert.equal(fullscreen.ticks, initial.ticks);
    assert.ok(await page.locator('[data-act=potion]').isVisible());
    await tap('#gg1dFsBtn');
    await page.waitForFunction(() => !document.fullscreenElement &&
        !document.getElementById('gg1dWrap').classList.contains('is-fullscreen'));
    assert.equal((await state()).height, initial.height);

    await page.setViewportSize({ width: 320, height: 568 });
    await page.waitForFunction(() => {
        const canvas = document.querySelector('#gg1dCanvas');
        return canvas.clientWidth <= 320 && Math.abs(
            canvas.width / canvas.height - canvas.clientWidth / canvas.clientHeight
        ) < 0.01;
    });
    const resized = await state();
    assert.ok(resized.height > 250 && resized.controlBottom <= 568);
    assert.equal(resized.ticks, initial.ticks);

    await page.addScriptTag({ url: '/games/html/gravegain-events.js' });
    await page.evaluate(() => {
        const { run } = GraveGain1D.getState();
        run.hp -= 5;
        GraveGainEvents.force('grave-bloom');
    });
    assert.match(await page.locator('#gg1dEvent').textContent(), /Grave Bloom/i);
    await action('step');
    assert.equal((await state()).ticks, ready.ticks + 2);
    assert.match(await status(), /Advanced/i);
    assert.equal((await state()).x, initial.x + 1);
    assert.ok(await page.locator('#gg1dEvent').isHidden());
    await action('wait');
    assert.equal((await state()).ticks, ready.ticks + 3);
    assert.match(await status(), /Held position/i);
    await action('potion');
    assert.equal((await state()).ticks, ready.ticks + 4);
    assert.match(await status(), /\+5 HP/i);
    assert.equal((await state()).potion, initial.potion - 1);

    await page.evaluate(() => {
        const { run } = GraveGain1D.getState();
        run.rng = () => 0.5;
        run.enemies = [{
            id: 1000, x: run.x + 2, name: 'Husk', emoji: '🧟', hp: 100, maxHp: 100,
            def: 0, aggro: 0, t: 0, slow: 0
        }];
    });
    await action('attack');
    assert.equal((await state()).ticks, ready.ticks + 5);
    assert.match(await status(), /Husk.*5 damage/i);
    assert.ok(await page.evaluate(() => GraveGain1D.getState().run.enemies[0].hp === 95));
    await page.evaluate(() => { GraveGain1D.getState().run.potions = 0; });
    await action('potion');
    assert.equal((await state()).ticks, ready.ticks + 6);
    assert.match(await status(), /No potions/i);

    await page.evaluate(() => {
        const { run } = GraveGain1D.getState();
        run.enemies[0].x = run.x + 1;
    });
    await action('step');
    assert.equal((await state()).x, initial.x + 1);
    assert.match(await status(), /Blocked by an enemy/i);

    await page.evaluate(() => GraveGain1D.announce('Grave Bloom', '+25% XP'));
    await tap('#gg1dEvent');
    assert.ok(await page.locator('#gg1dEvent').isHidden());
    await page.evaluate(() => GraveGain1D.announce('Grave Bloom', '+25% XP'));
    await page.locator('#gg1dEvent').waitFor({ state: 'hidden' });
    await page.evaluate(() => {
        document.getElementById('gg1dWrap').requestFullscreen = () => Promise.reject(new Error('Unavailable'));
    });
    const beforeFallback = await state();
    await tap('#gg1dFsBtn');
    await page.locator('#gg1dWrap.fills-window').waitFor();
    assert.ok((await state()).controlBottom <= 568);
    await tap('#gg1dFsBtn');
    await page.locator('#gg1dWrap.fills-window').waitFor({ state: 'detached' });
    assert.equal((await state()).ticks, beforeFallback.ticks);
    console.log('GraveGain 1D portrait, fullscreen, resize, turn actions and event dismissal passed.');
} finally {
    await browser.close();
}


