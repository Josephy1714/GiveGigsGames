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
