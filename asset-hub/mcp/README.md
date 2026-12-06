# GiveGigs Asset Hub — MCP integration

The Asset Hub exposes its curated catalogue to compatible coding agents through a local, read-only Model Context Protocol (MCP) server. It is an agent-assisted discovery, selection and approval layer—not an asset-export product or game engine.

## Available tools

| Tool | Purpose |
|---|---|
| search_assets | Search by keyword, media type, category, format, or engine |
| get_asset | Return the complete catalogue record for an asset ID |
| get_asset_manifest | Return technical details, files, dependencies, source and licence |
| get_asset_download | Return permitted local hosted paths or original external publisher URL for agent integration |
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
   - `GIVEGIGS_ASSET_HUB_CATALOGUE_URL=https://<deployed-catalogue-url>/`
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

The server reads asset-hub/catalog/assets.json by default. Set GIVEGIGS_ASSET_HUB_ROOT to the absolute asset-hub directory if you need another checkout.

## Connect a coding agent

The server uses local stdio transport; it does not expose an unauthenticated public HTTP endpoint. Install dependencies first, then add an MCP server entry to the MCP configuration supported by your coding agent:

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

The static catalogue supports a lightweight browser-side handoff. An agent can prepare a shortlist URL by appending #review=asset-id,asset-id to the catalogue URL. The developer can inspect and adjust the preselected items, click Approve selection, then send the resulting #approved=asset-id,asset-id link back to the agent. The agent must parse the IDs and re-check every selected item through MCP before integration. This is not a persistent or authenticated approval backend: the URL fragment is user-editable and there is no server-side session, identity check or audit trail. If the catalogue is not deployed or the link flow is unavailable, collect approval in chat.

The workflow is not an asset-export flow. The developer is asking an agent to build something; the agent uses selected assets as part of that development task. Do not centre the experience on exporting a package or downloading a selected bundle.

## Security and permissions

- The MCP server is read-only. It does not write into the developer's game, create Git commits, push to GitHub, or create approval sessions.
- The coding agent uses its own existing workspace and Git permissions when authorised to integrate assets. Review proposed changes before committing.
- Only assets with verified redistribution permission should appear as hosted downloads. Unclear licences are excluded or remain discovery-only.
- Hosted file paths are relative to the Asset Hub checkout. The agent must have access to that checkout to copy hosted files locally.
- No paid AI API or model call is made by this MCP server.
