# Asset Hub Supabase functions

This folder versions the production Edge Function sources used by GiveGigs Asset Hub.

## Functions

- `asset-catalog`: public read API for live asset search and file details.
- `asset-discovery-kenney`: authenticated source synchroniser for the Kenney CC0 GLB catalogue and individual audio files.

## Deploy

From the `asset-hub` directory with the Supabase CLI linked to the existing project:

```sh
supabase functions deploy asset-catalog --no-verify-jwt
supabase functions deploy asset-discovery-kenney --no-verify-jwt
```

The discovery function validates the `x-discovery-secret` header against the SHA-256 hash stored in `public.asset_hub_settings`. The cron job reads the secret from Supabase Vault; never put the secret in this repository or browser configuration.

## Automatic refresh

The database cron job `givegigs-kenney-discovery-daily` runs at 03:17 UTC daily. It calls the discovery function with `trigger: scheduled`. The importer fetches the source catalogues, checks the CC0/redistributable gate, and idempotently upserts the current models, audio packs and individual audio files.

The importer does not bulk-copy provider binaries into this repository. It indexes source URLs and catalogue byte sizes. The MCP server can fetch an approved asset into the active agent workspace and verifies the actual downloaded byte count against the indexed size.
