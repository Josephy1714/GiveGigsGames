# Game-ready asset selection and delivery standard

This standard applies whenever a connected coding agent uses GiveGigs Asset Hub to create or upgrade a game. The goal is a coherent, polished, mobile-capable game build—not a pile of unrelated asset files.

## 1. Understand the game before selecting assets

Inspect the existing repository, engine, art direction, target devices, camera, scale, scene composition, current asset budget and existing licences. Reuse known project decisions. Do not ask the developer to repeat information already present in the conversation or project.

Default to autonomous curation only when the developer explicitly authorises it. Otherwise present a concise previewable shortlist and wait for approval.

## 2. Environment and architecture quality

For campus, school, university, hospital, mall, city or other built environments, search specifically for complete architectural assets and modular building kits—not only HDRIs, textures, tiny-town sprites or unrelated props.

Prioritise:
- recognisable building silhouettes, believable proportions, entrances, windows, roofs, stairs, corridors and rooflines;
- modular building sets with matching trim, doors, windows, walls, floors, stairs, railings and roof pieces;
- coherent campus/city scene kits with multiple buildings, paths, courtyards, landscaping, street furniture and lighting;
- consistent scale, pivot/origin conventions, texel density, material response and art direction;
- useful interior/exterior variants where the game needs them.

A panoramic HDRI or a photograph is not a substitute for a walkable 3D environment. A single isolated building is not a campus kit. If no complete licensed campus kit exists, combine compatible modular architecture and environment pieces, then assemble a coherent scene; clearly distinguish authored composition from a ready-made pack.

Use the imported University of Nairobi campus GLB in this repository as a quality and composition reference when it is present in the active project. Do not copy it into unrelated games automatically or modify its source asset.

## 3. Character quality

Prefer complete game-ready characters with:
- clean topology and sensible deformation loops;
- a usable humanoid skeleton, consistent bone naming and skin weights;
- facial features and readable silhouettes at gameplay camera distance;
- PBR materials and controlled texture resolution;
- idle, walk, run, turn, jump, hit/react and other task-relevant animation clips;
- root-motion/in-place behaviour documented and tested;
- retargeting compatibility and a clear scale/orientation convention.

Do not mistake a static character thumbnail or pack-level animation count for proof that an individual model contains playable clips. Inspect the actual GLB/FBX, enumerate animation tracks, test playback, and report missing clips. Preserve facial rig, skeleton hierarchy, skin weights and animation tracks during optimisation.

When the visual brief calls for realistic or high-detail characters, do not silently substitute simple low-poly characters. Offer style-matched options and label the trade-off honestly.

## 4. Agent selection and scene composition

Search by role, not just broad keywords. Build a coherent asset set: architecture + modular pieces + terrain/landscaping + props + characters + rigs/animations + materials + lighting + VFX + audio as required.

Prefer assets from the same creator/pack or compatible art direction. Check scale and materials in the actual target engine. Use one strong hero asset where it matters, then lighter supporting assets. Avoid duplicate props, mismatched art styles, inconsistent proportions and unnecessary pack imports.

Before integration, inspect full manifests, exact licence, provenance, dependencies, formats, file sizes and compatibility. Hosted files must meet the admission policy. External-only resources must remain external unless redistribution is explicitly permitted.

## 5. Optimisation and mobile budgets

Optimise copies; preserve source files and record source and processed hashes, tools, settings and changes.

- Prefer GLB/glTF for runtime 3D where supported.
- Use mesh compression (e.g. Meshopt or Draco) only when the target engine supports it and the result is validated.
- Resize textures by visual importance; default to 1K, use 2K selectively, and avoid oversized 4K textures on mobile.
- Use KTX2/Basis texture compression when the engine pipeline supports it.
- Remove unused materials, duplicate geometry, hidden objects and unreferenced textures; preserve required dependencies.
- Create LODs for large scenes and distant architecture; use instancing for repeated trees, lamps, windows and props.
- Use baked lighting/lightmaps where appropriate; avoid excessive real-time shadows, transparent overdraw and draw calls.
- Compress audio to suitable runtime formats and stream long music/ambience rather than loading everything into memory.
- Lazy-load distant/optional scene content and use texture/asset atlases where appropriate.

The current hosted library defaults (2 MB per file, 8 MB per asset) are admission defaults, not permission to damage assets. Do not break a rig, animation, dependency graph or visual quality to hit a budget. If a quality asset cannot safely fit, keep it external or request approval for a documented exception.

## 6. Preview and validation are mandatory

Every catalogue item must have a useful visual preview. Use a static image for still assets, interactive orbit/zoom for 3D models, playable controls for animation-capable models, a real video player for video, an audio player for audio, and an animated preview for GIF/WebP/video effects where available. A text-only fallback is not an acceptable preview when a visual derivative exists.

For every selected 3D model, validate:
- model loads in the target engine and browser preview;
- geometry, materials, textures, scale, orientation and pivots are correct;
- animation names and playback work where animation tracks exist;
- dependencies resolve and no console/network errors occur;
- mobile memory and frame-time impact are acceptable.

Capture screenshots or short recordings of the actual target scene. A successful build or deployment status alone is not visual verification.

## 7. Play Store-quality delivery gate

Before calling a game build complete, verify:
- a coherent visual identity and polished opening/menu/loading flow;
- responsive mobile controls, safe areas, readable UI and correct aspect ratios;
- stable frame pacing on a representative mobile device or documented emulator profile;
- memory, texture and package-size budgets;
- no missing assets, broken links, console errors, stuck loading states or placeholder content;
- audio levels, pause/resume, focus loss and lifecycle behaviour;
- gameplay loop, progression, failure/retry and save behaviour;
- Android build/signing configuration, permissions, app icon, splash screen and store-ready screenshots where requested.

Run the project's tests, production build and available device/browser checks. Report exactly what was tested, on which target, and what remains unverified. Never claim Play Store readiness solely from a successful web deployment.

## 8. Required completion report

Report the selected asset IDs, role of each asset, exact source/licence, files and dependencies integrated, before/after sizes, optimisation steps, animation validation, screenshots/test results, performance observations and remaining risks. Show the code diff and do not commit or push unless separately authorised.
