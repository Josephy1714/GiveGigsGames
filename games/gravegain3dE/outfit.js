import { items, slots } from './loot.js';

const K = () => window.GGG_GRAVEGAIN_KIT;

function clearGear(root) {
  const loadout = root.userData.loadout;
  const attached = root.userData.moonrockGear || [];
  for (const node of attached) node.parent?.remove(node);
  root.userData.moonrockGear = [];
  if (loadout?.original) {
    for (const item of loadout.original) item.visible = true;
  }
}

function paint(THREE, color, emissive, intensity = .45) {
  return K().mat(THREE, {
    color, emissive: emissive || color, emissiveIntensity: intensity,
    metalness: .55, roughness: .38
  });
}

function makeWeapon(THREE, parent, id) {
  const grip = K().joint(THREE, parent, 0, -.02, .05);
  grip.rotation.x = Math.PI / 2.15;
  grip.userData.moonrockSlot = 'weapon';
  if (id === 'crown') {
    const bone = paint(THREE, 0xf5e6c8, 0xc4a574, .35);
    const glow = paint(THREE, 0xc290ff, 0x8f70ec, .9);
    K().add(THREE, grip, new THREE.CylinderGeometry(.03, .035, .55, 8), bone, [0, .22, 0]);
    K().add(THREE, grip, new THREE.TorusGeometry(.16, .03, 6, 12), glow, [0, .55, 0], [Math.PI / 2, 0, 0]);
    [-1, 1, 0].forEach((s, i) => {
      K().add(THREE, grip, new THREE.ConeGeometry(.04, .14, 5), bone, [s * .12, .62, i ? 0 : .08], [-.4, 0, s * .3]);
    });
    K().add(THREE, grip, new THREE.OctahedronGeometry(.09), glow, [0, .7, 0]);
  } else {
    const iron = paint(THREE, 0x94a3b8, 0x38bdf8, .55);
    const dark = paint(THREE, 0x1e293b, 0x0f172a, .1);
    const spark = paint(THREE, 0xf3ad55, 0xff974a, .85);
    K().add(THREE, grip, new THREE.CylinderGeometry(.025, .03, .9, 8), dark, [0, .28, 0]);
    const blade = K().extrude(THREE, [[-.06, .2], [.08, .24], [.1, .7], [0, .95], [-.08, .72]], .04, .01, iron);
    grip.add(blade);
    K().add(THREE, grip, new THREE.BoxGeometry(.22, .05, .08), spark, [0, .22, 0]);
    K().add(THREE, grip, new THREE.SphereGeometry(.05, 8, 6), spark, [0, -.2, 0]);
  }
  return grip;
}

function makeArmor(THREE, chest, pelvis, id) {
  const pieces = [];
  const metal = paint(THREE, id === 'mail' ? 0xf3ad55 : id === 'plate' ? 0x64748b : 0x78350f,
    id === 'mail' ? 0xff974a : id === 'plate' ? 0x38bdf8 : 0xb45309, id === 'hide' ? .2 : .55);
  const shell = K().joint(THREE, chest, 0, 0, 0);
  shell.userData.moonrockSlot = 'armor';
  if (id === 'hide') {
    K().add(THREE, shell, new THREE.CylinderGeometry(.42, .36, .38, 9), metal, [0, .02, .04]);
    K().add(THREE, shell, new THREE.BoxGeometry(.5, .1, .36), metal, [0, -.16, .02], [.2, 0, 0]);
  } else if (id === 'plate') {
    K().add(THREE, shell, new THREE.BoxGeometry(.58, .4, .38), metal, [0, .02, .05]);
    [-1, 1].forEach(s => {
      K().add(THREE, shell, new THREE.BoxGeometry(.24, .2, .26), metal, [s * .34, .12, 0], [0, 0, -s * .25]);
    });
    if (pelvis) K().add(THREE, pelvis, new THREE.BoxGeometry(.42, .14, .3), metal, [0, .02, .02]);
  } else {
    K().add(THREE, shell, new THREE.CylinderGeometry(.4, .34, .42, 10), metal, [0, .04, .04]);
    K().add(THREE, shell, new THREE.TorusGeometry(.22, .03, 6, 14), paint(THREE, 0xffd785, 0xf3ad55, .8), [0, .08, .2], [Math.PI / 2, 0, 0]);
    [-1, 1].forEach(s => {
      K().add(THREE, shell, new THREE.BoxGeometry(.22, .18, .24), metal, [s * .32, .14, 0], [0, 0, -s * .2]);
    });
  }
  pieces.push(shell);
  return pieces;
}

