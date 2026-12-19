# Asset Hub — mandatory real-asset game integration workflow

This file is an execution contract, not a suggestion. Read it before building or modifying any game with Asset Hub. Also read `GAME_READY_ASSET_STANDARD.md` and `AGENT_CONVERSATION.md`.

## Mission and hard acceptance gate

Deliver a working game that visibly uses actual approved Asset Hub assets. Do not stop at a shortlist, manifest, blueprint, asset preview, download, successful compile or proxy scene.

**No visible primitive substitutes:** when a suitable Asset Hub character, building, environment or prop is available and authorised, import and render that real asset. Boxes, capsules, cylinders, spheres, procedural mannequins, billboards and skeleton-only proxies are not acceptable visual substitutes. Primitives may be used for invisible collision shapes, debug helpers or explicitly requested temporary greyboxing only. Remove temporary greyboxing before delivery.

**Actual character mesh required:** the imported skinned character mesh must be visible in the running game. A proxy driven by the imported skeleton does not count. Fix the importer/material/skeleton binding or report the character as blocked.

## 1. Inspect before implementation

Inspect engine/version, renderer, scene graph, existing assets, camera, input, physics, navigation, target devices, build/test commands and current functionality. Preserve working scenes, camera choreography, controls, UI and gameplay. Make an internal asset bill of materials by scene role.

## 2. Asset Hub discovery and rights

Use `search_assets`, `get_asset`, `get_asset_manifest`, `get_asset_download` and `get_attribution`. Evaluate exact asset ID, role, style, source, licence, dependencies, format, dimensions, file size, rig, clips and platform compatibility. Follow the developer's review/approval mode or explicit autonomous-selection authority. Never infer rights from a preview or "free" label. Do not copy the whole library.

## 3. Fetch and integrate actual files

Fetch the approved/authorised asset and every required buffer, texture and dependency into the active game workspace using the supported fetch mechanism. Validate paths, file type, size and hashes. Preserve immutable originals; create optimised derivatives separately. Import through the actual engine, configure materials, colour spaces, normals, pivots, axes, scale, skeleton and clips, then instantiate the model in the gameplay scene. A catalogue preview or standalone viewer is not integration. Preserve licence and attribution records.

## 4. Rigging and animation

Inspect actual mesh, skeleton hierarchy, bind pose, weights, bone mapping, facial rig, morph targets, clips, tracks and root motion. Preserve valid rigs. Retarget only with verified bone mappings and correct rest pose/root scale. Use a real licensed auto-rig tool for unrigged humanoids; if unavailable, report blocked. Configure input-driven state machines/blend trees for available clips. Test idle/walk/run/turn/jump/land/interactions in the running game and fix foot sliding, drift, T-pose, twisting, floating and snapping. Never replace a failed imported mesh with a proxy.

## 5. Collision and physics are mandatory

Visible geometry does not automatically collide. Every solid building, wall, floor, stair, ramp, terrain section and gameplay-relevant prop must have suitable collision. Use efficient invisible collision proxies (convex hulls, compound shapes, capsules, boxes, static triangle meshes where supported). Set collision layers/masks deliberately. Character collider dimensions must match the imported character and align with feet/root.

Use engine-native character controllers and swept movement/shape casts to prevent tunnelling. Ensure doors/openings remain traversable, solid walls block movement, floors support the player, and props behave according to their role. Test walls, corners, stairs, ramps, doors, terrain seams, props, high-speed movement and jumping. Use debug collision visualisation, raycasts, shape casts and overlap tests; remove debug visuals from release. Do not deliver while the player passes through solid buildings/objects, falls through floors, floats, or gets blocked by invisible oversized colliders. See `GAME_READY_ASSET_STANDARD.md` for detailed QA.

## 6. Optimise without damaging quality

Preserve originals and create separate optimised copies. Measure original and output bytes. Remove unused data safely; simplify geometry with silhouette/deformation constraints; create tested LODs; instance repeated props; compress meshes only with supported validated codecs; resize textures according to screen-space importance; use KTX2/Basis when supported; preserve normal/data map channels, colour space, alpha, skinning, facial features and animation tracks. Default to 1K mobile textures, use 2K for hero/close-up assets when justified, and 4K only when demonstrably needed. Do not degrade hero characters or architecture just to hit an arbitrary file-size cap. Measure initial download, package size, memory, GPU texture memory, draw calls, triangles and frame time. Record before/after size and quality results per asset.

## 7. Build, run, test, capture evidence

Run actual project install/lint/tests/build, launch in the target runtime, and test:
- imported models/materials/textures render in the real gameplay scene;
- imported character meshes and real clips visibly work;
- collision blocks walls/buildings/props while allowing doors, paths and stairs;
- no falling through floors, tunnelling, object intersections or floating;
- controls, camera, mobile layout and loading work;
- no missing dependencies or runtime/console/network errors;
- performance metrics meet or honestly disclose target budgets.

Capture actual gameplay screenshots and, where supported, a short recording. Include collision QA evidence when possible. Fix and retest. No evidence means do not claim completion.

## 8. Honest delivery report

List asset IDs, exact source/licence, fetched files, actual scene usage, rigging/animation status, collision tests, original/optimised sizes, performance measurements, build/test results, screenshots and blockers. Distinguish discovered, approved, fetched, integrated, rigged, animated, built and runtime-verified. Never fake any status.
