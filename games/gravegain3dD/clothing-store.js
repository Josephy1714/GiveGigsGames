// GraveGain3dD: Clothing boutiques — full outfit swaps + dye colors.
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { registerTerrainPad } from './city-data.js';

export const CLOTHING_STORES = [
  { id: 'cl-mall', name: 'MALL STYLE HUB', x: -64, z: -72, rotY: 0, district: 'mall' },
  { id: 'cl-georgetown', name: 'CANAL COUTURE', x: -560, z: 248, rotY: Math.PI / 2, district: 'georgetown' },
  { id: 'cl-kstreet', name: 'ARC-TAILOR K', x: 300, z: 560, rotY: Math.PI, district: 'kstreet' },
  { id: 'cl-dupont', name: 'EMBASSY WARDROBE', x: -200, z: 640, rotY: -Math.PI / 3, district: 'dupont' },
  { id: 'cl-spaceport', name: 'PAD 420 FIT CHECK', x: 440, z: -460, rotY: Math.PI * 0.6, district: 'spaceport' },
  { id: 'cl-ustreet', name: 'GO-GO THREADS', x: 180, z: 820, rotY: 0, district: 'ustreet' },
];

for (const s of CLOTHING_STORES) registerTerrainPad(s.x, s.z, 20, 14);

export const CLOTHING_COPY = {
  'cl-mall': { tagline: 'Monument-corridor looks — every PLAYER_OUTFIT on the rack.', accent: '#67e8f9' },
  'cl-georgetown': { tagline: 'Brick-and-holo prep. Dye any rack color.', accent: '#fb7185' },
  'cl-kstreet': { tagline: 'Corporate neon suits. Lobbyists hate the orange.', accent: '#a78bfa' },
  'cl-dupont': { tagline: 'Embassy-row wardrobe. Diplomatic hemline.', accent: '#f9a8d4' },
  'cl-spaceport': { tagline: 'Orbital drip — vacuum-safe fabrics, questionable taste.', accent: '#fde047' },
  'cl-ustreet': { tagline: 'Night-market fits. Go-go approved.', accent: '#86efac' },
};

export const OUTFIT_PRICES = {
  street: 0,
  kstreet: 180,
  gtown: 160,
  tourist: 90,
  exodus: 120,
  metrosec: 220,
};

export const DYE_PRICE = 45;

export function clothingCopyFor(id) {
  return CLOTHING_COPY[id] || { tagline: 'District boutique.', accent: '#67e8f9' };
}

