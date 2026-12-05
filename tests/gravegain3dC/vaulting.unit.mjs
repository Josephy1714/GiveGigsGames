import assert from 'node:assert/strict';
import { MAPS } from '../../games/gravegain3dC/maps.js';
import { CAMPAIGN_MAPS } from '../../games/gravegain3dC/maps-campaign.js';
import {
    VAULT_CONFIG,
    hasSpaceClearance,
    findVaultTarget,
    createVaultState,
    stepVaultState
} from '../../games/gravegain3dC/vaulting.js';

const PLAYER_RADIUS = 0.55;
const PLAYER_HEIGHT = 2.0;

function buildSolidBlocks(map) {
    return map.blocks
        .filter(b => b.solid !== false)
        .map(b => ({
            x: b.x,
            y: b.y,
            z: b.z,
            w: b.w,
            h: b.h,
            d: b.d,
            minX: b.x - b.w / 2,
            maxX: b.x + b.w / 2,
            minY: b.y - b.h / 2,
            maxY: b.y + b.h / 2,
            minZ: b.z - b.d / 2,
            maxZ: b.z + b.d / 2
        }));
}

function queryFor(map, solidBlocks, overrides = {}) {
    return {
        pos: { x: 0, y: 0, z: 0 },
        vel: { x: 0, y: 0, z: 0 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: false,
        radius: PLAYER_RADIUS,
        height: PLAYER_HEIGHT,
        solidBlocks,
        halfBound: map.halfBound,
        trigger: 'air',
        ...overrides
    };
}

let passed = 0;
function test(name, fn) {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
}

// 1. Ground obstacle vaults
test('Neon Courtyard low cover wall vaults from ground when moving toward it, rejects parallel/away', () => {
    const map = MAPS.cyber_courtyard;
    const blocks = buildSolidBlocks(map);
    const hit = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 0, y: 0, z: -24.1 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: true,
        trigger: 'ground'
    }));
    assert.ok(hit, 'expected ground vault onto north/south cover wall');
    assert.equal(hit.endY, 2.5);

    const parallel = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 0, y: 0, z: -24.1 },
        wish: { x: 1, z: 0 },
        forward: { x: 0, z: 1 },
        grounded: true,
        trigger: 'ground'
    }));
    assert.equal(parallel, null);

    const away = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 0, y: 0, z: -24.1 },
        wish: { x: 0, z: -1 },
        forward: { x: 0, z: -1 },
        grounded: true,
        trigger: 'ground'
    }));
    assert.equal(away, null);
});

test('Cargo Shipment ground crates vault cleanly from ground', () => {
    const map = MAPS.cargo_shipment;
    const blocks = buildSolidBlocks(map);
    const hit = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 16.2, y: 0, z: 4 },
        wish: { x: 1, z: 0 },
        forward: { x: 1, z: 0 },
        grounded: true,
        trigger: 'ground'
    }));
    assert.ok(hit);
    assert.equal(hit.endY, 1.4);
});

test('Magma Foundry 3.0m crate rejects ground vault (>2.65m) and accepts airborne vault near apex', () => {
    const map = MAPS.magma_foundry;
    const blocks = buildSolidBlocks(map);
    const groundAttempt = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 0, y: 0, z: -24.2 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: true,
        trigger: 'ground'
    }));
    assert.equal(groundAttempt, null);

    const airAttempt = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 0, y: 1.8, z: -24.2 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: false,
        trigger: 'air'
    }));
    assert.ok(airAttempt);
    assert.equal(airAttempt.endY, 3.0);
});

// 2. Airborne ledge & container vaults
test('Neon Courtyard central deck and flank balcony vault from midair jump', () => {
    const map = MAPS.cyber_courtyard;
    const blocks = buildSolidBlocks(map);
    const deck = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 0, y: 2.2, z: -9.8 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: false,
        trigger: 'air'
    }));
    assert.ok(deck);
    assert.equal(deck.endY, 4.0);

    const balcony = findVaultTarget(queryFor(map, blocks, {
        pos: { x: -18.2, y: 2.2, z: 0 },
        wish: { x: -1, z: 0 },
        forward: { x: -1, z: 0 },
        grounded: false,
        trigger: 'air'
    }));
    assert.ok(balcony);
    assert.equal(balcony.endY, 4.0);
});

test('Cargo Shipment openContainer targets 9x4.2 roof slab instead of 0.24 side panel', () => {
    const map = MAPS.cargo_shipment;
    const blocks = buildSolidBlocks(map);
    const hit = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 0, y: 2.3, z: 19.6 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: false,
        trigger: 'air'
    }));
    assert.ok(hit);
    assert.equal(hit.endY, 4.2);
    assert.ok(hit.block.w >= VAULT_CONFIG.minSurfaceSpan && hit.block.d >= VAULT_CONFIG.minSurfaceSpan);
    assert.equal(hit.block.d, 4.2);
});

