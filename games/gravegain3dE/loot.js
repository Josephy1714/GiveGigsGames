import { distance } from './geometry.js';
import { EXTRA_ITEMS, TROPHY_DROPS } from './items.js';

export const city = { name: 'Three Roads', x: 0, z: -2, radius: 40 };
export const towns = [
  city,
  { name: 'Iron Hearth', x: -330, z: -160, radius: 25 },
  { name: 'Grovewatch', x: 330, z: -160, radius: 25 },
  { name: 'Ember Post', x: -200, z: -20, radius: 20 },
  { name: 'Mire Hollow', x: 200, z: -20, radius: 20 },
  { name: 'Northgate', x: -70, z: 330, radius: 22 },
  { name: 'Southridge', x: 80, z: -340, radius: 22 }
];

export const slots = ['weapon', 'armor', 'jewelry'];

// The living catalog: base game items plus the 500-item MoonRock extension.
const baseItems = {
  moonstone: { name: 'Moonstone' },
  fang: { name: 'Tomb fang' },
  relic: { name: 'Warden relic' },
  crown: { name: 'Bone Crown', slot: 'weapon', damage: 15 },
  blade: { name: 'Sparkite blade', slot: 'weapon', damage: 8 },
  hide: { name: 'Ash hide wrap', slot: 'armor', vitality: 20, cost: 12 },
  plate: { name: 'Ward plate', slot: 'armor', vitality: 40, cost: 28 },
  mail: { name: 'Sparkite mail', slot: 'armor', vitality: 65, cost: 48 },
  ring: { name: 'Moonstone ring', slot: 'jewelry', haste: 1.08, cost: 16 },
  amulet: { name: 'Fang amulet', slot: 'jewelry', vitality: 16, cost: 22 },
  charm: { name: 'Grove charm', slot: 'jewelry', haste: 1.05, vitality: 8, cost: 20 }
};

export const items = { ...baseItems, ...EXTRA_ITEMS };

export const townAt = position => towns.find(town => distance(town, position) <= town.radius);
export const isSafe = position => Boolean(townAt(position));
export const canFight = (attacker, defender) => !isSafe(attacker) && !isSafe(defender);

export function emptyGear(source = {}) {
  return Object.fromEntries(slots.map(slot => {
    const id = source?.[slot];
    return [slot, id && items[id]?.slot === slot ? id : null];
  }));
}

export function gearDamage(carried, gear) {
  const equipped = gear?.weapon;
  if (equipped && items[equipped]?.damage) return items[equipped].damage;
  return carried?.crown ? 15 : carried?.blade ? 8 : 0;
}

export function gearVitality(gear) {
  return slots.reduce((sum, slot) => sum + (items[gear?.[slot]]?.vitality || 0), 0);
}

export function gearHaste(gear) {
  const haste = items[gear?.jewelry]?.haste;
  return Number(haste) > 1 ? Number(haste) : 1;
}

export function equipItem(world, id) {
  const item = items[id];
  if (!item?.slot || !world.carried[id]) return false;
  const previous = world.gear[item.slot];
  if (previous) world.carried[previous] = (world.carried[previous] || 0) + 1;
  world.carried[id]--;
  world.gear[item.slot] = id;
  world.notice = 'Equipped ' + item.name + '.';
  return true;
}

export function unequipItem(world, slot) {
  if (!slots.includes(slot)) return false;
  const id = world.gear[slot];
  if (!id) return false;
  world.carried[id] = (world.carried[id] || 0) + 1;
  world.gear[slot] = null;
  world.notice = 'Unequipped ' + items[id].name + '.';
  return true;
}

export function craftBlade(carried) {
  if (carried.moonstone < 10 || !carried.fang || !carried.relic) return false;
  carried.moonstone -= 10;
  carried.fang--;
  carried.relic--;
  carried.blade++;
  return true;
}

export function inventory(source = {}) {
  return Object.fromEntries(Object.keys(items).map(id => [
    id, Number.isSafeInteger(source?.[id]) && source[id] > 0 ? source[id] : 0
  ]));
}

export function transferAll(source, destination) {
  if (!source || !destination) return 0;
  let count = 0;
  for (const id of Object.keys(items)) {
    const amount = source[id];
    if (!Number.isFinite(amount) || amount <= 0) continue;
    destination[id] = (destination[id] || 0) + amount;
    source[id] = 0;
    count += amount;
  }
  return count;
}

