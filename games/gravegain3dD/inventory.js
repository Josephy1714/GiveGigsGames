// GraveGain 3dD — Hypercube Eye Inventory + food consumables.
// The Hypercube stores loot outside Metro-Sec jurisdiction and beams a HUD
// into the envoy's eye (same projector as the FP eye-phone). Inventory survives
// flatline / arrest because it never lives in your pockets.
//
// ROADMAP: expand FOOD_CATALOG until every Unicode food emoji is a consumable.

/** @typedef {'heal'|'stamina'|'armor'|'maxHp'|'moveSpeed'|'sprintSpeed'|'attackSpeed'|'damage'|'jump'|'staminaRegen'|'staminaDrain'|'armorRegen'|'heatCool'|'recoil'|'bloom'|'reload'|'fallResist'|'pickupMagnet'|'cloakHint'} EffectKey */

/**
 * Timed buff multipliers / additives applied while active.
 * Instant keys (heal/stamina/armor/heatCool) fire once on consume.
 */
export const EFFECT_META = {
  heal: { label: 'Heal', kind: 'instant', unit: 'hp' },
  stamina: { label: 'Stamina', kind: 'instant', unit: 'sta' },
  armor: { label: 'Armor', kind: 'instant', unit: 'arm' },
  heatCool: { label: 'Heat Cool', kind: 'instant', unit: 'heat' },
  maxHp: { label: 'Max HP', kind: 'buff', unit: 'hp' },
  moveSpeed: { label: 'Move Speed', kind: 'buff', unit: '×' },
  sprintSpeed: { label: 'Sprint', kind: 'buff', unit: '×' },
  attackSpeed: { label: 'Attack Speed', kind: 'buff', unit: '×' },
  damage: { label: 'Damage', kind: 'buff', unit: '×' },
  jump: { label: 'Jump', kind: 'buff', unit: '×' },
  staminaRegen: { label: 'Sta Regen', kind: 'buff', unit: '×' },
  staminaDrain: { label: 'Sta Drain', kind: 'buff', unit: '×' },
  armorRegen: { label: 'Armor Regen', kind: 'buff', unit: '/s' },
  recoil: { label: 'Recoil Control', kind: 'buff', unit: '×' },
  bloom: { label: 'Accuracy', kind: 'buff', unit: '×' },
  reload: { label: 'Reload', kind: 'buff', unit: '×' },
  fallResist: { label: 'Fall Soft', kind: 'buff', unit: '×' },
  pickupMagnet: { label: 'Loot Magnet', kind: 'buff', unit: 'm' },
  cloakHint: { label: 'Cloak Sense', kind: 'buff', unit: 's' },
};

/**
 * 69 food emoji consumables (phase 1). Each has 1–3 effect keys.
 * Plans: keep adding until every food emoji ships as a consumable.
 */
