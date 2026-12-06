// GraveGain3dD attachment unit tests (Node, no browser/Babylon needed).
// Run: node tests/gravegain3dD/attachments.unit.mjs
import { strict as assert } from 'node:assert';
import {
  SLOTS,
  ATTACHMENTS,
  attachmentById,
  slotOptions,
  isCompatible,
  computeMods,
  captureBase,
  applyToRow,
  resetRow,
  equipAttachment,
  unequipSlot,
  sanitizeLoad,
  describeBuild,
  adsSpreadMultiplier,
  adsSensitivityMultiplier,
} from '../../games/gravegain3dD/gun-attachments.js';

// 5 slots, 15 attachments, unique ids, valid slots, sane prices.
assert.deepEqual(SLOTS.map((s) => s.id), ['optic', 'muzzle', 'grip', 'magazine', 'ammo']);
assert.equal(ATTACHMENTS.length, 15, 'expected 15 attachments');
assert.equal(new Set(ATTACHMENTS.map((a) => a.id)).size, 15, 'attachment ids unique');
for (const a of ATTACHMENTS) {
  assert.ok(SLOTS.some((s) => s.id === a.slot), `${a.id} bad slot`);
  assert.ok(a.price >= 0 && Number.isFinite(a.price), `${a.id} bad price`);
  assert.ok(Array.isArray(a.guns) && a.guns.length > 0, `${a.id} fits nothing`);
}
// Fist (melee) takes nothing; every ranged gun takes at least one optic.
for (const a of ATTACHMENTS) assert.ok(!a.guns.includes('fist'), `${a.id} must not fit the fist`);
assert.ok(slotOptions('smg', 'optic').length >= 2, 'smg needs optic choices');
assert.equal(slotOptions('pulse', 'magazine').length, 0, 'infinite pistol takes no mags');
assert.ok(isCompatible('rail', 'bipod') && !isCompatible('smg', 'bipod'), 'bipod fit');
assert.ok(!isCompatible('smg', 'nope'), 'unknown id incompatible');

// Stacking is multiplicative across slots.
{
  const mods = computeMods('smg', { optic: 'reflex-sight', muzzle: 'compensator' });
  assert.equal(mods.spreadMult, 0.8 * 1.05, 'spread stacks multiplicatively');
  assert.equal(mods.recoilMult, 0.65, 'single recoil mod');
  assert.equal(mods.noiseMult, 1, 'untouched slot stays 1');
}
// Unknown / incompatible entries are ignored, never crash.
{
  const mods = computeMods('smg', { optic: 'bipod', muzzle: 'nope', grip: 'vertical-grip' });
  assert.equal(mods.spreadMult, 0.9, 'only the fitting grip applies');
}

