# Game-ready asset selection, integration, physics and delivery standard

This is a mandatory quality gate for every game or interactive 3D project built with GiveGigs Asset Hub. A successful compile is not success. The delivered scene must visibly and verifiably use real, approved Asset Hub assets, behave correctly in the target engine, and meet the stated quality/performance target.

## 0. Non-negotiable acceptance rules

- **Use real assets, not shape-made substitutes.** If a suitable approved Asset Hub character, building, vehicle, prop, environment or animation exists, fetch and integrate that actual asset. Do not replace it with boxes, capsules, cylinders, spheres, stick figures, primitive mannequins, procedural silhouettes or hand-drawn stand-ins.
- Primitive geometry is allowed only for invisible collision volumes, debug visualisation, temporary greyboxing explicitly requested by the developer, or tiny incidental effects that are not substitutes for catalogue assets. Remove all visible greybox/proxy content before delivery.
- A character is not integrated merely because a capsule, skeleton-driven proxy, billboard or placeholder appears on screen. The actual imported character mesh, materials, skin weights and intended rig must render in the running game. If the source mesh fails, diagnose and fix it or report the character as blocked; never hide the failure behind a proxy.
- Asset Hub previews, catalogue thumbnails, manifests and download links are not integration. The actual licensed files and dependencies must be present in the game workspace and referenced by the running scene.
- Do not claim "all assets used" or "game ready" without an asset-ID-to-scene-object audit and runtime evidence.
- Preserve existing working scenes, camera choreography, UI, controls and gameplay unless the requested change requires modifying them.

## 1. Inspect the project and define a real asset bill of materials

Inspect the repository, engine/version, rendering pipeline, scene graph, camera, input, physics, navigation, platform, current asset references and build/test scripts. Inspect the task/conversation for established style and constraints.

Create an internal asset bill of materials grouped by actual scene role:
- player and NPC characters, rigs, facial assets and animation clips;
- campus/city/buildings/interiors/terrain/roads/landscaping;
- furniture, vehicles, interactable props and set dressing;
- materials, textures, decals, lighting, VFX, UI, audio and ambient content as required.

Search Asset Hub by specific role and inspect each candidate's full record, manifest, dependencies, source, licence, file formats, dimensions, skeleton and animation details. Use developer-approved IDs or explicit autonomous-selection authority. A broad search result is not a reason to download the whole library. Prefer the smallest coherent set that actually fulfils the scene.

Before coding, record asset IDs and intended scene roles. After coding, reconcile each selected ID against a real imported file and a live scene reference. Every omitted candidate must have a reason (licence, incompatibility, quality, duplication or scope).

## 2. Actual asset retrieval and integration

- Retrieve the actual source files through the approved Asset Hub fetch mechanism or another publisher-authorised route. Fetch every required buffer, texture, material dependency and animation file.
- Resolve glTF external buffers and textures; preserve relative paths. Validate file hashes and sizes when available.
- Keep immutable originals separate from generated/optimised derivatives. Never destructively overwrite source files.
- Import through the target engine's supported importer. Configure material maps, colour space, normals, tangents, alpha mode, shader, texture filtering, mipmaps, scale, forward axis, pivot and animation import settings.
- Instantiate the imported model in the actual gameplay scene, not only a test page or asset preview.
- Use actual mesh instances/prefabs for visible architecture, characters and props. Do not replace complex imported objects with primitive geometry because import or material setup is inconvenient.
- Preserve attribution and licence records in the project. Do not redistribute or mirror assets beyond their exact licence permissions.

## 3. Character rigging, skinning and animation

For every character, inspect the real imported mesh and:
- skeleton/armature hierarchy, bone count/names, root/hips, bind/rest pose, skin weights, inverse bind matrices, mesh-to-skeleton binding;
- mesh visibility, submeshes, material slots, facial mesh/rig, morph targets/blend shapes;
- animation clips, duration, tracks, target node names, root-motion translation/rotation and in-place movement;
- scale, orientation, origin, foot contact and expected height.