export const FOOD_CATALOG = [
  { id: 'apple', emoji: '🍎', name: 'Arcology Apple', rarity: 'common', duration: 18, effects: { heal: 18, staminaRegen: 1.25 }, flavor: 'Crisp. District-certified.' },
  { id: 'pear', emoji: '🍐', name: 'Potomac Pear', rarity: 'common', duration: 16, effects: { heal: 14, fallResist: 0.7 }, flavor: 'Soft landing in fruit form.' },
  { id: 'orange', emoji: '🍊', name: 'Neon Orange', rarity: 'common', duration: 20, effects: { stamina: 28, moveSpeed: 1.08 }, flavor: 'Peel glows under drone light.' },
  { id: 'lemon', emoji: '🍋', name: 'K-Street Lemon', rarity: 'common', duration: 14, effects: { attackSpeed: 1.12, bloom: 0.88 }, flavor: 'Sour enough to sharpen aim.' },
  { id: 'banana', emoji: '🍌', name: 'Hover Banana', rarity: 'common', duration: 22, effects: { stamina: 35, jump: 1.18 }, flavor: 'Slip-resistant jump fuel.' },
  { id: 'watermelon', emoji: '🍉', name: 'Basin Watermelon', rarity: 'uncommon', duration: 24, effects: { heal: 32, maxHp: 15, stamina: 12 }, flavor: 'Hydration with a HP ceiling bump.' },
  { id: 'grapes', emoji: '🍇', name: 'Grid Grapes', rarity: 'common', duration: 16, effects: { staminaRegen: 1.4, cloakHint: 1 }, flavor: 'Clustered signal snacks.' },
  { id: 'strawberry', emoji: '🍓', name: 'Spy Strawberry', rarity: 'common', duration: 15, effects: { heal: 12, attackSpeed: 1.1, bloom: 0.9 }, flavor: 'Sweet, suspicious, accurate.' },
  { id: 'blueberry', emoji: '🫐', name: 'Blue Grid Berries', rarity: 'common', duration: 18, effects: { stamina: 20, reload: 1.15 }, flavor: 'Reload fingers twitch faster.' },
  { id: 'melon', emoji: '🍈', name: 'Honeydew Shield', rarity: 'uncommon', duration: 20, effects: { armor: 18, armorRegen: 2.5 }, flavor: 'Soft rind, hard plate.' },
  { id: 'cherry', emoji: '🍒', name: 'Twin Cherries', rarity: 'common', duration: 12, effects: { attackSpeed: 1.18, damage: 1.06 }, flavor: 'Double-tap dessert.' },
  { id: 'peach', emoji: '🍑', name: 'Peach Protocol', rarity: 'common', duration: 16, effects: { heal: 20, moveSpeed: 1.06 }, flavor: 'Fuzzy sprint primer.' },
  { id: 'mango', emoji: '🥭', name: 'Mango Surge', rarity: 'uncommon', duration: 18, effects: { sprintSpeed: 1.2, staminaDrain: 0.75 }, flavor: 'Tropical turbo.' },
  { id: 'pineapple', emoji: '🍍', name: 'Pad-420 Pineapple', rarity: 'uncommon', duration: 22, effects: { jump: 1.28, damage: 1.08 }, flavor: 'Spiky verticality.' },
  { id: 'coconut', emoji: '🥥', name: 'Hard Coconut', rarity: 'common', duration: 20, effects: { armor: 22, fallResist: 0.55 }, flavor: 'Drink the armor.' },
  { id: 'kiwi', emoji: '🥝', name: 'Kiwi Catalyst', rarity: 'common', duration: 14, effects: { attackSpeed: 1.14, staminaRegen: 1.2 }, flavor: 'Fuzzy DPS snack.' },
  { id: 'tomato', emoji: '🍅', name: 'Riot Tomato', rarity: 'common', duration: 12, effects: { damage: 1.12, heatCool: 4 }, flavor: 'Throw-ready rage fruit.' },
  { id: 'eggplant', emoji: '🍆', name: 'Chrome Eggplant', rarity: 'uncommon', duration: 20, effects: { maxHp: 20, heal: 10 }, flavor: 'Glossy vitality.' },
  { id: 'avocado', emoji: '🥑', name: 'Avocado Plate', rarity: 'uncommon', duration: 24, effects: { armor: 25, armorRegen: 3, staminaDrain: 0.85 }, flavor: 'Buttery ballistic gel.' },
  { id: 'broccoli', emoji: '🥦', name: 'Broccoli Buffer', rarity: 'common', duration: 22, effects: { maxHp: 12, staminaRegen: 1.3 }, flavor: 'Mom was right. Mom had chrome.' },
  { id: 'coffee', emoji: '☕', name: 'K-Street Coffee', rarity: 'uncommon', duration: 20, effects: { attackSpeed: 1.22, sprintSpeed: 1.15, staminaDrain: 1.15 }, flavor: 'Fast hands, thirsty legs.' },
  { id: 'cucumber', emoji: '🥒', name: 'Cool Cucumber', rarity: 'common', duration: 16, effects: { heatCool: 8, recoil: 0.82 }, flavor: 'Chills heat and kick.' },
  { id: 'pepper', emoji: '🌶️', name: 'Heat Pepper', rarity: 'uncommon', duration: 14, effects: { damage: 1.2, attackSpeed: 1.08, heatCool: -3 }, flavor: 'DPS with a wanted sneeze.' },
  { id: 'honey', emoji: '🍯', name: 'Honey Pot', rarity: 'uncommon', duration: 22, effects: { staminaRegen: 1.6, staminaDrain: 0.65, heal: 10 }, flavor: 'Sticky endurance.' },
  { id: 'corn', emoji: '🌽', name: 'Kernel Corn', rarity: 'common', duration: 15, effects: { stamina: 30, sprintSpeed: 1.1 }, flavor: 'Pop into a sprint.' },
  { id: 'carrot', emoji: '🥕', name: 'Night Carrot', rarity: 'common', duration: 20, effects: { bloom: 0.78, pickupMagnet: 4 }, flavor: 'See loot. Eat loot.' },
  { id: 'olive', emoji: '🫒', name: 'Oil Olive', rarity: 'common', duration: 16, effects: { moveSpeed: 1.12, recoil: 0.85 }, flavor: 'Slick locomotion.' },
  { id: 'garlic', emoji: '🧄', name: 'Garlic Ward', rarity: 'common', duration: 18, effects: { armor: 12, heatCool: 6 }, flavor: 'Metro-Sec vampires hate this.' },
  { id: 'soda', emoji: '🥤', name: 'Fizz Soda', rarity: 'common', duration: 12, effects: { jump: 1.3, attackSpeed: 1.08 }, flavor: 'Carbonated leap.' },
  { id: 'potato', emoji: '🥔', name: 'Starch Potato', rarity: 'common', duration: 20, effects: { heal: 22, stamina: 18, fallResist: 0.65 }, flavor: 'Dense comfort HP.' },
  { id: 'candy', emoji: '🍬', name: 'Wrapped Candy', rarity: 'common', duration: 10, effects: { moveSpeed: 1.2, jump: 1.12 }, flavor: 'Sugar rocket.' },
  { id: 'croissant', emoji: '🥐', name: 'Flaky Croissant', rarity: 'common', duration: 14, effects: { moveSpeed: 1.1, jump: 1.1 }, flavor: 'Buttery bounce.' },
  { id: 'bagel', emoji: '🥯', name: 'Loop Bagel', rarity: 'common', duration: 16, effects: { stamina: 25, reload: 1.12 }, flavor: 'Infinite chew, faster mags.' },
  { id: 'bread', emoji: '🍞', name: 'Loaf of Life', rarity: 'common', duration: 20, effects: { heal: 28, maxHp: 10 }, flavor: 'Staff of life, literally.' },
  { id: 'baguette', emoji: '🥖', name: 'Baguette Baton', rarity: 'common', duration: 14, effects: { damage: 1.14, attackSpeed: 1.06 }, flavor: 'Crunchy melee vibes.' },
  { id: 'pretzel', emoji: '🥨', name: 'Knot Pretzel', rarity: 'common', duration: 15, effects: { staminaDrain: 0.7, recoil: 0.88 }, flavor: 'Tied stamina, tidy kick.' },
  { id: 'cheese', emoji: '🧀', name: 'Cheese Wedge', rarity: 'common', duration: 18, effects: { heal: 16, armor: 10, armorRegen: 1.5 }, flavor: 'Calcium plating.' },
  { id: 'egg', emoji: '🥚', name: 'Potential Egg', rarity: 'common', duration: 12, effects: { maxHp: 18, heal: 8 }, flavor: 'Unhatched HP ceiling.' },
  { id: 'friedegg', emoji: '🍳', name: 'Street Fried Egg', rarity: 'common', duration: 14, effects: { stamina: 22, attackSpeed: 1.1 }, flavor: 'Breakfast DPS.' },
  { id: 'butter', emoji: '🧈', name: 'Butter Stick', rarity: 'common', duration: 16, effects: { moveSpeed: 1.15, fallResist: 0.6 }, flavor: 'Greased physics.' },
  { id: 'pancake', emoji: '🥞', name: 'Stack Pancakes', rarity: 'uncommon', duration: 22, effects: { heal: 30, jump: 1.22, stamina: 15 }, flavor: 'Syrup verticality.' },
  { id: 'waffle', emoji: '🧇', name: 'Grid Waffle', rarity: 'common', duration: 16, effects: { staminaRegen: 1.35, bloom: 0.86 }, flavor: 'Mapped accuracy.' },
  { id: 'bacon', emoji: '🥓', name: 'Bacon Strips', rarity: 'uncommon', duration: 18, effects: { damage: 1.16, sprintSpeed: 1.12 }, flavor: 'Grease and violence.' },
  { id: 'steak', emoji: '🥩', name: 'Rare Steak', rarity: 'rare', duration: 26, effects: { maxHp: 25, heal: 20, damage: 1.12 }, flavor: 'Bloody vitality.' },
  { id: 'poultry', emoji: '🍗', name: 'Drumstick', rarity: 'uncommon', duration: 20, effects: { heal: 26, stamina: 20, jump: 1.14 }, flavor: 'Protein leap.' },
  { id: 'meat', emoji: '🍖', name: 'Bone-In Meat', rarity: 'uncommon', duration: 22, effects: { damage: 1.18, armor: 12 }, flavor: 'Caveman DPS.' },
  { id: 'hotdog', emoji: '🌭', name: 'Street Dog', rarity: 'common', duration: 14, effects: { moveSpeed: 1.14, stamina: 18 }, flavor: 'Sidewalk turbo.' },
  { id: 'burger', emoji: '🍔', name: 'Neon Burger', rarity: 'uncommon', duration: 24, effects: { heal: 35, maxHp: 12, staminaDrain: 0.8 }, flavor: 'Full send meal.' },
  { id: 'fries', emoji: '🍟', name: 'Salt Fries', rarity: 'common', duration: 12, effects: { attackSpeed: 1.16, stamina: 14 }, flavor: 'Salty trigger finger.' },
  { id: 'pizza', emoji: '🍕', name: 'Slice of DC', rarity: 'uncommon', duration: 22, effects: { heal: 28, armor: 15, moveSpeed: 1.06 }, flavor: 'Triangle of resilience.' },
  { id: 'sandwich', emoji: '🥪', name: 'Club Sandwich', rarity: 'common', duration: 18, effects: { heal: 24, staminaRegen: 1.25 }, flavor: 'Layered recovery.' },
  { id: 'taco', emoji: '🌮', name: 'Night Taco', rarity: 'common', duration: 15, effects: { sprintSpeed: 1.18, attackSpeed: 1.08 }, flavor: 'Folded haste.' },
  { id: 'burrito', emoji: '🌯', name: 'Wrapped Burrito', rarity: 'uncommon', duration: 24, effects: { heal: 30, stamina: 30, armor: 8 }, flavor: 'All stats lightly kissed.' },
  { id: 'tamale', emoji: '🫔', name: 'Steam Tamale', rarity: 'common', duration: 16, effects: { armorRegen: 3.5, heatCool: 5 }, flavor: 'Warm plate, cool heat.' },
  { id: 'falafel', emoji: '🧆', name: 'Falafel Rounds', rarity: 'common', duration: 14, effects: { jump: 1.16, moveSpeed: 1.08 }, flavor: 'Ballistic bounce.' },
  { id: 'salad', emoji: '🥗', name: 'Clean Salad', rarity: 'common', duration: 20, effects: { staminaRegen: 1.5, heatCool: 7, bloom: 0.9 }, flavor: 'Virtue aiming.' },
  { id: 'popcorn', emoji: '🍿', name: 'Senate Popcorn', rarity: 'common', duration: 12, effects: { attackSpeed: 1.2, recoil: 0.9 }, flavor: 'Filibuster fire rate.' },
  { id: 'bento', emoji: '🍱', name: 'Bento Protocol', rarity: 'rare', duration: 28, effects: { heal: 22, stamina: 22, armor: 12, maxHp: 10 }, flavor: 'Compartmentalized buffs.' },
  { id: 'riceball', emoji: '🍙', name: 'Onigiri Charge', rarity: 'common', duration: 16, effects: { stamina: 32, reload: 1.18 }, flavor: 'Triangle mag boost.' },
  { id: 'cake', emoji: '🎂', name: 'Birthday Cake', rarity: 'rare', duration: 30, effects: { maxHp: 30, heal: 25, jump: 1.15 }, flavor: 'Celebrate surviving.' },
  { id: 'curry', emoji: '🍛', name: 'Curry Heat', rarity: 'uncommon', duration: 18, effects: { damage: 1.15, sprintSpeed: 1.1, heatCool: -2 }, flavor: 'Warm DPS, warmer stars.' },
  { id: 'ramen', emoji: '🍜', name: 'Glow Ramen', rarity: 'rare', duration: 26, effects: { heal: 34, maxHp: 18, staminaRegen: 1.3 }, flavor: 'Potomac broth HP.' },
  { id: 'spaghetti', emoji: '🍝', name: 'Spaghetti Web', rarity: 'common', duration: 16, effects: { pickupMagnet: 6, moveSpeed: 1.07 }, flavor: 'Noodle loot lasso.' },
  { id: 'sushi', emoji: '🍣', name: 'Precision Sushi', rarity: 'rare', duration: 20, effects: { bloom: 0.7, attackSpeed: 1.14, damage: 1.08 }, flavor: 'Surgeon accuracy.' },
  { id: 'friedshrimp', emoji: '🍤', name: 'Tempura Kick', rarity: 'uncommon', duration: 16, effects: { jump: 1.24, attackSpeed: 1.1 }, flavor: 'Crunchy leap DPS.' },
  { id: 'dumpling', emoji: '🥟', name: 'Dumpling Pod', rarity: 'common', duration: 14, effects: { heal: 18, armor: 10, cloakHint: 1 }, flavor: 'Steamed secrets.' },
  { id: 'icecream', emoji: '🍦', name: 'Soft Serve', rarity: 'common', duration: 12, effects: { heatCool: 10, stamina: 16 }, flavor: 'Cool the pursuit.' },
  { id: 'doughnut', emoji: '🍩', name: 'Cop Doughnut', rarity: 'uncommon', duration: 18, effects: { heal: 16, heatCool: 12, cloakHint: 1 }, flavor: 'Ironic immunity snack.' },
  { id: 'cookie', emoji: '🍪', name: 'Lucky Cookie', rarity: 'common', duration: 14, effects: { pickupMagnet: 5, reload: 1.1, bloom: 0.92 }, flavor: 'Fortune in crumbs.' },
];

