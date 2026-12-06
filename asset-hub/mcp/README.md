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

The intended experience is a unique project selection page/link where the developer can preview, select, reject and approve a shortlist; the connected agent then receives the machine-readable approved asset IDs. **That persistent selection/approval service is not implemented by this MCP server today. Do not invent or present a fake approval link.** Until it exists, the agent must present the shortlist in chat and collect explicit approval there.

The workflow is not an asset-export flow. The developer is asking an agent to build something; the agent uses selected assets as part of that development task. Do not centre the experience on exporting a package or downloading a selected bundle.

## Security and permissions

- The MCP server is read-only. It does not write into the developer's game, create Git commits, push to GitHub, or create approval sessions.
- The coding agent uses its own existing workspace and Git permissions when authorised to integrate assets. Review proposed changes before committing.
- Only assets with verified redistribution permission should appear as hosted downloads. Unclear licences are excluded or remain discovery-only.
- Hosted file paths are relative to the Asset Hub checkout. The agent must have access to that checkout to copy hosted files locally.
- No paid AI API or model call is made by this MCP server.
