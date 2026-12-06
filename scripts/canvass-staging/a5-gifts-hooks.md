# A5 — civic-gifts hooks for main.js (street-talk thank-you gifts)

Source module: `games/gravegain3dD/civic-gifts.js`
(`decideGift(summary { yesCount, noCount, endedAgreed, personaId })`.
Validated with node import: unhappy chats return null; 2000-draw sweep
gave food 1187 / cash 813 (~60/40), cash amounts within 15–40, all 12
`GIFT_FOOD_IDS` present in `FOOD_BY_ID`.)

Apply the four patch blocks below to `games/gravegain3dD/main.js`, in order.
Every helper used already exists in main.js: `addFood` + `FOOD_BY_ID`
(inventory import), `addCash`, `showBanner(text, color, duration)`,
`refreshHypercubePanel()`, `saveProgress()`, `audio.playCash?.()`.

## Patch 1 — static import (next to the inventory import)

Find:

```js
import {
  FOOD_BY_ID, addFood, consumeFood, createEmptyInventory, deserializeInventory,
  describeFoodEffects, inventoryItemCount, listInventoryRows, randomFoodId, serializeInventory, tickBuffs,
} from './inventory.js';
```

Replace with (append one line after the block):

```js
import {
  FOOD_BY_ID, addFood, consumeFood, createEmptyInventory, deserializeInventory,
  describeFoodEffects, inventoryItemCount, listInventoryRows, randomFoodId, serializeInventory, tickBuffs,
} from './inventory.js';
import { decideGift } from './civic-gifts.js';
```

## Patch 2 — track YES/NO counts on the talk session (openCivTalk)

Find:

```js
    civTalkSession = {
      session: civTalkEngine.createTalkSession(entry.id),
      entry, persona, name, done: false,
    };
```

Replace with:

```js
    civTalkSession = {
      session: civTalkEngine.createTalkSession(entry.id),
      entry, persona, name, done: false,
      yesCount: 0, noCount: 0, lastAgreed: false, giftGiven: false,
    };
```

## Patch 3 — count each answer (answerCivTalk, top of body)

Find:

```js
  const res = civTalkEngine.replyTo(civTalkSession.session, civTalkSeen, agreed);
  civTalkSession.session = res.session;
  if (res.replyId) civTalkSeen.push(res.replyId);
```

Replace with:

```js
  const res = civTalkEngine.replyTo(civTalkSession.session, civTalkSeen, agreed);
  civTalkSession.session = res.session;
  if (agreed) civTalkSession.yesCount += 1; else civTalkSession.noCount += 1;
  civTalkSession.lastAgreed = agreed;
  if (res.replyId) civTalkSeen.push(res.replyId);
```

## Patch 4 — end-of-chat gift hook (answerCivTalk, chat-done branch)

Find:

```js
  civTalkSession.done = true;
  renderCivTalk(civTalkSession.name, personaLabel, text, 'leave');
}
```

Replace with:

```js
  civTalkSession.done = true;
  renderCivTalk(civTalkSession.name, personaLabel, text, 'leave');
  awardCivicGift(civTalkSession);
}

function awardCivicGift(talk) {
  if (!talk || talk.giftGiven) return;
  talk.giftGiven = true;
  let gift = null;
  try {
    gift = decideGift({
      yesCount: talk.yesCount | 0,
      noCount: talk.noCount | 0,
      endedAgreed: talk.lastAgreed === true,
      personaId: talk.persona?.id || null,
    });
  } catch { return; }
  if (!gift) return;
  if (gift.kind === 'food') {
    if (!addFood(state.hypercube, gift.foodId, 1)) return;
    const food = FOOD_BY_ID[gift.foodId];
    showBanner(`${food?.emoji || '🍲'} CIVIC GIFT · ${food?.name || gift.foodId} — ${gift.line}`, '#4ade80', 3.2);
    refreshHypercubePanel();
  } else if (gift.kind === 'cash') {
    addCash(gift.amount);
    try { audio.playCash?.(); } catch { /* cue is best-effort */ }
    showBanner(`+₡${gift.amount} CIVIC GIFT — ${gift.line}`, '#4ade80', 3.2);
  } else {
    return;
  }
  saveProgress();
}
```

## Notes

- The hook runs only on the done branch (after `renderCivTalk(..., 'leave')`),
  so mid-chat replies never award. `giftGiven` guards double-awards.
- `closeNpcDialogue()` nulls `civTalkSession`; leaving early (E / Escape /
  damage) skips the done branch, so walk-aways earn nothing.
- Food goes to `state.hypercube` via `addFood` + `refreshHypercubePanel()`;
  cash via `addCash` + `audio.playCash?.()` — same call shapes as the
  pickup (`tryPickupFoodDrops`) and kill-payout paths.
