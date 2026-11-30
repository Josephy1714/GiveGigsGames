// GraveGain3dD taxi/civic-gift contract tests (Node, no browser).
// Covers games/gravegain3dD/civic-gifts.js: the thank-you gift a friendly
// civilian chat earns (wired by main.js answerCivTalk via addFood / addCash).
// Happy chats earn a gift, unhappy chats earn null; food ids must be real
// inventory ids, cash must stay in range, and decideGift must be
// deterministic for a given random source.
// Run: node tests/gravegain3dD/taxi-gifts.unit.mjs
import { strict as assert } from 'node:assert';
import { ECONOMY } from '../../games/gravegain3dD/city-data.js';
import {
  FOOD_BY_ID,
  addFood,
  createEmptyInventory,
} from '../../games/gravegain3dD/inventory.js';
import {
  GIFT_FOOD_IDS,
  GIFT_CASH_MIN,
  GIFT_CASH_MAX,
  GIFT_FOOD_CHANCE,
  GIFT_LINES,
  decideGift,
} from '../../games/gravegain3dD/civic-gifts.js';

// Deterministic random source: cycles through the given values.
const seq = (vals) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};

// --- Tuning constants are sane ---
assert.ok(GIFT_FOOD_IDS.length >= 10, `gift menu holds 10+ foods (got ${GIFT_FOOD_IDS.length})`);
assert.equal(new Set(GIFT_FOOD_IDS).size, GIFT_FOOD_IDS.length, 'gift food ids unique');
assert.ok(GIFT_CASH_MIN >= 1 && GIFT_CASH_MAX > GIFT_CASH_MIN, 'cash range is a positive span');
assert.ok(GIFT_FOOD_CHANCE > 0 && GIFT_FOOD_CHANCE < 1, 'food/cash split is a real mix');
assert.ok(GIFT_LINES.food.length >= 4 && GIFT_LINES.cash.length >= 4, 'both flavor banks stocked');

// --- Every gift food id is a real inventory id (addFood-accepted) ---
for (const id of GIFT_FOOD_IDS) {
  assert.ok(FOOD_BY_ID[id], `gift food ${id} ships in FOOD_BY_ID`);
  assert.ok(addFood(createEmptyInventory(), id, 1), `gift food ${id} is addFood-accepted`);
}

// --- Civilian-safe lines: no slurs, profanity at most damn/hell ---
const BANNED = /\b(fuck\w*|shit\w*|cunt\w*|nigg\w+|fagg?\w+|retard\w*|whore\w*|slut\w*|bitch\w*|bastard\w*)\b/i;
for (const line of [...GIFT_LINES.food, ...GIFT_LINES.cash]) {
  assert.ok(typeof line === 'string' && line.length >= 20, 'gift line is a full sentence');
  assert.ok(!BANNED.test(line), `canon-safe gift line: ${line.slice(0, 60)}…`);
}

// --- Unhappy chats -> null (no gift) ---
const unhappy = [
  [{ yesCount: 0, noCount: 3, endedAgreed: false }, 'all-NO chat'],
  [{ yesCount: 1, noCount: 2, endedAgreed: false }, 'single-YES disagree-ending chat'],
  [{ yesCount: 0, noCount: 0, endedAgreed: false }, 'silent chat'],
  [null, 'null summary'],
  [undefined, 'undefined summary'],
  [{}, 'empty summary'],
];
for (const [summary, label] of unhappy) {
  assert.equal(decideGift(summary, seq([0])), null, `${label} earns no gift`);
}

// --- Happy chats -> gift (2+ YES, or an agree-ending) ---
const generous = { yesCount: 3, noCount: 1, endedAgreed: true, personaId: 'noodle-vendor' };
const agreeEnding = { yesCount: 1, noCount: 2, endedAgreed: true };
assert.ok(decideGift(generous, seq([0.1])), 'generous chat earns a gift');
assert.ok(decideGift(agreeEnding, seq([0.9])), 'agree-ending chat earns a gift');
assert.ok(decideGift(agreeEnding, seq([0.1])).kind === 'food', 'rand below food chance -> food');
assert.ok(decideGift(agreeEnding, seq([0.9])).kind === 'cash', 'rand above food chance -> cash');

// --- Forced food gift: exact deterministic shape ---
const foodGift = decideGift(generous, seq([0]));
assert.deepEqual(
  foodGift,
  { kind: 'food', foodId: GIFT_FOOD_IDS[0], line: GIFT_LINES.food[0] },
  'zero-rand food gift picks the first menu item and line'
);
assert.ok(FOOD_BY_ID[foodGift.foodId], 'gifted foodId resolves in FOOD_BY_ID');

// --- Cash gifts stay in range (sweep the span, plus forced bounds) ---
const lo = decideGift(generous, seq([0.999, 0]));
assert.equal(lo.amount, GIFT_CASH_MIN, 'floor rand hits cash minimum');
const hi = decideGift(generous, seq([0.999, 0.999]));
assert.equal(hi.amount, GIFT_CASH_MAX, 'ceiling rand hits cash maximum');
for (let k = 0; k < 200; k++) {
  const g = decideGift(generous, seq([(k * 0.6180339887) % 1, (k * 0.3819660113) % 1]));
  assert.ok(g && (g.kind === 'food' || g.kind === 'cash'), `sweep ${k} returns a gift shape`);
  if (g.kind === 'food') {
    assert.ok(GIFT_FOOD_IDS.includes(g.foodId), `sweep ${k} food id valid`);
    assert.ok(GIFT_LINES.food.includes(g.line), `sweep ${k} food line banked`);
  } else {
    assert.ok(
      Number.isInteger(g.amount) && g.amount >= GIFT_CASH_MIN && g.amount <= GIFT_CASH_MAX,
      `sweep ${k} cash ${g.amount} in [${GIFT_CASH_MIN}, ${GIFT_CASH_MAX}]`
    );
    assert.ok(GIFT_LINES.cash.includes(g.line), `sweep ${k} cash line banked`);
  }
}

// --- Deterministic: same summary + same rand stream -> identical gift ---
const a = decideGift(generous, seq([0.42, 0.7, 0.13]));
const b = decideGift(generous, seq([0.42, 0.7, 0.13]));
assert.deepEqual(a, b, 'decideGift is deterministic per random source');

// --- Cash anchor sanity: gift range sits below a real fare, so gifts never outpay work ---
assert.ok(
  Number.isFinite(ECONOMY.fareBase) && GIFT_CASH_MAX < ECONOMY.fareBase + 60,
  'max gift cash stays at street-tip scale'
);

console.log(
  `taxi-gifts.unit.mjs: passed (happy->gift, unhappy->null, ${GIFT_FOOD_IDS.length} food ids, cash ${GIFT_CASH_MIN}-${GIFT_CASH_MAX}, deterministic).`
);
