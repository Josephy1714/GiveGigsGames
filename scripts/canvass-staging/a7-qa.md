# A7 QA — canvass replay / interruption edge cases (read-only review)

Canon: NEO-DC 2847 satire, civilian-safe (no slurs; profanity at most damn/hell).
`canvass-lines.js` spot-check: no slurs/profanity found in voter texts or reply templates.
Scope: `canvass.js` pure logic vs `main.js` wiring. Verdicts: PASS = wired with evidence, GAP = exact missing piece.

## 1. Replay side switching
GAP — logic exists, wiring missing.
- PASS (unit): `assignSide` trailing-side, tie-green — `games/gravegain3dD/canvass.js:18-23`.
- GAP: `main.js` imports `assignSide` (`main.js:21`) but has zero call sites (grep `assignSide|pickVoter|resolveVoter|canvassPrompt|tallyText|encounterText` hits only the import line). No per-run side stored, so replay side cannot switch.

## 2. Quota farming the same civilian
GAP — deterministic re-pick, no talked-to guard.
- `pickVoter` is a pure modulo of `civIdx` — `games/gravegain3dD/canvass.js:26-29`; same civilian always yields the same voter.
- No canvass talked-to set in `main.js`; only `civTalkSeen` for the civilian-talk engine (`main.js:3168`), which `answerCivTalk` (`main.js:3228-3253`) never consults for canvass.
- Missing: mark-voter-convinced set + refuse re-count.

## 3. NPC despawn / cower mid-chat
GAP — entry filtered, session not re-validated.
- PASS (entry): `findTalkableCivilian` skips `down/flee/cower/calling` — `games/gravegain3dD/main.js:3145`.
- PASS (damage): `damagePlayer` closes dialogue — `games/gravegain3dD/main.js:3276`.
- GAP: `openCivTalk` validates the target once (`main.js:3209`); no per-frame check that `activeDialogueTarget` is still valid while `dialogueOpen`.

## 4. Vehicle enter mid-chat
GAP — no close on enter.
- PASS (entry guard): `tryTalkPedestrian` refuses while driving — `games/gravegain3dD/main.js:3256`.
- GAP: `finishEnterVehicle` (`main.js:2687+`) never calls `closeNpcDialogue` (`main.js:3152`); E-leave (`main.js:3257-3260`) and Escape (`main.js:4073-4074`) are the only chat exits. Entering a ride leaves the panel open.

## 5. Map / phone replay while canvassing
GAP — overlays don't guard the chat.
- `toggleFullMap` (`main.js:4480-4492`) and `togglePhone` (`main.js:4517-4554`) never close or block `dialogueOpen`.
- Both offer gig (re)start mid-chat: map board `updateMapLists` (`main.js:4840-4844`), phone gig list (`main.js:4618-4630`, `4668`).
- Missing: refuse `startMission` while `dialogueOpen`, or close the panel first.

## 6. Cooldown + re-offer
PASS (generic) / GAP (canvass progress reset unnamed).
- PASS: `GIG_BOARD.cooldownSec: 55` — `games/gravegain3dD/city-data.js:650`; `failMission` sets `activeGigTimers[m.id]` (`main.js:2202`); `ensureGigOffers` skips cooling gigs (`main.js:2263`); map (`main.js:4824`) and phone (`main.js:4624`) render COOLDOWN.
- GAP: no documented reset of per-precinct canvass counts on fail/abandon/re-offer (`failMission` resets kills/photo/channel — `main.js:2204-2211 — but no canvass counter exists to reset).

## 7. wantedDelta heat on canvass steps
GAP — field present, never applied per step.
- `g10` declares `reward: 550, wantedDelta: 6` — `games/gravegain3dD/city-data.js:928`.
- Step-complete path (`main.js:6356-6408`) honors only `wantedOnComplete` (`main.js:6357`); nothing reads `mission.wantedDelta` or calls `addWanted`/`addHeat` (`main.js:1945-1974`) per canvass step.

## 8. timeLimit absence
PASS (by design, confirm intent).
- `g10` steps carry no `timeLimit` — `games/gravegain3dD/city-data.js:930-932`; `startMission` sets `missionTimeLeft = null` when absent (`main.js:2180`); per-step timer only arms when a step has `timeLimit` (`main.js:6363-6365`). No meter-expire path for canvass — intended for a talk gig.

## 9. Gift duplication across replays
PASS (vacuous) — no gift system to duplicate.
- No `civic-gifts.js` in `games/gravegain3dD/` (directory listing); no gift call in `canvass.js` or `main.js`. Food path is separate: `addFood` — `games/gravegain3dD/inventory.js:127-128`, used at `main.js:1371,1392`.
- Note: gig replays do re-grant career XP (`grantCareerXP(m.id, 60 + 20 * steps.length)` — `main.js:6387`), which is the intended replay reward, not a gift dupe.

## 10. Taxi fare blocking gig pickup interplay
PASS — cancel-first enforced both directions.
- `startMission` refuses with a fare active (except m7 race) — `games/gravegain3dD/main.js:2159-2162`.
- Gig beacon loop shows FINISH-OR-CANCEL banner instead of advancing — `games/gravegain3dD/main.js:6308-6312`.
- Fares need a taxi cab — `games/gravegain3dD/main.js:2282-2283`.

## 11. Offline fallback panel
PASS (talk) / GAP (canvass choices).
- PASS: engine-import failure renders a legacy one-liner with LEAVE — `games/gravegain3dD/main.js:3210-3214`; panel buttons wired once — `main.js:3183-3188`; `renderCivTalk` toggles YES/NO vs LEAVE — `main.js:3199-3203`.
- GAP: fallback drops to `leave` mode, so a canvass encounter would lose its YES/NO legal moves; no canvass-specific offline copy exists.

## 12. Save round-trip of votes / side
GAP — votes and side are not persisted.
- `saveProgress` persists cash/inventory/heat/career/gigs/missionStep but no canvass votes or side — `games/gravegain3dD/main.js:1185-1231`.
- `loadSave` restores `missionStep`, `careerXP`, `gigOffers/cooldowns` but no canvass fields — `games/gravegain3dD/main.js:944-1124`; only `lose_wanted` restores wanted (`main.js:985`, `1218`). Reload wipes the tally.

## Counts
- PASS: 3 (taxi block, timeLimit-by-design, no-gift-dupe) + 4 partial-PASS sub-items.
- GAP: 9 (side wiring, quota guard, mid-chat revalidation, vehicle-enter close, map/phone guard, canvass progress reset, per-step heat, canvass offline choices, votes/side persistence).
