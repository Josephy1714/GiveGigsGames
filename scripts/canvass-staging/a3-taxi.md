# A3 — Taxi VTOL Hover Pickup/Dropoff Spec (diagnosis + exact patches)

## Root cause

A hovering (airborne, `!grounded`) flying cab can never satisfy the `stopped`
gate in the fare loop in [main.js](games/gravegain3dD/main.js), so the
passenger never boards, `stopTime` never accrues, and the 25 s idle timer
fires: the passenger "bails" (`FARE CANCELLED — PASSENGER WALKED OUT`).

Exact bailing condition lines ([main.js](games/gravegain3dD/main.js) ~6210–6240):

```js
const nearSurface = d < (objective.step?.radius || 13) &&
  state.playerPos.y - city.getSurfaceHeight(objective.x, objective.z, state.playerPos.y, 0.55) < 5;
...
job.atStop = cab === job.vehicle && nearSurface;
const stopped = job.atStop &&
  Math.hypot(cab.vel.x, cab.vel.z) < 1.6 && Math.abs(cab.vy) < 1.4 &&
  (!cab.spec.canFly || cab.grounded);
const passengerAtDoor = charMgr.updateTaxiPassenger(dt, state.time, job, stopped);
job.stopTime = stopped ? job.stopTime + dt : 0;
// Slice 5: 25s idle pickup cancels the fare + rating hit.
if (job.phase === 'pickup' && !job.atStop) {
  job.idleTimer += dt;
  if (job.idleTimer > 25) {
    state.taxiJob = null;
    state.taxiRating = Math.max(1, state.taxiRating - 1);
    charMgr.updateTaxiPassenger(dt, state.time, null);
    showBanner('FARE CANCELLED — PASSENGER WALKED OUT — RATING HIT', '#f97316', 3.5);
    saveProgress();
  }
}
```

Failure chain for a flyer hovering over the bay:

1. `(!cab.spec.canFly || cab.grounded)` is false while airborne → `stopped`
   is always false, even at zero speed inside the ring.
2. `updateTaxiPassenger(dt, t, job, false)` in
   [characters.js](games/gravegain3dD/characters.js) (`const target = job?.pickup
   && stopped ? passengerDoor(...) : passengerExit`) never selects the door
   target, and returns `stopped && reached` = false, so `passengerAtDoor` is
   false and `ready` (`dropoff || passengerAtDoor || stopTime >= 3.2`) never
   becomes true via boarding during pickup.
3. `job.stopTime` resets to 0 every frame (`stopped ? ... : 0`), so the
   `ready && job.stopTime >= 0.85` pickup transition can never fire.
4. Worse, `nearSurface` uses `state.playerPos.y - surfaceHeight < 5`: hovering
   higher than ~5 m above the spot makes even `atStop` false, so `idleTimer`
   accrues while the driver is visibly parked over the marker, and after 25 s
   the fare cancels with a rating hit — the "bail" the player sees.

## Patches (exact anchors, [main.js](games/gravegain3dD/main.js) only)

Convention: `HOVER_TAXI_R = 13` (plan XZ radius, matches default objective
radius), `HOVER_TAXI_CEIL = 14` (max AGL for VTOL fares).

### Patch 1 — altitude-tolerant `atStop` (anchor: `nearSurface` block)

FIND:

```js
    const nearSurface = d < (objective.step?.radius || 13) &&
      state.playerPos.y - city.getSurfaceHeight(objective.x, objective.z, state.playerPos.y, 0.55) < 5;
```

REPLACE:

```js
    const nearSurface = d < (objective.step?.radius || 13) &&
      state.playerPos.y - city.getSurfaceHeight(objective.x, objective.z, state.playerPos.y, 0.55) < 5;
    // A3 VTOL: a flying cab hovering over the bay counts as at the stop.
    // Ground-cab path (nearSurface) is untouched.
    const surfY = city.getSurfaceHeight(objective.x, objective.z, state.playerPos.y, 0.55);
    const hoverAgL = state.playerPos.y - surfY;
    const hoverInRadius = state.playerVehicle?.spec.canFly &&
      d < HOVER_TAXI_R && hoverAgL >= 0 && hoverAgL <= HOVER_TAXI_CEIL;
```

FIND:

```js
      job.atStop = cab === job.vehicle && nearSurface;
      const stopped = job.atStop &&
        Math.hypot(cab.vel.x, cab.vel.z) < 1.6 && Math.abs(cab.vy) < 1.4 &&
        (!cab.spec.canFly || cab.grounded);
```

REPLACE:

