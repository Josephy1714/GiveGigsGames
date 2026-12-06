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
- When the catalogue is deployed, you may create a shortlist link by appending #review=asset-id,asset-id to its URL. The developer can adjust and approve it, then return the #approved=asset-id,asset-id link. Verify returned IDs and licences through MCP. This is browser-side and user-editable, not authenticated or backed by a persistent approval service. If the page is unavailable, collect approval in the conversation.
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