// Row application starts from stock every time (no compounding).
function stockRow() {
  return { spread: 0.055, recoil: 0.016, shake: 0.11, bloom: 0.32, range: 58, damage: 24, cooldown: 0.09, reloadTime: 1.4, magSize: 30, mag: 30 };
}
{
  const row = stockRow();
  applyToRow(row, 'smg', { optic: 'reflex-sight', muzzle: 'compensator' });
  assert.equal(row.spread, 0.055 * 0.8 * 1.05, 'row spread modified');
  assert.equal(row.recoil, 0.016 * 0.65, 'row recoil modified');
  assert.equal(row.noiseMult, 1, 'row noise default');
  assert.equal(row.magSize, 30, 'smg mag untouched without mag mod');
  applyToRow(row, 'smg', {}); // strip everything
  assert.equal(row.spread, 0.055, 'strip restores stock spread');
  assert.equal(row.recoil, 0.016, 'strip restores stock recoil');
}
// Magazine mods resize the mag and clamp a too-full tube.
{
  const row = stockRow();
  applyToRow(row, 'smg', { magazine: 'drum-mag' });
  assert.equal(row.magSize, 60, 'drum doubles smg mag');
  assert.equal(row.mag, 30, 'loaded rounds preserved');
  assert.ok(row.reloadTime > 1.4, 'drum slows reload');
  row.mag = 60;
  applyToRow(row, 'smg', { magazine: 'fast-mag' }); // 30*0.9 = 27
  assert.equal(row.magSize, 27, 'fast mag shrinks tube');
  assert.equal(row.mag, 27, 'overfilled mag clamps down');
}
// Infinite-ammo guns ignore magazine mods entirely.
{
  const row = { spread: 0.015, recoil: 0.028, shake: 0.15, bloom: 0.42, range: 65, damage: 48, cooldown: 0.24, reloadTime: 0, magSize: Infinity, mag: Infinity };
  applyToRow(row, 'pulse', { magazine: 'drum-mag', optic: 'acog-4x' });
  assert.equal(row.magSize, Infinity, 'infinite mag stays infinite');
  assert.equal(row.spread, 0.015 * 0.55, 'optic still applies to pistol');
}
// resetRow restores everything including noise.
{
  const row = stockRow(); row.noiseMult = 1;
  applyToRow(row, 'smg', { muzzle: 'suppressor' });
  assert.equal(row.noiseMult, 0.35, 'suppressor quiets');
  resetRow(row);
  assert.equal(row.noiseMult, 1, 'reset restores noise');
  assert.equal(row.damage, 24, 'reset restores damage');
}
// Equip flow: ownership + fit enforced; shared pool; unequip works.
{
  const equipped = {};
  const owned = ['reflex-sight'];
  assert.equal(equipAttachment(equipped, owned, 'smg', 'reflex-sight').ok, true, 'owned+fit equips');
  assert.equal(equipAttachment(equipped, owned, 'smg', 'acog-4x').ok, false, 'unowned rejected');
  assert.equal(equipAttachment(equipped, owned, 'smg', 'bipod').ok, false, 'unfitting rejected');
  assert.equal(equipped.smg.optic, 'reflex-sight', 'slot recorded');
  unequipSlot(equipped, 'smg', 'optic');
  assert.equal(equipped.smg.optic, undefined, 'slot cleared');
}
// Save sanitation drops junk but keeps valid builds.
{
  const { owned, equipped } = sanitizeLoad(
    ['reflex-sight', 'nope', 'drum-mag', 'reflex-sight'],
    { smg: { optic: 'reflex-sight', muzzle: 'nope' }, rail: { magazine: 'drum-mag' }, pulse: { magazine: 'drum-mag' } });
  assert.deepEqual(owned, ['reflex-sight', 'drum-mag'], 'owned cleaned + deduped');
  assert.deepEqual(equipped, { smg: { optic: 'reflex-sight' } }, 'equipped cleaned (rail/drum unowned, pulse/drum unfit)');
}
// Build summary reads sensibly.
{
  assert.equal(describeBuild('smg', {}).count, 0, 'stock count 0');
  const d = describeBuild('smg', { optic: 'reflex-sight', muzzle: 'suppressor' });
  assert.equal(d.count, 2, 'two fitted');
  assert.ok(d.text.includes('noise'), 'summary mentions stealth');
}
// captureBase snapshots stock handling once; repeated apply does not compound.
{
  const row = stockRow();
  captureBase(row);
  const snap = { ...row.baseStats };
  applyToRow(row, 'smg', { muzzle: 'compensator' });
  applyToRow(row, 'smg', { muzzle: 'compensator' });
  assert.equal(row.spread, snap.spread * 1.05, 'second apply uses same base, not compounded spread');
}
// ADS aim math: tightens cone + steadies look on foot, inert in vehicles.
{
  assert.equal(adsSpreadMultiplier(true, false), 0.55, 'ads tightens cone on foot');
  assert.equal(adsSpreadMultiplier(false, false), 1, 'no aim, no change');
  assert.equal(adsSpreadMultiplier(true, true), 1, 'ads inert in vehicle');
  assert.equal(adsSensitivityMultiplier(true, false), 0.6, 'ads steadies look');
  assert.equal(adsSensitivityMultiplier(false, false), 1, 'hip look full speed');
  assert.equal(adsSensitivityMultiplier(true, true), 1, 'vehicle look unaffected');
}
console.log('attachments.unit.mjs: all gun-attachment tests passed.');
