// GraveGain 3dD — civic gift rewards for friendly street talk.
// Pure logic: DOM-free, no side effects on import. main.js answerCivTalk
// calls decideGift() when a chat ends and applies the reward (addFood /
// addCash + banner + save). NEO-DC 2847 satire, civilian-safe lines.

// Every id below ships in inventory.js FOOD_BY_ID (69-item phase-1 catalog).
export const GIFT_FOOD_IDS = [
  'ramen', 'spaghetti', 'pizza', 'burger', 'taco', 'burrito',
  'dumpling', 'sushi', 'coffee', 'doughnut', 'apple', 'cookie',
];

export const GIFT_CASH_MIN = 15;
export const GIFT_CASH_MAX = 40;
// ~60% food / ~40% cash split for generous chats.
export const GIFT_FOOD_CHANCE = 0.6;

// Flavor bank for gift banners. Civilian-safe: no slurs, profanity at
// most damn/hell. Noodles and creds keep it NEO-DC street-level.
export const GIFT_LINES = {
  food: [
    'Slips you leftover noodles. "Grid owes you one, envoy."',
    'Presses a warm snack into your hand. "Eat. The damn drones can wait."',
    'Shares their lunch ration. "Nobody canvasses NEO-DC on an empty stomach."',
    'Hands over street noodles. "For actually listening, unlike City Hall."',
    'Gifts you a snack. "Hell, take it — you earned it out here."',
    'Passes you a wrapped bite. "Hypercube it before Metro-Sec smells it."',
  ],
  cash: [
    'Tips you creds. "For the cause — spend it somewhere loud."',
    'Slips you a few creds. "Canvass fuel. No receipts in 2847."',
    'Presses creds into your palm. "Buy noodles, not votes. Damn laws."',
    'Hands over spare change. "The Grid provides, barely. Share it."',
    'Flicks you creds. "Hell, you listened longer than my rep does."',
  ],
};

function pick(arr, rand) {
  return arr[Math.floor(rand() * arr.length) % arr.length];
}

/**
 * Decide a thank-you gift for a finished civilian chat.
 * summary: { yesCount, noCount, endedAgreed, personaId }
 *   - yesCount: times the player answered YES during the chat.
 *   - noCount: times the player answered NO (informational only).
 *   - endedAgreed: last answer was YES (agree-ending).
 *   - personaId: talk persona id (accepted for future variety; unused).
 * rand: () => [0,1) random source, defaults to Math.random.
 * Returns { kind:'food', foodId, line } | { kind:'cash', amount, line } | null.
 * Generous chats (2+ YES answers, or an agree-ending) earn a gift;
 * unhappy chats return null.
 */
export function decideGift(summary, rand = Math.random) {
  const yesCount = Math.max(0, Math.floor(Number(summary?.yesCount) || 0));
  const endedAgreed = summary?.endedAgreed === true;
  if (yesCount < 2 && !endedAgreed) return null;
  const r = typeof rand === 'function' ? rand : Math.random;
  if (r() < GIFT_FOOD_CHANCE) {
    return { kind: 'food', foodId: pick(GIFT_FOOD_IDS, r), line: pick(GIFT_LINES.food, r) };
  }
  const span = GIFT_CASH_MAX - GIFT_CASH_MIN + 1;
  return {
    kind: 'cash',
    amount: GIFT_CASH_MIN + (Math.floor(r() * span) % span),
    line: pick(GIFT_LINES.cash, r),
  };
}
