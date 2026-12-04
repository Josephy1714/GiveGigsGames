import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const artifactDir = process.env.PLAYTEST_OUT_DIR || path.join(os.tmpdir(), 'ff-playtest');
fs.mkdirSync(artifactDir, { recursive: true });

const require = createRequire(import.meta.url);
function loadPlaywright() {
    for (const candidate of [
        'playwright',
        path.resolve(repoRoot, '..', 'GiveGigs', 'v7', 'node_modules', 'playwright')
    ]) {
        try { return require(candidate); } catch {}
    }
    throw new Error('Playwright not found');
}

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp'
};

function startServer() {
    const server = http.createServer((req, res) => {
        const cleanUrl = (req.url || '/').split('?')[0];
        const rel = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
        const filePath = path.resolve(repoRoot, rel);
        if (!filePath.startsWith(repoRoot) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
            res.writeHead(404);
            res.end('Not found');
            return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(filePath).pipe(res);
    });
    return new Promise(resolve => server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    }));
}

async function launchBrowser(chromium) {
    try { return await chromium.launch({ headless: true }); } catch {}
    const localApp = process.env.LOCALAPPDATA || '';
    const msPw = path.join(localApp, 'ms-playwright');
    if (fs.existsSync(msPw)) {
        for (const entry of fs.readdirSync(msPw)) {
            for (const sub of ['chrome-win64/chrome.exe', 'chrome-win/chrome.exe', 'chrome-win/headless_shell.exe']) {
                const p = path.join(msPw, entry, sub);
                if (fs.existsSync(p)) return await chromium.launch({ executablePath: p, headless: true });
            }
        }
    }
    throw new Error('Could not launch Chromium');
}

const { chromium } = loadPlaywright();
const { server, baseUrl } = await startServer();
const browser = await launchBrowser(chromium);