Rules:
1. Preserve a valid source rig, skin weights, bind pose and facial features. Do not replace the mesh or skeleton with a procedural character.
2. Retarget only after confirming source and target bone mappings. Correct rest pose, root/hips, limb axes, bone roll, scale and root motion. Use the engine's native retargeting tools or a reproducible Blender pipeline.
3. For unrigged humanoids, use a genuinely available licensed auto-rig tool. Validate weights and deformation on shoulders, elbows, wrists, hips, knees, ankles, neck and fingers. If unavailable or unsuccessful, report it; do not fake rigging.
4. Build input-driven animation state machines/blend trees for the clips that actually exist: idle, walk, run, turn, jump/fall/land, interaction and game-specific states. Do not invent clip names or claim clips that are absent.
5. Test every transition in the running game. Check foot sliding, foot penetration, root drift, T-pose, snapping, twisting, floating, scale changes and animation freeze.
6. Verify the rendered character is the imported skinned mesh. A skeleton-driven proxy is not acceptable as the final player character.

## 4. Collision, physics, navigation and clipping prevention

Visible meshes and physical collision are separate systems. Every solid environment object and gameplay-relevant prop must receive appropriate collision; visual geometry alone does not stop the player from passing through it.

### Collision authoring
- Create simple, efficient collision proxies that closely fit the actual imported asset: convex hulls, compound convex shapes, capsules, boxes or engine-native static triangle meshes as appropriate. Collision primitives are allowed because they are invisible physics shapes, not visual replacements.
- Buildings need collision on exterior walls, foundations, columns, stairs/ramps, railings where physically relevant, and solid boundaries. Doors/openings must remain passable only where intended.
- Floors, roads, platforms and terrain need continuous walkable collision with no gaps, floating seams or excessive slopes.
- Props need collision according to their gameplay role: solid, trigger, interactable, or intentionally non-colliding. Set collision layers/masks deliberately.
- Use static concave/triangle-mesh collision for static architecture only when supported and efficient; use convex/compound shapes for moving rigid bodies. Never attach a dynamic rigid body to an unsupported concave mesh.
- Set physics materials (friction, restitution) and mass/inertia sensibly. Avoid invisible oversized boxes that block legitimate paths.

### Character movement
- Use a controller/capsule or character-body collision shape sized to the actual imported character's proportions, aligned to feet and root. Keep the visible mesh and collider transforms synchronised.
- Use swept movement, shape casts, capsule casts or the engine's character controller so fast movement cannot tunnel through thin walls.
- Resolve collisions before applying final movement; handle slopes, steps, ledges, grounding, gravity, jumping and moving platforms correctly.
- Prevent the player from entering buildings, walls, furniture, props, terrain and other characters unless the game explicitly permits it.
- Avoid collider/mesh mismatch: no feet below ground, floating collider, invisible wall far from visible geometry, or character blocked by its own collider.
- Configure NPC/character avoidance or collision response to prevent characters occupying the same space where required.

### Runtime collision QA
- Test walking and running directly into every major wall/building boundary, around corners, against props, on stairs/ramps, at doors and along terrain seams.
- Test high-speed movement and jumping against thin geometry for tunnelling.
- Test both directions across every doorway and narrow passage.
- Verify floor grounding, no falling through terrain, no getting trapped, no passing through objects and no unintended invisible barriers.
- Use raycasts/shape casts/overlap tests and debug collision visualisation during development; turn off debug visuals in release builds.
- Check navmesh/pathfinding only over genuinely walkable surfaces and ensure agents cannot route through walls.
- Add automated smoke tests where possible for spawn location, ground contact, wall blocking, doorway traversal and object overlap.
- Do not deliver if the player visibly walks through solid buildings or props. Fix collision geometry, layers, controller logic or physics settings and repeat the tests.

## 5. Asset optimisation: smallest practical size without visible or functional damage

Optimise for the actual target device and scene, not for a headline file-size number. Preserve the original and compare before/after quality. Never destroy mesh detail, facial identity, skinning, animation or texture readability merely to hit an arbitrary size.

### Geometry
- Remove unreferenced/hidden meshes, duplicate vertices/materials, unused nodes and redundant data only after checking scene references.
- Use mesh simplification/decimation with measured error thresholds; preserve silhouette, facial landmarks, fingers, thin architectural details, UV seams, hard edges and deformation loops.
- Generate LODs by screen-space importance: high detail near camera, progressively lighter distant meshes. Test LOD transitions for popping and silhouette loss.
- Use instancing/batching for repeated trees, lamps, windows, benches and other identical props where engine semantics allow.
- Prefer Meshopt or Draco compression only if the runtime supports it and decode/render quality is verified.
- Avoid excessive draw calls and material fragmentation; atlas compatible materials where this does not damage texture quality or UVs.

