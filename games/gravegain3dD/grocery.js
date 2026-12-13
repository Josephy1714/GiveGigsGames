// GraveGain3dD: Grocery Marts — full Hypercube food catalog for sale across Neo-DC.
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { FOOD_CATALOG, describeFoodEffects } from './inventory.js';
import { registerTerrainPad } from './city-data.js';

/** Neighborhood marts — each stocks every FOOD_CATALOG item. */
export const GROCERY_STORES = [
  { id: 'gr-mall', name: 'MALL FRESH MART', x: 96, z: -56, rotY: 0, district: 'mall' },
  { id: 'gr-georgetown', name: 'CANAL PRODUCE', x: -520, z: 288, rotY: Math.PI / 2, district: 'georgetown' },
  { id: 'gr-kstreet', name: 'ARC-GROCER 24', x: 268, z: 588, rotY: Math.PI, district: 'kstreet' },
  { id: 'gr-dupont', name: 'EMBASSY PANTRY', x: -288, z: 608, rotY: -Math.PI / 4, district: 'dupont' },
  { id: 'gr-spaceport', name: 'PAD 420 COMMISSARY', x: 404, z: -428, rotY: Math.PI * 0.75, district: 'spaceport' },
  { id: 'gr-capitol', name: 'SPIRE SUPERETTE', x: 712, z: 48, rotY: -Math.PI / 2, district: 'capitol' },
  { id: 'gr-ustreet', name: 'GO-GO GROCER', x: 208, z: 808, rotY: 0, district: 'ustreet' },
  { id: 'gr-foggy', name: 'FOGGY BOTTOM BITES', x: -352, z: 292, rotY: Math.PI / 2, district: 'foggy' },
];

for (const s of GROCERY_STORES) registerTerrainPad(s.x, s.z, 22, 16);

export const GROCERY_COPY = {
  'gr-mall': { tagline: 'Monument-corridor produce — every Hypercube snack in stock.', accent: '#86efac' },
  'gr-georgetown': { tagline: 'Canal crates + cold-chain chrome. Tip the pigeons.', accent: '#4ade80' },
  'gr-kstreet': { tagline: '24-hour arcology aisle. Lobbyists buy the honey.', accent: '#a3e635' },
  'gr-dupont': { tagline: 'Embassy-row pantry. Diplomatic fruit only.', accent: '#bbf7d0' },
  'gr-spaceport': { tagline: 'Orbital commissary — vacuum-sealed and slightly radioactive.', accent: '#fde047' },
  'gr-capitol': { tagline: 'Senate snack annex. Filibuster fuel included.', accent: '#facc15' },
  'gr-ustreet': { tagline: 'Night-market shelves that never close. Go-go vitamins.', accent: '#fbbf24' },
  'gr-foggy': { tagline: 'Foggy Bottom staples for State Dept runners.', accent: '#84cc16' },
};

const RARITY_BASE = { common: 28, uncommon: 64, rare: 118 };

export function foodShopPrice(food) {
  if (!food) return 40;
  const base = RARITY_BASE[food.rarity] || 36;
  const n = Object.keys(food.effects || {}).length;
  return base + n * 7;
}

/** Full catalog priced for every mart (same stock citywide). */
export const GROCERY_CATALOG = FOOD_CATALOG
  .map((f) => ({
    id: f.id,
    emoji: f.emoji,
    name: f.name,
    rarity: f.rarity,
    price: foodShopPrice(f),
    desc: describeFoodEffects(f) || f.flavor || '',
    flavor: f.flavor || '',
  }))
  .sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));

export function groceryCopyFor(shopId) {
  return GROCERY_COPY[shopId] || { tagline: 'District mart — full Hypercube aisle.', accent: '#86efac' };
}

