# VERTEX: FALL

**Created by Joseph Ombati — Creator & Game Director**

A vertical 3D survival arcade game set inside a colossal energy megastructure. Pilot an unstable reactor core through rotating cutters, pulse gates and crush shutters; collect shards, chain near-misses and survive deeper sectors.

## Production branch

The commercial rebuild is isolated on `production/vertex-fall-vertical-slice`. The existing `feature/vertex-fall` branch and repository `main` are not the production work target.

Read [DESIGN.md](DESIGN.md) for the original gameplay design and [PRODUCTION_BIBLE.md](PRODUCTION_BIBLE.md) for the production contract, experience map, technical direction and release gates.

## Modes and onboarding

- **Endless Descent:** the primary procedural mode, with rotating sector themes and its own personal record.
- **Sector 01 Training:** a finite, authored 220m course with progressive in-run guidance. It is also offered in the first-flight briefing.
- **Daily Breach:** a date-seeded challenge with a separate daily record and local objectives.
- **Overdrive:** a faster, higher-intensity procedural run with a separate record.
- First-time pilots receive a guided briefing; **HOW TO PLAY** reopens it from the hangar.

## Controls in the current runtime

- **Touch:** drag to steer.
- **Keyboard:** WASD / arrow keys to steer.
- **Q:** Phase Shield.
- **E:** Magnet Core.
- **R:** Time Break.
- **F:** Overdrive.
- **P / Escape:** pause.
- **Settings:** sound, haptic feedback and steering sensitivity; preferences persist locally.

## Progression currently implemented

- XP and pilot levels.
- Shard collection and cosmetic core purchases/equipment.
- Separate personal records for Endless Descent, Daily Breach and Overdrive.
- Daily Breach seeded by UTC date, with a daily record reset at UTC rollover.
- Daily reward eligibility restricted to Daily Breach.
- Seven lifetime achievements with one-time shard rewards.
- Local browser persistence with migration defaults.
- Cumulative run scoring: near-miss and shard-chain bonuses persist after combo expiry; Overdrive points accumulate only for distance covered while active.

This is still local-only progression. There is no verified account system, cloud save, cross-device synchronization, server-authoritative economy or global leaderboard. Do not imply otherwise.

## Audio and content status

The current runtime still uses simple synthesized tones. A composed soundtrack, authored ambience, layered sound effects and a production audio mix are not yet delivered. The current renderer also remains a custom WebGL 1 implementation with procedural geometry. These are known production gaps, not features to market as finished.

## Quality validation

Static integrity checks and a Playwright mobile-browser smoke test are available:

```bash
npm run check
```

`npm run check` checks JavaScript syntax, duplicate/missing UI IDs, runtime DOM references, mode routing, scoring, settings, onboarding and offline-shell assets. `node smoke.mjs` boots a 393×873 mobile Chromium session and exercises first-run onboarding, Sector 01, Endless, Daily, Overdrive, settings persistence, pause and resume. Passing the smoke test does not replace real-device playthroughs, audio, sustained performance, accessibility or save-recovery testing.

## Release status

**In production rebuild — not release-ready.** Keep this work isolated until the production acceptance matrix is complete. No changes have been merged to `main`, and no public catalogue release is authorized by this branch.
