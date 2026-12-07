# GiveGigs Asset Hub for coding agents

For game-development tasks that need external assets, read `AGENTS.md`, `asset-hub/integrations/AGENTS.md` and `asset-hub/integrations/AGENT_CONVERSATION.md`.

When the GiveGigs Asset Hub MCP server is connected, use its live search, licence and manifest tools. Obtain developer approval before integrating proposed assets unless autonomous selection was explicitly authorised. For eligible Poly Haven CC0 models, use `fetch_asset_to_workspace` to retrieve the model and dependencies into the active working fork. Set `GIVEGIGS_AGENT_WORKSPACE` to the fork's root. Preview and validate assets before use; preserve source/licence information. Never commit or push unless separately authorised.

Live catalogue API: https://qgthixledlyumemyrxra.supabase.co/functions/v1/asset-catalog

The MCP server must be installed and connected by the coding-agent environment; repository instructions alone do not create an MCP connection.
