# VERTEX: FALL — Game Design & Production Specification

**Creator:** Joseph Ombati  
**Product:** VERTEX: FALL  
**Platform:** GiveGigsGames (standalone browser game; installable/PWA-ready)  
**Targets:** Mobile, tablet, laptop and desktop  
**Status:** Pre-production / implementation branch  
**Current production implementation branch:** `production/vertex-fall-vertical-slice`

## Product promise

A premium-feeling vertical 3D survival arcade game. The player pilots a volatile energy core through the interior of a colossal megastructure, descending through increasingly dangerous sectors. Its defining mechanic is free movement in a 3D shaft: the player must read depth, position, rotation and timing rather than switch between fixed runner lanes.

This is intentionally distinct from the catalogue's existing **Neon Void Runner** (2D, three-lane endless runner) and **Orbital Drift** (satellite-orbit survival). VERTEX: FALL is a vertical descent game with a close-follow camera, a bounded 3D movement volume, layered hazards and ability timing.

## Core run loop

1. Select a mode and launch from the game hub.
2. Descend automatically through the reactor shaft.
3. Steer freely on the horizontal X/Z plane to find safe routes.
4. Read hazard telegraphs and pass through their openings.
5. Collect energy shards and chain safe near-misses for combo score.
6. Use abilities strategically; avoid spending them on easy sections.
7. Survive sector transitions as speed and hazard patterns escalate.
8. On a crash, review the run, collect earned progression and retry.

## Player controls

### Touch
- Drag anywhere in the play field to steer the core in two dimensions.
- A short, deliberate tap can trigger the context action when supported.
- Dedicated ability controls sit in the lower safe area, away from the steering region.
- Haptics are optional and respect device/browser support.

### Keyboard and mouse
- WASD / arrow keys: steer on the X/Z plane.
- Q: Phase Shield.
- E: Magnet Core.
- R: Time Break.
- F: Overdrive.
- Escape / P: pause.
- Mouse drag: steer; click UI controls normally.

Controls must be remapped or disabled when a text field is focused. The simulation uses delta-time/fixed-step logic so movement and score do not depend on display refresh rate.

## Core mechanics

- Continuous descent with acceleration and a clear speed ceiling.
- Responsive steering with tuned acceleration, drag and a small momentum window.
- Shaft boundaries are visible and collidable; the player cannot escape the playable volume.
- Hazards are authored as readable patterns, not unfair random placements.
- Every generated hazard pattern must preserve at least one physically reachable safe route.
- Difficulty increases through speed, pattern complexity and hazard cadence, not merely inflated damage.
- Near-miss detection rewards skilled close passes without encouraging unavoidable collisions.
- Shards feed the run score and persistent cosmetic economy.
- Combo chains decay after missed collection windows or collisions.

## Hazard language

- **Rotary cutters:** rotating arms sweep across the shaft; openings move over time.
- **Pulse gates:** timed energy walls with clearly telegraphed safe apertures.
- **Crush shutters:** paired moving plates close and reopen with a readable cycle.
- **Arc fields:** electrical zones with alternating safe sectors.
- **Collapse sequences:** short, authored multi-hazard sequences that test steering and ability timing.

Visual warning, audio cue and collision timing must agree. Hazard colours are semantic and not the only source of information.

## Abilities

| Ability | Function | Balance |
| --- | --- | --- |
| Phase Shield | Briefly ignores one hazard contact window | Long cooldown; clear active timer |
| Magnet Core | Pulls nearby shards toward the player | Does not affect hazards |
| Time Break | Slows hazard motion and descent briefly | Short duration; meaningful cooldown |
| Overdrive | Temporary score multiplier and speed burst | Risk/reward; steering remains controllable |
| Second Chance | One emergency recovery per run | Earned/limited; never a paid leaderboard advantage |

Abilities must have explicit state, cooldown, visual/audio feedback, and accessible control states. The core game remains playable without activating any ability.

## Modes

### Endless Descent
The main mode. Procedural-but-constrained hazard sequences, sector progression and personal-best chasing.

### Daily Breach
A deterministic daily seed. Every player receives the same hazard sequence and scoring conditions for the date. A local daily record can be stored immediately. A global leaderboard must not be displayed or implied until a real server-backed scoring service is integrated.

### Overdrive
A high-intensity variant with faster hazard cycles, denser shard routes and a separate record table. Its score is kept separate from standard Endless Descent.

## Retention and progression

- Daily challenge seed changes at a defined UTC day boundary.
- Daily missions use deterministic objectives and server-independent local progress for the preview build.
- Daily login reward and streak are stored locally in this build; the UI must identify local-only status until a server profile exists.
- XP and levels reward play and milestones.
- Shards unlock cosmetic cores, trails and impact effects.
- Achievements record meaningful skill milestones.
- Personal records are separated by mode.
- Weekly tournament / global leaderboard is a planned online feature, not simulated with fake users or fabricated scores.