export function findNearestClothingStore(px, pz, radius = 9) {
  let best = null;
  let bestD = radius;
  for (const s of CLOTHING_STORES) {
    const d = Math.hypot(s.x - px, s.z - pz);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

function mkMat(scene, name, diff, emis, alpha = 1) {
  const m = new BABYLON.StandardMaterial(name, scene);
  m.diffuseColor = new BABYLON.Color3(...diff);
  m.emissiveColor = new BABYLON.Color3(...emis);
  m.specularColor = new BABYLON.Color3(0.4, 0.45, 0.5);
  if (alpha < 1) m.alpha = alpha;
  return m;
}

export function buildClothingStores(scene, city) {
  const wall = mkMat(scene, 'cl-wall', [0.18, 0.14, 0.22], [0.04, 0.03, 0.06]);
  const trim = mkMat(scene, 'cl-trim', [0.95, 0.4, 0.75], [0.7, 0.2, 0.5]);
  const glass = mkMat(scene, 'cl-glass', [0.2, 0.15, 0.28], [0.12, 0.08, 0.18], 0.5);
  const rack = mkMat(scene, 'cl-rack', [0.3, 0.25, 0.2], [0.04, 0.03, 0.02]);
  const animated = [];
  const shops = [];

  CLOTHING_STORES.forEach((shop, si) => {
    const root = new BABYLON.TransformNode('cloth-' + shop.id, scene);
    const cos = Math.cos(shop.rotY || 0);
    const sin = Math.sin(shop.rotY || 0);
    const place = (lx, y, lz) => new BABYLON.Vector3(
      shop.x + lx * cos + lz * sin, y, shop.z - lx * sin + lz * cos);

    const box = (m, lx, y, lz, w, h, d, collide = false) => {
      const mesh = BABYLON.MeshBuilder.CreateBox('cl-' + shop.id + '-' + lx, { size: 1 }, scene);
      mesh.material = m;
      mesh.position.copyFrom(place(lx, y, lz));
      mesh.scaling.set(w, h, d);
      mesh.rotation.y = shop.rotY || 0;
      mesh.isPickable = false;
      mesh.freezeWorldMatrix();
      if (collide && city?.addOBB) {
        city.addOBB(mesh.position.x, mesh.position.z, w * 0.5, d * 0.5,
          shop.rotY || 0, y - h * 0.5, y + h * 0.5, { kind: 'clothing' });
      }
      mesh.parent = root;
      return mesh;
    };

    box(wall, 0, 2.6, -2.2, 12, 5.2, 1.0, true);
    box(wall, -6, 2.6, 2.5, 1.0, 5.2, 10, true);
    box(wall, 6, 2.6, 2.5, 1.0, 5.2, 10, true);
    box(wall, 0, 5.4, 2.5, 13, 0.6, 11);
    box(glass, 0, 2.2, 7.2, 10, 3.6, 0.28);
    box(trim, 0, 4.3, 7.35, 10.4, 0.25, 0.25);
    box(rack, -2.5, 1.4, 2, 0.8, 2.4, 6, true);
    box(rack, 2.5, 1.4, 2, 0.8, 2.4, 6, true);
    box(trim, 0, 0.08, 8.4, 5, 0.12, 2.2);

    const fabrics = [
      [0.1, 0.7, 0.95], [0.9, 0.3, 0.5], [0.2, 0.7, 0.4],
      [0.85, 0.7, 0.2], [0.5, 0.3, 0.8], [0.95, 0.45, 0.15],
    ];
    for (let i = 0; i < 6; i++) {
      const lx = -4 + i * 1.6;
      const col = fabrics[i];
      const hang = BABYLON.MeshBuilder.CreateBox(`cl-hang-${shop.id}-${i}`, { width: 0.5, height: 1.1, depth: 0.12 }, scene);
      const hm = mkMat(scene, `cl-hangm-${shop.id}-${i}`, col, col.map((c) => c * 0.4));
      hm.disableLighting = true;
      hang.material = hm;
      hang.position.copyFrom(place(lx, 2.0, 2.2));
      hang.rotation.y = shop.rotY || 0;
      hang.isPickable = false;
      hang.parent = root;
      animated.push((t) => {
        const p = 0.75 + Math.sin(t * 2.2 + i + si) * 0.25;
        hm.emissiveColor.set(col[0] * p * 0.5, col[1] * p * 0.5, col[2] * p * 0.5);
      });
    }

    box(wall, 0, 7.2, -2.2, 1.0, 3.0, 1.0);
    const signMat = mkMat(scene, 'cl-sign-' + shop.id, [0.95, 0.4, 0.75], [0.8, 0.25, 0.55]);
    signMat.disableLighting = true;
    signMat.backFaceCulling = false;
    const sign = BABYLON.MeshBuilder.CreatePlane('cl-signmesh-' + shop.id, { width: 10, height: 1.8 }, scene);
    sign.material = signMat;
    sign.position.copyFrom(place(0, 8.4, -2.2));
    sign.rotation.y = shop.rotY || 0;
    sign.isPickable = false;
    sign.parent = root;
    animated.push((t) => { signMat.alpha = 0.75 + Math.sin(t * 2.6 + si) * 0.25; });

    shops.push({ data: shop, root, copy: clothingCopyFor(shop.id) });
  });

  return {
    shops,
    update(t) { for (const fn of animated) fn(t); },
  };
}