try {
    // 1. Desktop E2E Playtest (1280x720)
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
    page.on('response', r => { if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`); });

    await page.goto(`${baseUrl}/games/financialfreedom/index.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(900);

    // Screenshot 1: Initial Maple Crossing morning scene
    await page.screenshot({ path: path.join(artifactDir, '01-desktop-morning.png'), fullPage: false });

    // Check zero horizontal overflow on desktop
    const overflowDesktop = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert.equal(overflowDesktop, false, 'Desktop should have zero horizontal overflow');

    // Step 1: Work -> Explore careers -> Retail Operations -> Work a shift
    await page.click('[data-place="work"]');
    await page.waitForSelector('#services[open]');
    await page.click('[data-tab="Explore careers"]');
    await page.click('[data-action="applyCareer"][data-value="retail"]');
    await page.click('[data-action="workTask"][data-value="xp"]');
    const checkingAfterShift = await page.textContent('#checking');
    assert.ok(checkingAfterShift.includes('1,310'), `Expected $1,310 checking, got ${checkingAfterShift}`);
    await page.screenshot({ path: path.join(artifactDir, '02-work-paystub.png') });
    await page.click('#services .close');

    // Step 2: Bank -> Transfer $50 to savings, then Compare $500 loan + amortization
    await page.click('[data-place="bank"]');
    await page.waitForSelector('#services[open]');
    await page.fill('[data-form="transfer"] [name="amount"]', '50');
    await page.click('[data-form="transfer"] button.primary');
    assert.ok((await page.textContent('#savings')).includes('450'));
    await page.click('[data-tab="Loans & Credit"]');
    await page.fill('[data-form="quote"] [name="amount"]', '500');
    await page.click('[data-form="quote"] button.primary');
    await page.click('[data-action="toggleAmort"]');
    assert.ok(await page.isVisible('.amort-table'), 'Amortization table should be visible');
    await page.screenshot({ path: path.join(artifactDir, '03-bank-loan-amort.png') });
    await page.click('#services .close');

    // Step 3: ATM -> Withdraw $20
    await page.click('[data-place="atm"]');
    await page.waitForSelector('#services[open]');
    await page.fill('[data-form="transfer"] [name="amount"]', '20');
    await page.click('[data-form="transfer"] button.primary');
    assert.ok((await page.textContent('#cash')).includes('80'));
    await page.click('#services .close');

    // Step 4: Home -> Investments & Labs, Phone & Security (Dispute + Scam), Activity & Sheet
    await page.click('[data-place="home"]');
    await page.waitForSelector('#services[open]');
    await page.click('[data-tab="Investments & Labs"]');
    await page.fill('[data-form="fundTrade"] [name="amount"]', '100');
    await page.click('[data-form="fundTrade"] button.primary');
    await page.click('[data-tab="Phone & Security"]');
    await page.click('[data-action="dispute"][data-value="dup-coffee"]');
    await page.check('[data-form="scam"] input[value="urgency"]');
    await page.check('[data-form="scam"] input[value="domain"]');
    await page.click('[data-form="scam"] button.primary');
    await page.click('[data-tab="Activity & Sheet"]');
    await page.screenshot({ path: path.join(artifactDir, '04-home-sheet.png') });
    await page.click('#services .close');

    // Step 5: Market -> Cook Meal + Neighbor Quest
    await page.click('[data-place="market"]');
    await page.waitForSelector('#services[open]');
    await page.click('[data-action="cookMeal"]');
    await page.click('[data-tab="Neighbors"]');
    await page.click('[data-action="answerQuest"][data-value="apy_vs_apr:0"]');
    await page.screenshot({ path: path.join(artifactDir, '05-market-neighbors.png') });
    await page.click('#services .close');

    // Step 6: Autos -> Compare vehicle offers + 36-month TCO
    await page.click('[data-place="dealer"]');
    await page.waitForSelector('#services[open]');
    await page.click('[data-form="vehicleQuote"] button.primary');
    assert.ok(await page.isVisible('.stacked-bar'), '36-month TCO stacked bar should render');
    await page.screenshot({ path: path.join(artifactDir, '06-autos-tco.png') });
    await page.click('#services .close');

    // Step 6b: Advance time past 6:00 PM via Work training + Market park break to verify dusk lighting & warm windows
    await page.click('[data-place="work"]');
    await page.waitForSelector('#services[open]');
    await page.click('[data-action="train"]');
    await page.click('#services .close');
    await page.click('[data-place="market"]');
    await page.waitForSelector('#services[open]');
    await page.click('[data-action="parkBreak"]');
    await page.click('[data-action="parkBreak"]');
    await page.click('[data-action="parkBreak"]');
    await page.click('#services .close');
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(artifactDir, '09-desktop-dusk.png'), fullPage: false });

    // Step 7: Keyboard shortcut 'c' for Calendar, '?' for shortcuts, Pilot & Settings
    await page.keyboard.press('c');
    await page.waitForSelector('#calendar-dialog[open]');
    await page.click('#calendar-dialog .close');

    await page.click('#open-pilot');
    await page.waitForSelector('#pilot-dialog[open]');
    await page.click('[data-action="exportTelemetry"]');
    const telText = await page.textContent('#pilot-output');
    assert.ok(telText.includes('ff-aggregate-telemetry-v1'), 'Telemetry JSON should render');
    await page.click('#pilot-dialog .close');

    // Test Spanish localization toggle and revert to EN
    await page.click('#open-settings');
    await page.waitForSelector('#settings-dialog[open]');
    await page.selectOption('#settings-content [name="lang"]', 'es');
    await page.click('#settings-content button.primary');
    assert.ok((await page.textContent('#brand-title')).includes('Libertad Financiera'));
    await page.click('#open-settings');
    await page.selectOption('#settings-content [name="lang"]', 'en');
    await page.click('#settings-content button.primary');

    // Test 30-day cycle advance via quick-rest + life events resolution
    for (let d = 0; d < 30; d++) {
        await page.click('#quick-rest');
        const evOpen = await page.isVisible('#event-dialog[open]');
        if (evOpen) {
            const btns = await page.$$('#event-content [data-action="eventChoice"]');
            await btns[btns.length - 1].click();
        }
    }
    const clockText = await page.textContent('#clock');
    assert.ok(clockText.startsWith('Day 31'), `Expected Day 31 after 30 rests, got ${clockText}`);

    // Classic mode check & back link
    await page.goto(`${baseUrl}/games/financialfreedom/classic.html`, { waitUntil: 'networkidle' });
    assert.ok(await page.isVisible('a[href="index.html"]'), 'Classic should have link back to 3D Neighborhood');

    assert.deepEqual(errors, [], `Desktop errors encountered: ${errors.join('; ')}`);
    await context.close();

    // 2. Mobile Portrait Playtest (390x844) + WebGL-disabled fallback
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobPage = await mobCtx.newPage();
    const mobErrors = [];
    mobPage.on('pageerror', e => mobErrors.push(`mob pageerror: ${e.message}`));
    await mobPage.goto(`${baseUrl}/games/financialfreedom/index.html`, { waitUntil: 'networkidle' });
    await mobPage.waitForTimeout(700);
    const mobOverflow = await mobPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert.equal(mobOverflow, false, 'Mobile 390x844 should have zero horizontal overflow');
    await mobPage.screenshot({ path: path.join(artifactDir, '07-mobile-390x844.png'), fullPage: false });

    // Verify >= 44px tap targets on destination buttons
    const minTapOk = await mobPage.evaluate(() => {
        return [...document.querySelectorAll('.destinations button')].every(b => b.getBoundingClientRect().height >= 44);
    });
    assert.equal(minTapOk, true, 'All mobile destination buttons should be >= 44px tall');
    assert.deepEqual(mobErrors, [], `Mobile errors: ${mobErrors.join('; ')}`);
    await mobCtx.close();

    // 3. Tablet Playtest (768x1024) + WebGL fallback verification
    const tabCtx = await browser.newContext({ viewport: { width: 768, height: 1024 } });
    const tabPage = await tabCtx.newPage();
    await tabPage.addInitScript(() => {
        const orig = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(type, ...args) {
            if (String(type).includes('webgl')) return null;
            return orig.call(this, type, ...args);
        };
    });
    await tabPage.goto(`${baseUrl}/games/financialfreedom/index.html`, { waitUntil: 'networkidle' });
    await tabPage.waitForTimeout(400);
    const fallbackMsg = await tabPage.textContent('#scene-message');
    assert.ok(fallbackMsg.includes('3D view unavailable'), 'WebGL fallback message should appear when WebGL is null');
    await tabPage.click('[data-place="bank"]');
    assert.ok(await tabPage.isVisible('#services[open]'), 'Bank modal must still open in WebGL fallback mode');
    await tabPage.screenshot({ path: path.join(artifactDir, '08-tablet-fallback.png'), fullPage: false });
    await tabCtx.close();

    console.log('ALL PLAYWRIGHT E2E & VISUAL PLAYTESTS PASSED');
} finally {
    await browser.close();
    server.close();
}