// Phase-1: exactly 69 food emoji consumables. ROADMAP — add every Unicode food emoji.

export const FOOD_BY_ID = Object.fromEntries(FOOD_CATALOG.map((f) => [f.id, f]));
export const FOOD_IDS = FOOD_CATALOG.map((f) => f.id);

export function createEmptyInventory() {
  return { slots: {}, /** @type {Array<{key:string,value:number,until:number,source:string}>} */ buffs: [] };
}

export function inventoryItemCount(inv) {
  let n = 0;
  for (const v of Object.values(inv?.slots || {})) n += v | 0;
  return n;
}

export function addFood(inv, foodId, qty = 1) {
  if (!FOOD_BY_ID[foodId] || qty <= 0) return false;
  inv.slots[foodId] = (inv.slots[foodId] | 0) + qty;
  return true;
}

export function removeFood(inv, foodId, qty = 1) {
  const have = inv.slots[foodId] | 0;
  if (have < qty) return false;
  const next = have - qty;
  if (next <= 0) delete inv.slots[foodId];
  else inv.slots[foodId] = next;
  return true;
}

export function randomFoodId(seed = Math.random()) {
  const i = Math.floor(Math.abs(seed) * FOOD_IDS.length) % FOOD_IDS.length;
  return FOOD_IDS[i];
}

