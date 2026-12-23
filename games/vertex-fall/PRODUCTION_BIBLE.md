# VERTEX: FALL — Commercial Production Bible

**Creative owner:** Joseph Ombati  
**Production branch:** `production/vertex-fall-vertical-slice`  
**Reference study:** Descent (VisionByte) screenshots supplied by the creator  
**Target:** Premium, portrait-first mobile arcade game with desktop support  
**Release status:** Production rebuild in progress — not release-ready

## 1. Product direction

VERTEX: FALL is an original, high-intensity 3D descent game set inside an immense, engineered megastructure. The player pilots a volatile reactor core through a living industrial world. The defining experience is spatial reading, precision steering, escalating hazard choreography and tactile feedback.

The supplied Descent screenshots are a functional reference for game loops and screen categories only. They are not an art template. VERTEX: FALL must establish a distinct visual identity, world language, UI grammar, audio identity and progression structure.

The ambition is premium commercial mobile-game presentation. “AAA” is a quality target, not a claim about budget, team size, production values already achieved, or release status.

## 2. Non-negotiable quality gates

- No generic website dashboard presented as a game menu.
- No text or controls placed over important gameplay without deliberate composition and legibility.
- No placeholder, emoji or browser-default controls in shipped screens.
- No dead buttons, fake online indicators, fabricated leaderboards or unearned rewards.
- No progression system that displays a reward without a defined earn, claim, persistence and redemption path.
- No mode whose score, missions or rewards accidentally leak into another mode.
- No sound toggle that only changes a boolean while important audio continues playing.
- No unlicensed music, sound effects, fonts, models, textures or character art.
- No release claim without device-level gameplay, accessibility, performance and regression evidence.

## 3. Experience map

1. Cold boot / studio identity
2. Asset and save-data initialization with recoverable loading/error states
3. Cinematic reactor reveal and title screen
4. Hangar / player identity / level and account state
5. Mode selection and mode rules
6. First-run onboarding and interactive tutorial
7. Pre-run loadout and control calibration
8. Countdown / seamless gameplay entry
9. Core gameplay HUD and contextual ability feedback
10. Pause / resume / restart / abandon confirmation
11. Run summary with score breakdown, records and reward calculation
12. Reward reveal and explicit claim/auto-credit confirmation
13. Missions, achievements, level progression and streaks
14. Core, trail and effect collection with preview/equip/unlock flows
15. Settings: audio mix, haptics, graphics, controls, accessibility, language and data
16. Player profile, save status and account/cloud status
17. Credits, licences, privacy and support

Every screen must have a defined route into and out of it, a clear back action, loading/empty/error/success states where relevant, and phone-safe composition.

## 4. Gameplay and progression contract

### Modes
- Endless Descent: independent personal best, distance, score and lifetime stats.
- Daily Breach: date-seeded deterministic challenge, separate daily record, explicit timezone/day-boundary rules and one clearly defined daily reward claim.
- Overdrive: independent high-intensity rules, score table and reward policy.

### Run result transaction
A run produces one immutable result object. The same result is used to calculate score, XP, shards, mission progress, achievements, mode records, daily status and reward receipts. Reward application must be idempotent so a retry, reload or double event cannot grant the same reward twice.

### Persistent progression
- Versioned player profile and migration path.
- XP, level thresholds, currencies, owned cosmetics and equipped cosmetic.
- Lifetime statistics and per-mode records.
- Mission definitions, progress, completion, claim state and expiry.
- Achievement definitions, unlock state and reward state.
- Daily challenge seed, attempts, best result and reward claim.
- Save health / last successful sync / conflict handling.

Local-first persistence may support offline play. Cloud sync and cross-device identity must be real services with verified authentication, authorization, server-side validation and conflict handling before being described as available. No fake account or leaderboard data.

## 5. Technical direction

### Runtime
- Separate game simulation, rendering, input, UI state, audio, persistence, progression and platform integration.
- Use a maintained 3D engine layer with WebGL2 baseline; evaluate WebGPU only as an optional enhancement.
- Fixed-step simulation with render interpolation; deterministic seeded generation for daily mode.
- Explicit lifecycle management for pause, visibility, focus, orientation, resize and graphics-context loss.
- Quality tiers based on device capability; avoid forcing high DPR or expensive effects on low-end phones.
- Asset manifests, loading progress, integrity/error reporting and cache versioning.
- No external font or asset dependency required for first boot or offline mode.

### Rendering and content
- A coherent megastructure with distinct sectors, landmarks, material language, lighting, atmosphere and environmental storytelling.
- Distinct silhouettes and telegraphs for hazards; collision geometry must match visible geometry.
- Custom core model, animation, trails, impact response, particles and sector transitions.
- Readable at phone scale; effects never obscure safe routes or hazard timing.

