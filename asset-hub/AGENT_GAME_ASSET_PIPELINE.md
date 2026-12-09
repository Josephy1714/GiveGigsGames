# GiveGigs Agent Game-Asset Pipeline

This is the intended workflow for an AI coding agent using GiveGigs as an asset source. It is a production workflow, not a list of download links.

## Target developer request

Example: "Build a third-person action game. Use a realistic Mixamo-style player, a full set of responsive actions, zombie enemies, a dense city, highways, traffic and drivable vehicles."

The agent must source, import, validate and integrate the complete set. It must not stop after finding a model.

## 1. Discover and select

Read, in order:

1. \`asset-hub/ASSET_INDEX.md\`
2. \`asset-hub/catalog/production-assets.json\`
3. The exact source pack's licence and technical documentation.
4. The source file's manifest after import.

Search across:
- realistic humans, stylized/cartoon humans, fantasy characters, zombies, monsters and bosses;
- humanoid animation libraries;
- city buildings, modular urban blocks, suburbs, roads, highways, barriers and traffic props;
- cars, buses, trucks, motorcycles, emergency vehicles and racing vehicles;
- PBR materials, textures, sky/HDRI, vegetation, sound and effects.

Return candidates with preview, format, licence, source, rig status, animation status, file size and engine compatibility. Do not conflate a source page with an actual downloaded file.

## 2. Character and animation pipeline

### Required character metadata

- source and exact licence;
- model format and file hash;
- skeleton name and bone hierarchy;
- bind/rest pose, up axis, forward axis and unit scale;
- mesh/material/texture references;
- LODs and facial blendshapes if present;
- animation clips included (actual clip names, duration and frame rate);
- root-motion/in-place behavior.

### Rigging and retargeting

1. Prefer a character already rigged to a known humanoid skeleton.
2. If unrigged, use an authorized auto-rigging workflow such as the user's Mixamo export. Do not claim GiveGigs can call Mixamo's private rigging service automatically.
3. Inspect the source and target skeletons. Map hips/pelvis, spine, chest, neck, head, shoulders, upper/lower arms, hands, upper/lower legs and feet.
4. Normalize bind pose, bone roll, scale, forward axis and root bone. Do not assume different humanoid rigs are identical.
5. Retarget one reference idle and one locomotion clip first. Preview the result on the target mesh and inspect feet sliding, twisted joints, root drift and clipping.
6. Only then batch-retarget the rest of the approved clips.

### Game action set

Build an explicit animation map. Each entry must point to a real, imported and tested clip:

| State/action | Required behavior |
|---|---|
| idle | loop when stationary |
| walk | speed-matched locomotion |
| run | speed-matched locomotion |
| sprint | faster locomotion |
| start/stop | blend into/out of movement where clips exist |
| turn left/right | directional turn or procedural turn |
| jump start/loop/land | only if suitable clips exist |
| crouch/uncrouch | posture transitions |
| interact | context action (door, pickup, switch, vehicle) |
| attack/light/heavy | combat actions if game needs combat |
| hit reaction | directional reaction if clips exist |
| death | one-shot, disable control after completion |
| emotes/talk | optional NPC actions |

Missing clips must be marked missing, not silently mapped to a wrong animation. Quaternius Universal Animation Library offers 120+ retarget-ready humanoid clips including locomotion, combat, crawling, swimming and death. Rocketbox offers 417 compatible animation clips but its catalogue is weighted toward locomotion, gestures and everyday interactions; it is not a complete combat library. Mixamo can provide additional user-exported clips.

### Controller integration

For a Three.js game:
- load the character with \`GLTFLoader\`;
- create an \`AnimationMixer\` for the character root;
- create one \`AnimationAction\` per validated clip;
- use a finite-state machine (idle, walk, run, sprint, jump, crouch, interact, attack, hit, death);
- drive transitions from actual input and gameplay events;
- cross-fade compatible actions; set one-shot actions to \`LoopOnce\` and restore the previous locomotion state on completion;
- synchronize movement speed with animation speed and root-motion policy;
- add input bindings (WASD/controller/mobile) and gameplay callbacks for jump, interact, attack and vehicle enter/exit;
- test the character in the actual level, not only in an animation viewer.

For Unity/Unreal/Godot, use the engine's humanoid retargeting/import pipeline and generate an Animator/Animation Blueprint/AnimationTree respectively. Keep the same semantic action map.

## 3. Cities, roads and highways

Prefer modular environment packs with consistent dimensions and grid snapping. Import:
- building shells and facades;
- sidewalks, curbs, intersections, lane segments and junctions;
- highway straights, ramps, merges, barriers and overpasses;
- streetlights, signs, traffic lights, fences and construction details;
- collision meshes and LODs.

Create reusable prefabs/scenes and a road graph. Check road width, lane width, vertical clearance, slope, snap increments, pivots and collision. Use instancing/merged materials where appropriate. A kitbash set of buildings is not a complete playable city until streets connect and collisions/navigation work.

## 4. Vehicles

Classify each model before use:
- static decorative prop;
- traffic vehicle (AI-controlled);
- player-drivable vehicle.

A drivable vehicle needs verified wheel meshes/pivots, axle positions, wheelbase, collider layout, mass/center of mass, steering limits and a physics setup. Add enter/exit interactions, camera follow, acceleration, braking, reverse, steering, collision response and audio. If the pack only supplies a static car mesh, label it as a prop until the missing parts are built.

## 5. Licence and redistribution

- CC0: commercial use and redistribution are generally permitted; retain source provenance anyway.
- MIT: include the copyright and permission notice with redistributed copies.
- Quaternius: check whether the exact pack is CC0 or QAL. QAL permits commercial use in a game but prohibits redistributing the raw assets as a standalone asset pack.
- Mixamo: user exports are for use in the user's projects under Adobe terms; do not mirror Mixamo files as a GiveGigs standalone asset dump.
- Never infer a pack-wide licence from the publisher's homepage.

Every imported asset gets a manifest with source URL, exact licence/evidence URL, file list, hashes, import date, technical validation and any limitations.

## 6. Definition of done

An asset is "game-ready" only after:
- actual files are present and hashes recorded;
- licence and notices are preserved;
- model opens in the target engine;
- materials and textures resolve;
- skeleton/rig is valid;
- each assigned animation plays on the target character without obvious deformation;
- controls/gameplay events trigger the correct state;
- collisions/physics/navigation work where relevant;
- performance is checked in the target scene.

Use honest statuses: \`discovered\`, \`source-reviewed\`, \`downloaded\`, \`imported\`, \`validated\`, \`integrated\`. Never mark an external listing as hosted or a rigged-only model as fully animated.

## Browser-based FBX animation retargeting

The Three.js playground now includes an external FBX animation import path:

- `site/playground/retargeting.js` inspects skinned meshes, normalizes common humanoid bone prefixes/names, builds a target-to-source bone map, and reports unmatched and missing core bones.
- The Animation Studio accepts a rigged `.fbx` animation file, checks rig compatibility, then calls Three.js r160 `SkeletonUtils.retargetClip` and plays the resulting clip on the selected character's target skinned mesh.
- The source file is parsed locally in the browser; it is not uploaded to GiveGigs or stored in the repository.
- Retargeting is best-effort for compatible humanoid hierarchies. Different bind poses, axis conventions, proportions, root-motion expectations, and unusual bone naming can still require per-rig offsets or mapping overrides. A successful mapping report is not a substitute for visual validation of the resulting motion.
- Switching back to built-in clips or gameplay states stops the external retargeted action.

**Validation status:** the implementation is committed, but a real FBX-to-hosted-character playback test has not yet been run. Treat it as an implemented preview workflow pending that runtime test, not as production-certified universal retargeting.
