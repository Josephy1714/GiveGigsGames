// GraveGain3dD: Gun Shops — purchasable arsenal + firing-range anchors
// Self-contained: defines shop data, builds 3D shops, exposes shop logic for main.js
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { GUN_ITEMS, gunShopDesc, isInfiniteAmmo } from './guns.js';
import { registerTerrainPad } from './city-data.js';

export const GUN_SHOPS = [
  { id: 'gs-kstreet', name: 'K-STAR ARMORY', x: 210, z: 540, rotY: 0, district: 'kstreet' },
  { id: 'gs-georgetown', name: 'CANAL IRONWORKS', x: -612, z: 232, rotY: Math.PI / 2, district: 'georgetown' },
  { id: 'gs-spaceport', name: 'PAD 420 MUNITIONS', x: 474, z: -486, rotY: Math.PI, district: 'spaceport' },
];
// Keep storefronts (and the firing ranges 22m behind them) on a flat pad.
for (const s of GUN_SHOPS) registerTerrainPad(s.x, s.z, 24, 18);

/** Per-district kiosk copy for the shop overlay (main.js). */
export const GUN_SHOP_COPY = {
  'gs-kstreet': {
    tagline: 'K-Street grade — SMGs, shotguns & street optics.',
    rangeHint: 'Indoor lanes behind the storefront — headshots triple score.',
    accent: '#22d3ee',
  },
  'gs-georgetown': {
    tagline: 'Canal iron — marksman rails & quiet muzzle jobs.',
    rangeHint: 'Georgetown back lot: holograms drift — lead your shots.',
    accent: '#fb923c',
  },
  'gs-spaceport': {
    tagline: 'Pad munitions — party ordnance & moonball heavies.',
    rangeHint: 'Outdoor pad range — wave holograms on the plaza south-east.',
    accent: '#a78bfa',
  },
};

// Full purchasable arsenal (12 weapons minus melee fist). Pulse is free starter gear.
export const GUN_CATALOG = GUN_ITEMS.filter((g) => g.id !== 'fist')
  .map((g) => ({
    id: g.id,
    name: g.name,
    price: g.price,
    weaponIdx: g.weaponIdx,
    category: g.category,
    desc: gunShopDesc(g),
    ammoRefill: isInfiniteAmmo(g) ? 0 : (g.ammoRefill ?? g.reserveStart),
  }))
  .sort((a, b) => a.price - b.price || a.weaponIdx - b.weaponIdx);

export function shopCopyFor(shopId) {
  return GUN_SHOP_COPY[shopId] || { tagline: 'Envoy-licensed armory.', rangeHint: 'Firing range out back.', accent: '#38bdf8' };
}

function mkMat(scene, name, diff, emis, alpha = 1, spec = [0.5, 0.55, 0.6]) {
  const m = new BABYLON.StandardMaterial(name, scene);
  m.diffuseColor = new BABYLON.Color3(...diff);
  m.emissiveColor = new BABYLON.Color3(...emis);
  m.specularColor = new BABYLON.Color3(...spec);
  if (alpha < 1) m.alpha = alpha;
  return m;
}