test('Cargo Shipment stacked container: exposed ledge succeeds, occupied side is blocked, second-tier succeeds from roof', () => {
    const map = MAPS.cargo_shipment;
    const blocks = buildSolidBlocks(map);

    const exposed = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 8, y: 2.3, z: 2.6 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: false,
        trigger: 'air'
    }));
    assert.ok(exposed, 'expected exposed front ledge of lower container to succeed');
    assert.equal(exposed.endY, 4.2);

    const blockedByUpper = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 2.7, y: 2.3, z: 7.0 },
        wish: { x: 1, z: 0 },
        forward: { x: 1, z: 0 },
        grounded: false,
        trigger: 'air'
    }));
    assert.equal(blockedByUpper, null, 'expected upper container to block landing space');

    const secondTier = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 8, y: 6.4, z: 4.8 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: false,
        trigger: 'air'
    }));
    assert.ok(secondTier, 'expected vault onto stacked upper container from lower roof');
    assert.equal(secondTier.endY, 8.4);
});

test('Void Spires ledge save recovers back onto central deck', () => {
    const map = MAPS.void_spires;
    const blocks = buildSolidBlocks(map);
    const save = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 0, y: -1.4, z: -12.8 },
        vel: { x: 0, y: -4.0, z: 3.0 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: false,
        trigger: 'air'
    }));
    assert.ok(save);
    assert.equal(save.endY, 0);
});

test('Campaign Pale City Monument Pad accepts airborne vault', () => {
    const map = CAMPAIGN_MAPS.op_pale_city;
    const blocks = buildSolidBlocks(map);
    const pad = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 0, y: 2.2, z: 42.2 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: false,
        trigger: 'air'
    }));
    assert.ok(pad);
    assert.equal(pad.endY, 4);
});

// 3. Auto-clamber vs strafe/rise safety
test('Auto-clamber triggers near apex/fall when pressing forward, rejects fast rise, strafe, and facing away', () => {
    const map = MAPS.cyber_courtyard;
    const blocks = buildSolidBlocks(map);

    const autoOk = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 0, y: 2.5, z: -9.7 },
        vel: { x: 0, y: 1.5, z: 6 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: false,
        trigger: 'auto'
    }));
    assert.ok(autoOk);
    assert.equal(autoOk.endY, 4);

    const fastRise = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 0, y: 2.5, z: -9.7 },
        vel: { x: 0, y: 8.0, z: 6 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: false,
        trigger: 'auto'
    }));
    assert.equal(fastRise, null);

    const strafe = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 0, y: 2.5, z: -9.7 },
        vel: { x: 6, y: 1.0, z: 0 },
        wish: { x: 1, z: 0 },
        forward: { x: 0, z: 1 },
        grounded: false,
        trigger: 'auto'
    }));
    assert.equal(strafe, null);

    const facingAway = findVaultTarget(queryFor(map, blocks, {
        pos: { x: 0, y: 2.5, z: -9.7 },
        vel: { x: 0, y: 1.0, z: 6 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: -1 },
        grounded: false,
        trigger: 'auto'
    }));
    assert.equal(facingAway, null);
});

// 4. Ceiling & overhang rejection
test('Rejects vaulting up through roofs or decks from underneath', () => {
    const cargo = MAPS.cargo_shipment;
    const cargoBlocks = buildSolidBlocks(cargo);
    assert.equal(findVaultTarget(queryFor(cargo, cargoBlocks, {
        pos: { x: 0, y: 0, z: 22.5 },
        grounded: true,
        trigger: 'ground'
    })), null);
    assert.equal(findVaultTarget(queryFor(cargo, cargoBlocks, {
        pos: { x: 0, y: 2.3, z: 22.5 },
        grounded: false,
        trigger: 'air'
    })), null);

    const cyber = MAPS.cyber_courtyard;
    const cyberBlocks = buildSolidBlocks(cyber);
    assert.equal(findVaultTarget(queryFor(cyber, cyberBlocks, {
        pos: { x: 0, y: 0, z: 0 },
        grounded: true,
        trigger: 'ground'
    })), null);
    assert.equal(findVaultTarget(queryFor(cyber, cyberBlocks, {
        pos: { x: 0, y: 2.0, z: 0 },
        grounded: false,
        trigger: 'air'
    })), null);
});

