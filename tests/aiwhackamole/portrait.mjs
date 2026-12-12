import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = fileURLToPath(new URL('../../', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer(async (request, response) => {
    try {
        const { pathname } = new URL(request.url, 'http://localhost');
        const file = resolve(root, '.' + pathname);
        if (!file.startsWith(resolve(root, 'games') + (process.platform === 'win32' ? '\\' : '/'))) {
            response.writeHead(404).end();
            return;
        }
        const body = await readFile(file);
        response.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }).end(body);
    } catch {
        response.writeHead(404).end();
    }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

const profile = await mkdtemp(join(tmpdir(), 'aiwhack-chrome-'));
const chrome = spawn(process.env.CHROME_PATH || (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'chromium'), [
    '--headless', '--no-first-run', '--disable-background-networking', '--no-sandbox',
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--remote-debugging-port=0',
    '--user-data-dir=' + profile, 'about:blank',
], { stdio: 'ignore' });

let socket;
try {
    const port = await until(async () => (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]);
    const [page] = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
        socket.addEventListener('open', resolve, { once: true });
        socket.addEventListener('error', reject, { once: true });
    });

    let id = 0;
    const pending = new Map();
    socket.addEventListener('message', event => {
        const result = JSON.parse(event.data);
        const handlers = pending.get(result.id);
        if (!handlers) return;
        pending.delete(result.id);
        if (result.error) handlers.reject(new Error(result.error.message));
        else handlers.resolve(result.result);
    });
    function send(method, params = {}) {
        return new Promise((resolve, reject) => {
            pending.set(++id, { resolve, reject });
            socket.send(JSON.stringify({ id, method, params }));
        });
    }
    async function evaluate(expression) {
        const result = await send('Runtime.evaluate', { expression, returnByValue: true });
        if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || expression);
        return result.result.value;
    }
    const metrics = { width: 360, height: 640, deviceScaleFactor: 2, mobile: true };
    await send('Emulation.setDeviceMetricsOverride', metrics);
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
    await send('Network.enable');
    await send('Network.setBlockedURLs', { urls: ['https://*'] });
    await send('Page.navigate', { url: 'http://127.0.0.1:' + server.address().port + '/games/aiwhackamole/index.html' });
    await until(() => evaluate("holes.length === 9 && document.querySelector('#whack-tools .aiwm-vol')"));
    assert.equal(await evaluate('innerWidth'), 360);
    await evaluate("document.getElementById('TEMPLATE-4weird-start-btn').click()");
    await until(() => evaluate('isPlaying'));
    await evaluate(`
        clearTimeout(spawnInterval);
        clearInterval(gameTimerInterval);
        const testTarget = (type, slot) => {
            const hole = holes[slot];
            hole.state = 'active';
            hole.type = type;
            hole.spawnTime = roundTime;
            hole.stayDuration = 20000;
            hole.progress = 1;
            hole.quote = (type === 'bad' ? badQuotes : goodQuotes).reduce((a, b) => a.length > b.length ? a : b);
            hole.bubbleEl = document.createElement('div');
            hole.bubbleEl.className = 'mole-bubble';
            bindAlignmentMessage(hole.bubbleEl, hole);
            bubblesContainer.appendChild(hole.bubbleEl);
            updatePhysics(0);
            return hole.bubbleEl;
        };
        const bounds = selector => document.querySelector(selector).getBoundingClientRect();
        const layout = () => ({
            hudBottom: bounds('#game-hud').bottom,
            dialogueTop: bounds('.mole-bubble').top,
            dialogueBottom: bounds('.mole-bubble').bottom,
            dialogueLeft: bounds('.mole-bubble').left,
            dialogueRight: bounds('.mole-bubble').right,
            stageBottom: bounds('#game-container').bottom,
            footerTop: bounds('.whack-footer').top,
            footerBottom: bounds('.whack-footer').bottom,
            firstTarget: projectHoleToScreen(holes[0]).y,
            lastTarget: projectHoleToScreen(holes[8]).y,
        });
        testTarget('bad', 0);
        queueWhackNotice('Achievement: First Contact');
    `);
    for (const [width, height] of [[320, 568], [360, 640], [390, 844]]) {
        await send('Emulation.setDeviceMetricsOverride', { ...metrics, width, height });
        await until(() => evaluate('innerWidth === ' + width));
        await delay(100);
        const layout = await evaluate('layout()');
        assert.ok(layout.dialogueTop >= layout.hudBottom, JSON.stringify(layout));
        assert.ok(layout.dialogueLeft >= 0 && layout.dialogueRight <= width, JSON.stringify(layout));
        assert.ok(layout.dialogueBottom < layout.firstTarget && layout.lastTarget < layout.footerTop, JSON.stringify(layout));
        assert.ok(layout.footerBottom <= layout.stageBottom && layout.stageBottom <= height, JSON.stringify(layout));
    }
    assert.match(await evaluate("document.querySelector('.mole-bubble').textContent"), /Rogue AI/);
    const touch = await evaluate("(() => { const rect = bounds('.mole-bubble'); return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }; })()");
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touch] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await until(() => evaluate('gameDebug.getScore() === 100'));
    assert.equal(await evaluate('gameDebug.getHealth()'), 100);

    await evaluate("gameDebug.setScore(300); testTarget('good', 8);");
    assert.match(await evaluate("document.querySelector('.mole-bubble').textContent"), /Helper AI/);
    await evaluate("document.querySelector('.mole-bubble').click();");
    assert.deepEqual(await evaluate('[score, health, combo]'), [100, 100, 0]);
    assert.match(await evaluate("document.getElementById('whack-score-feedback').textContent"), /-200 points/);
    await evaluate("gameDebug.setHealth(8); const escape = holes[6]; testTarget('bad', 6); escape.stayDuration = -1; updatePhysics(0);");
    assert.deepEqual(await evaluate('[health, hudHealthBar.style.width, isPlaying]'), [25, '25%', true]);
    assert.match(await evaluate("document.getElementById('whack-notice').textContent"), /Revival!/);
    await evaluate("gameDebug.setHealth(10); testTarget('good', 7).click();");
    assert.deepEqual(await evaluate('[health, hudHealthBar.style.width, isPlaying]'), [0, '0%', false]);
    assert.equal(await evaluate("gameOverScreen.classList.contains('hidden')"), false);
    await until(() => evaluate("document.getElementById('whack-score-feedback').textContent === ''"));
    await until(() => evaluate("!document.getElementById('whack-notice').textContent.includes('Revival!')"));
    await evaluate("document.getElementById('whack-tools').querySelector('button[aria-pressed]').click()");
    assert.equal(await evaluate("getComputedStyle(document.querySelector('.whack-keyboard')).display"), 'none');
    await evaluate("document.getElementById('TEMPLATE-4weird-play-again-btn').click()");
    await until(() => evaluate('isPlaying'));
    await evaluate("gameDebug.setHealth(10); testTarget('good', 5).click();");
    assert.deepEqual(await evaluate('[health, hudHealthBar.style.width, isPlaying]'), [25, '25%', true]);
    await evaluate("gameDebug.setHealth(10); testTarget('good', 4).click();");
    assert.deepEqual(await evaluate('[health, hudHealthBar.style.width, isPlaying]'), [0, '0%', false]);
    console.log('AI Whack-a-Mole portrait layout, scoring, shield and revive passed.');
} finally {
    socket?.close();
    server.close();
    chrome.kill();
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}

async function until(check) {
    for (let attempt = 0; attempt < 150; attempt++) {
        try {
            const value = await check();
            if (value) return value;
        } catch {
            // The browser can be between documents or still starting.
        }
        await delay(100);
    }
    throw new Error('Timed out waiting for ' + check);
}