export function transferBank(source, destination, item) {
  if (item === undefined) return transferAll(source, destination);
  if (!Object.hasOwn(items, item) || !source || !destination) return 0;
  const amount = source[item];
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  destination[item] = (destination[item] || 0) + amount;
  source[item] = 0;
  return amount;
}

export const PILE_LIFETIME = 300;
export const PILE_BEAM_VALUE = 350;
export function pileValue(pile) {
  if (!pile?.contents) return 0;
  let sum = 0;
  for (const [id, qty] of Object.entries(pile.contents)) {
    if (!Number.isFinite(qty) || qty <= 0) continue;
    sum += itemWorth(id) * qty;
  }
  return sum;
}
export function pileBeam(pile) {
  return pileValue(pile) >= PILE_BEAM_VALUE;
}
export function dropLoot(piles, position, source, label) {
  const contents = inventory();
  if (transferAll(source, contents)) piles.push({ x: position.x, z: position.z, label, contents, age: 0 });
}
export function stepPiles(world, dt) {
  if (!Array.isArray(world.piles) || !(dt > 0)) return 0;
  let crumbled = 0;
  for (let i = world.piles.length - 1; i >= 0; i--) {
    const pile = world.piles[i];
    pile.age = (pile.age || 0) + dt;
    if (pile.age < PILE_LIFETIME) continue;
    world.piles.splice(i, 1);
    if (typeof pile.label === 'string' && pile.label.includes('adventurer')) {
      crumbled++;
      world.notice = 'Your fallen pack crumbled to dust. Bank loot in town.';
    }
  }
  return crumbled;
}

export function takeLoot(piles, position, carried) {
  const index = piles.findIndex(pile => distance(pile, position) <= 3);
  if (index === -1) return '';
  const [pile] = piles.splice(index, 1);
  transferAll(pile.contents, carried);
  return pile.label;
}

export function enemyLoot(id) {
  const base = id === 'bone-goliath' || id === 'void-overlord' || id === 'necro-titan' ? { crown: 1, moonstone: 3 } :
    id === 'tomb-spider' || id === 'mire-beast' || id === 'mire-toad' || id === 'grotto-crab' ||
    id === 'ash-boar' || id === 'grave-wolf' || id === 'waste-hyena' ? { fang: 1, moonstone: 3 } :
    id === 'elven-necromancer' || id === 'void-shade' ? { relic: 1, moonstone: 5 } :
    id === 'crystal-moth' || id === 'moon-stag' || id === 'briar-sprite' ? { moonstone: 4 } :
    { relic: 1, moonstone: 3 };
  return { ...base, ...TROPHY_DROPS[id] };
}

// Sell one trophy from the pack for moonstone. Gear and quest goods stay put.
export function sellItem(carried, id) {
  const price = itemWorth(id);
  if (price <= 0 || id === 'moonstone' || !carried[id]) return 0;
  carried[id]--;
  carried.moonstone += price;
  return price;
}

// Weight in kilograms, derived from what an item is: arms are heavy,
// armor heavier, jewelry and trinkets light. Used for pack/bank summaries.
export function itemWeight(id) {
  const item = items[id];
  if (!item) return 0;
  if (item.slot === 'weapon') return +((2 + (item.damage || 0) * 0.15).toFixed(1));
  if (item.slot === 'armor') return +((1 + (item.vitality || 0) * 0.12).toFixed(1));
  if (item.slot === 'jewelry') return 0.1;
  if (item.heal) return +((0.1 + item.heal * 0.02).toFixed(1));
  if (item.value) return +((0.1 + item.value * 0.05).toFixed(1));
  return 0.1;
}

// Merchant value in moonstone: trophies at face, shop gear at half price,
// dropped gear at half its implied shop price, moonstone at face.
// Quest goods (fang, relic) are worth 0: no merchant will take them.
// Everything else, crown included, has a price — spare boss loot sells well.
function shopPrice(item) {
  if (item.cost != null) return item.cost;
  if (item.slot === 'weapon' && item.damage) return item.damage * item.damage;
  if (item.slot === 'armor' && item.vitality) return Math.round(item.vitality * 0.7);
  if (item.slot === 'jewelry') {
    return Math.round((item.haste > 1 ? (item.haste - 1) * 200 : 0) + (item.vitality || 0) * 0.7);
  }
  return 0;
}

export function itemWorth(id) {
  if (id === 'moonstone') return 1;
  const item = items[id];
  if (!item) return 0;
  if (item.value) return item.value;
  const price = shopPrice(item);
  return price > 0 ? Math.max(1, Math.floor(price / 2)) : 0;
}
