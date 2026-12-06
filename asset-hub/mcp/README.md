# GiveGigs Asset Hub — MCP integration

The MCP server exposes the public catalogue to compatible coding agents. It is a deterministic search/retrieval interface: it does not call an LLM or require a paid AI API.

## Planned tools

- `search_assets`: search by keyword, media type, category, format, style, engine, or licence.
- `get_asset`: retrieve a complete catalogue record by stable ID.
- `get_asset_manifest`: retrieve technical details, source, licence, files, and attribution.
- `get_asset_download`: return hosted file paths or the original external download URL.
- `get_attribution`: return the exact credit/notice text required by the asset licence.

## Security and permissions

The initial server is read-only. It must not write to a developer's GitHub repository, create commits, or modify a game project. The coding agent uses its own existing project permissions to apply retrieved assets. No GitHub token is needed for public catalogue reads.

## Run locally

From this directory:

```bash
npm install
npm start
```

Configure the MCP client to launch `node` with the absolute path to `server.mjs`. Exact client configuration varies by agent.

The catalogue is read from `../catalog/assets.json`; the server can also be pointed at another checkout using `GIVEGIGS_ASSET_HUB_ROOT`.
