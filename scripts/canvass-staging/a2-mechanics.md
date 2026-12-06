# A2 — Canvass mechanics (main.js ONLY) — spec, NOT applied

Scope: state fields, g10 start assignment, step-engine `canvass` gate,
per-step counter resets, HUD line, fail/abandon persistence, save/load.
Out of scope: NPC panel copy, `answerCivTalk`/`tryTalkPedestrian` routing,
`resolveVoter` pay/toast wiring (owned by the panel/answer agent).
Do NOT edit `main.js` from this doc — each block below is a patch recipe
with a unique anchor, 3 lines of context, and exact new lines.

Canon: NEO-DC 2847 satire, civilian-safe. ORANGE = Ember Party, Bex Calloway
(order/markets/security). GREEN = Bloom Party, Sable Okafor (commons/care/blossoms).
Helpers already imported in `main.js` line 21
(`assignSide, pickVoter, resolveVoter, canvassPrompt, tallyText, encounterText`
from `./canvass.js`) — no new import needed.
g10 config: `city-data.js` `CANVASS` + `MISSIONS` g10 (3 `canvass` steps,
`need: 2` each) + `CAREERS` g10.

## P1 — State fields

Anchor (unique): `missionStepKills: 0, // kills toward active` (main.js ~line 920).

Context (3 lines, exact):
```
  missionTimeLeft: null, // per-mission timeLimit countdown (m6)
  missionStepKills: 0, // kills toward active `clear` mission step
  missionPhotoReady: false, // paparazzi `photo` step captured this objective
```

Patch — insert AFTER the `missionStepKills` line:
```
  missionStepKills: 0, // kills toward active `clear` mission step
  canvassVotes: { orange: 0, green: 0 }, // persistent precinct tally (survives fail/abandon, persisted)
  canvassSide: null, // assigned g10 side: 'orange' | 'green' | null (set in startMission via assignSide)
  gigCanvassConvinced: 0, // convinced count toward the CURRENT canvass step only
  gigCanvassStepStart: 0, // missionStep value gigCanvassConvinced was counted from (stale-guard)
```

## P2 — g10 side assignment + counter reset in startMission

Anchor (unique): `state.gigOffers = state.gigOffers.filter(id => id !== m.id);`
(main.js ~line 2181, inside `startMission`).

Context (3 lines, exact):
```
  state.raceCountdownTick = -1;
  state.missionTimeLeft = Number.isFinite(m.timeLimit) ? m.timeLimit : null;
  state.gigOffers = state.gigOffers.filter(id => id !== m.id);
```

Patch — insert AFTER the anchor line, BEFORE `saveProgress();`:
```
  state.gigOffers = state.gigOffers.filter(id => id !== m.id);
  if (m.id === 'g10') {
    state.canvassSide = assignSide(state.canvassVotes); // trailing side; tie -> 'green'
    state.gigCanvassConvinced = 0;
    state.gigCanvassStepStart = 0; // startMission always resets missionStep to 0 above
  } else {
    state.canvassSide = null;
    state.gigCanvassConvinced = 0;
    state.gigCanvassStepStart = state.missionStep;
  }
```

Note: `state.missionStep = 0;` two dozen lines above (same function) is the
reason `gigCanvassStepStart = 0` is correct here.

## P3 — canvass canFinish gate in the step engine

Anchor (unique): `const canFinish = (type !== 'lose_wanted'` (main.js ~line 6351).

Context (3 lines, exact):
```
      const clearNeed = type === 'clear' ? Math.max(1, objective.step.killCount || 3) : 0;
      const clearDone = type !== 'clear' || state.missionStepKills >= clearNeed;
      const photoDone = type !== 'photo' || state.missionPhotoReady;
```

Full anchor block (exact):
```
      const channelDone = type !== 'channel' || state.missionChannel >= Math.max(1.5, objective.step.channelTime || 5);
      const canFinish = (type !== 'lose_wanted' || state.wanted === 0) && reqOk && clearDone && photoDone && channelDone;
```

Patch — replace the `canFinish` line with:
```
      const channelDone = type !== 'channel' || state.missionChannel >= Math.max(1.5, objective.step.channelTime || 5);
      const canvassNeed = type === 'canvass' ? Math.max(1, objective.step.need || 2) : 0;
      const canvassDone = type !== 'canvass' || state.gigCanvassConvinced >= canvassNeed;
      const canFinish = (type !== 'lose_wanted' || state.wanted === 0) && reqOk && clearDone && photoDone && channelDone && canvassDone;
```

`reached` on the next line is unchanged — it already ANDs `canFinish`,
so a canvass step cannot advance until the panel agent's increments reach `need`.
No `requireVehicle` change: g10 steps already declare `requireVehicle: 'none'`,
and the existing `reqOk` chain treats `none` as `true`.

## P4 — gigCanvassStepStart reset on missionStep++ (step advance)

Anchor (unique): `state.missionStep++;` inside the `} else if (reached) {`
step-advance block (main.js ~line 6359; the ONLY `missionStep++` in the file).

Context (3 lines, exact):
```
        const m = MISSIONS[state.activeMissionIdx];
        state.missionStep++;
        state.missionStepKills = 0;
```

