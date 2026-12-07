# GitHub Copilot / repository MCP setup

## Copilot CLI and compatible local agents

This repository includes `.github/mcp.json`, which starts the GiveGigs Asset Hub MCP server from the active repository checkout. It uses the public live catalogue API and sets the workspace root to the checkout, so eligible media fetches land in the current working tree/fork.

The configuration installs the MCP server's two Node dependencies at launch. It contains no private keys or tokens. Inspect the tool allowlist before enabling it: the two `fetch_*_to_workspace` tools write licensed asset files into the active working tree, but do not edit source code, commit or push.

## GitHub Copilot cloud agent (repository setting)

GitHub Copilot cloud agent uses the repository's MCP configuration in GitHub Settings; the committed `.github/mcp.json` is for compatible local/CLI agents and does not by itself configure Copilot cloud agent.

In GitHub, open **Repository Settings → Copilot → MCP servers**, then add this configuration and save it:

```json
{
  "mcpServers": {
    "givegigs-asset-hub": {
      "type": "stdio",
      "command": "bash",
      "args": [
        "-lc",
        "cd asset-hub/mcp && npm install --no-save --no-package-lock && node server.mjs"
      ],
      "env": {
        "GIVEGIGS_ASSET_HUB_CATALOG_API_URL": "https://qgthixledlyumemyrxra.supabase.co/functions/v1/asset-catalog",
        "GIVEGIGS_AGENT_WORKSPACE": "../.."
      },
      "tools": [
        "search_assets",
        "get_asset",
        "get_asset_manifest",
        "get_asset_download",
        "get_attribution",
        "fetch_asset_to_workspace",
        "fetch_media_to_workspace"
      ]
    }
  }
}
```

Then make sure the repository's Copilot agent environment allows the MCP server and Node package installation. GitHub cloud agent currently consumes MCP tools (not MCP prompts/resources); the repository's `AGENTS.md` and `asset-hub/integrations/AGENTS.md` provide the approval-first instructions.

The tools can write eligible asset files into the active checkout. They cannot create Git commits or push. The agent must still follow the developer's approval and repository change controls.
