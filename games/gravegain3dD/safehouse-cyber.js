// GraveGain 3dD — Safehouses + Cyberware (playable progression hub).
// Builds enterable loft markers from SAFEHOUSES and sells CYBERWARE_UPGRADES.
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { SAFEHOUSES, CYBERWARE_UPGRADES } from './city-data.js';

export { SAFEHOUSES, CYBERWARE_UPGRADES };

const INTERACT_RADIUS = 8.5;

export function findNearestSafehouse(px, pz, radius = INTERACT_RADIUS) {
  let best = null;
  let bestD = radius;
  for (const s of SAFEHOUSES) {
    const d = Math.hypot(s.x - px, s.z - pz);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

export function isSafehouseUnlocked(safehouse, unlockedIds) {
  if (!safehouse) return false;
  if (safehouse.unlockedByDefault) return true;
  return Array.isArray(unlockedIds) && unlockedIds.includes(safehouse.id);
}

export function cyberwareOwnedSet(ownedIds) {
  return new Set(Array.isArray(ownedIds) ? ownedIds : []);
}

/** Runtime modifiers applied while cyberware is owned. */
export function cyberwareMods(ownedIds) {
  const own = cyberwareOwnedSet(ownedIds);
  return {
    sprintMult: own.has('cw-reflex') ? 1.2 : 1,
    maxArmorBonus: own.has('cw-subdermal') ? 35 : 0,
    senseMult: own.has('cw-optic') ? 1.45 : 1,
    rechargeMult: own.has('cw-capacitor') ? 1.25 : 1,
  };
}

export function maxArmorFor(ownedIds) {
  return 100 + cyberwareMods(ownedIds).maxArmorBonus;
}

function mkMat(scene, name, diff, emis, alpha = 1) {
  const m = new BABYLON.StandardMaterial(name, scene);
  m.diffuseColor = new BABYLON.Color3(...diff);
  m.emissiveColor = new BABYLON.Color3(...emis);
  m.specularColor = new BABYLON.Color3(0.35, 0.38, 0.42);
  if (alpha < 1) m.alpha = alpha;
  return m;
}

/**
 * Build visible safehouse pads + loft shells. Returns { update(t), markers }.
 * `unlockedIds` is read live via getter so unlocks refresh neon without rebuild.
 */
export function buildSafehouses(scene, city, getUnlockedIds = () => []) {
  const wall = mkMat(scene, 'sh-wall', [0.12, 0.16, 0.22], [0.04, 0.08, 0.12]);
  const glass = mkMat(scene, 'sh-glass', [0.2, 0.45, 0.55], [0.08, 0.28, 0.4], 0.45);
  const neonLocked = mkMat(scene, 'sh-neon-lock', [0.55, 0.2, 0.35], [0.7, 0.15, 0.35]);
  const neonOpen = mkMat(scene, 'sh-neon-open', [0.15, 0.85, 0.55], [0.1, 0.9, 0.45]);
  neonLocked.disableLighting = true;
  neonOpen.disableLighting = true;

  const markers = [];
  const animated = [];

  for (const sh of SAFEHOUSES) {
    const root = new BABYLON.TransformNode('safehouse-' + sh.id, scene);
    root.position.set(sh.x, 0, sh.z);

    const pad = BABYLON.MeshBuilder.CreateBox('sh-pad-' + sh.id, { width: 10, height: 0.18, depth: 10 }, scene);
    pad.material = wall;
    pad.position.set(0, 0.09, 0);
    pad.parent = root;
    pad.isPickable = false;
    pad.freezeWorldMatrix();

    const shell = BABYLON.MeshBuilder.CreateBox('sh-shell-' + sh.id, { width: 8.5, height: 5.2, depth: 7.2 }, scene);
    shell.material = wall;
    shell.position.set(0, 2.7, -0.6);
    shell.parent = root;
    shell.isPickable = false;
    if (city?.addOBB) {
      city.addOBB(sh.x, sh.z, 4.4, 3.8, 0, 0.1, 5.4, { kind: 'safehouse' });
    }

    const facade = BABYLON.MeshBuilder.CreateBox('sh-glass-' + sh.id, { width: 6.2, height: 3.4, depth: 0.25 }, scene);
    facade.material = glass;
    facade.position.set(0, 2.4, 3.1);
    facade.parent = root;
    facade.isPickable = false;

    const halo = BABYLON.MeshBuilder.CreateTorus('sh-halo-' + sh.id, {
      diameter: 4.2, thickness: 0.28, tessellation: 20
    }, scene);
    halo.material = neonLocked;
    halo.position.set(0, 6.2, 0);
    halo.parent = root;
    halo.isPickable = false;

    const beacon = BABYLON.MeshBuilder.CreateBox('sh-beacon-' + sh.id, { width: 2.4, height: 0.35, depth: 0.2 }, scene);
    beacon.material = neonLocked;
    beacon.position.set(0, 5.5, 3.2);
    beacon.parent = root;
    beacon.isPickable = false;

    markers.push({ def: sh, root, halo, beacon });
    animated.push((t) => {
      const unlocked = isSafehouseUnlocked(sh, getUnlockedIds());
      const mat = unlocked ? neonOpen : neonLocked;
      halo.material = mat;
      beacon.material = mat;
      halo.rotation.y = t * 1.4;
      halo.position.y = 6.2 + Math.sin(t * 2.1 + sh.x * 0.01) * 0.15;
    });
  }

  return {
    markers,
    update(t) { for (const fn of animated) fn(t); },
  };
}

export function purchaseCyberware(upgradeId, cash, ownedIds) {
  const upgrade = CYBERWARE_UPGRADES.find((u) => u.id === upgradeId);
  if (!upgrade) return { ok: false, reason: 'unknown' };
  const owned = Array.isArray(ownedIds) ? [...ownedIds] : [];
  if (owned.includes(upgrade.id)) return { ok: false, reason: 'owned', upgrade, owned };
  if (cash < upgrade.cost) return { ok: false, reason: 'cash', upgrade, owned };
  owned.push(upgrade.id);
  return { ok: true, upgrade, owned, cost: upgrade.cost };
}

export function unlockSafehouse(safehouseId, cash, unlockedIds) {
  const sh = SAFEHOUSES.find((s) => s.id === safehouseId);
  if (!sh) return { ok: false, reason: 'unknown' };
  const unlocked = Array.isArray(unlockedIds) ? [...unlockedIds] : [];
  if (isSafehouseUnlocked(sh, unlocked)) return { ok: false, reason: 'owned', safehouse: sh, unlocked };
  if (cash < (sh.cost || 0)) return { ok: false, reason: 'cash', safehouse: sh, unlocked };
  unlocked.push(sh.id);
  return { ok: true, safehouse: sh, unlocked, cost: sh.cost || 0 };
}