export function findNearestGrocery(px, pz, radius = 9) {
  let best = null;
  let bestD = radius;
  for (const s of GROCERY_STORES) {
    const d = Math.hypot(s.x - px, s.z - pz);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

function mkMat(scene, name, diff, emis, alpha = 1, spec = [0.45, 0.5, 0.55]) {
  const m = new BABYLON.StandardMaterial(name, scene);
  m.diffuseColor = new BABYLON.Color3(...diff);
  m.emissiveColor = new BABYLON.Color3(...emis);
  m.specularColor = new BABYLON.Color3(...spec);
  if (alpha < 1) m.alpha = alpha;
  return m;
}

export function buildGroceryStores(scene, city) {
  const wall = mkMat(scene, 'gr-wall', [0.14, 0.22, 0.16], [0.03, 0.06, 0.04]);
  const trim = mkMat(scene, 'gr-trim', [0.45, 0.95, 0.35], [0.25, 0.75, 0.2]);
  const glass = mkMat(scene, 'gr-glass', [0.1, 0.28, 0.18], [0.06, 0.22, 0.12], 0.5);
  const shelf = mkMat(scene, 'gr-shelf', [0.28, 0.22, 0.14], [0.04, 0.03, 0.02]);
  const crate = mkMat(scene, 'gr-crate', [0.42, 0.28, 0.12], [0.08, 0.05, 0.02]);
  const awning = mkMat(scene, 'gr-awning', [0.12, 0.55, 0.22], [0.08, 0.35, 0.12]);
  const produceColors = [
    [0.95, 0.25, 0.22], [0.98, 0.72, 0.15], [0.35, 0.85, 0.3],
    [0.95, 0.45, 0.1], [0.7, 0.25, 0.85], [0.2, 0.75, 0.95],
  ];

  const animated = [];
  const shops = [];

  GROCERY_STORES.forEach((shop, si) => {
    const root = new BABYLON.TransformNode('grocery-' + shop.id, scene);
    const cos = Math.cos(shop.rotY || 0);
    const sin = Math.sin(shop.rotY || 0);
    const place = (lx, y, lz) => new BABYLON.Vector3(
      shop.x + lx * cos + lz * sin, y, shop.z - lx * sin + lz * cos);

    const box = (m, lx, y, lz, w, h, d, collide = false) => {
      const mesh = BABYLON.MeshBuilder.CreateBox('gr-' + shop.id + '-' + lx + '-' + lz, { size: 1 }, scene);
      mesh.material = m;
      mesh.position.copyFrom(place(lx, y, lz));
      mesh.scaling.set(w, h, d);
      mesh.rotation.y = shop.rotY || 0;
      mesh.isPickable = false;
      mesh.freezeWorldMatrix();
      if (collide && city?.addOBB) {
        city.addOBB(mesh.position.x, mesh.position.z, w * 0.5, d * 0.5,
          shop.rotY || 0, y - h * 0.5, y + h * 0.5, { kind: 'grocery' });
      }
      mesh.parent = root;
      return mesh;
    };

    // Store hall 14 x 5.5 x 11
    box(wall, 0, 2.7, -2.5, 14, 5.4, 1.0, true);
    box(wall, -7, 2.7, 3, 1.0, 5.4, 12, true);
    box(wall, 7, 2.7, 3, 1.0, 5.4, 12, true);
    box(wall, 0, 5.6, 3, 15, 0.7, 13);
    box(glass, 0, 2.2, 8.2, 12, 3.8, 0.28);
    box(trim, 0, 4.4, 8.35, 12.4, 0.28, 0.28);
    box(awning, 0, 4.7, 9.2, 13, 0.35, 2.4);
    // Aisles + checkout
    box(shelf, -3.5, 1.4, 2, 1.2, 2.6, 8, true);
    box(shelf, 3.5, 1.4, 2, 1.2, 2.6, 8, true);
    box(shelf, 0, 1.1, -1.2, 10, 0.2, 0.8);
    box(crate, 0, 0.7, 5.5, 6, 1.2, 1.6, true);
    box(trim, 0, 0.08, 9.4, 5, 0.12, 2.4);

    // Produce piles (glow fruit props)
    for (let i = 0; i < 6; i++) {
      const lx = -4.5 + i * 1.8;
      const col = produceColors[i % produceColors.length];
      const fruit = BABYLON.MeshBuilder.CreateSphere(`gr-fruit-${shop.id}-${i}`, { diameter: 0.55, segments: 6 }, scene);
      const fm = mkMat(scene, `gr-fruitm-${shop.id}-${i}`, col, col.map((c) => c * 0.55));
      fm.disableLighting = true;
      fruit.material = fm;
      fruit.position.copyFrom(place(lx, 1.55, 5.4));
      fruit.isPickable = false;
      fruit.parent = root;
      animated.push((t) => {
        const p = 0.7 + Math.sin(t * 2.4 + i + si) * 0.3;
        fm.emissiveColor.set(col[0] * p, col[1] * p, col[2] * p);
      });
    }

    // Rooftop sign
    box(wall, 0, 7.4, -2.5, 1.0, 3.2, 1.0);
    const signMat = mkMat(scene, 'gr-sign-' + shop.id, [0.35, 0.95, 0.4], [0.25, 0.85, 0.3]);
    signMat.disableLighting = true;
    signMat.backFaceCulling = false;
    const sign = BABYLON.MeshBuilder.CreatePlane('gr-signmesh-' + shop.id, { width: 11, height: 2.0 }, scene);
    sign.material = signMat;
    sign.position.copyFrom(place(0, 8.6, -2.5));
    sign.rotation.y = shop.rotY || 0;
    sign.isPickable = false;
    sign.parent = root;
    animated.push((t) => { signMat.alpha = 0.72 + Math.sin(t * 2.8 + si) * 0.28; });

    shops.push({ data: shop, root, copy: groceryCopyFor(shop.id) });
  });

  return {
    shops,
    update(t) { for (const fn of animated) fn(t); },
  };
}