### Audio
- Authored and licensed sound assets, not a collection of generic oscillator beeps.
- Separate master, music, ambience, effects and UI buses.
- Spatial/positional cues for hazards and pickups where useful.
- Layered reactor ambience, movement loop, hazard telegraphs, near-miss, ability, collision, reward and menu cues.
- Adaptive music intensity driven by gameplay state.
- User-controlled mix, mute, persistence and graceful autoplay/audio-context unlock.
- Haptics are optional, configurable and never the only feedback channel.

### Input and accessibility
- Touch-first portrait controls with thumb-safe placement and adjustable sensitivity.
- Keyboard, mouse and optional controller support.
- Rebindable actions, clear focus states, pause safety, reduced motion, contrast/readability options and haptics controls.
- Never let gameplay gestures hijack UI interactions or text input.

## 6. Visual and interaction direction

Create an original art direction pass before detailed screen implementation:
- Establish a memorable silhouette and material identity for the reactor core.
- Define a disciplined palette with semantic hazard, reward, neutral and critical states.
- Pair expressive display typography with highly legible interface typography.
- Use spatial composition, depth, lighting, camera movement and restrained motion to make the world feel immense.
- Design all screens as game-native compositions, not website cards placed around a canvas.
- Use purposeful transitions and micro-interactions with reduced-motion alternatives.
- Every button must have idle, focus, pressed, disabled, loading and feedback states as applicable.

## 7. Validation matrix

Test on real or representative devices at minimum:
- 360 × 800 Android portrait, 393 × 873 Android portrait, 412 × 915 Android portrait.
- Small-screen / low-memory Android device and a modern Android device.
- Tablet portrait/landscape, laptop and desktop.
- Touch, keyboard, mouse and controller if supported.
- Cold boot, offline boot, interrupted load, reload during save, background/resume, orientation change, audio permission denial, WebGL context loss and storage quota failure.

Record evidence for:
- Every screen and navigation path.
- A full run in each mode.
- Collision fairness and deterministic daily seed.
- Pause/resume/restart/abandon.
- Reward idempotency and progression persistence.
- Audio mix, mute, haptics and reduced motion.
- Performance frame pacing, memory, thermal behaviour and asset size.
- Accessibility, text scaling, contrast and touch target checks.
- No console errors, missing assets or unhandled promise rejections.

## 8. Production stages and exit criteria

### Stage A — Audit and foundation
Preserve the current build; map all systems, known bugs, content and dependencies. Establish a clean production branch, module boundaries, automated checks and a reproducible preview.

### Stage B — Art direction and vertical slice
Lock core silhouette, sector visual language, camera, lighting, materials, HUD and sound identity. Deliver one polished, playable sector with the final interaction language before scaling content.

### Stage C — Complete game loop
Finish modes, authored hazard families, tutorial, pause, results, abilities, balanced difficulty, run result contract and replay loop.

### Stage D — Connected progression
Finish versioned profile, XP/levels, currencies, missions, achievements, cosmetics, per-mode records, daily reward claims and offline/online save adapters. Integrate a real backend only after the target project and auth model are confirmed and verified.

### Stage E — Content and audio production
Produce original sector assets, effects, animation, music and sound effects. Verify licences, runtime cost, loading, compression and fallback behaviour.

### Stage F — Mobile polish and release candidate
Complete all screen states, performance tiers, accessibility, device matrix, offline/PWA behaviour and security review. Produce release evidence and signed-off known-issues list.

### Stage G — Release and operations
Only after all gates pass: production deployment, versioning, analytics with privacy review, crash reporting, backups, rollback plan and store packaging/submission as appropriate.

## 9. Current known gaps from the inspected implementation

- Current renderer is custom WebGL 1 with simple procedural meshes and a single basic shader.
- Current UI is a desktop-oriented three-column shell adapted by CSS, not a native-feeling full-screen mobile game flow.
- No cold-boot cinematic or asset loading manager. A first-flight tutorial briefing, replayable help, basic sound/haptics/sensitivity settings and a local achievements screen are implemented; full graphics, accessibility, remapping and account settings are not.
- Audio is synthesized with simple oscillator tones; no authored soundtrack, ambience or layered SFX mix.
- Progression is localStorage-only and has no cloud account, cross-device sync or server-validated leaderboard.
- Separate local records exist for Endless Descent, Daily Breach, Overdrive and Sector 01 Training; there is no global leaderboard.
- Daily objectives and rewards are local-only; a durable reward receipt ledger and server-authoritative idempotency are not implemented.
- Service worker cache version 3 precaches the production stylesheet, but cold-cache updates and offline recovery still require real-browser verification.
- A Playwright mobile-browser smoke path now covers onboarding, settings persistence and all four run entries. Full playthroughs, collision fairness, frame pacing, thermal behaviour and real-device coverage remain unverified.

## 10. Release truth

This document is a production contract, not evidence that these systems are already implemented. Keep the game on this production branch until its exit criteria are met. Do not merge to `main), expose it in the public catalogue or call it release-ready before verification.
