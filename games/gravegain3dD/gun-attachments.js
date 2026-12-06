// GraveGain3dD: Gun customization — attachments that change how a weapon handles.
// Gun-Club-VR-style workbench: 5 slots (optic, muzzle, grip, magazine, ammo),
// one attachment per slot per gun. Modifiers are multiplicative so attachments
// stack predictably; magazine mods add/multiply base mag size. Melee (fist)
// takes no attachments; infinite-ammo guns take no magazine mods.
//
// Framework-free (no Babylon/DOM imports) so browser code and Node unit tests
// share it. Runtime rows live on the WEAPONS rows in main.js; this module only
// computes and applies plain-data modifiers.

export const SLOTS = [
  { id: 'optic', label: 'Optic' },
  { id: 'muzzle', label: 'Muzzle' },
  { id: 'grip', label: 'Grip' },
  { id: 'magazine', label: 'Magazine' },
  { id: 'ammo', label: 'Ammo' },
];

const RANGED = ['pulse', 'smg', 'shotgun', 'rail', 'bubble', 'disco', 'boomer', 'pogo', 'confetti', 'moonball', 'glitter'];
const FINITE = ['smg', 'shotgun', 'rail', 'bubble', 'disco', 'boomer', 'pogo', 'confetti', 'moonball', 'glitter'];
const MARKSMAN = ['pulse', 'smg', 'rail', 'glitter'];
const ENERGY = ['pulse', 'rail', 'bubble', 'disco', 'boomer', 'glitter'];

// mods: multipliers (1 = no change) except magAdd (flat rounds added first).
export const ATTACHMENTS = [
  // ---- Optics: tighten the cone, calmer bloom ----
  { id: 'reflex-sight', slot: 'optic', name: 'REFLEX SIGHT', price: 250, desc: 'Snappy dot sight. Tighter cone.', guns: RANGED, mods: { spreadMult: 0.8, bloomMult: 0.85 } },
  { id: 'holo-sight', slot: 'optic', name: 'HOLO SIGHT', price: 400, desc: 'Wide holo window. Much tighter cone, hair slower trigger.', guns: RANGED, mods: { spreadMult: 0.7, cooldownMult: 1.02 } },
  { id: 'acog-4x', slot: 'optic', name: 'ACOG 4X', price: 650, desc: 'Magnified prism. Laser cone, longer reach, slower handling.', guns: MARKSMAN, mods: { spreadMult: 0.55, rangeMult: 1.15, cooldownMult: 1.08 } },
  // ---- Muzzles: recoil vs stealth vs reach ----
  { id: 'suppressor', slot: 'muzzle', name: 'SUPPRESSOR', price: 500, desc: 'Whisper can. Tiny noise radius, slightly softer hits.', guns: RANGED, mods: { noiseMult: 0.35, rangeMult: 0.92, damageMult: 0.95 } },
  { id: 'compensator', slot: 'muzzle', name: 'COMPENSATOR', price: 450, desc: 'Ported brake. Tames climb, cone opens a touch.', guns: RANGED, mods: { recoilMult: 0.65, shakeMult: 0.7, spreadMult: 1.05 } },
  { id: 'extended-barrel', slot: 'muzzle', name: 'EXTENDED BARREL', price: 600, desc: 'Longer tube. More velocity and reach, slightly more kick.', guns: ['pulse', 'smg', 'shotgun', 'rail', 'bubble', 'disco', 'boomer', 'pogo', 'confetti', 'moonball', 'glitter'], mods: { rangeMult: 1.25, spreadMult: 0.9, recoilMult: 1.08 } },
  // ---- Grips: control the gun ----
  { id: 'vertical-grip', slot: 'grip', name: 'VERTICAL GRIP', price: 350, desc: 'Classic foregrip. Less climb, steadier cone.', guns: RANGED, mods: { recoilMult: 0.75, spreadMult: 0.9 } },
  { id: 'angled-grip', slot: 'grip', name: 'ANGLED GRIP', price: 300, desc: 'Speed grip. Snappier trigger, slightly less control.', guns: RANGED, mods: { recoilMult: 0.85, cooldownMult: 0.95 } },
  { id: 'bipod', slot: 'grip', name: 'BIPOD', price: 550, desc: 'Deployed legs. Rock-steady but sluggish.', guns: ['rail', 'shotgun', 'moonball'], mods: { recoilMult: 0.55, spreadMult: 0.8, cooldownMult: 1.15 } },
  // ---- Magazines: capacity vs reload (finite-ammo guns only) ----
  { id: 'extended-mag', slot: 'magazine', name: 'EXTENDED MAG', price: 400, desc: '+50% capacity, a touch slower to seat.', guns: FINITE, mods: { magMult: 1.5, reloadMult: 1.1 } },
  { id: 'drum-mag', slot: 'magazine', name: 'DRUM MAG', price: 700, desc: 'Double capacity, heavy and slow to reload.', guns: ['smg', 'bubble', 'disco', 'boomer', 'pogo', 'confetti', 'glitter', 'shotgun'], mods: { magMult: 2.0, reloadMult: 1.35, cooldownMult: 1.03 } },
  { id: 'fast-mag', slot: 'magazine', name: 'FAST MAG', price: 350, desc: 'Slick feed lips. Much faster reloads, slightly smaller mag.', guns: FINITE, mods: { reloadMult: 0.65, magMult: 0.9 } },
  // ---- Ammo: damage character ----
  { id: 'ap-rounds', slot: 'ammo', name: 'AP ROUNDS', price: 600, desc: 'Piercing cores. Harder hits, further carry, more kick.', guns: ['pulse', 'smg', 'shotgun', 'rail'], mods: { damageMult: 1.25, rangeMult: 1.1, recoilMult: 1.1 } },
  { id: 'hollow-point', slot: 'ammo', name: 'HOLLOW POINT', price: 550, desc: 'Mushrooming slugs. Big close damage, short legs.', guns: ['pulse', 'smg', 'shotgun', 'disco', 'pogo', 'confetti', 'moonball'], mods: { damageMult: 1.35, rangeMult: 0.8 } },
  { id: 'ion-tracer', slot: 'ammo', name: 'ION TRACER', price: 500, desc: 'Charged energy. Cleaner grouping, hotter hits.', guns: ENERGY, mods: { damageMult: 1.1, spreadMult: 0.9 } },
];

