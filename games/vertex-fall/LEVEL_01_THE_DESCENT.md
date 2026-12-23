# VERTEX: FALL — Sector 01: THE DESCENT

**Scope:** First authored single-player level.  
**Target length:** 220 metres.  
**Release status:** In development; browser/device playtest still required.

## Player promise

A first-time player enters a vast reactor shaft, learns free two-axis steering, reads three hazard silhouettes, collects energy shards and survives a final sequence before clearing the sector. The level should feel like a deliberate opening chapter, not a random endless-mode sample.

## Chapter beats

| Distance | Beat | Intended player lesson |
|---:|---|---|
| 0–27m | Arrival and first gap | Learn drag steering before the first gate |
| 27m | Pulse gate | Read the opening and hold a clean line |
| 52m | Crush shutters | Understand the fixed safe corridor |
| 78m | Rotary sweeper | Read movement and time a crossing |
| 104m | Gate reprise | Apply the learned route with less warning |
| 112–156m | Transfer chamber | Collect shards and manage energy while hazards escalate |
| 156–181m | Sweeper and gate | Combine steering, timing and route recovery |
| 202m | Final rotary sequence | Execute the last clean crossing |
| 220m | Sector threshold | Clear the level and receive results |

## Environment language

- Industrial reactor architecture in graphite steel.
- Controlled cyan energy as the level's primary identity.
- Four structural bulkhead thresholds at 56m, 112m, 168m and 216m.
- Hazard warnings use a pulsing ring before the obstacle plane.
- The energy core has three tilted orbit filaments to improve silhouette and motion readability.

## Controls

- Touch: drag in the arena to steer on the X/Z plane.
- Keyboard: WASD or arrow keys.
- Ability controls remain available, but the level must be completable without them.
- Pause and resume must preserve the current level state.

## Completion and records

- Sector 01 ends at 220m.
- A dedicated local personal record stores the best score and distance.
- The existing result screen reports a sector clear only after reaching the exit threshold.
- No global leaderboard, cloud save or online player count is implied.

## Verification gates

- [ ] JavaScript syntax check passes.
- [ ] Static integrity checks pass.
- [x] First sector loads its authored sequence, not endless random spawning.
- [x] Sector 01 retains upcoming hazards and shards during forward descent; passed content is culled behind the player.
- [x] Pulse gate opening widened to provide a clearer central safe corridor.
- [ ] Every hazard crossing is reachable and collision-consistent.
- [ ] Every hazard crossing is reachable and collision-consistent.
- [ ] Touch drag and keyboard steering are tested on actual browsers.
- [ ] Pause/resume, crash/revive, sector clear, reward persistence and replay are exercised.
- [ ] Android portrait layouts are tested at 360×800, 393×873 and 412×915.
- [ ] Frame pacing and graphics context recovery are measured.

**Important:** Static source checks are not a substitute for the gameplay and device checks above.
