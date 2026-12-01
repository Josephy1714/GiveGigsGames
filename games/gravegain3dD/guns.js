// GraveGain3dD: Gun Items — canonical gun item defs + mag/reserve reload logic.
// Framework-free (no Babylon/DOM imports) so browser code and Node unit tests share it.
//
// Item fields mirror the WEAPONS tuning rows in main.js by weaponIdx. Totals are
// preserved: magSize + reserveStart === the legacy single-pool ammo value, except
// the KINETIC FIST and PULSE PISTOL which have infinite reserve by design.
export const GUN_ITEMS = [
  { id: 'fist', weaponIdx: 0, name: 'KINETIC FIST', price: 0, magSize: Infinity, reserveStart: Infinity, reloadTime: 0, ammoRefill: 0, category: 'melee', desc: 'Melee shock gauntlet. Never runs dry.' },
  { id: 'pulse', weaponIdx: 1, name: 'PULSE PISTOL', price: 0, magSize: Infinity, reserveStart: Infinity, reloadTime: 0, ammoRefill: 0, category: 'sidearm', desc: 'Standard envoy sidearm. Infinite reserve.' },
  { id: 'smg', weaponIdx: 2, name: 'STREET SMG', price: 450, magSize: 30, reserveStart: 150, reloadTime: 1.4, ammoRefill: 240, category: 'cqc', desc: 'Rapid 9mm stream. 30-round mag.' },
  { id: 'shotgun', weaponIdx: 3, name: 'RIOT SHOTGUN', price: 750, magSize: 6, reserveStart: 36, reloadTime: 2.1, ammoRefill: 56, category: 'cqc', desc: '5-pellet crowd answer. 6-shell tube.' },
  { id: 'rail', weaponIdx: 4, name: 'RAIL CARBINE', price: 1400, magSize: 5, reserveStart: 19, reloadTime: 1.9, ammoRefill: 32, category: 'marksman', desc: '115m hyper-velocity piercer. 5-cell mag.' },
  { id: 'bubble', weaponIdx: 5, name: 'BUBBLE BLASTER', price: 500, magSize: 12, reserveStart: 78, reloadTime: 1.3, ammoRefill: 120, category: 'party', desc: 'Bouncing bubble ordnance. 12-round mag.' },
  { id: 'disco', weaponIdx: 6, name: 'DISCO STAR', price: 650, magSize: 9, reserveStart: 56, reloadTime: 1.5, ammoRefill: 85, category: 'party', desc: '6-pellet mirror-shard fan. 9-round mag.' },
  { id: 'boomer', weaponIdx: 7, name: 'BOOMERANG BEAM', price: 900, magSize: 6, reserveStart: 39, reloadTime: 1.5, ammoRefill: 60, category: 'trick', desc: 'Curving pursuit bolt. 6-round mag.' },
  { id: 'pogo', weaponIdx: 8, name: 'POGO POPPER', price: 800, magSize: 10, reserveStart: 60, reloadTime: 1.4, ammoRefill: 90, category: 'trick', desc: 'Bouncing popper rounds. 10-round mag.' },
  { id: 'confetti', weaponIdx: 9, name: 'CONFETTI CANNON', price: 700, magSize: 8, reserveStart: 32, reloadTime: 1.7, ammoRefill: 55, category: 'party', desc: '13-pellet party blast. 8-round drum.' },
  { id: 'moonball', weaponIdx: 10, name: 'MOONBALL LAUNCHER', price: 1100, magSize: 4, reserveStart: 26, reloadTime: 1.9, ammoRefill: 42, category: 'heavy', desc: 'Lobbed splash ordnance. 4-moon cylinder.' },
  { id: 'glitter', weaponIdx: 11, name: 'GLITCH GLITTER', price: 600, magSize: 15, reserveStart: 90, reloadTime: 1.3, ammoRefill: 145, category: 'cqc', desc: 'Waving glitch stream. 15-round mag.' },
  { id: 'napalm', weaponIdx: 12, name: 'NAPALM THROWER', price: 1600, magSize: 100, reserveStart: 300, reloadTime: 2.6, ammoRefill: 400, category: 'heavy', desc: 'Gelled-fuel cone. Ignites everything it touches. 100-unit tank.' },
];

export function gunItemByIdx(weaponIdx) {
  return GUN_ITEMS.find((g) => g.weaponIdx === weaponIdx) || null;
}

export function gunItemById(id) {
  return GUN_ITEMS.find((g) => g.id === id) || null;
}

export function isInfiniteAmmo(itemOrWeapon) {
  return !Number.isFinite(itemOrWeapon.magSize);
}

/** Shop-facing copy: adds reserve refill hint for finite weapons. */
export function gunShopDesc(item) {
  if (!item) return '';
  if (isInfiniteAmmo(item)) return item.desc;
  const bonus = item.ammoRefill ?? item.reserveStart;
  return `${item.desc} +${bonus} reserve on purchase.`;
}

// Runtime per-weapon ammo state. Kept as plain data on the WEAPONS row in main.js
// ({ mag, reserve, reloading, reloadT }) so save/telemetry shapes stay unchanged.
export function createGunState(item) {
  return {
    mag: item.magSize,
    reserve: item.reserveStart,
    reloading: false,
    reloadT: 0,
  };
}

// A trigger pull may fire when not mid-reload and a round is chambered
// (infinite-mag weapons always have one).
export function canFire(weapon) {
  if (weapon.reloading) return false;
  if (isInfiniteAmmo(weapon)) return true;
  return weapon.mag > 0;
}

// Consume one trigger pull. Returns true when a shot leaves the muzzle.
export function consumeShot(weapon) {
  if (weapon.reloading) return false;
  if (isInfiniteAmmo(weapon)) return true;
  if (weapon.mag <= 0) return false;
  weapon.mag -= 1;
  return true;
}

// Returns true when a reload actually starts.
export function startReload(weapon) {
  if (weapon.reloading) return false;
  if (isInfiniteAmmo(weapon)) return false;
  if (weapon.mag >= weapon.magSize) return false;
  if (weapon.reserve <= 0) return false;
  weapon.reloading = true;
  weapon.reloadT = weapon.reloadTime;
  return true;
}

// Advance a reload by dt seconds. Returns 'done' on the completing tick.
export function updateReload(weapon, dt) {
  if (!weapon.reloading) return null;
  weapon.reloadT -= dt;
  if (weapon.reloadT > 0) return null;
  const need = weapon.magSize - weapon.mag;
  const take = Math.max(0, Math.min(need, weapon.reserve));
  weapon.mag += take;
  weapon.reserve -= take;
  weapon.reloading = false;
  weapon.reloadT = 0;
  return 'done';
}

export function cancelReload(weapon) {
  weapon.reloading = false;
  weapon.reloadT = 0;
}

// HUD ammo cell: '∞' for infinite, 'RELOADING…' mid-reload, else 'mag | reserve'.
export function ammoLabel(weapon) {
  if (isInfiniteAmmo(weapon)) return '∞';
  if (weapon.reloading) return 'RELOADING…';
  return `${weapon.mag} | ${weapon.reserve}`;
}