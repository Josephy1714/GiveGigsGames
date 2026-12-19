# Coding-agent integration contract

This contract governs how a connected AI coding agent discovers, proposes, selects and integrates GiveGigs Asset Hub resources.

**Read [AGENT_CONVERSATION.md](AGENT_CONVERSATION.md) first.** It defines the required pre-development conversation, selection modes, approval gate and agent response pattern.

## Before changing the game

1. Inspect the current conversation and project repository; reuse known engine, style, platform and constraints.
2. Identify only the asset categories relevant to the requested work.
3. If consequential details are missing, ask concise conversational questions. Do not send a generic questionnaire or ask for facts already available.
4. Establish selection mode: review-and-approve is the default; autonomous selection requires explicit developer authorisation.
5. Search with search_assets, then inspect serious candidates with get_asset, get_asset_manifest and get_attribution.
6. Compare style, role, engine/platform compatibility, file size, dependencies, technical properties, source and exact licence.
7. Present a concise shortlist with previews and stable asset IDs. A proposal is not approval.

## Approval and integration

- In review mode, integrate only asset IDs explicitly approved by the developer.
- In autonomous mode, integrate only within the scope the developer authorised; disclose the selected IDs and rationale.
- Create a persistent review session with the MCP tool create_asset_selection_session. Send its returned reviewUrl to the developer and retain the session ID. Poll get_asset_selection_session; integrate only approved_asset_ids after status is approved. Pending, rejected or expired sessions are not permission to proceed. If the API is not configured, collect approval in the conversation. Never fabricate a review link.
- Retrieve only files required by approved/authorised assets. Preserve dependencies, relative paths, source provenance and required attribution.
- Keep the project's existing directory conventions, import pipeline, naming and asset references.
- Do not copy the entire Asset Hub library into a game.
- Do not exceed the 2 MB per-file and 8 MB per-asset default budget without explicit approval.
- Do not modify unrelated gameplay, scenes, portal pages, build settings or other games.
- This is an agent workflow, not an asset-export product. Do not make asset export or pack download the central user action.

## After integration

1. Update only the necessary references and import settings.
2. Run the project's existing validation/build/test commands.
3. Report asset IDs used, files integrated, total size, licence, source and adaptations.
4. Show the diff and wait for approval before committing or pushing changes.


## Live GiveGigs Asset Hub access and direct working-fork fetch

When the GiveGigs Asset Hub MCP server is connected and configured with the live catalogue API, use `search_assets`, `get_asset`, `get_asset_manifest`, `get_attribution` and `get_asset_download` to inspect current assets. The live catalogue includes new discoveries without requiring the repository JSON snapshot to be manually refreshed.

For eligible Poly Haven CC0 3D models, use `fetch_asset_to_workspace` with the active project-relative destination. The MCP server writes the glTF and its declared textures/binary dependencies directly into the configured `GIVEGIGS_AGENT_WORKSPACE` (which must be the current working fork). Confirm that workspace root before fetching if the MCP process is shared across multiple projects. Never write outside it.

Preview and inspect the model after fetching. Preserve the source URL and licence metadata in project credits where appropriate. This direct fetch capability is not blanket permission to copy assets from every provider: respect each provider's item-level licence and redistribution rules. Never fetch or mirror external-only, uncertain, expired or removed assets.


## Game-ready quality standard

For any game-building task, also read and follow [GAME_READY_ASSET_STANDARD.md](GAME_READY_ASSET_STANDARD.md). It defines architecture/campus asset requirements, character and animation quality, mobile optimisation, preview validation, and the Play Store-quality completion gate. Do not treat a green deployment or successful build as proof of visual or device readiness.


## Mandatory real-asset, physics and optimisation gate

For every playable game build, the full requirements in `GAME_READY_ASSET_STANDARD.md` are mandatory. In particular:
- Actual approved Asset Hub character/environment/building/prop files must be fetched and used in the running gameplay scene. Visible primitive substitutes and skeleton-driven proxy characters are prohibited when suitable real assets exist. The actual imported character mesh must render.
- Primitive geometry is allowed only for invisible collision shapes, debug helpers or explicitly requested temporary greyboxing. Remove greyboxing before delivery.
- Every solid building, wall, floor, stair, ramp, terrain section and gameplay prop must have suitable collision. Test wall blocking, door traversal, stairs, slopes, ground seams, props, jumping and high-speed tunnelling. Fix all clipping and floor fall-through.
- Preserve originals and optimise derivatives. Measure before/after file sizes and verify visual, rig and animation quality. Never damage assets to meet the default 2 MB/file or 8 MB/asset admission limits; those are not quality mandates. Keep a justified larger asset or report the constraint.
- Run the actual game and capture runtime evidence. A build or deployment pass is not proof of asset integration, collision or visual quality.
