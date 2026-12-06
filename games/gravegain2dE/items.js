/* GraveGain2DE item catalog — weapons, support, throwables, and temporary companions
 * Inspired by GraveGain 3D/3dE model catalog (weapons, props, enemies, mounts).
 */
(function () {
  'use strict';

  const ITEMS = [
    // --- Support / pickups ---
    { id: 'forge_ale', name: 'Forge Ale', icon: '🍺', category: 'support', rarity: 1.2, color: '#fbbf24',
      model: 'gg-prop-alchemical-table', desc: 'Deep Forge brew — restores 25% damage.',
      onPickup: { heal: 25, popup: 'FORGE ALE -25%', sound: 'heal' } },
    { id: 'sparkite_crystal', name: 'Sparkite Crystal', icon: '💎', category: 'support', rarity: 0.9, color: '#67e8f9',
      model: 'gg-prop-sparkite-crystal', desc: 'Temporary power surge (+25% damage for 6s).',
      onPickup: { buffPower: 1.25, buffTime: 6, popup: 'SPARKITE POWER!', sound: 'orb' } },
    { id: 'safespace_beacon', name: 'SafeSpace Beacon', icon: '🛡️', category: 'support', rarity: 0.7, color: '#38bdf8',
      model: 'gg-prop-safespace-portal', desc: 'Brief invulnerability and a small heal.',
      onPickup: { invuln: 2.2, heal: 10, popup: 'SAFESPACE!', sound: 'orb' } },
    { id: 'botany_pod', name: 'Botany Pod', icon: '🌱', category: 'support', rarity: 0.85, color: '#4ade80',
      model: 'gg-prop-botany-pod', desc: 'Leaves a healing hydroponic puddle.',
      onPickup: { puddleHeal: 12, puddleLife: 5, popup: 'BOTANY POD!', sound: 'heal' } },
    { id: 'ley_surge', name: 'Ley Surge', icon: '⚡', category: 'support', rarity: 0.55, color: '#fde047',
      model: 'gg-prop-necro-pylon', desc: 'Charges your race ultimate immediately.',
      onPickup: { ultimate: true, popup: 'SURGE CHARGED!', sound: 'orb' } },

    // --- Throwables ---
    { id: 'sparkite_bomb', name: 'Sparkite Bomb', icon: '💣', category: 'throwable', rarity: 1.0, color: '#fb923c',
      model: 'gg-prop-supply-crate', desc: 'Explodes on contact — huge knockback.',
      onPickup: { explode: { dmg: 18, kb: 440, kbg: 1.18, angle: 65 } } },
    { id: 'flaming_skull', name: 'Flaming Skull', icon: '💀', category: 'throwable', rarity: 0.8, color: '#f97316',
      model: 'gg-enemy-flaming-skull', desc: 'Homing cursed skull you fling forward.',
      onPickup: { throwProj: { kind: 'homing', dmg: 14, kb: 340, kbg: 1.1, speed: 520, life: 2.4, homing: true, explode: true } } },
    { id: 'acid_flask', name: 'Acid Flask', icon: '🧪', category: 'throwable', rarity: 0.9, color: '#a78bfa',
      model: 'gg-prop-loot-hoard', desc: 'Arcing poison splash.',
      onPickup: { throwProj: { kind: 'flask', dmg: 12, kb: 280, kbg: 0.95, toss: true, poison: 4, poisonTicks: 4 } } },
    { id: 'necro_pylon_seed', name: 'Necro Pylon Seed', icon: '🗼', category: 'throwable', rarity: 0.65, color: '#f43f5e',
      model: 'gg-prop-necro-pylon', desc: 'Plants a damaging ley trap.',
      onPickup: { plantTrap: { dmg: 10, kb: 280, kbg: 0.95, dur: 5, range: 72, color: '#f43f5e' } } },

    // --- Held weapons (timed) ---
    { id: 'steel_longsword', name: 'Steel Longsword', icon: '⚔️', category: 'weapon', rarity: 0.85, color: '#94a3b8',
      model: 'gg3d-warrior-sword-shield', desc: 'Held blade — stronger melee swings for 8s.',
      onPickup: { held: { type: 'melee', dur: 8, dmg: 16, kb: 380, kbg: 1.12, reach: 48, smash: true } } },
    { id: 'spiked_warhammer', name: 'Spiked Warhammer', icon: '🔨', category: 'weapon', rarity: 0.7, color: '#fb923c',
      model: 'gg3d-spiked-warhammer', desc: 'Heavy smash hammer for 7s.',
      onPickup: { held: { type: 'melee', dur: 7, dmg: 20, kb: 460, kbg: 1.22, reach: 52, smash: true, slow: 0.85 } } },
    { id: 'chem_gun', name: 'Magitech Chem-Gun', icon: '🔫', category: 'weapon', rarity: 0.75, color: '#4ade80',
      model: 'gg3d-magitech-chemgun', desc: 'Toxic bolt shooter for 9s.',
      onPickup: { held: { type: 'gun', dur: 9, dmg: 8, kb: 200, kbg: 0.8, speed: 780, cd: 0.28, poison: 3, poisonTicks: 3, proj: 'needle' } } },
    { id: 'm4_carbine', name: 'M4 Carbine', icon: '🪖', category: 'weapon', rarity: 0.7, color: '#38bdf8',
      model: 'gg3db-m4-carbine', desc: 'Rapid pulse carbine for 8s.',
      onPickup: { held: { type: 'gun', dur: 8, dmg: 5, kb: 140, kbg: 0.6, speed: 920, cd: 0.14, proj: 'pulse' } } },
    { id: 'breach_shotgun', name: 'Breach Shotgun', icon: '💥', category: 'weapon', rarity: 0.65, color: '#fbbf24',
      model: 'gg3db-breach-shotgun', desc: 'Close-range blast gun for 7s.',
      onPickup: { held: { type: 'shotgun', dur: 7, dmg: 6, kb: 260, kbg: 1.05, speed: 700, cd: 0.55, pellets: 4, spread: 10, proj: 'pulse' } } },
    { id: 'devastator', name: 'Devastator', icon: '🚀', category: 'weapon', rarity: 0.45, color: '#ef4444',
      model: 'gg3dc-devastator', desc: 'One massive rocket, then discarded.',
      onPickup: { held: { type: 'rocket', dur: 12, dmg: 24, kb: 520, kbg: 1.3, speed: 480, cd: 99, ammo: 1, proj: 'fireball', explode: true } } },
    { id: 'astral_staff', name: 'Astral Staff', icon: '🪄', category: 'weapon', rarity: 0.7, color: '#c084fc',
      model: 'gg3d-astral-staff', desc: 'Arcane beam staff for 8s.',
      onPickup: { held: { type: 'gun', dur: 8, dmg: 9, kb: 240, kbg: 0.9, speed: 640, cd: 0.36, pierce: 1, proj: 'lance', homing: true } } },

    // --- Temporary companions (Assist-style) ---
    { id: 'assist_wolf', name: 'Grave Wolf', icon: '🐺', category: 'companion', rarity: 0.7, color: '#a8a29e',
      model: 'gg-enemy-grave-wolf', desc: 'Summons a Grave Wolf ally for 9s.',
      onPickup: { companion: { kind: 'wolf', life: 9, speed: 320, dmg: 9, kb: 260, kbg: 0.95, range: 36, cd: 0.7 } } },
    { id: 'assist_bat', name: 'Spore Bat', icon: '🦇', category: 'companion', rarity: 0.75, color: '#a3e635',
      model: 'gg-enemy-spore-bat', desc: 'Spore Bat that divebombs foes for 8s.',
      onPickup: { companion: { kind: 'bat', life: 8, speed: 380, dmg: 7, kb: 200, kbg: 0.85, range: 40, cd: 0.55, healOnHit: 2, fly: true } } },
    { id: 'assist_drake', name: 'Ember Drake', icon: '🐉', category: 'companion', rarity: 0.55, color: '#f97316',
      model: 'gg-enemy-ember-drake', desc: 'Ember Drake whelp breathes fire for 10s.',
      onPickup: { companion: { kind: 'drake', life: 10, speed: 260, dmg: 11, kb: 300, kbg: 1.05, range: 120, cd: 1.1, fly: true, breath: true } } },
    { id: 'assist_spider', name: 'Crypt Weaver', icon: '🕷️', category: 'companion', rarity: 0.6, color: '#e879f9',
      model: 'gg-enemy-tomb-spider', desc: 'Spider ally that snares and bites for 9s.',
      onPickup: { companion: { kind: 'spider', life: 9, speed: 300, dmg: 8, kb: 220, kbg: 0.9, range: 42, cd: 0.65, fear: 0.4 } } }
  ];

  const BY_ID = Object.fromEntries(ITEMS.map((it) => [it.id, it]));

  function weightedPick(excludeCrate) {
    const pool = ITEMS.filter((it) => !excludeCrate || it.id !== 'crate');
    let total = 0;
    for (const it of pool) total += it.rarity;
    let roll = Math.random() * total;
    for (const it of pool) {
      roll -= it.rarity;
      if (roll <= 0) return it.id;
    }
    return pool[0].id;
  }

  window.GG2DE_ITEMS = {
    ITEMS,
    get: (id) => BY_ID[id] || ITEMS[0],
    pick: weightedPick,
    CRATE: 'crate'
  };
})();
