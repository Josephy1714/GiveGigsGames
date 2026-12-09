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


## 5. Autonomous task orchestration

The read-only catalogue API above remains unchanged. Durable agent jobs use a separate authenticated endpoint:

`https://qgthixledlyumemyrxra.supabase.co/functions/v1/asset-orchestrator`

The endpoint requires `Authorization: Bearer <ASSET_HUB_AGENT_SECRET>`. Keep this secret in the trusted coding-agent/MCP environment only; never expose it in browser configuration or a game client.

### Enqueue an objective plan

```http
POST /functions/v1/asset-orchestrator
Authorization: Bearer <ASSET_HUB_AGENT_SECRET>
Content-Type: application/json

{
  "action": "enqueue",
  "taskType": "objective_plan",
  "payload": {
    "objective": "Find realistic human characters, locomotion animations and modular city assets for a third-person game."
  },
  "idempotencyKey": "project-alpha-initial-asset-plan"
}
```

### Supported task types

- `objective_plan`: classify an objective into asset categories, search current catalogue records, and report sources due for refresh.
- `asset_search`: run a durable, filterable catalogue search.
- `source_discovery`: enqueue a refresh for a supported source slug: `poly-haven`, `wikimedia-commons`, `kenney-cc0-3d`, `kenney-audio`, `ambientcg`, or `quaternius-verified-packs`, or `open-assets-archive`.
- `source_health`: inspect source freshness and recorded errors.

The worker processes queued tasks every five minutes using the existing Supabase Cron, Vault and Edge Function infrastructure. Tasks are persisted, claimed atomically, recorded in an event history, retried with exponential backoff and recovered if a worker lease expires.

### Read task status

```http
POST /functions/v1/asset-orchestrator
Authorization: Bearer <ASSET_HUB_AGENT_SECRET>
Content-Type: application/json

{"action":"status","taskId":"TASK-UUID"}
```

### List recent tasks

```http
POST /functions/v1/asset-orchestrator
Authorization: Bearer <ASSET_HUB_AGENT_SECRET>
Content-Type: application/json

{"action":"list","status":"queued","limit":20}
```

### Execution semantics

- `202` means a task was accepted, not completed.
- Only `status: succeeded` with a persisted result means the worker completed the task.
- `queued` means pending or scheduled for retry; `running` means claimed by a worker; `failed` means retries were exhausted.
- Reusing an idempotency key returns the existing task instead of intentionally creating a duplicate.
- Discovery tasks call the existing provider-specific discovery functions and preserve their own source/discovery-run records where those adapters implement them.

### Current scope and limitations

The objective planner is deterministic and catalogue-backed; it does not call a paid LLM or claim deep semantic understanding. It identifies likely categories and retrieves existing records. Source discovery is automated for the registered provider adapters. Asset acquisition, binary validation, rig inspection, animation retargeting and edits to a target game repository still require the appropriate MCP workspace tools and coding-agent execution. A successful discovery task is not proof that a model has been downloaded, hosted or integrated.


### Inspect provider health

```http
POST /functions/v1/asset-orchestrator
Authorization: Bearer <ASSET_HUB_AGENT_SECRET>
Content-Type: application/json

{"action":"enqueue","taskType":"source_health","payload":{}}
```

### Cancel or retry a task

```http
POST /functions/v1/asset-orchestrator
Authorization: Bearer <ASSET_HUB_AGENT_SECRET>
Content-Type: application/json

{"action":"cancel","taskId":"TASK-UUID"}
```

Cancellation is supported for queued tasks. A provider request already running cannot be force-stopped. Failed tasks can be manually reset with `{"action":"retry","taskId":"TASK-UUID"}`.


### Pause or resume background processing

```http
POST /functions/v1/asset-orchestrator
Authorization: Bearer <ASSET_HUB_AGENT_SECRET>
Content-Type: application/json

{"action":"pause","reason":"Maintenance window"}
```

Use `{"action":"resume"}` to resume task claims. Pausing does not interrupt a provider request already in progress; queued tasks remain durable.


### Queue a permitted asset acquisition

```http
POST /functions/v1/asset-orchestrator
Authorization: Bearer <ASSET_HUB_AGENT_SECRET>
Content-Type: application/json

{"action":"enqueue","taskType":"asset_acquisition","payload":{"assetId":"ASSET-UUID"}}
```

The first acquisition adapter is deliberately restricted to single-file GLB assets with a CC0 1.0 licence, explicit redistribution approval, official Kenney licence evidence and an approved raw-file mirror URL. It checks the existing Supabase bucket quota and per-file limit, validates the GLB v2 binary header/declared length, calculates SHA-256, uploads to the configured bucket and records the storage path. It does not claim that the model's geometry, materials, skeleton, animation or engine compatibility has been validated.


### 2D character and sprite discovery

The `open-assets-archive` source refreshes the public Open Assets Archive metadata catalogue. It imports only `sprite`, `sprite-sheet` and `tileset` records where both the asset record and its pack declare CC0. Records preserve kind, art-style tags, inferred camera perspective, preview URL, frame metadata and direct source file URL. The archive currently describes its 2D support as early-stage, so imported counts and perspective/animation fields are evidence-based and may be incomplete. External files remain external until a compatible acquisition adapter validates and hosts them.


The acquisition worker now also supports single-file PNG assets from `open-assets-archive` when the record is explicitly CC0 at both asset and pack level. It validates the raw-host allowlist, PNG signature, dimensions, configured per-file limit and current storage quota before upload. This does not yet slice sprite sheets, reconstruct animation timelines or prove gameplay playback.
