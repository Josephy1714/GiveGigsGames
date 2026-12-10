# GiveGigs Asset Hub — MCP integration

The Asset Hub exposes its live catalogue to compatible coding agents through a local Model Context Protocol (MCP) server. Agents can search, inspect rights and technical manifests, create approval sessions, and (for explicitly cleared provider assets) fetch files directly into their active working fork. It is an agent-assisted development layer—not an asset-export product or game engine.

## Available tools

| Tool | Purpose |
|---|---|
| search_assets | Search by keyword, media type, category, format, or engine |
| submit_asset_objective | Queue a durable objective-planning task |
| acquire_asset_file | Queue licence-gated single-file GLB acquisition |
| search_assets_async | Queue a durable catalogue search |
| request_source_refresh | Queue a provider discovery run |
| inspect_asset_sources | Queue a health check for registered providers |
| get_asset_task | Inspect task state, result and execution events |
| list_asset_tasks | List recent background tasks |
| cancel_asset_task | Cancel a queued task |
| retry_asset_task | Requeue a failed task |
| pause_asset_worker | Pause background task processing |
| resume_asset_worker | Resume background task processing |
| submit_asset_objective | Queue a durable objective-planning task |
| search_assets_async | Queue a durable catalogue search |
| request_source_refresh | Queue a provider discovery run |
| get_asset_task | Inspect task state, result and execution events |
| list_asset_tasks | List recent background tasks |
| get_asset | Return the complete catalogue record for an asset ID |
| get_asset_manifest | Return technical details, files, dependencies, source and licence |
| get_asset_download | Return original provider manifest, supported formats and dependency URLs |
| fetch_asset_to_workspace | Fetch a verified CC0 Poly Haven glTF model and dependencies directly into the agent's active workspace/fork |
| get_attribution | Return licence and credit requirements |

## Persistent approval service

The repository includes a Supabase migration and Edge Function for durable project selection sessions:

- Migration: `../supabase/migrations/202612060001_asset_selection_sessions.sql`
- Function: `../supabase/functions/asset-selection/index.ts`
- Browser config: `../site/config.js`

The Edge Function supports agent-authenticated session creation and status checks, plus token-protected review, approval and rejection. Review tokens are random 256-bit values; only SHA-256 hashes are stored. Session expiry is enforced by the API. The database table has RLS enabled and no direct `anon` or `authenticated` grants; all data access goes through the Edge Function.

### Provision and configure

1. Create or select a **dedicated Asset Hub Supabase project**. Do not reuse an unrelated application database without an explicit decision.
2. Apply the migration in `asset-hub/supabase/migrations/`.
3. Set the Edge Function secret `ASSET_HUB_AGENT_SECRET` to a long random value. Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to the function runtime.
4. Deploy `asset-selection` with gateway JWT verification disabled **only because the function implements its own agent-secret and opaque review-token authorization**. Do not expose the service-role key.
5. Set these variables in the environment running the MCP server:
   - `GIVEGIGS_ASSET_HUB_API_URL=https://<project-ref>.supabase.co/functions/v1/asset-selection`
   - `GIVEGIGS_ASSET_HUB_AGENT_SECRET=<same secret as ASSET_HUB_AGENT_SECRET>`
   - `GIVEGIGS_ASSET_HUB_CATALOGUE_URL=https://givegigs-asset-hub.vercel.app/`
   - `GIVEGIGS_ASSET_HUB_CATALOG_API_URL=https://qgthixledlyumemyrxra.supabase.co/functions/v1/asset-catalog`
   - `GIVEGIGS_ASSET_HUB_ORCHESTRATOR_API_URL=https://qgthixledlyumemyrxra.supabase.co/functions/v1/asset-orchestrator`
   - `GIVEGIGS_AGENT_WORKSPACE=/absolute/path/to/the/current-working-fork`
6. Set the public function URL in `site/config.js` as `window.GIVEGIGS_ASSET_HUB_API_URL`. This file must contain only the public endpoint; never put the agent secret or service-role key in browser code.

The MCP tools `create_asset_selection_session` and `get_asset_selection_session` create and inspect persistent sessions. The browser review page reads the token from the URL fragment and submits review decisions to the function. The agent polls the session ID and receives only the approved asset IDs after approval.

## MCP prompt

The server exposes an MCP prompt named `asset_selection_before_development`. Compatible clients can invoke it with the project brief and optional engine, target platform and deployed catalogue URL. It instructs the coding agent to inspect context, ask only necessary questions, default to review-and-approve, verify licence/technical details, generate a shortlist link when a deployed URL is supplied, and wait for explicit approval before integration.

MCP prompts are client-invoked: connecting the server does not force every AI chat to load the prompt automatically. For agents that do not support MCP prompts, include `integrations/AGENT_CONVERSATION.md` and `integrations/AGENTS.md` in the project instructions or system/developer prompt.

## Install

Requirements: Node.js 18 or newer.

From the repository root:

```bash
cd asset-hub/mcp
npm install
npm start
```

The server reads asset-hub/catalog/assets.json by default for offline fallback. When `GIVEGIGS_ASSET_HUB_CATALOG_API_URL` is set, live search and detail lookups use the current Supabase-backed catalogue. Set `GIVEGIGS_ASSET_HUB_ROOT` to the absolute asset-hub directory if you need another checkout.

