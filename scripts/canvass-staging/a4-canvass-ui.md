# A4 — Canvass talk-UI patches (main.js ONLY)

Scope: wire the existing `#npc-dialogue` panel + `Y/1=yes N/2=no` keys to
canvass encounters. Step-engine, step state, and save-schema changes are
owned by another agent and are NOT specified here (referenced as EXTERNAL).

Canon: NEO-DC 2847 satire, civilian-safe (no slurs; profanity at most
damn/hell). Orange = Ember Party, Bex Calloway (order/markets/security,
future-Republican). Green = Bloom Party, Sable Okafor (commons/care/
blossoms, future-Democrat).

Reuse (no new imports — already at main.js:21):
`assignSide, pickVoter, resolveVoter, canvassPrompt, tallyText,
encounterText` from `./canvass.js`; `addCash` (main.js:1305),
`saveProgress` (main.js:1185), `renderCivTalk` (main.js:3194),
`encounterText`/`resolveVoter`/`tallyText` from `canvass.js`
(`canvass.js:33-56`, `canvass.js:64-77`).

EXTERNAL (step-agent owned, called but not defined here):
`getActiveCanvassStep()` -> `{ need, have, ... } | null`,
`isCanvassQuotaMet(step)`, `civCanvassKey(hit)` -> string,
`hasCivilianCanvassed(key)`, `markCivilianCanvassed(key)`,
`recordCanvassResult({ convinced, side })` (updates votes/step counts).

---

## Patch A — session kind flag

Anchor (main.js:3167, exact):
`let civTalkSession = null; // { session, entry, persona, name, done }`

Replace with:
```js
let civTalkSession = null; // { kind: 'chat'|'canvass', session, entry, persona, name, done, voter, voterIdx, side, civKey }
```

Rule: every new session sets `kind`. `openCivTalk` sets `kind: 'chat'`;
the canvass opener (Patch C) sets `kind: 'canvass'`. `closeNpcDialogue`
already nulls the session (main.js:3152-3159) — no change there.

---

## Patch B — talk-hook routing (canvass encounter vs normal chat)

Anchor (main.js:3255-3272, exact `tryTalkPedestrian` body):
```js
function tryTalkPedestrian() {
  if (state.playerVehicle) return false;
  if (state.dialogueOpen) {
    // E while talking = leave the conversation.
    closeNpcDialogue();
    return true;
  }
  const hit = findTalkableCivilian(4.5);
  if (!hit) return false;
  const name = PED_NAMES_2847[hit.idx % PED_NAMES_2847.length];
  activeDialogueTarget = hit;
  activeDialogueIdx = 0;
  state.dialogueOpen = true;
  state.activeNpcName = name;
  state.isSprinting = false;
  openCivTalk(hit, name);
  return true;
}
```

Replace the tail (`openCivTalk(hit, name);`) with:
```js
  openCivTalk(hit, name);
```
->
```js
  if (tryOpenCanvassEncounter(hit, name)) return true;
  openCivTalk(hit, name);
  return true;
```

New function (place directly above `tryTalkPedestrian`):
```js
// Canvass talk-hook: active canvass step + quota unmet + civilian not yet
// canvassed -> canvass encounter. Anything else -> normal chat (return false).
function tryOpenCanvassEncounter(hit, name) {
  const step = (typeof getActiveCanvassStep === 'function') ? getActiveCanvassStep() : null;
  if (!step || isCanvassQuotaMet(step)) return false; // quota met -> normal chat
  const key = civCanvassKey(hit);
  if (hasCivilianCanvassed(key)) return false; // already pitched -> normal chat
  openCanvassEncounter(hit, name, step);
  return true;
}
```

Notes: quota-met talks fall back to normal chat (return false). No new
buttons, no panel markup change.

---

## Patch C — encounter render (belief paragraph + TOUT/SMEAR cue)

New function (place directly below `openCivTalk`, main.js:3206-3226):
```js
function openCanvassEncounter(hit, name, step) {
  const side = assignSide(state.votes);
  const { voter, voterIdx } = pickVoter(hit.idx);
  civTalkSession = {
    kind: 'canvass', session: null, entry: null,
    persona: { label: 'CANVASS · ' + canvassPrompt(step, step.have) },
    name, done: false, voter, voterIdx, side, civKey: civCanvassKey(hit),
  };
  // encounterText = belief paragraph + `Tout the X plan? [YES] · Smear Y? [NO]`
  renderCivTalk(name, civTalkSession.persona.label, encounterText(voter, side), 'choose');
}
```

Render contract: text MUST equal `encounterText(voter, side)` verbatim
(belief paragraph, then `Tout the {SIDE} plan? [YES] · Smear {OTHER}?
[NO]` cue inside the text). Buttons unchanged: YES/NO visible
(`mode 'choose'`, main.js:3199-3202), LEAVE hidden. Key handler
(main.js:4077-4081) needs NO patch — Y/1 and N/2 already call
`answerCivTalk`, which dispatches per Patch D.

---

## Patch D — answer dispatch to answerCanvass

Anchor (main.js:3228-3229, exact):
```js
function answerCivTalk(agreed) {
  if (!civTalkSession || civTalkSession.done || !civTalkEngine) return;
```

Replace with:
```js
function answerCivTalk(agreed) {
  if (!civTalkSession || civTalkSession.done) return;
  if (civTalkSession.kind === 'canvass') { answerCanvass(agreed); return; }
  if (!civTalkEngine) return;
```

Note: the canvass branch must NOT require `civTalkEngine` (chat engine
stays lazy-loaded; canvass is synchronous).

---

## Patch E — answerCanvass (resolve, pay, tally, no-farming, save)

New function (place directly below `answerCivTalk`):
```js
function answerCanvass(agreed) {
  const s = civTalkSession;
  const { convinced, pay, reply } = resolveVoter(s.voter, s.side, agreed);
  addCash(pay);
  audio.playCash?.();
  markCivilianCanvassed(s.civKey); // no farming: each civilian pitched once
  if (convinced) recordCanvassResult({ convinced: true, side: s.side }); // EXTERNAL: votes++/step have++
  else recordCanvassResult({ convinced: false, side: s.side }); // EXTERNAL: pity path, no vote
  s.done = true;
  const tag = convinced ? 'CONVINCED' : 'NOT MOVED';
  renderCivTalk(s.name, s.persona.label, `${reply}\n\n[${tag} · ${tallyText(state.votes)}]`, 'leave');
  saveProgress();
}
```

Contracts: `resolveVoter(voter, side, agreed)` (`canvass.js:33-56`) is the
sole decider (`YES`+hope or `NO`+anger convinces). `addCash(pay)` pays
`CANVASS.convincePay`/`pityPay`. Panel shows reply + `tallyText` + LEAVE
(`mode 'leave'`). `saveProgress()` every pitch. `markCivilianCanvassed`
fires on BOTH outcomes so a miss cannot be re-rolled. Quota-met talks fall
back to normal chat via Patch B.

---

## Acceptance

1. Chat sessions set `kind: 'chat'`; canvass sessions set `kind: 'canvass'`.
2. Active step + quota unmet + fresh civilian -> `encounterText` panel,
   YES/NO shown, LEAVE hidden.
3. Quota met or already-canvassed civilian -> normal `openCivTalk` chat.
4. YES -> `resolveVoter(v, side, true)`; NO -> `resolveVoter(v, side, false)`.
5. Every pitch: `addCash`, mark canvassed, reply + tally + LEAVE, `saveProgress`.
6. No `main.js` panel-markup, button, or key-handler changes; no step/state/
   save-schema definitions in this spec.