export function findNearestGunShop(px, pz, radius = 8) {
  let best = null;
  let bestD = radius;
  for (const s of GUN_SHOPS) {
    const d = Math.hypot(s.x - px, s.z - pz);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

export function buildGunShops(scene, city) {
  const wall = mkMat(scene, 'gs-wall', [0.16, 0.18, 0.24], [0.02, 0.03, 0.05]);
  const trimCyan = mkMat(scene, 'gs-trim-c', [0.1, 0.85, 1.0], [0.15, 0.85, 1.0]);
  const trimGold = mkMat(scene, 'gs-trim-g', [1.0, 0.78, 0.22], [0.9, 0.62, 0.12]);
  const glass = mkMat(scene, 'gs-glass', [0.08, 0.2, 0.32], [0.05, 0.18, 0.3], 0.55);
  const counter = mkMat(scene, 'gs-counter', [0.24, 0.2, 0.16], [0.03, 0.025, 0.02]);
  const rackDark = mkMat(scene, 'gs-rack', [0.1, 0.11, 0.15], [0.02, 0.03, 0.05]);
  const gunBody = mkMat(scene, 'gs-gunbody', [0.14, 0.16, 0.22], [0.05, 0.08, 0.12]);
  const gunGlow = mkMat(scene, 'gs-gunglow', [0.2, 0.95, 1.0], [0.2, 0.95, 1.0]);
  const signMats = GUN_SHOPS.map((s, i) => mkMat(scene, 'gs-sign-' + s.id,
    i === 0 ? [0.1, 0.85, 1.0] : i === 1 ? [1.0, 0.62, 0.2] : [0.65, 0.4, 1.0],
    i === 0 ? [0.15, 0.85, 1.0] : i === 1 ? [0.95, 0.5, 0.1] : [0.55, 0.3, 0.95]));
  signMats.forEach((m) => { m.disableLighting = true; m.backFaceCulling = false; });

  const animated = [];
  const shops = [];

  GUN_SHOPS.forEach((shop, si) => {
    const root = new BABYLON.TransformNode('gunshop-' + shop.id, scene);
    const cos = Math.cos(shop.rotY || 0);
    const sin = Math.sin(shop.rotY || 0);
    const place = (lx, y, lz) => new BABYLON.Vector3(
      shop.x + lx * cos + lz * sin, y, shop.z - lx * sin + lz * cos);

    const box = (m, lx, y, lz, w, h, d, collide = false) => {
      const mesh = BABYLON.MeshBuilder.CreateBox('gs-' + shop.id + '-' + lx + '-' + lz, { size: 1 }, scene);
      mesh.material = m;
      mesh.position.copyFrom(place(lx, y, lz));
      mesh.scaling.set(w, h, d);
      mesh.rotation.y = shop.rotY || 0;
      mesh.isPickable = false;
      mesh.freezeWorldMatrix();
      if (collide && city?.addOBB) {
        city.addOBB(mesh.position.x, mesh.position.z, w * 0.5, d * 0.5,
          shop.rotY || 0, y - h * 0.5, y + h * 0.5, { kind: 'gunshop' });
      }
      mesh.parent = root;
      return mesh;
    };

    // Main hall 16 x 6 x 12, walls + roof + glass storefront
    box(wall, 0, 3, -3, 16, 6, 1.2, true);
    box(wall, -8, 3, 3, 1.2, 6, 13, true);
    box(wall, 8, 3, 3, 1.2, 6, 13, true);
    box(wall, 0, 6.2, 3, 17, 0.8, 14);
    box(glass, 0, 2.4, 9, 14, 4.2, 0.3);
    box(trimCyan, 0, 4.9, 9.1, 14.5, 0.35, 0.35);
    box(trimGold, 0, 0.35, 9.1, 14.5, 0.3, 0.3);
    // Interior: counter, back wall racks, side displays
    box(counter, 0, 1.0, 4.5, 10, 2.0, 1.4, true);
    box(rackDark, 0, 2.6, -2.2, 12, 0.25, 0.6);
    box(rackDark, 0, 4.0, -2.2, 12, 0.25, 0.6);
    box(rackDark, -6.5, 2.2, 2, 0.5, 3.4, 6, true);
    box(rackDark, 6.5, 2.2, 2, 0.5, 3.4, 6, true);
    // Vendor counter glow strip
    box(trimCyan, 0, 2.05, 4.5, 10.2, 0.12, 1.5);
    // Rooftop sign pylon
    box(wall, 0, 8.2, -3, 1.2, 4.0, 1.2);
    const sign = BABYLON.MeshBuilder.CreatePlane('gs-signmesh-' + shop.id,
      { width: 13, height: 2.2 }, scene);
    sign.material = signMats[si];
    sign.position.copyFrom(place(0, 9.6, -3));
    sign.rotation.y = shop.rotY || 0;
    sign.isPickable = false;
    sign.parent = root;
    animated.push((t) => {
      const p = 0.75 + Math.sin(t * 3.1 + si * 2.1) * 0.25;
      signMats[si].alpha = p;
    });
    // Display guns on back racks (one prop per catalog tier slot)
    const rackColors = [[0.2, 0.95, 1], [1, 0.82, 0.2], [0.85, 0.32, 1], [0.35, 1, 0.38], [0.99, 0.22, 0.65], [1, 0.73, 0.2]];
    for (let i = 0; i < 6; i++) {
      const lx = -5 + i * 2;
      const body = BABYLON.MeshBuilder.CreateBox(`gs-dgun-${shop.id}-${i}`, { width: 0.16, height: 0.22, depth: 1.5 }, scene);
      body.material = gunBody;
      body.position.copyFrom(place(lx, 3.0, -2.2));
      body.rotation.y = shop.rotY || 0;
      body.isPickable = false;
      body.parent = root;
      const rail = BABYLON.MeshBuilder.CreateBox(`gs-drail-${shop.id}-${i}`, { width: 0.07, height: 0.07, depth: 1.3 }, scene);
      const glow = mkMat(scene, `gs-rail-${shop.id}-${i}`, rackColors[i % rackColors.length], rackColors[i % rackColors.length]);
      glow.disableLighting = true;
      rail.material = glow;
      rail.position.copyFrom(place(lx, 3.14, -2.2));
      rail.rotation.y = shop.rotY || 0;
      rail.isPickable = false;
      rail.parent = root;
      animated.push((t) => { glow.emissiveColor.set(rackColors[i % rackColors.length][0] * (0.85 + Math.sin(t * 4 + i) * 0.15), rackColors[i % rackColors.length][1] * (0.85 + Math.sin(t * 4 + i) * 0.15), rackColors[i % rackColors.length][2] * (0.85 + Math.sin(t * 4 + i) * 0.15)); });
    }
    // Door mat + exterior lamps
    box(trimGold, 0, 0.06, 10.5, 6, 0.12, 3);
    // Range arch hint behind the shop
    box(trimCyan, 0, 4.2, -12, 8, 0.2, 0.2);
    box(trimCyan, -3.8, 3.6, -12, 0.2, 2.8, 0.2);
    box(trimCyan, 3.8, 3.6, -12, 0.2, 2.8, 0.2);
    shops.push({ data: shop, root, counterPos: place(0, 0, 5.5), copy: shopCopyFor(shop.id) });
  });

  return {
    shops,
    update(t) { for (const fn of animated) fn(t); },
  };
}