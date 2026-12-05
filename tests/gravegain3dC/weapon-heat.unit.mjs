import assert from 'node:assert/strict';
import { pickNextCoolWeapon } from '../../games/gravegain3dC/weapon-heat.js';

let passed = 0;
function test(name, fn) {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
}

test('Cycles cleanly 0 -> 1 -> 2 -> 3 -> 0 when all other weapons are cool', () => {
    assert.equal(pickNextCoolWeapon(0, [1, 0, 0, 0], [true, false, false, false]), 1);
    assert.equal(pickNextCoolWeapon(1, [0, 1, 0, 0], [false, true, false, false]), 2);
    assert.equal(pickNextCoolWeapon(2, [0, 0, 1, 0], [false, false, true, false]), 3);
    assert.equal(pickNextCoolWeapon(3, [0, 0, 0, 1], [false, false, false, true]), 0);
});

test('Skips overheated weapons even if their heat value is stale or lower', () => {
    assert.equal(pickNextCoolWeapon(0, [1, 0.2, 0.4, 0.9], [true, true, false, false]), 2);
    assert.equal(pickNextCoolWeapon(1, [0.3, 1, 0.1, 0.2], [false, true, true, false]), 3);
});

test('Prefers the coolest ready weapon over a hotter ready weapon', () => {
    assert.equal(pickNextCoolWeapon(0, [1, 0.8, 0.1, 0.5], [true, false, false, false]), 2);
    assert.equal(pickNextCoolWeapon(2, [0.05, 0.6, 1, 0.4], [false, false, true, false]), 0);
});

test('Breaks equal or near-equal heat ties (<= 1e-3) in cyclic order after currentIdx', () => {
    assert.equal(pickNextCoolWeapon(1, [0.2, 1, 0.2005, 0.2], [false, true, false, false]), 2);
    assert.equal(pickNextCoolWeapon(2, [0.3002, 0.3001, 1, 0.3], [false, false, true, false]), 3);
    // Noticeable difference (> 1e-3) still picks the cooler weapon
    assert.equal(pickNextCoolWeapon(1, [0.19, 1, 0.2, 0.5], [false, true, false, false]), 0);
});

test('Returns -1 when all other weapons are overheated or invalid input', () => {
    assert.equal(pickNextCoolWeapon(0, [1, 0.9, 0.8, 0.7], [true, true, true, true]), -1);
    assert.equal(pickNextCoolWeapon(2, [0.5, 0.6, 1, 0.7], [true, true, true, true]), -1);
    assert.equal(pickNextCoolWeapon(0, [1], [true]), -1);
    assert.equal(pickNextCoolWeapon(0, [], []), -1);
    assert.equal(pickNextCoolWeapon(0, null, null), -1);
});

console.log(`All ${passed} weapon-heat unit tests passed.`);
