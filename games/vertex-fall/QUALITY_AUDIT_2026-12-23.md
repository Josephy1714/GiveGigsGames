# VERTEX: FALL — Independent Commercial Quality Audit

**Audit date:** 2026-12-23  
**Audited ref:** `production/vertex-fall-rebuild`  
**Scope:** Source-level product audit; no browser/device playtest was completed in this audit.  
**Verdict:** Early technical prototype. Not release-ready. Do not promote to the public catalogue.

## Executive score

**2/10 against polished commercial mobile arcade games.**

This score reflects the player-facing product, not the amount of code or the presence of progression systems. It is intentionally conservative because actual gameplay, touch reliability, performance and visual rendering have not been verified on a device.

## Benchmark set

1. **Descent (VisionByte)** — the creator's direct genre/reference benchmark. Nine screenshots were supplied in the earlier design discussion: seven Descent screenshots and two Google Play reference screenshots. They cover gameplay, onboarding/tutorial, player call-sign setup, results/rewards/replay and shop/upgrade flows. These are functional reference points only; VERTEX must develop a distinct identity and exceed the reference rather than copy it.
   - https://ibb.co/R8t30rR
   - https://ibb.co/ZpWtmssK
   - https://ibb.co/HTWFJrBh
   - https://ibb.co/9Mh2g0F
   - https://ibb.co/qF24bKms
   - https://ibb.co/HLqJPbVQ
   - https://ibb.co/0jHQZpHG
   - https://ibb.co/9mcrP6yX
   - https://ibb.co/5xJXGDZd
2. **Alto's Odyssey** — polished mobile arcade benchmark for readable one-touch controls, escalating mastery, varied environments, dynamic lighting/weather and authored audio. Google Play describes 180 goals, distinct biomes, unlockable characters, Zen Mode and original music/handcrafted audio. https://play.google.com/store/apps/details?id=com.noodlecake.altosodyssey
3. **Subway Surfers** — large-scale commercial runner benchmark for fast responsive touch controls, vivid HD art, power-ups, characters, ongoing content and mobile optimisation. Google Play lists 1B+ downloads and an Editors' Choice designation. https://play.google.com/store/apps/details?id=com.kiloo.subwaysurf
4. **Geometry Dash** — benchmark for precise one-touch play, level variety, music integration, practice, customisation and meaningful achievements/rewards. https://play.google.com/store/apps/details?id=com.robtopx.geometryjump
5. **Monument Valley 2** — benchmark for authored visual composition, purposeful interactions and integrated soundscapes. https://play.google.com/store/apps/details?id=com.ustwo.monumentvalley2

These products are not all direct genre competitors. They are quality references for the dimensions they execute exceptionally well.

## Evidence-based findings

### What exists in source
- A WebGL 1 renderer with custom shaders and procedural cube, sphere, torus, cylinder and octahedron meshes.
- A 3D shaft, a central energy core, three procedural hazard types (sweeper, gate and shutter), shard pickups and four abilities.
- Three modes: Endless Descent, Daily Breach and Overdrive.
- A menu, countdown, gameplay HUD, pause screen, results screen, collection drawer and achievements dialog.
- Touch steering via pointer drag on the canvas; keyboard steering and keyboard ability shortcuts; clickable ability buttons.
- LocalStorage-based progression, mode records, XP, shards, cosmetics and achievements.
- A sound toggle that gates synthesized oscillator tones; no authored soundtrack or layered soundscape is present in the inspected source.
- A static validation script that checks syntax, IDs, selected progression contracts, manifest and offline-shell declarations.

### Confirmed limitations from source
- The home screen is a desktop-style three-column information shell that is rearranged for mobile, rather than a purpose-designed full-screen mobile game flow.
- The game has no cold-boot cinematic, authored loading/asset progress flow, first-run tutorial, call-sign setup or full settings experience.
- The renderer uses simple procedural geometry and one basic shader; no authored sector environment, detailed asset pipeline, production lighting stack, post-processing or character/core animation system is evident.
- The hazard set in the runtime is narrower than the design specification: the current generator uses sweepers, gates and shutters; arc fields and authored collapse sequences are not implemented.
- Audio consists of synthesized tones. There is no composed soundtrack, ambience, layered hazard cues or production mix.
- Progression is local-only. There is no verified account, cloud save, cross-device sync, server-validated economy or global leaderboard.
- The daily-login path adds 15 shards on a new UTC date without a visible claim/reward explanation in the inspected UI. This needs explicit product rules and clear presentation; it must not be mistaken for a verified server reward.
- The current static checks do not test real touch interactions, collision fairness, difficulty balance, performance, audio, accessibility or save recovery.