export function serializeInventory(inv) {
  const slots = {};
  for (const [k, v] of Object.entries(inv?.slots || {})) {
    if (FOOD_BY_ID[k] && Number.isFinite(v) && v > 0) slots[k] = Math.min(99, Math.floor(v));
  }
  return { slots };
}

export function deserializeInventory(raw) {
  const inv = createEmptyInventory();
  if (!raw || typeof raw !== 'object') return inv;
  const slots = raw.slots && typeof raw.slots === 'object' ? raw.slots : raw;
  for (const [k, v] of Object.entries(slots)) {
    if (FOOD_BY_ID[k] && Number.isFinite(v) && v > 0) inv.slots[k] = Math.min(99, Math.floor(v));
  }
  return inv;
}

/**
 * Consume one food: apply instant effects + push timed buffs.
 * Returns { ok, food, applied, message } for HUD banners.
 */
export function consumeFood(inv, foodId, nowSec, applyInstant) {
  const food = FOOD_BY_ID[foodId];
  if (!food) return { ok: false, message: 'Unknown snack.' };
  if (!removeFood(inv, foodId, 1)) return { ok: false, message: 'Hypercube empty for that item.' };

  const applied = [];
  const duration = food.duration || 16;
  for (const [key, value] of Object.entries(food.effects || {})) {
    const meta = EFFECT_META[key];
    if (!meta) continue;
    if (meta.kind === 'instant') {
      applyInstant?.(key, value);
      applied.push({ key, value, kind: 'instant' });
    } else {
      // Replace same-key buff from any source so stacks don't explode.
      inv.buffs = inv.buffs.filter((b) => b.key !== key);
      inv.buffs.push({ key, value, until: nowSec + duration, source: foodId });
      applied.push({ key, value, kind: 'buff', duration });
    }
  }
  return {
    ok: true,
    food,
    applied,
    message: `${food.emoji} ${food.name} · hypercube beam synced`,
  };
}

