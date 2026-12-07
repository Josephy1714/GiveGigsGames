# GiveGigs Asset Agent API

The agent API turns the live GiveGigs catalogue into a searchable, machine-readable asset discovery service.

## Base URL

`https://qgthixledlyumemyrxra.supabase.co/functions/v1/asset-agent`

Read-only endpoints are currently public. Do not put Supabase service-role keys in a game client, browser extension, prompt, or agent configuration.

## 1. Health check

```http
GET /functions/v1/asset-agent?action=health
```

## 2. Search assets

```http
GET /functions/v1/asset-agent?action=search&q=zombie&category=zombies&limit=10
```

Supported filters:
- `q`: text search across name, description and source asset ID
- `category`: catalogue category (for example `characters`, `zombies`, `vehicles`, `audio`, `environments`, `textures`, `props`, `animations`)
- `mediaType`: media type such as `3d`, `audio`, `texture`, `2d`, `vfx`
- `format`: filter returned results by format (for example `glb`, `gltf`, `fbx`, `wav`, `mp3`)
- `engine`: `threejs`, `unity`, `unreal`, `godot`, or `engine-neutral`
- `redistributable=true`: only records whose catalogue field explicitly says redistribution is allowed
- `page`, `limit`: pagination (limit is capped at 50)

POST is also supported with the same fields in a JSON body.

## 3. Resolve one asset

```http
GET /functions/v1/asset-agent?action=resolve&id=ASSET_UUID
```

Use the UUID returned by search. Resolve returns the latest catalogue record, direct file URLs when already recorded, source page, licence evidence, attribution requirements, formats, engine compatibility, rig/animation status and integration guidance.

## 4. Build a project asset manifest

Resolve up to 15 selected UUIDs in one request. The response includes direct file records and provider-aware file manifests where the existing catalogue resolver can obtain them.

```http
POST /functions/v1/asset-agent
Content-Type: application/json

{
  "action": "manifest",
  "assetIds": ["ASSET-UUID-1", "ASSET-UUID-2"]
}
```

## Delivery statuses

- `direct_files_available`: the record includes one or more direct file URLs. The agent can attempt to fetch them, then must validate HTTP status, file type, size, dependencies and licence before importing.
- `official_pack_page`: the record points to an official pack/landing page, not a direct file. The agent must open the source page and obtain the pack according to its terms.
- `external_download_needs_validation`: a download URL exists but has not been proven to be a valid direct asset file.
- `source_page_only`: no direct file URL is currently available.

## Agent integration sequence

1. Search with the project brief, asset category, target engine and preferred file format.
2. Resolve promising candidates by UUID.
3. Reject unavailable records and inspect `deliveryStatus`.
4. Check the exact source licence and evidence URL. A catalogue's redistribution flag is not a substitute for reading the source terms. Do not redistribute standalone files unless the licence permits it.
5. Prefer direct files that match the target engine and format.
6. Download to the game project's own asset directory; do not treat a provider's page URL as a file.
7. Validate file signature, file size, dependencies, model load, materials, skeleton and animation clips. For audio, validate codec, duration and sample rate.
8. Import and configure the asset in the project. Record the source, licence, attribution and original URL in the project's asset manifest.

## Important current limitations

This API exposes the live catalogue; it does not mean every catalogue record is hosted in Supabase Storage. At implementation time, the database has 8,347 active records, 3,169 records with a metadata `file_url`, and zero records with a populated Supabase Storage path. Direct links can still fail or change, and packs may require a provider download step. Rigging, animation and engine compatibility remain unverified unless the returned technical fields explicitly say otherwise.

The API is read-only. It does not bulk-download assets, bypass provider restrictions, or automatically approve licence terms.
