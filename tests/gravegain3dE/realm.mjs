import assert from 'node:assert/strict';
import { createRealm } from '../../games/gravegain3dE/realm.js';

const realm = createRealm();
assert(realm.join('orc', 'orc'));
assert(realm.join('elf', 'elf', { carried: { moonstone: 12, fang: 2 }, bank: { relic: 4 } }));
assert(!realm.join('elf', 'elf'));
const attack = new Map([['orc', { target: 'elf', attack: true, special: true }]]);
for (let i = 0; i < 120; i++) realm.step(attack);
assert.equal(realm.snapshot('elf').player.hp, 100);
for (let i = 0; i < 350; i++) realm.step(new Map([['orc', { z: 1 }], ['elf', { z: 1 }]]));
for (let i = 0; i < 35; i++) realm.step(new Map([['orc', { z: 1 }]]));
for (let i = 0; i < 115; i++) realm.step(attack);
const victim = realm.snapshot('elf');
assert.equal(victim.player.z, -2);
assert.equal(victim.carried.moonstone, 0);
assert.equal(victim.carried.fang, 0);
assert.equal(victim.bank.relic, 4);
assert.equal(victim.piles.length, 1);
assert.equal(victim.piles[0].contents.moonstone, 12);
realm.step(new Map([['orc', { interact: true }]]));
assert.equal(realm.snapshot('orc').carried.moonstone, 12);
assert.equal(realm.snapshot('orc').carried.fang, 2);
assert.equal(realm.snapshot('elf').piles.length, 0);
const snapshot = realm.snapshot('orc');
snapshot.carried.moonstone = 999;
assert.equal(realm.progress('orc').carried.moonstone, 12);
assert.equal(realm.leave('orc').carried.moonstone, 0);
assert.equal(realm.groundLoot()[0].contents.moonstone, 12);
assert.equal(realm.snapshot('orc'), null);
console.log('Realm verified PvP city immunity, wilderness death, cross-player looting, safe banking and isolated snapshots.');

const shared = createRealm();
assert(shared.join('orc', 'orc', { position: { x: 0, z: 190 } }));
assert(shared.join('elf', 'elf', { position: { x: 0, z: 190 } }));
shared.step(new Map([['orc', { interact: true }], ['elf', { interact: true }]]));
const initial = shared.snapshot('elf').enemies.map(enemy => enemy.hp);
for (let i = 0; i < 115; i++) shared.step(new Map([['orc', { attack: true }]]));
const changed = shared.snapshot('orc').enemies.map(enemy => enemy.hp);
assert.notDeepEqual(changed, initial);
assert.deepEqual(shared.snapshot('elf').enemies.map(enemy => enemy.hp), changed);
for (let i = 0; i < 300 && shared.snapshot('orc').chapter === 0; i++) {
  shared.step(new Map([['orc', { attack: true }], ['elf', { special: true, attack: true }]]));
}
assert.equal(shared.snapshot('orc').chapter, 1);
assert.equal(shared.snapshot('elf').chapter, 1);
assert.equal(shared.snapshot('orc').carried.moonstone, 25);
assert.equal(shared.snapshot('elf').carried.moonstone, 25);
assert.equal(shared.groundLoot().length, 3);
console.log('Two players share enemy health, encounter completion, and one set of creature drops.');

const aimedRealm = createRealm();
assert(aimedRealm.join('elf', 'elf', { position: { x: 0, z: 193 } }));
aimedRealm.step(new Map([['elf', { interact: true }]]));
const beforeAim = aimedRealm.snapshot('elf').enemies.map(enemy => enemy.hp);
aimedRealm.step(new Map([['elf', { attack: true, enemyIndex: 0, enemyEncounter: 0 }]]));
const afterAim = aimedRealm.snapshot('elf').enemies.map(enemy => enemy.hp);
assert(afterAim[0] < beforeAim[0]);
assert.deepEqual(afterAim.slice(1), beforeAim.slice(1));
