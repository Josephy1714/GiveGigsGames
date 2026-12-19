# Asset Hub — autonomous game integration workflow

This file is the operational contract for a coding agent asked to build or extend a game using GiveGigs Asset Hub. Do the work in the active game workspace; do not stop at a shortlist, manifest, JSON blueprint, or instructions.

## Mission

Turn an approved asset brief into a working game implementation. Discover assets, retrieve legally permitted files, inspect them, integrate them into the existing engine, configure rigs and animation state, build the scene/gameplay, run the project, and verify the result.

## 1. Inspect the target project first

- Identify the engine, version, renderer, scene structure, asset conventions, target platforms, current controls and build/test commands.
- Preserve the existing game. Do not replace working scenes, camera sequences, controls, UI, player characters or assets without a clear requirement.
- Detect whether this is Unity, Unreal, Godot, Three.js/Babylon.js or another engine. Use its native importer and runtime rather than inventing a parallel asset system.
- Create a short implementation checklist internally and execute it. Ask only when a missing decision would materially change the result.

## 2. Discover and select assets

Use `search_assets`, then inspect each candidate with `get_asset`, `get_asset_manifest`, `get_asset_download` and `get_attribution`. Match visual style, scale, polycount, texture size, skeleton, animation coverage, engine compatibility and platform budget.

- Use only developer-approved IDs, or assets covered by explicit permission for autonomous selection.
- Never infer permission from a preview, a free download label, or a provider name.
- Do not bypass a fetch refusal. Unknown, NC, ND, non-redistributable or unverified assets remain external until the publisher's exact terms permit the intended use.
- Preserve source URL, author, licence name/version, required credit and original asset ID in `public/assets/ASSET_CREDITS.md` (or the engine's equivalent).
- Do not commit credentials, tokens or private review links.

## 3. Fetch actual files

- Set `GIVEGIGS_AGENT_WORKSPACE` to the root of the active game checkout.
- Use `fetch_asset_to_workspace` for supported verified CC0 3D assets and `fetch_media_to_workspace` for supported verified CC0 media.
- For already-hosted Asset Hub files, use the exact file URLs/paths returned by the catalogue and download only when the licence record explicitly permits the intended copying. Keep a local manifest and verify file size/hash where supplied.
- For provider-direct assets, use the publisher's permitted download workflow. Do not scrape login-gated pages or circumvent provider restrictions.
- Resolve all glTF external buffers and textures. A GLB should be self-contained; a glTF package must retain its relative dependency directory structure.
- Reject path traversal, unexpected hosts, oversized files, invalid formats and failed checksums. Never overwrite an existing project asset without checking its use.

## 4. Inspect and prepare 3D assets

For every model:
- Validate the file parses; inspect dimensions, origin/pivot, forward axis, scale, mesh/material counts, UVs, texture references, normals and polygon count.
- Check for missing textures, broken materials, inverted normals, excessive draw calls and oversized textures.
- Apply consistent units and transforms. Preserve source files; place optimized derivatives in a separate generated/optimized folder.
- Generate LODs, mesh compression, texture resizing/compression and collision proxies appropriate to the target device. Keep quality settings configurable.
- Import into the actual engine and verify the model appears in a real scene. A thumbnail or static catalogue preview is not integration.

## 5. Rigging and animation — required decision tree

For each character, inspect whether it has a valid armature/skeleton, skin weights, hierarchy, bind pose, humanoid bone mapping and embedded animation clips.

1. **Already rigged:** preserve its skeleton and bind pose. Map it to the engine's humanoid/avatar system where supported. Do not re-rig unnecessarily.
2. **Different humanoid rig:** retarget using the engine's supported retargeter (Unity Humanoid Avatar/Animation Rigging, Unreal IK Rig + IK Retargeter, Godot SkeletonProfile/retarget workflow, or a tested Blender pipeline). Match hips/root, spine, neck/head, shoulders/arms, hands/fingers and upper/lower legs/feet. Correct rest pose and root-motion settings.
3. **Unrigged humanoid:** attempt automated rigging only with an installed, licensed and available tool (for example Blender Rigify after valid metarig placement, or a configured auto-rig service). Validate weights, joints, deformation and animation before acceptance. If no suitable auto-rigger is available, report the blocker; do not claim rigging is complete.
4. **Non-humanoid:** preserve its native skeleton and create a compatible animation controller; do not force a humanoid rig.

Build a usable animation set where source clips permit it: idle, walk, run, turn, jump/fall/land, interact and relevant game-specific actions. Configure blend trees/state machines, transitions, exit times, blend durations, locomotion speed, root motion/in-place behavior and avatar masks as appropriate. Fix foot sliding, root drift, T-pose, twisting, scale mismatch and bone roll issues. Retargeting is not complete until clips are played on the target character in-engine.

## 6. Build the game, not just an asset scene

- Integrate environments, buildings, props, materials, lighting, collision/navmesh, camera, player controller, UI and gameplay loops.
- Place assets with coherent scale, walkable paths, sensible entrances, collision and navigation.
- Ensure character animation responds to actual input and movement state.
- Implement mobile-friendly controls and performance budgets when the target includes phones.
- Keep imported source assets separate from project-authored prefabs/scenes and generated files.

## 7. Verify before delivery

Run the project's real install, lint, tests and production build commands. Launch the game in the target runtime/browser/device emulator. Verify:
- scene loads without missing files or console/runtime errors;
- the player and imported environment/buildings are visible;
- collision and navigation work;
- idle/walk/run/jump/interaction animations play and transition correctly;
- camera and controls work on target input;
- assets load from project-local paths, not temporary URLs;
- attribution is present;
- performance is reasonable for the target platform.

Capture screenshots (and a short recording if supported) of the running game. Fix issues and repeat. Do not report a step as complete without evidence.

## 8. Delivery report

Report only verified outcomes:
- assets actually fetched and integrated (IDs, names, source/licence);
- assets not fetched and the exact rights/technical reason;
- rigging/retargeting status per character and clips tested;
- scenes/gameplay added;
- build/test commands and pass/fail results;
- screenshots or playable preview URL;
- remaining blockers.

A blueprint, shortlist, downloaded model, successful compile, or static preview alone is not a playable-game verification.