// 5. Perimeter walls & tall walls rejected (preserving wall-jump)
test('Rejects perimeter walls across arenas and campaigns', () => {
    const cases = [
        [MAPS.cyber_courtyard, { x: 0, y: 2.2, z: -61.8 }, { x: 0, z: -1 }],
        [MAPS.cargo_shipment, { x: 0, y: 3.1, z: -26.8 }, { x: 0, z: -1 }],
        [MAPS.magma_foundry, { x: 0, y: 4.1, z: -43.8 }, { x: 0, z: -1 }],
        [CAMPAIGN_MAPS.op_ringfall_beach, { x: 0, y: 3.1, z: -59.5 }, { x: 0, z: -1 }],
        [CAMPAIGN_MAPS.op_autumns_wake, { x: 0, y: 4.1, z: -59.5 }, { x: 0, z: -1 }]
    ];
    for (const [map, pos, dir] of cases) {
        const blocks = buildSolidBlocks(map);
        const target = findVaultTarget(queryFor(map, blocks, {
            pos,
            wish: dir,
            forward: dir,
            grounded: false,
            trigger: 'air'
        }));
        assert.equal(target, null, `expected perimeter wall rejection on ${map.id}`);
    }
});

test('Rejects tall walls from ground-jump heights so wall-jump remains intact', () => {
    const cyber = MAPS.cyber_courtyard;
    assert.equal(findVaultTarget(queryFor(cyber, buildSolidBlocks(cyber), {
        pos: { x: -13, y: 2.2, z: -18.5 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: false,
        trigger: 'air'
    })), null);

    const maze = MAPS.mega_labyrinth;
    assert.equal(findVaultTarget(queryFor(maze, buildSolidBlocks(maze), {
        pos: { x: -95, y: 2.2, z: -162.8 },
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: false,
        trigger: 'air'
    })), null);

    const wake = CAMPAIGN_MAPS.op_autumns_wake;
    assert.equal(findVaultTarget(queryFor(wake, buildSolidBlocks(wake), {
        pos: { x: -7.2, y: 2.2, z: -44 },
        wish: { x: -1, z: 0 },
        forward: { x: -1, z: 0 },
        grounded: false,
        trigger: 'air'
    })), null);
});

// 6. Vault arc motion & momentum
test('Vault motion lifts faster than horizontal glide, clears lip, returns roll/dip to 0, and preserves/zeroes momentum', () => {
    const map = MAPS.cyber_courtyard;
    const blocks = buildSolidBlocks(map);
    const startPos = { x: 0, y: 2.2, z: -9.8 };
    const startVel = { x: 0, y: 1.2, z: 12 };
    const target = findVaultTarget(queryFor(map, blocks, {
        pos: startPos,
        vel: startVel,
        wish: { x: 0, z: 1 },
        forward: { x: 0, z: 1 },
        grounded: false,
        trigger: 'air'
    }));
    assert.ok(target);

    const state = createVaultState(startPos, startVel, target, -1);
    assert.ok(state.duration >= VAULT_CONFIG.minDuration && state.duration <= VAULT_CONFIG.maxDuration);

    let step;
    let sawEarlyLiftLead = false;
    let steps = 0;
    while (true) {
        step = stepVaultState(state, 0.016, { x: 0, z: 1 });
        steps++;
        assert.ok(Math.abs(step.cameraRoll) <= 0.036);
        assert.ok(step.weaponDip >= 0 && step.weaponDip <= 1.0001);
        if (!step.done && steps === 4) {
            const yFrac = (step.y - state.startY) / (state.endY - state.startY);
            const zFrac = (step.z - state.startZ) / (state.endZ - state.startZ);
            if (yFrac > zFrac) sawEarlyLiftLead = true;
        }
        if (step.done) break;
        assert.ok(steps < 100, 'vault failed to finish');
    }

    assert.ok(sawEarlyLiftLead, 'expected vertical rise to lead horizontal glide');
    assert.equal(step.x, target.endX);
    assert.equal(step.y, target.endY);
    assert.equal(step.z, target.endZ);
    assert.equal(step.cameraRoll, 0);
    assert.equal(step.weaponDip, 0);
    assert.ok(step.exitVz >= 7.5, 'expected carried forward exit speed when holding wish');
    assert.ok(hasSpaceClearance(step.x, step.y, step.z, PLAYER_RADIUS * 0.9, PLAYER_HEIGHT, blocks, 0.05));

    // Idle wish at completion zeroes exit velocity
    const stateIdle = createVaultState(startPos, startVel, target, 1);
    let endIdle;
    do {
        endIdle = stepVaultState(stateIdle, 0.05, { x: 0, z: 0 });
    } while (!endIdle.done);
    assert.equal(endIdle.exitVx, 0);
    assert.equal(endIdle.exitVz, 0);
});

console.log(`All ${passed} vaulting unit tests passed.`);