No pay-to-win upgrades. Competitive modes use a consistent gameplay configuration; cosmetics never improve collision size, speed or score fairness.

## Visual direction

**Art direction:** industrial science-fiction, cinematic and restrained. The megastructure should feel engineered and immense, not like a generic neon template.

- Palette: graphite/near-black, cool steel, controlled cyan energy, rare ultraviolet, amber hazard warnings.
- Lighting: directional shaft lights, volumetric-feeling fog, emissive hazard strips, carefully placed reflections.
- Typography: condensed technical display face paired with a highly legible UI face.
- Layout: editorial hierarchy, strong negative space, precise alignment and minimal panel chrome.
- Motion: camera easing, core response, sector transitions and reward reveals must communicate gameplay state.
- Avoid excessive glassmorphism, random gradients, emoji UI, decorative charts, fake counters and excessive rounded cards.
- Every interface state (loading, menu, countdown, active run, pause, crash, results, settings, collection and daily challenge) belongs to one coherent design system.

The energy core is the visual protagonist. Its shell, internal energy, orbiting filaments, trails and impact states should be recognisable at a glance.

## Cross-device presentation

- **Phone:** portrait-first, full-screen, thumb-friendly steering and ability controls.
- **Tablet:** preserve the portrait game field when appropriate; use extra width for secondary information without shrinking play space.
- **Laptop/desktop:** landscape layout with a centered portrait/near-square gameplay shaft and contextual side panels. Keyboard and mouse support.
- Resizing and orientation changes must not reset the run; pause safely if the active play area becomes unusable.
- Keep simulation physics and scoring identical across aspect ratios. The viewport changes presentation, not collision geometry or difficulty.
- Respect safe areas, reduced-motion preference, device pixel ratio limits and graphics quality settings.

## Technical architecture

- Standalone package under `games/vertex-fall/`.
- No edits to unrelated games or platform pages.
- Renderer, simulation, input, progression, audio and UI should be separated into clear modules or well-defined sections.
- Deterministic seeded generation for Daily Breach.
- Fixed-step simulation with render interpolation.
- Explicit lifecycle handling for pause, visibility changes, context loss and resize.
- Graceful WebGL failure messaging and a documented minimum browser requirement.
- Local persistence is best-effort and must not prevent a run if storage is unavailable.
- PWA manifest and service worker only where they can be tested; never claim native Play Store publication from a browser deployment.
- Platform integration must use verified GiveGigsGames APIs only. No guessed adapter names.

## Persistence and online truth

The current fork's public testing environment explicitly describes local browser saves and no cloud saves. Therefore:
- Local progression, daily seed and personal records can be implemented now.
- Global accounts, cross-device cloud sync, anti-cheat validation, live global leaderboards and real tournaments require a verified backend/platform API.
- Do not render invented player counts, fake leaderboard entries or pretend online status.
- Keep an adapter boundary so a real service can be connected later without rewriting game simulation.

## Creator credits and rights

Primary creator credit: **Joseph Ombati — Creator & Game Director**.

The credits screen, README, game metadata and catalogue description must carry accurate creator attribution. Third-party libraries, fonts, audio and assets must be individually credited with their actual licences. Generated/original game art must not be falsely attributed to a third-party artist. Do not claim exclusive legal ownership of third-party materials.

## Acceptance gates

1. The game launches from its independent route and does not alter existing catalogue entries.
2. A complete run can start, pause, resume, crash, show results and restart.
3. Touch, keyboard and mouse controls work on supported device classes.
4. Hazard patterns are fair, readable and collision-consistent.
5. Abilities, shards, combo scoring and mode-specific records work.
6. Daily Breach uses the same deterministic seed for all players on the same date.
7. Local progression survives reload where storage is available and degrades safely when unavailable.
8. No fake online leaderboard, fake users or false cloud-save claims.
9. Responsive layouts work at phone portrait, tablet, laptop and desktop sizes.
10. Reduced motion, sound controls, safe areas and pause-on-hidden behaviour are handled.
11. No console errors, broken asset paths, stuck loading states or non-functional controls.
12. Build/catalogue checks pass; actual runtime testing and screenshots are recorded before release.
13. Main branch is updated only after the finished feature branch is reviewed and verified.

## Release scope discipline

The first release must contain a complete, satisfying core game and honest local progression. Online leaderboards, cross-device sync and live tournaments are release blockers only if a real approved backend is available; otherwise they remain explicitly planned integrations. Do not ship empty buttons or simulated network features.