function makeJewelry(THREE, head, chest, id) {
  const glow = paint(THREE, id === 'amulet' ? 0xff6b4a : id === 'charm' ? 0x70e6c9 : 0x8f70ec,
    id === 'amulet' ? 0xff6b4a : id === 'charm' ? 0x70e6c9 : 0x8f70ec, .95);
  const soft = paint(THREE, 0xf5e6c8, 0xc4a574, .25);
  const gems = [];
  if (id === 'ring') {
    const band = K().joint(THREE, chest, .22, -.02, .16);
    band.userData.moonrockSlot = 'jewelry';
    K().add(THREE, band, new THREE.TorusGeometry(.05, .012, 6, 12), soft, [0, 0, 0], [Math.PI / 2, 0, 0]);
    K().add(THREE, band, new THREE.OctahedronGeometry(.035), glow, [0, .04, 0]);
    gems.push(band);
  } else if (id === 'amulet') {
    const chain = K().joint(THREE, chest, 0, .12, .2);
    chain.userData.moonrockSlot = 'jewelry';
    K().add(THREE, chain, new THREE.TorusGeometry(.1, .012, 6, 14), soft, [0, 0, 0], [Math.PI / 2, 0, 0]);
    K().add(THREE, chain, new THREE.ConeGeometry(.05, .12, 5), glow, [0, -.12, 0]);
    gems.push(chain);
  } else {
    const wreath = K().joint(THREE, head, 0, .16, 0);
    wreath.userData.moonrockSlot = 'jewelry';
    K().add(THREE, wreath, new THREE.TorusGeometry(.16, .02, 6, 16), glow, [0, 0, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      K().add(THREE, wreath, new THREE.SphereGeometry(.03, 6, 6), glow, [Math.cos(a) * .16, 0, Math.sin(a) * .16]);
    }
    gems.push(wreath);
  }
  return gems;
}

function fallbackMount(THREE, root, slot) {
  const mount = K().joint(THREE, root, 0, slot === 'weapon' ? 1.1 : slot === 'armor' ? 1.2 : 1.7, slot === 'weapon' ? .35 : 0);
  mount.userData.moonrockSlot = slot;
  return mount;
}

/** Dress a Three.js race/enemy root with MoonRock gear meshes. Returns attached nodes. */
export function applyOutfit(root, gear) {
  if (!root || !window.THREE || !K()) return [];
  const THREE = window.THREE;
  clearGear(root);
  if (!gear) return [];
  const loadout = root.userData.loadout;
  const attached = [];
  const weaponId = gear.weapon;
  if (weaponId && items[weaponId]?.slot === 'weapon') {
    if (loadout?.original) for (const item of loadout.original) item.visible = false;
    const hand = loadout?.right || fallbackMount(THREE, root, 'weapon');
    attached.push(makeWeapon(THREE, hand, weaponId));
  }
  const armorId = gear.armor;
  if (armorId && items[armorId]?.slot === 'armor') {
    const chest = loadout?.chest || fallbackMount(THREE, root, 'armor');
    attached.push(...makeArmor(THREE, chest, loadout?.pelvis, armorId));
  }
  const jewelryId = gear.jewelry;
  if (jewelryId && items[jewelryId]?.slot === 'jewelry') {
    attached.push(...makeJewelry(THREE, loadout?.head || fallbackMount(THREE, root, 'jewelry'), loadout?.chest || root, jewelryId));
  }
  root.userData.moonrockGear = attached;
  root.userData.moonrockGearStamp = slots.map(slot => gear[slot] || '').join('|');
  return attached;
}

export function outfitStamp(gear) {
  return slots.map(slot => gear?.[slot] || '').join('|');
}