export function attachmentById(id) {
  return ATTACHMENTS.find((a) => a.id === id) || null;
}

export function slotOptions(gunId, slotId) {
  return ATTACHMENTS.filter((a) => a.slot === slotId && a.guns.includes(gunId));
}

export function isCompatible(gunId, attachmentId) {
  const a = attachmentById(attachmentId);
  return !!a && a.guns.includes(gunId);
}

// Combined multipliers for one gun's equipped map { slot: attId }.
export function computeMods(gunId, slotMap = {}) {
  const out = {
    spreadMult: 1, recoilMult: 1, shakeMult: 1, bloomMult: 1,
    rangeMult: 1, damageMult: 1, cooldownMult: 1, reloadMult: 1,
    noiseMult: 1, magMult: 1, magAdd: 0,
  };
  for (const attId of Object.values(slotMap || {})) {
    const a = attachmentById(attId);
    if (!a || !a.guns.includes(gunId)) continue;
    const m = a.mods || {};
    for (const k of Object.keys(out)) {
      if (k === 'magAdd') { if (Number.isFinite(m.magAdd)) out.magAdd += m.magAdd; }
      else if (Number.isFinite(m[k])) out[k] *= m[k];
    }
  }
  return out;
}

// Snapshot the tunables an attachment may change, so re-equips always start
// from stock instead of compounding.
export function captureBase(row) {
  row.baseStats = {
    spread: row.spread, recoil: row.recoil, shake: row.shake, bloom: row.bloom,
    range: row.range, damage: row.damage, cooldown: row.cooldown,
    reloadTime: row.reloadTime, magSize: row.magSize,
  };
  if (!Number.isFinite(row.noiseMult)) row.noiseMult = 1;
  return row.baseStats;
}

// Apply a gun's equipped map onto its live WEAPONS row (mutates handling
// fields only; mag/reserve counts, ammo alias and visuals are untouched).
export function applyToRow(row, gunId, slotMap = {}) {
  if (!row.baseStats) captureBase(row);
  const base = row.baseStats;
  const mods = computeMods(gunId, slotMap);
  row.spread = base.spread * mods.spreadMult;
  row.recoil = base.recoil * mods.recoilMult;
  row.shake = base.shake * mods.shakeMult;
  row.bloom = base.bloom * mods.bloomMult;
  row.range = base.range * mods.rangeMult;
  row.damage = base.damage * mods.damageMult;
  row.cooldown = base.cooldown * mods.cooldownMult;
  row.reloadTime = base.reloadTime * mods.reloadMult;
  row.noiseMult = mods.noiseMult;
  if (Number.isFinite(base.magSize)) {
    row.magSize = Math.max(1, Math.round((base.magSize + mods.magAdd) * mods.magMult));
    if (Number.isFinite(row.mag)) row.mag = Math.min(row.mag, row.magSize);
  } else {
    row.magSize = base.magSize; // infinite-ammo guns ignore magazine mods
  }
  return mods;
}

