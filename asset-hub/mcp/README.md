# GiveGigs Asset Hub — MCP integration

The Asset Hub exposes its curated catalogue to compatible coding agents through a local, read-only Model Context Protocol (MCP) server. It is an asset library and retrieval interface, not a game engine.

## Available tools

| Tool | Purpose |
|---|---|
| `search_assets` | Search by keyword, media type, category, format, or engine |
| `get_asset` | Return the complete catalogue record for an asset ID |
| `get_asset_manifest` | Return technical details, files, dependencies, source and licence |
| `get_asset_download` | Return the local hosted file paths or original external publisher URL |
| `get_attribution` | Return licence and credit requirements |

## Install

Requirements: Node.js 18 or newer.

From the repository root:

```bash
cd asset-hub/mcp
npm install
npm start
```

The server reads `asset-hub/catalog/assets.json` by default. Set
`GIVEGIGS_ASSET_HUB_ROOT` to the absolute `asset-hub` directory if you need
to point it at another checkout.

## Connect a coding agent

The server uses local stdio transport; it does not expose an unauthenticated
public HTTP endpoint. Install dependencies first, then add an MCP server entry
to the MCP configuration supported by your coding agent. Example configuration
for a project-level MCP client:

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

Replace both placeholder paths with the actual location of your cloned
repository. Configuration file location and restart steps differ between
Claude Code, Cursor, VS Code and other MCP clients; use the client's own
project-level MCP configuration.

## Typical agent workflow

1. Ask the agent to search the hub for an asset that fits the game's art style,
   engine, file format and performance budget.
2. Have it inspect the asset manifest and licence before use.
3. Have it retrieve the listed files from the local Asset Hub checkout.
4. Ask it to copy only the required files into the game project, update
   references/import settings, and run the project's existing checks.
5. Preserve the source and licence notice in the project when required.

Example instruction:

> Search GiveGigs Asset Hub for a low-poly wooden crate suitable for a Three.js
> game. Check its licence, size and dependencies. Integrate only the required
> files into the existing game's asset directory, update references, and do not
> modify unrelated gameplay or portal files.

## Security and permissions

- The MCP server is read-only. It does not write into the developer's game,
  create Git commits, or push to GitHub.
- The coding agent uses its own existing workspace and Git permissions when
  asked to integrate an asset. Review the proposed changes before committing.
- Only assets with verified redistribution permission should appear as hosted
  downloads. Unclear licences are excluded or remain discovery-only.
- Hosted file paths are relative to the Asset Hub checkout. The agent must have
  access to that checkout to copy hosted files locally.
- No paid AI API or model call is made by this MCP server.