### Important accuracy note about controls
The source does register click handlers for the main mode buttons, pause/resume/restart/exit, collection, achievements, sound, fullscreen and ability controls. Canvas pointer-drag steering is also implemented. Therefore, a source inspection does **not** prove that every button is dead. However, none of those paths was exercised in a real browser/device during this audit, and the creator has reported that the controls do not work correctly in the delivered experience. Functional status remains **unverified**, not passed.

## Scorecard

| Dimension | Score | Evidence / reason |
|---|---:|---|
| Product presentation and first launch | 1/10 | No cinematic boot, authored loading sequence or onboarding |
| Mobile-native-feeling UI and hierarchy | 2/10 | Stronger typography than a raw prototype, but desktop rail layout adapted to phone |
| Visual identity and environment | 2/10 | Coherent palette, but procedural primitive geometry and limited world detail |
| Core gameplay depth and feel | 2/10 | Basic steering/hazards/abilities exist; fairness, feel and balance untested |
| Touch controls and interaction reliability | 1/10 | Event handlers exist, but actual touch reliability is unverified and creator reports failures |
| Animation, VFX and feedback | 2/10 | Some rotations, pulses, tones and simple feedback; not commercial-level authored polish |
| Audio | 1/10 | Oscillator tones only; no authored music/ambience/layered mix |
| Progression and replay systems | 4/10 | Records, XP, shards, cosmetics and achievements exist locally |
| Technical foundation | 3/10 | Custom WebGL runtime and static checks exist; no verified device/performance/regression evidence |
| Content completeness | 2/10 | Three modes and three hazard families; major designed content and flows are missing |

**Overall: 2/10.** The arithmetic average is not used as the overall rating: player-facing first impression, core loop, input reliability and audiovisual quality carry more weight than local progression features.

## Priority gap list

### P0 — Must be solved before another public build
1. Reproduce and diagnose the reported non-working controls on real mobile browsers; test every visible control and all touch gestures.
2. Prove the complete loop: launch → mode selection → countdown → play → pause/resume → crash/results → rewards → replay/hangar.
3. Verify collision geometry against rendered hazards and prove every generated pattern has a reachable safe route.
4. Replace the adapted desktop shell with a phone-first game-native interface and deliberate safe-area/thumb-zone composition.
5. Produce a distinctive visual vertical slice: designed reactor core, coherent shaft architecture, readable hazard silhouettes, lighting, materials, VFX and sector transition.
6. Replace oscillator-only tones with authored/licensed music, ambience and gameplay/UI sound layers; implement a real audio mix and persistent settings.

### P1 — Complete the product experience
7. Add a first-run tutorial with visual demonstrations and progressive ability introduction.
8. Complete settings, control calibration, accessibility and graphics options.
9. Expand hazards and sector content to match the intended design; author difficulty progression and daily challenge rules.
10. Improve run results, reward reveal/claim, mission presentation, collection previews and progression feedback.
11. Test save migrations, storage failure, daily reset boundaries and reward idempotency.

### P2 — Release quality and operations
12. Run the device matrix at 360×800, 393×873 and 412×915 Android portrait plus representative low-end and modern devices.
13. Record frame pacing, memory, thermal behaviour, load time, offline boot and graphics-context recovery.
14. Complete accessibility, text scaling, contrast, reduced-motion and touch-target checks.
15. Capture a complete evidence pack and publish only after every release gate is signed off.

## Audit limitations

- The GitHub source files and design documents were inspected.
- Official Google Play listings were used for benchmark feature claims.
- The supplied ImgBB reference links were recovered from the prior design conversation, but the image host did not allow direct retrieval during this audit. The comparison uses the previously recorded descriptions of those screenshots; a fresh pixel-by-pixel visual comparison remains outstanding.
- No real browser session, Android device, frame-time profiler or accessibility audit was run. Those items are explicitly unverified.

## Release decision

**REJECT for commercial release.** Continue work only on the isolated production branch. Do not describe this build as AAA, production-ready or commercially competitive. The next milestone should be a tested, visually authored vertical slice—not more progression features.