export function resetRow(row) {
  if (!row.baseStats) return;
  const b = row.baseStats;
  row.spread = b.spread; row.recoil = b.recoil; row.shake = b.shake;
  row.bloom = b.bloom; row.range = b.range; row.damage = b.damage;
  row.cooldown = b.cooldown; row.reloadTime = b.reloadTime;
  row.magSize = b.magSize; row.noiseMult = 1;
}

// Equip validation: owned, compatible, correct slot. Returns { ok, reason }.
export function equipAttachment(equipped, owned, gunId, attachmentId) {
  const a = attachmentById(attachmentId);
  if (!a) return { ok: false, reason: 'Unknown attachment.' };
  if (!a.guns.includes(gunId)) return { ok: false, reason: `${a.name} doesn't fit this weapon.` };
  if (!owned.includes(attachmentId)) return { ok: false, reason: `${a.name} isn't owned — buy it first.` };
  if (!equipped[gunId]) equipped[gunId] = {};
  equipped[gunId][a.slot] = attachmentId;
  return { ok: true };
}

export function unequipSlot(equipped, gunId, slotId) {
  if (equipped[gunId]) delete equipped[gunId][slotId];
}

// Strip unknown ids, wrong-slot entries and incompatible fits (for saves).
export function sanitizeLoad(owned, equipped) {
  const cleanOwned = (Array.isArray(owned) ? owned : []).filter((id) => attachmentById(id));
  const cleanEquipped = {};
  if (equipped && typeof equipped === 'object') {
    for (const [gunId, slots] of Object.entries(equipped)) {
      if (!slots || typeof slots !== 'object') continue;
      for (const [slot, attId] of Object.entries(slots)) {
        const a = attachmentById(attId);
        if (!a || a.slot !== slot || !a.guns.includes(gunId)) continue;
        if (!cleanOwned.includes(attId)) continue; // equipped implies owned
        if (!cleanEquipped[gunId]) cleanEquipped[gunId] = {};
        cleanEquipped[gunId][slot] = attId;
      }
    }
  }
  return { owned: [...new Set(cleanOwned)], equipped: cleanEquipped };
}

// Aim-down-sights handling: tightens the cone when aiming on foot.
// Pure helper so aim math stays unit-testable outside the render loop.
export function adsSpreadMultiplier(aiming, inVehicle) {
  return aiming && !inVehicle ? 0.55 : 1;
}

export function adsSensitivityMultiplier(aiming, inVehicle) {
  return aiming && !inVehicle ? 0.6 : 1;
}

// Human-readable handling summary for the gunsmith bench.
export function describeBuild(gunId, slotMap = {}) {
  const mods = computeMods(gunId, slotMap);
  const bits = [];
  const pct = (m) => `${m > 1 ? '+' : ''}${Math.round((m - 1) * 100)}%`;
  if (mods.spreadMult !== 1) bits.push(`cone ${pct(1 / mods.spreadMult)} tighter`);
  if (mods.recoilMult !== 1) bits.push(`recoil ${pct(mods.recoilMult)}`);
  if (mods.damageMult !== 1) bits.push(`damage ${pct(mods.damageMult)}`);
  if (mods.rangeMult !== 1) bits.push(`range ${pct(mods.rangeMult)}`);
  if (mods.cooldownMult !== 1) bits.push(`speed ${pct(1 / mods.cooldownMult)}`);
  if (mods.reloadMult !== 1) bits.push(`reload ${pct(mods.reloadMult)}`);
  if (mods.noiseMult !== 1) bits.push(`noise ${pct(mods.noiseMult)}`);
  if (mods.magMult !== 1 || mods.magAdd) bits.push(`mag ×${mods.magMult}${mods.magAdd ? ` +${mods.magAdd}` : ''}`);
  const count = Object.keys(slotMap || {}).length;
  return { count, text: count === 0 ? 'Stock — no attachments fitted.' : bits.join(' · ') || 'Cosmetic fit.' };
}
