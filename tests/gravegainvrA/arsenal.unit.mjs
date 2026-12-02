// GraveGain vrA arsenal contract tests (Node, no browser).
// Proves the four-weapon dual-wield table is sane: every id is equippable
// in either hand, guns carry usable magazines and timings, the buckler is
// smaller but returns harder than the kite shield, and the revolver hits
// harder and slower than the pistol.
// Run: node tests/gravegainvrA/arsenal.unit.mjs
import { strict as assert } from 'node:assert';
import { GUNS, SHIELDS, WEAPONS, HANDS, defaultLoadout, isGun, isShield, loadoutValid, sanitizeLoadout } from '../../games/gravegainvrA/arsenal.mjs';

// --- every weapon equippable in either hand ---
{
  const ids = Object.keys(WEAPONS);
  assert.deepEqual([...ids].sort(), ["buckler", "kite", "pistol", "revolver"], "exactly the four weapons");
  for (const hand of HANDS) {
    for (const id of ids) {
      assert.ok(loadoutValid({ ...defaultLoadout(), [hand]: id }), `${id} fits in the ${hand} hand`);
    }
  }
}

// --- guns: usable magazines, positive timings and damage ---
{
  for (const [id, gun] of Object.entries(GUNS)) {
    assert.equal(gun.kind, "gun", `${id} is a gun`);
    assert.ok(Number.isInteger(gun.mag) && gun.mag > 1, `${id} has a real magazine`);
    assert.ok(gun.interval > 0 && gun.reload > 0, `${id} has positive timings`);
    assert.ok(gun.dmg >= 1 && gun.overdrive > gun.dmg, `${id} overdrive beats base damage`);
    assert.deepEqual(gun.sound.length, 2, `${id} carries a shoot sound`);
  }
  assert.ok(GUNS.revolver.dmg > GUNS.pistol.dmg, "revolver hits harder than the pistol");
  assert.ok(GUNS.revolver.mag < GUNS.pistol.mag, "revolver carries fewer rounds");
  assert.ok(GUNS.revolver.interval > GUNS.pistol.interval, "revolver fires slower");
  assert.ok(GUNS.revolver.reload > GUNS.pistol.reload, "revolver reloads slower");
}

// --- shields: ellipse size trades against return damage ---
{
  for (const [id, shield] of Object.entries(SHIELDS)) {
    assert.equal(shield.kind, "shield", `${id} is a shield`);
    assert.ok(shield.w > 0 && shield.h > 0, `${id} has a real deflect ellipse`);
    assert.ok(shield.returnDmg >= 2, `${id} return hurts`);
  }
  assert.ok(SHIELDS.buckler.w < SHIELDS.kite.w, "buckler is smaller than the kite shield");
  assert.ok(SHIELDS.buckler.returnDmg > SHIELDS.kite.returnDmg, "buckler returns harder than the kite shield");
}

// --- loadout helpers: defaults valid, junk sanitized ---
{
  assert.ok(loadoutValid(defaultLoadout()), "default loadout is valid");
  assert.ok(!loadoutValid({ right: "pistol", left: "lance" }), "unknown weapon rejected");
  assert.deepEqual(sanitizeLoadout(null), defaultLoadout(), "missing save falls back to defaults");
  assert.deepEqual(
    sanitizeLoadout({ right: "revolver", left: "banana" }),
    { right: "revolver", left: "kite" },
    "one bad slot keeps the other and repairs the bad one",
  );
}

console.log('GraveGain vrA arsenal.unit.mjs PASSED.');