Patch — extend the reset trio:
```
        const m = MISSIONS[state.activeMissionIdx];
        state.missionStep++;
        state.missionStepKills = 0;
        state.gigCanvassConvinced = 0;
        state.gigCanvassStepStart = state.missionStep;
```

The two lines below (`state.missionPhotoReady = false;` /
`state.missionChannel = 0;`) stay untouched.

## P5 — HUD progress line via canvassPrompt

Anchor (unique): `const clearHud = current.step.type === 'clear'` (main.js ~line 6779,
HUD objective bar block).

Context (3 lines, exact):
```
      objectiveDistanceM = Math.hypot(current.x - state.playerPos.x, current.z - state.playerPos.z);
      const clearHud = current.step.type === 'clear'
        ? rewriteClearPrompt(current.step, state.missionStepKills)
```

Full anchor block (exact):
```
      const clearHud = current.step.type === 'clear'
        ? rewriteClearPrompt(current.step, state.missionStepKills)
        : current.step.type === 'channel'
          ? rewriteChannelPrompt(current.step, state.missionChannel)
          : current.step.type === 'photo' && state.missionPhotoReady
            ? 'SCOOP CAPTURED — leave the carpet to sell it'
            : current.step.prompt;
```

Patch — insert the canvass branch BEFORE the fallback `: current.step.prompt;`
(final `:`, all other branches unchanged):
```
      const clearHud = current.step.type === 'clear'
        ? rewriteClearPrompt(current.step, state.missionStepKills)
        : current.step.type === 'channel'
          ? rewriteChannelPrompt(current.step, state.missionChannel)
          : current.step.type === 'photo' && state.missionPhotoReady
            ? 'SCOOP CAPTURED — leave the carpet to sell it'
            : current.step.type === 'canvass'
              ? canvassPrompt(current.step, state.gigCanvassConvinced)
              : current.step.prompt;
```

`missionBodyText = clearHud + cd + limit + clock + best + ...` below is unchanged.

## P6 — votes kept on fail/abandon (no patch = the rule)

Anchor (unique): `state.activeGigTimers[m.id] = GIG_BOARD.cooldownSec;`
(main.js ~line 2202, inside `failMission`).

Context (3 lines, exact):
```
  const label = { destroyed: 'VEHICLE DESTROYED', killed: 'FLATLINED', timeout: 'METER EXPIRED', busted: 'BUSTED', abandoned: 'ABANDONED' }[reason] || 'FAILED';
  state.activeGigTimers[m.id] = GIG_BOARD.cooldownSec;
  state.activeMissionIdx = -1;
```

Rule: `failMission` MUST NOT touch `state.canvassVotes` or `state.canvassSide`.
`abandonGig()` (~line 4786) delegates to `failMission('abandoned')`, so this one
rule covers both fail and abandon. Per-step counters MAY reset (fresh attempt
re-counts from 0 on next `startMission` P2); the persistent tally MUST NOT:
```
// canvass: votes persist across fail/abandon — do NOT reset canvassVotes/canvassSide here.
```

## P7 — save/load canvassVotes + canvassSide with validation

P7a — save. Anchor (unique): `missionWanted: MISSIONS[state.activeMissionIdx]?.steps`
(main.js ~line 1218, inside `saveProgress`).

Context (3 lines, exact):
```
    missionStep: state.missionStep,
    raceElapsed: state.raceElapsed,
    raceBest: state.raceBest,
```

Patch — insert AFTER the `raceBest: state.raceBest,` line:
```
    raceBest: state.raceBest,
    canvassVotes: { orange: Math.max(0, Math.floor(Number(state.canvassVotes?.orange) || 0)), green: Math.max(0, Math.floor(Number(state.canvassVotes?.green) || 0)) },
    canvassSide: state.canvassSide === 'orange' || state.canvassSide === 'green' ? state.canvassSide : null,
```

P7b — load. Anchor (unique): `if (Array.isArray(raw.gigOffers)) state.gigOffers = raw.gigOffers;`
(main.js ~line 1122, inside `loadSave`).

Context (3 lines, exact):
```
    if (Array.isArray(raw.gigOffers)) state.gigOffers = raw.gigOffers;
    const gigCd = raw.gigCooldowns || raw.activeGigTimers;
    if (gigCd && typeof gigCd === 'object') state.activeGigTimers = gigCd;
```

Patch — insert AFTER the anchor line:
```
    if (Array.isArray(raw.gigOffers)) state.gigOffers = raw.gigOffers;
    if (raw.canvassVotes && typeof raw.canvassVotes === 'object') {
      const o = Math.max(0, Math.floor(Number(raw.canvassVotes.orange) || 0));
      const g = Math.max(0, Math.floor(Number(raw.canvassVotes.green) || 0));
      state.canvassVotes = { orange: o, green: g };
    }
    if (raw.canvassSide === 'orange' || raw.canvassSide === 'green') state.canvassSide = raw.canvassSide;
    else state.canvassSide = state.activeMissionIdx >= 0 && MISSIONS[state.activeMissionIdx]?.id === 'g10' ? assignSide(state.canvassVotes) : null;
```

Corrupt/foreign values (`{orange: "x"}`, `canvassSide: "red"`, missing keys)
fall back to `{0,0}` / re-derived-or-null — never throw, never wipe the fleet.
