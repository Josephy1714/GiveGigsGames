import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); }
catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error;
  const neonRequire = createRequire(new URL('./neonracer/browser.test.mjs', import.meta.url));
  playwright = neonRequire('../../../GiveGigs/v7/node_modules/playwright');
}

test('Arcade polish regressions', { timeout: 120000 }, async t => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
    '.wasm': 'application/wasm', '.json': 'application/json' };
  const server = createServer(async (req, res) => {
    const file = resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
    try {
      if (!file.startsWith(resolve(root) + sep)) throw new Error('Invalid path');
      const body = await readFile(file);
      res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
      res.end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const browser = await playwright.chromium.launch({ executablePath: process.env.NEON_CHROMIUM || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  t.after(() => browser.close());
  async function open(game) {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/games/${game}/index.html`);
    return page;
  }
  async function hide(page) {
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;
    });
  }
  await t.test('Nitro pauses on hide', async () => {
    const page = await open('nitro-strikers');
    await page.waitForFunction(() => window.__nitroStrikers?.getState().phase === 'lobby', null, { timeout: 45000 });
    await page.locator('#btn-play').click();
    await hide(page);
    assert.equal(await page.evaluate(() => window.__nitroStrikers.getState().phase), 'paused');
    await page.close();
  });
  await t.test('Santa pauses on hide', async () => {
    const page = await open('santa-race-war');
    await page.waitForFunction(() => window.__santaRaceWar?.state === 'menu', null, { timeout: 45000 });
    await page.evaluate(() => { window.__santaRaceWar.state = 'playing'; });
    await hide(page);
    assert.equal(await page.evaluate(() => window.__santaRaceWar.state), 'paused');
    await page.close();
  });
  await t.test('Breaker paddle contact lights and decays', async () => {
    const page = await open('neonbreaker');
    await page.locator('#TEMPLATE-4weird-start-btn').focus();
    await page.keyboard.press('Space');
    const result = await page.evaluate(() => {
      const ball = balls[0];
      Object.assign(ball, { stuck: false, x: paddle.x, y: PADDLE_Y + paddle.h / 2 + ball.r + 1, dx: 0, dy: -3 });
      updateBalls(1 / 60);
      const hit = paddleHitGlow;
      update();
      return { hit, decayed: paddleHitGlow < hit, upward: ball.dy > 0, state: gameState };
    });
    assert.deepEqual(result, { hit: 1, decayed: true, upward: true, state: 'playing' });
    await page.close();
  });
});
