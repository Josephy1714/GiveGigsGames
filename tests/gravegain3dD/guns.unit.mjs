// GraveGain3dD gun-item unit tests (Node, no browser/Babylon needed).
// Run: node tests/gravegain3dD/guns.unit.mjs
import { strict as assert } from 'node:assert';
import {
  GUN_ITEMS,
  gunItemById,
  gunItemByIdx,
  isInfiniteAmmo,
  createGunState,
  canFire,
  consumeShot,
  startReload,
  updateReload,
  cancelReload,
  ammoLabel,
} from '../../games/gravegain3dD/guns.js';

// 13 gun items, one per WEAPONS row, index-aligned.
assert.equal(GUN_ITEMS.length, 13, 'expected 13 gun items');
GUN_ITEMS.forEach((item, i) => {
  assert.equal(item.weaponIdx, i, `item ${item.id} must align with WEAPONS[${i}]`);
});
assert.deepEqual(GUN_ITEMS.map((g) => g.id),
  ['fist', 'pulse', 'smg', 'shotgun', 'rail', 'bubble', 'disco', 'boomer', 'pogo', 'confetti', 'moonball', 'glitter', 'napalm']);

// Legacy single-pool ammo totals are preserved as mag + reserve.
const legacyTotals = { smg: 180, shotgun: 42, rail: 24, bubble: 90, disco: 65, boomer: 45, pogo: 70, confetti: 40, moonball: 30, glitter: 105 };
for (const [id, total] of Object.entries(legacyTotals)) {
  const item = gunItemById(id);
  assert.equal(item.magSize + item.reserveStart, total, `${id} total ammo changed`);
  assert.ok(item.reloadTime > 0, `${id} needs a reload time`);
  assert.ok(item.price >= 0, `${id} needs a price`);
}
// Fist + pistol stay infinite.
assert.ok(isInfiniteAmmo(gunItemById('fist')));
assert.ok(isInfiniteAmmo(gunItemById('pulse')));
assert.equal(ammoLabel({ magSize: Infinity }), '∞');

// Full fire -> empty -> reload -> full cycle on the SMG.
{
  const smg = { ...gunItemById('smg'), ...createGunState(gunItemById('smg')) };
  assert.equal(smg.mag, 30);
  assert.equal(smg.reserve, 150);
  assert.ok(canFire(smg));
  for (let i = 0; i < 30; i++) assert.ok(consumeShot(smg), `shot ${i} should fire`);
  assert.equal(smg.mag, 0);
  assert.ok(!canFire(smg));
  assert.ok(!consumeShot(smg));
  assert.equal(startReload(smg), true, 'empty mag with reserve starts reload');
  assert.ok(!canFire(smg), 'no firing mid-reload');
  assert.equal(ammoLabel(smg), 'RELOADING…');
  assert.equal(updateReload(smg, 0.5), null, 'partial tick does not finish');
  assert.equal(updateReload(smg, 5), 'done');
  assert.equal(smg.mag, 30);
  assert.equal(smg.reserve, 120);
  assert.ok(canFire(smg));
  assert.equal(ammoLabel(smg), '30 | 120');
}

// Reload tops up partially and refuses a full mag / empty reserve.
{
  const rail = { ...gunItemById('rail'), ...createGunState(gunItemById('rail')) };
  consumeShot(rail);
  consumeShot(rail);
  assert.equal(startReload(rail), true);
  updateReload(rail, 10);
  assert.deepEqual([rail.mag, rail.reserve], [5, 17]);
  assert.equal(startReload(rail), false, 'full mag must not reload');
  rail.reserve = 0;
  rail.mag = 0;
  assert.equal(startReload(rail), false, 'empty reserve must not reload');
}

// Infinite weapons never consume, never reload.
{
  const pulse = { ...gunItemById('pulse'), ...createGunState(gunItemById('pulse')) };
  assert.ok(consumeShot(pulse) && consumeShot(pulse));
  assert.equal(startReload(pulse), false);
  assert.ok(canFire(pulse));
}

// Switching weapons cancels a reload in progress.
{
  const pogo = { ...gunItemById('pogo'), ...createGunState(gunItemById('pogo')) };
  consumeShot(pogo);
  startReload(pogo);
  cancelReload(pogo);
  assert.equal(pogo.reloading, false);
  assert.equal(pogo.mag, 9, 'cancelled reload keeps the spent round spent');
  assert.ok(canFire(pogo));
}

// Reserve exhaustion: reload stops when reserve is empty mid-fill.
{
  const confetti = { ...gunItemById('confetti'), ...createGunState(gunItemById('confetti')) };
  confetti.mag = 0;
  confetti.reserve = 5;
  assert.equal(startReload(confetti), true);
  updateReload(confetti, 10);
  assert.equal(confetti.mag, 5, 'partial reload tops up from small reserve');
  assert.equal(confetti.reserve, 0);
  confetti.mag = 0;
  assert.equal(startReload(confetti), false, 'no reserve left');
}

assert.equal(gunItemByIdx(3).id, 'shotgun');
assert.equal(gunItemById('nope'), null);
assert.equal(gunItemByIdx(99), null);

console.log('guns.unit.mjs: all gun-item tests passed (12 items, fire/reload/ammo).');
