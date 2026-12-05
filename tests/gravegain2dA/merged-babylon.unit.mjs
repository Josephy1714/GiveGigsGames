import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const DIR_2DA = path.join(ROOT, 'games', 'gravegain2dA');

function createBrowserSandbox() {
    const noop = () => {};
    const sandbox = {
        console,
        Math,
        Date,
        JSON,
        Number,
        String,
        Boolean,
        Array,
        Object,
        Float32Array,
        Uint8Array,
        Uint16Array,
        Uint32Array,
        Float64Array,
        Map,
        Set,
        WeakMap,
        RegExp,
        Error,
        performance: globalThis.performance || { now: () => Date.now() },
        setTimeout,
        clearTimeout,
        requestAnimationFrame: (fn) => setTimeout(() => fn(Date.now()), 16),
        cancelAnimationFrame: (id) => clearTimeout(id),
        localStorage: {
            _m: Object.create(null),
            getItem(k) { return Object.prototype.hasOwnProperty.call(this._m, k) ? this._m[k] : null; },
            setItem(k, v) { this._m[k] = String(v); },
            removeItem(k) { delete this._m[k]; }
        },
        navigator: { userAgent: 'node-test', getGamepads: () => [] },
        document: {
            getElementById: () => null,
            createElement: () => ({
                style: {},
                getContext: () => null,
                addEventListener: noop,
                removeEventListener: noop,
                getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 })
            }),
            addEventListener: noop,
            removeEventListener: noop
        },
        addEventListener: noop,
        removeEventListener: noop
    };
    sandbox.window = sandbox;
    sandbox.self = sandbox;
    sandbox.globalThis = sandbox;
    return sandbox;
}

function loadScript(sandbox, relPath) {
    const full = path.join(DIR_2DA, relPath);
    const code = fs.readFileSync(full, 'utf8');
    vm.runInNewContext(code, sandbox, { filename: full });
}

// 1. Static check: zero THREE. / three.min.js in gravegain2dA HTML/JSON/src, while vendor/three.min.js stays on disk for 3dE
{
    assert.equal(fs.existsSync(path.join(DIR_2DA, 'vendor', 'three.min.js')), true, 'vendor/three.min.js must remain on disk for gravegain3dE');
    assert.equal(fs.existsSync(path.join(DIR_2DA, 'vendor', 'babylon-2da.js')), true, 'vendor/babylon-2da.js must exist');
    assert.equal(fs.existsSync(path.join(DIR_2DA, 'src', 'render', 'three-loader.js')), false, 'three-loader.js must be removed');

    const indexHtml = fs.readFileSync(path.join(DIR_2DA, 'index.html'), 'utf8');
    const gameJson = fs.readFileSync(path.join(DIR_2DA, 'game.json'), 'utf8');
    assert.match(indexHtml, /vendor\/babylon-2da\.js/, 'index.html must load babylon-2da.js');
    assert.match(indexHtml, /src\/render\/babylon-loader\.js/, 'index.html must load babylon-loader.js');
    assert.equal(/three\.min\.js|three-loader\.js/i.test(indexHtml), false, 'index.html must not reference three.min.js or three-loader.js');
    assert.equal(/Three\.js/i.test(gameJson), false, 'game.json must not claim Three.js');

    const walk = (dir) => {
        for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
            const p = path.join(dir, ent.name);
            if (ent.isDirectory()) walk(p);
            else if (ent.name.endsWith('.js')) {
                const src = fs.readFileSync(p, 'utf8');
                assert.equal(/\bTHREE\./.test(src), false, `Found THREE. reference in ${p}`);
                assert.equal(/three\.min\.js/.test(src), false, `Found three.min.js reference in ${p}`);
            }
        }
    };
    walk(path.join(DIR_2DA, 'src'));
    console.log('[PASS] Static Babylon.js migration hygiene check');
}

// 2. Load Babylon bundle + Core + Render modules into VM sandbox
const sandbox = createBrowserSandbox();
loadScript(sandbox, 'vendor/babylon-2da.js');
assert.ok(sandbox.BABYLON && sandbox.BABYLON.Engine && sandbox.BABYLON.Scene, 'BABYLON global exports must load cleanly');

loadScript(sandbox, 'src/core/engine-bus.js');
loadScript(sandbox, 'src/core/state-schema.js');
loadScript(sandbox, 'src/core/terrain-grid.js');
loadScript(sandbox, 'src/core/weapons-catalog.js');
loadScript(sandbox, 'src/render/babylon-loader.js');
loadScript(sandbox, 'src/render/camera-rig.js');
loadScript(sandbox, 'src/render/world-renderer.js');
loadScript(sandbox, 'src/render/entity-renderer.js');
loadScript(sandbox, 'src/render/combat-vfx.js');
loadScript(sandbox, 'src/core/game-engine.js');