## Connect a coding agent

The server uses local stdio transport; it does not expose an unauthenticated public HTTP endpoint. Install dependencies first, then add an MCP server entry to the MCP configuration supported by your coding agent. Point `GIVEGIGS_AGENT_WORKSPACE` at the active fork/worktree so the direct-fetch tool writes to the correct project:

```json
{
  "mcpServers": {
    "givegigs-asset-hub": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/GiveGigsGames/asset-hub/mcp/server.mjs"],
      "env": {
        "GIVEGIGS_ASSET_HUB_ROOT": "/ABSOLUTE/PATH/GiveGigsGames/asset-hub"
      }
    }
  }
}
```

Replace both placeholder paths with the actual location of your cloned repository. Configuration file location and restart steps differ between clients; use the client's own project-level MCP configuration.

## Required agent conversation

**Every connected coding agent should load and follow [integrations/AGENT_CONVERSATION.md](../integrations/AGENT_CONVERSATION.md) and [integrations/AGENTS.md](../integrations/AGENTS.md).**

Before development that may need assets, the agent should:
1. Inspect the conversation and project to understand what is being built, engine/framework, target platform, style and performance constraints.
2. Identify relevant asset groups (characters, rigs/animations, environments, props, materials/textures, UI, audio, VFX, fonts, etc.). Ask only about consequential unknowns.
3. Default to review-and-approve: search and curate a shortlist, then obtain explicit approval before integration. The developer can explicitly authorise the agent to choose autonomously instead.
4. Inspect each candidate's full record, technical manifest, source and licence before recommending or using it.
5. Integrate only approved assets or assets covered by explicit autonomous authorisation.

The persistent service creates a project-specific approval session. The agent receives a unique review URL and session ID; the developer can inspect, select, reject or approve candidates on the catalogue page. The agent polls the session by ID and receives the final approved asset IDs. The session token is high entropy and only its SHA-256 hash is stored. Sessions expire and decisions are single-use. This flow requires the Supabase migration, Edge Function and environment configuration described above.

The workflow is not an asset-export flow. The developer is asking an agent to build something; the agent uses selected assets as part of that development task. Do not centre the experience on exporting a package or downloading a selected bundle.

## Security and permissions

- The catalogue and metadata tools are read-only. The two explicitly named workspace-fetch tools write permitted asset files only inside the configured agent workspace; they do not edit source code, create Git commits or push to GitHub.
- The coding agent uses its own existing workspace and Git permissions when authorised to integrate assets. Review proposed changes before committing.
- Only assets with verified redistribution permission should appear as hosted downloads. Unclear licences are excluded or remain discovery-only.
- Hosted file paths are relative to the Asset Hub checkout. The agent must have access to that checkout to copy hosted files locally.
- No paid AI API or model call is made by this MCP server.


## Live catalogue and working-fork retrieval

The live catalogue endpoint is configured with `GIVEGIGS_ASSET_HUB_CATALOG_API_URL`. Search and detail tools query the current index (including assets discovered after the repository snapshot was created). The website uses the same API and streams provider previews where available.

For a local coding agent, set `GIVEGIGS_AGENT_WORKSPACE` to the root of the active working tree or fork. After inspecting the asset record and licence, call:

```json
{
  "id": "LIVE-ASSET-UUID",
  "destination": "public/assets/givegigs",
  "resolution": "1k"
}
```

The `fetch_asset_to_workspace` tool returns the relative model path and writes the GLTF model plus all declared dependency files into that workspace. The agent must then inspect the model, integrate it into the existing project, run tests/builds, and report the source/licence. It must not commit or push unless the developer separately authorises that action.

The fetcher deliberately refuses non-CC0 assets, untrusted hosts, path traversal and oversized files. It does not scrape providers that prohibit redistribution.


## Autonomous task tools

The MCP server also exposes durable task orchestration through `GIVEGIGS_ASSET_HUB_ORCHESTRATOR_API_URL` and the existing `GIVEGIGS_ASSET_HUB_AGENT_SECRET`:

- `submit_asset_objective` queues a project objective for deterministic category planning and catalogue retrieval.
- `search_assets_async` queues a background catalogue search.
- `request_source_refresh` queues discovery through an enabled provider adapter.
- `get_asset_task` returns the task, current status, result/error and event history.
- `list_asset_tasks` returns recent task states.

The worker runs every five minutes through Supabase Cron. Task acceptance is not task completion: agents must poll until a terminal state and inspect the persisted result. The current planner and search workers use catalogue metadata; they do not claim that an external asset has been downloaded or integrated.


The worker can be paused and resumed through the authenticated MCP controls. Pausing stops new task claims; it does not interrupt an already-running provider request. Queued tasks remain durable while paused.


The initial acquisition worker is intentionally narrow: it accepts only single-file GLB assets with an explicit CC0 1.0 redistribution flag, official Kenney licence evidence and a file URL on the approved Kenney mirror. It checks the current storage quota and per-file limit before uploading. It does not infer rigging, animation compatibility or model quality from a successful upload.