### Textures and materials
- Inspect actual texture dimensions, channels, formats, alpha, colour space and usage before conversion.
- Resize by texel density and screen-space needs; use 1K as a sensible mobile default, 2K for hero characters/large close-up surfaces when justified, and 4K only when visibly necessary and device budget permits.
- Use KTX2/Basis or platform-native GPU texture compression when the engine supports it. Generate mipmaps and preserve normal-map/data-map correctness.
- Pack ORM maps only when the target shader convention supports it. Preserve alpha and correct sRGB/linear handling.
- Remove unused texture maps/materials, not maps required for appearance or animation.
- Verify roughness, metallic, normal, occlusion, base colour, transparency and emissive appearance after conversion.

### Animation, audio and packaging
- Preserve animation tracks, skeleton hierarchy, morph targets and root motion. Compress animation curves only within validated tolerances.
- Stream or compress long audio; avoid decoding large unused files at startup.
- Lazy-load distant/optional assets; use sensible preload groups for the first playable scene.
- Use modern compression (Brotli/Gzip at hosting layer where available) and cache immutable assets. Keep source maps/dev-only files out of production packages where appropriate.
- Measure total initial download, total package size, peak memory, GPU texture memory, draw calls, triangles and frame time.

### Required optimisation report
For each asset, record original size, optimised size, percentage reduction, operations/tool versions/settings, quality checks, and any trade-offs. Measure rather than estimate. If no safe reduction is possible, retain the original. Keep high-quality hero assets intact where visual inspection shows further reduction would be harmful.

## 6. Scene assembly and visual quality

- Place assets using real-world or project-consistent scale. Ensure feet sit on the ground, buildings rest on foundations, doors align with openings and props do not float or intersect.
- Compose believable routes and sightlines. Ensure the player can reach intended spaces and cannot cross solid boundaries.
- Use lighting, shadows, fog, post-processing and materials consistently; avoid overdraw and expensive real-time shadows on mobile.
- Do not use a giant plane or primitive boxes to impersonate a campus, street, building or character when actual catalogue assets are available.
- Check object intersections and floating/embedded geometry visually and with bounds/overlap tests.
- Keep the art direction coherent across environment, characters, props and UI.

## 7. Performance and device budgets

Profile on the actual target or a documented representative emulator. Measure startup time, first playable time, frame time/FPS, memory, texture memory, draw calls, triangle count and network transfer. Set budgets based on target device and scene complexity. Prefer scalable quality settings, adaptive LOD and staged loading over destructive asset degradation.

Do not claim mobile optimisation without a mobile profile or device test. Report any unavailable device test honestly.

## 8. Evidence-based verification gate

Run install, lint, unit/integration tests, production build and launch the actual game. Verify:
- actual imported Asset Hub models render in the target scene with correct materials and textures;
- actual character meshes, rigs and animation clips are used and visibly animate;
- all major architecture/props have appropriate collision and the player cannot pass through them;
- floor grounding, doors, stairs, slopes, jumping and fast movement work;
- no missing files, broken dependencies, console/runtime/network errors or stuck loaders;
- mobile controls, camera and UI work;
- performance and download/memory budgets are measured;
- source/licence attribution is complete.

Capture screenshots of the running game from useful angles, plus a short recording where supported. Capture a collision-debug screenshot during QA if possible. Fix issues and repeat. A compile, deployment, catalogue preview or proxy character does not pass this gate.

## 9. Completion report

Report:
- each Asset Hub asset ID, name, source, exact licence and actual scene role;
- which actual files/dependencies were fetched and integrated;
- character mesh/rig/clip inspection and animation states tested;
- collision strategy and wall/door/ground/prop tests performed;
- original and optimised sizes, reduction percentages and quality checks;
- build/test/runtime/device results and screenshots;
- any asset not used and the precise reason;
- unresolved defects and what remains unverified.

Never label a proxy, greybox, unrigged mesh, untested collision system or unverified build as complete.
