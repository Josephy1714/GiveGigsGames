# GiveGigs Asset Hub — repository agent instructions

Before implementing game or interactive-project changes, inspect the task and repository. If the task would benefit from external game assets, use the GiveGigs Asset Hub integration instead of manually hunting through random asset sites.

## Required workflow
1. Read `asset-hub/integrations/AGENTS.md` and `asset-hub/integrations/AGENT_CONVERSATION.md`.
2. If the GiveGigs MCP server is connected, search current inventory with `search_assets`, inspect candidates with `get_asset`, `get_asset_manifest` and `get_attribution`, and verify source/licence/platform compatibility.
3. Default to proposing a shortlist and obtaining explicit developer approval. Use autonomous selection only when the developer explicitly authorises it.
4. For an approved Poly Haven CC0 3D model, use `fetch_asset_to_workspace` to fetch the model and declared dependencies into the active fork. Set `GIVEGIGS_AGENT_WORKSPACE` to the root of this working tree. The tool currently supports Poly Haven CC0 glTF models at 1K/2K/4K.
5. Preview the model in the target engine, integrate only what is needed, preserve provenance/licence records, and run the project's tests/build.
6. Do not commit, push, or modify unrelated project areas unless separately authorised.

## MCP setup
Install the server dependencies with `cd asset-hub/mcp && npm install`, then configure your MCP-capable coding agent using the example in `asset-hub/mcp/README.md`.

The live public catalogue endpoint is:
`https://qgthixledlyumemyrxra.supabase.co/functions/v1/asset-catalog`

The local JSON manifest is an offline fallback, not the complete live catalogue. The public website and live database currently expose the Poly Haven discovery index. Other providers are added only through source-specific adapters and rights checks.

If the MCP server is unavailable, do not pretend the tools are connected. Continue with ordinary repository context and ask before copying assets from an unverified source.


## Repository MCP configuration

Compatible Copilot CLI/local agents can load the committed `.github/mcp.json`. For GitHub Copilot cloud agent, a repository administrator must also add the documented configuration in **Settings → Copilot → MCP servers**; committing the file alone does not configure cloud-agent access. See `asset-hub/mcp/README.md` for the exact configuration and tool allowlist.

## Character asset discovery

For character requests, read `asset-hub/ASSET_INDEX.md` and `asset-hub/catalog/character-sources.json` first. The four committed KayKit GLBs are stylized low-poly fantasy characters; do not pass them off as realistic humans. For realistic rigged human NPCs, the index documents the Microsoft Rocketbox MIT-licensed upstream library and the sparse on-demand importer at `asset-hub/scripts/fetch_rocketbox_avatars.py`. Use the helper in dry-run mode first, then `--apply` only when the developer has approved fetching the selected avatars. Preserve the MIT notice. For stylized/cartoon characters, use the hosted KayKit files or inspect the listed KayKit/Quaternius sources and their exact pack licences. Do not claim external assets are hosted in this repository.

## Full production game asset workflow

For requests involving Mixamo-style player characters, action animations, cities, highways or vehicles, read \`asset-hub/AGENT_GAME_ASSET_PIPELINE.md\` and \`asset-hub/catalog/production-assets.json\`. Do not stop after finding a model. Select a character, source relevant animation clips, verify skeleton compatibility, retarget, build a semantic animation map and wire actions to the game's input/state machine. For roads/cities create modular connected scenes and collision/navigation. For vehicles distinguish static props from drivable assets and implement wheel pivots, colliders and physics only when the source supports them.

Use \`asset-hub/scripts/fetch_rocketbox_animation_set.py\` to dry-run and selectively fetch Rocketbox locomotion or interaction clips into a developer's target project. The script does not rig or retarget automatically. For combat/jump/death clips, inspect Mixamo exports or Quaternius Universal Animation Library. Never claim a clip is integrated until it has been retargeted and tested on the actual character in-game.