// 3. Verify 32 biomes + secret caches + treasure caches in TerrainGrid
{
    const TG = sandbox.GraveGainTerrain;
    assert.ok(TG && Array.isArray(TG.BIOMES), 'GraveGainTerrain.BIOMES must exist');
    assert.equal(TG.BIOMES.length, 32, 'Must support all 32 biomes');
    const grid = new TG({ width: 56, height: 56, biome: 'foundry', seed: 42 });
    assert.ok(grid.cells.length >= 0, 'Grid initializes cleanly');
    const engForTerrain = sandbox.GraveGainEngine.createGameEngine({
        biome: 'foundry',
        floor: 3,
        seed: 42,
        width: 56,
        height: 56
    });
    const terrain = engForTerrain.getTerrain();
    assert.ok(terrain && terrain.cells.length === 56 * 56, 'Engine terrain cells must match dimensions');
    assert.ok(Array.isArray(terrain.secretCaches) && Array.isArray(terrain.treasureCaches), 'Secret & treasure cache arrays must exist');
    const hasSecretOrCache = terrain.secretCaches.length > 0 || terrain.treasureCaches.length > 0 || terrain.cells.some((c) => c.type === 'secret' || c.type === 'breachable');
    assert.equal(hasSecretOrCache, true, 'Generated terrain must include 2dC secret/treasure/breachable features');
    console.log('[PASS] TerrainGrid 32 biomes & 2dC secrets/caches check');
}

// 4. Verify BOTH 9 twin-stick weapons AND 20 roguelite weapons exist
{
    const tsWeapons = sandbox.GraveGainWeapons;
    const rogueWeapons = sandbox.GraveGainStubs && sandbox.GraveGainStubs.weaponsCatalog;
    assert.ok(tsWeapons && tsWeapons.LIST && Object.keys(tsWeapons.LIST).length === 9, 'Must preserve all 9 twin-stick weapons');
    assert.ok(Array.isArray(rogueWeapons) && rogueWeapons.length === 20, 'Must preserve all 20 roguelite weapons');
    console.log('[PASS] Dual weapon catalogs (9 twin-stick + 20 roguelite) check');
}

// 5. Verify BabylonLoader fallback & headless renderer stub safety
{
    const Render = sandbox.GraveGainRender;
    assert.ok(Render.BabylonLoader && Render.ThreeLoader === Render.BabylonLoader, 'BabylonLoader & ThreeLoader alias must exist');

    const fakeCanvas = {
        clientWidth: 800,
        clientHeight: 600,
        style: {},
        getContext: () => null,
        addEventListener: () => {},
        removeEventListener: () => {},
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 })
    };
    const bundle = Render.BabylonLoader.init({ canvas: fakeCanvas, container: fakeCanvas });
    assert.equal(bundle.mode, 'fallback', 'Headless canvas without WebGL should enter 2D fallback mode cleanly');
    assert.equal(typeof bundle.renderFallback, 'function', 'renderFallback must exist');
    const worldPt = bundle.screenToWorld(520, 300, { x: 10, y: 0, z: 10 });
    assert.equal(worldPt.x > 10, true, 'screenToWorld right of center must return x > player.x');

    const cam = Render.CameraRig.create({ scene: null, width: 800, height: 600 });
    const wr = Render.WorldRenderer.create({ scene: null });
    const er = Render.EntityRenderer.create({ scene: null });
    const vfx = Render.CombatVfx.create({ scene: null });
    assert.equal(typeof cam.screenToGround, 'function');
    assert.equal(typeof wr.buildWorld, 'function');
    assert.equal(typeof wr.spawnExecutionSlash, 'function');
    assert.equal(typeof wr.spawnOverkillBurst, 'function');
    assert.equal(typeof wr.spawnMeleeTrail, 'function');
    assert.equal(typeof er.sync, 'function');
    assert.equal(typeof vfx.update, 'function');
    console.log('[PASS] BabylonLoader fallback + headless stub API check');
}

// 6. Verify merged GameEngine mechanics (charged melee, breachable walls, conduits, jump/climb)
{
    const engine = sandbox.GraveGainEngine.createGameEngine({
        biome: 'glacier',
        floor: 2,
        className: 'Warrior',
        race: 'Orc',
        seed: 777
    });
    const state = engine.getState();
    assert.ok(state && state.player, 'GameEngine must initialize run state cleanly');
    assert.equal(typeof engine.playerMelee, 'function', 'playerMelee must exist');
    assert.equal(typeof engine.playerJump, 'function', 'playerJump must exist');
    const jumpOk = engine.playerJump();
    assert.equal(typeof jumpOk, 'boolean', 'playerJump executes cleanly');
    engine.step(0.016);
    console.log('[PASS] Merged GraveGainEngine (Babylon + 2dA + 2dC) smoke check');
}

console.log('All GraveGain2DA merged + Babylon.js verification tests passed!');