```js
      job.atStop = cab === job.vehicle && (nearSurface || hoverInRadius);
      const hoverHold = cab.spec.canFly && !cab.grounded && hoverInRadius &&
        Math.hypot(cab.vel.x, cab.vel.z) < 1.6 && Math.abs(cab.vy) < 1.4;
      job.hoverHold = cab === job.vehicle && !!hoverHold;
      const stopped = job.atStop &&
        Math.hypot(cab.vel.x, cab.vel.z) < 1.6 && Math.abs(cab.vy) < 1.4 &&
        ((!cab.spec.canFly || cab.grounded) || hoverHold);
```

Effect: ground cabs evaluate exactly the old expression (`hoverInRadius` is
false for non-flyers; `hoverHold` is false when grounded). Flyers additionally
pass when slow, vertically steady, and inside the VTOL cylinder. Everything
downstream (`updateTaxiPassenger`, `stopTime`, `ready`, `passengerApproaching`)
then works unchanged for hover, pickup and dropoff alike.

### Patch 2 — stop punishing hovering (anchor: idle-pickup block)

FIND:

```js
      if (job.phase === 'pickup' && !job.atStop) {
```

REPLACE:

```js
      if (job.phase === 'pickup' && !job.atStop && !job.hoverHold) {
```

Effect: holding position over the bay no longer accrues `idleTimer`; the
25 s walk-out only fires when the cab is truly absent. No other cancel path
changes (drive-off cancel, vehicle-destroyed cancel, and the
`cab !== job.vehicle` abandon path are untouched).

### Patch 3 — HOLD POSITION prompt (anchor: pickup-boarded banner)

FIND:

```js
          showBanner('PASSENGER ABOARD — DRIVE TO ' + next.name.toUpperCase(), '#facc15', 3.4);
```

REPLACE (insert before it, same `if (job.phase === 'pickup')` block):

```js
          if (job.hoverHold) showBanner('HOLD POSITION — PASSENGER BOARDING BY LIFT', '#38bdf8', 2.0);
```

Plus, in the per-frame section after `job.passengerApproaching = stopped && !ready;`
add a one-shot hold cue while waiting:

```js
      if (job.hoverHold && !ready && !job.holdCued) {
        job.holdCued = true;
        showBanner('HOLD POSITION OVER THE BAY', '#38bdf8', 2.0);
      }
      if (!job.hoverHold) job.holdCued = false;
```

And reset the flag wherever the pickup block resets state (next to
`job.atStop = false;` add `job.hoverHold = false; job.holdCued = false;`).

### Patch 4 — bay ring follows VTOL height (anchor: `updateTaxiBay`)

FIND:

```js
    taxiBay.position.set(x, city.getSurfaceHeight(x, z, 2.8, 0.55) + 0.2, z);
```

REPLACE:

```js
    const bayY = job?.vehicle?.spec.canFly && !job.vehicle.grounded
      ? job.vehicle.pos.y
      : city.getSurfaceHeight(x, z, 2.8, 0.55) + 0.2;
    taxiBay.position.set(x, bayY, z);
```

Effect: cosmetic only; the ring rises to a hovering cab so the HOLD prompt
reads spatially. Ground behavior unchanged.

## Notes on [characters.js](games/gravegain3dD/characters.js)

No edit required there. `updateTaxiPassenger(dt, t, job, stopped)` already
walks the civ to `passengerDoor(job.vehicle, pos)` (XZ offset 2.1 m, lines
~1286–1306) and returns `stopped && reached` once `stopped` is true; with
Patch 1 the hover case flows through the identical door-walk path, and the
civ's own `pos.y = surface + 0.12` (line ~1308) keeps the pedestrian grounded
while the cab hovers. Dropoff uses the same `stopped`/`stopTime` gate, so
hover dropoffs work with no extra change.

## Regression notes

- Ground pickup: unchanged — non-flyers have `hoverInRadius === false` and
  `hoverHold === false`, so `atStop`/`stopped`/idle logic is byte-identical
  in behavior to before.
- Drive-off cancel: untouched — leaving the radius clears both `nearSurface`
  and `hoverInRadius`, `stopTime` resets, `idleTimer` accrues as before.
- Vehicle destroyed / abandoned: untouched — the `cab !== job.vehicle`
  null-out and the damage/exit cancel paths are not gated on altitude.
- High flyover: passing over the bay above `HOVER_TAXI_CEIL` (14 m) or fast
  (ground-speed ≥ 1.6 or |vy| ≥ 1.4) does not set `hoverHold`, so no free
  boarding from cruise altitude.
- Dropoff symmetry: hover dropoff completes through the same `ready &&
  stopTime >= 0.85` gate; fare, tip, and rating math are not touched.