/** Drop expired buffs; return active mult/add map. */
export function tickBuffs(inv, nowSec) {
  inv.buffs = (inv.buffs || []).filter((b) => b.until > nowSec);
  const active = {
    maxHp: 0,
    moveSpeed: 1,
    sprintSpeed: 1,
    attackSpeed: 1,
    damage: 1,
    jump: 1,
    staminaRegen: 1,
    staminaDrain: 1,
    armorRegen: 0,
    recoil: 1,
    bloom: 1,
    reload: 1,
    fallResist: 1,
    pickupMagnet: 0,
    cloakHint: 0,
  };
  for (const b of inv.buffs) {
    if (!(b.key in active)) continue;
    if (b.key === 'maxHp' || b.key === 'armorRegen' || b.key === 'pickupMagnet' || b.key === 'cloakHint') {
      active[b.key] = Math.max(active[b.key], b.value);
    } else if (b.key === 'staminaDrain' || b.key === 'recoil' || b.key === 'bloom' || b.key === 'fallResist') {
      // Lower is better — take the strongest (lowest) active value.
      active[b.key] = Math.min(active[b.key], b.value);
    } else {
      active[b.key] = Math.max(active[b.key], b.value);
    }
  }
  return active;
}

export function describeFoodEffects(food) {
  if (!food) return '';
  return Object.entries(food.effects || [])
    .map(([k, v]) => {
      const m = EFFECT_META[k];
      if (!m) return `${k} ${v}`;
      if (m.kind === 'instant') return `${m.label} ${v > 0 ? '+' : ''}${v}`;
      if (m.unit === '×') return `${m.label} ×${Number(v).toFixed(2)}`;
      return `${m.label} ${v}`;
    })
    .join(' · ');
}

export function listInventoryRows(inv) {
  return Object.entries(inv?.slots || {})
    .filter(([, n]) => n > 0)
    .map(([id, qty]) => ({ food: FOOD_BY_ID[id], qty }))
    .filter((r) => r.food)
    .sort((a, b) => a.food.name.localeCompare(b.food.name));
}
