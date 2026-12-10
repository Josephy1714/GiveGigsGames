# GiveGigs Asset Hub — Autonomous Platform Engineering Status

**Snapshot:** 2026-12-09  
**Repository:** `Josephy1714/GiveGigsGames`  
**Branch:** `feature/givegigs-asset-hub-foundation`  
**Branch HEAD at this snapshot:** updated after this report commit  
**Supabase project:** existing project `qgthixledlyumemyrxra`

## Executive status

The first autonomous execution foundation is deployed to the existing Supabase project and tracked in the repository. It adds durable task persistence, a scheduled worker, retries, stale-lease recovery, worker pause controls and agent-facing MCP tools.

This is a foundation milestone, not completion of the full Autonomous Game Asset Intelligence & Integration Platform. The system can now execute and record several background workflows, but it does not yet autonomously download, validate, rig, retarget and integrate every kind of game asset.

## Verified existing platform baseline

The live Supabase project was inspected before changes:

- 11,553 rows in `asset_hub_assets`.
- 11,246 records marked active at audit time.
- 11,247 records marked `external`; 306 marked `not_redistributable`.
- 300 records had no `license_name` at audit time.
- 9 registered source records.
- 17 discovery-run records before the new task-worker tests.
- Existing provider discovery schedules were active for Poly Haven, Wikimedia Commons, Kenney, ambientCG and Quaternius.
- Existing Edge Functions included the catalogue, agent API, provider discovery adapters and approval-selection service.
- The existing project already had `pg_cron`, `pg_net`, Supabase Vault and the `givegigs-assets` bucket configuration. No new paid service or extension was introduced for this milestone.

A catalogue record is not proof of a hosted binary. The live catalogue contained no records marked `hosted` at the initial audit time. After the acquisition smoke test, one verified CC0 GLB record is marked `hosted`. Provider links, licence declarations and technical metadata must still be verified against the original source and actual file.

## Implemented and deployed

### Durable task orchestration

New tables:

- `public.asset_hub_tasks`
- `public.asset_hub_task_events`

The task model includes a UUID, task type, status, priority, payload, result, error, idempotency key, attempt count, maximum attempts, scheduled retry time, worker lease, timestamps and event history.

The task queue uses PostgreSQL row locking with `FOR UPDATE SKIP LOCKED` for atomic task claiming. The queue does not impose a fixed total number of tasks. Per-request payload and page-size validation remain in place for safety.

New database functions:

- `public.claim_asset_hub_task(text)`
- `public.requeue_stale_asset_hub_tasks(interval)`

Both task tables have RLS enabled and are not granted to `anon` or `authenticated`. Server-side service-role access is used by the Edge Function.

### New Edge Function

`asset-orchestrator` is deployed and active (version 8 after the 2D acquisition expansion).

Endpoint:

`https://qgthixledlyumemyrxra.supabase.co/functions/v1/asset-orchestrator`

Agent actions require the project Edge Function secret `ASSET_HUB_AGENT_SECRET` as a Bearer token. The scheduled worker authenticates with the existing Vault-managed `asset-hub-discovery` secret, checked against the stored SHA-256 hash.

Supported task types:

- `objective_plan`
- `asset_search`
- `source_discovery`
- `source_health`
- `asset_acquisition`

Supported API actions:

- `enqueue`
- `status`
- `list`
- `cancel` (queued tasks only)
- `retry` (failed tasks only)
- `pause`
- `resume`
- `work` (internal worker action)

The acquisition worker supports narrowly allowlisted Kenney CC0 single-file GLB imports and Open Assets Archive CC0 PNG sprite/sprite-sheet/tileset imports. The PNG path verifies asset and pack CC0 metadata, approved raw-host/path, PNG signature and dimensions, configured per-file and storage quotas, calculates SHA-256, uploads to the existing bucket and records the hosted path.

The objective planner is deliberately deterministic and catalogue-backed. It routes objectives to likely categories, ranks current catalogue candidates and reports sources due for refresh. It does not call a paid LLM and does not claim that a candidate is downloaded, hosted, rig-compatible or integrated.

### Continuous execution

A new Supabase Cron job, `givegigs-asset-hub-task-worker`, is active on a five-minute schedule. It calls the orchestrator using the existing Vault-managed discovery credential.

Worker controls are stored in `asset_hub_settings`:

- `worker_paused`
- `worker_paused_at`
- `worker_pause_reason`

Pausing stops new task claims. It does not interrupt an external provider request already in progress. Queued tasks remain persisted.

Retries use exponential backoff. Tasks with expired worker leases are recovered and requeued until their configured attempt count is exhausted.

### MCP integration

The repository MCP server now exposes these additional tools:

- `submit_asset_objective`
- `search_assets_async`
- `request_source_refresh`
- `inspect_asset_sources`
- `get_asset_task`
- `list_asset_tasks`
- `cancel_asset_task`
- `retry_asset_task`
- `pause_asset_worker`
- `resume_asset_worker`
- `acquire_asset_file`

The MCP runtime must be configured with:

```text
GIVEGIGS_ASSET_HUB_ORCHESTRATOR_API_URL=https://qgthixledlyumemyrxra.supabase.co/functions/v1/asset-orchestrator
GIVEGIGS_ASSET_HUB_AGENT_SECRET=<existing ASSET_HUB_AGENT_SECRET>
```

Keep the secret in the trusted MCP environment only. Never expose it in browser code or a game client.

The deployed `asset-agent` and `asset-discovery-wikimedia` source files, which were missing from the repository, have also been added. The catalogue and agent manifest endpoints now surface hosted URLs and explicitly label hosted-but-unintegrated assets. The repository now tracks all 9 deployed Edge Function source directories, including `asset-orchestrator`.

## Verification performed

The following were tested against the live project:

1. **Task schema:** both new task tables were created with RLS enabled and service-role-only access.
2. **Atomic claim:** a queued task was claimed once; its state changed to `running`, attempt count incremented and worker identity was recorded.
3. **Stale recovery:** a simulated expired worker lease was detected and the task returned to `queued` with its lock cleared.
4. **Asset search worker:** a queued zombie search completed successfully and returned 5 records from 12 matching catalogue records.
5. **Objective planner:** a test objective returned 43 candidate records across `characters`, `zombies`, `animation`, `buildings` and `environments`.
6. **Provider discovery:** a queued Quaternius refresh called the real provider discovery Edge Function and completed successfully: 8 discovered, 8 updated, 0 inserted, 0 rejected.
7. **Pause gate:** while the worker pause flag was set, a queued task remained queued and its attempt count stayed at zero. After resuming the flag, the worker claimed and completed it.
8. **Cleanup:** temporary search, objective-planning, source-discovery and pause-gate test tasks were removed. The successful asset-acquisition task and its two event records were retained as provenance for the hosted smoke-test asset.
9. **Health checks:** Supabase security, performance and health issue checks returned no reported warnings after the schema deployment.
10. **Asset acquisition:** a queued acquisition task fetched a 21,956-byte Kenney Food Kit GLB, verified the official Kenney page lists the pack as CC0, validated GLB v2 magic/version/declared length, calculated SHA-256 and uploaded it to `givegigs-assets`. The record now has `download_status=hosted`, and the storage usage RPC reports one object / 21,956 bytes. The source page is [Kenney Food Kit](https://kenney.nl/assets/food-kit).
11. **Catalogue delivery:** the public `asset-catalog` detail and list endpoints return the hosted URL, storage path, file size and checksum. The `asset-agent` resolve endpoint returns `deliveryStatus=hosted` and `integration.status=hosted_unintegrated`, with `integration.ready=false`. Both endpoints returned HTTP 200 in live smoke tests.

The worker was invoked through the same `pg_net` path used by the scheduled worker. The five-minute Cron job is active. The agent Bearer-secret API actions and MCP runtime tools have not yet been exercised end-to-end with a real configured MCP client.

## Known gaps — not represented as complete

- The objective planner is deterministic keyword/category routing, not an LLM-based semantic planner.
- Source discovery is available for the existing registered provider adapters; not every source in the catalogue has a working acquisition adapter.
- Acquisition supports single-file Kenney CC0 GLB and Open Assets Archive CC0 PNG files only. It does not yet support general provider downloads, ZIP extraction, FBX/OBJ/USD, multi-file dependencies or arbitrary binary formats.
- There is no complete automated archive extraction, malware scanning, full GLB structural parsing, material/texture dependency validation or broad model parsing pipeline. The initial GLB check validates the binary header, version and declared length only.
- No universal asset quality scoring system is implemented.
- Character skeleton inspection and retargeting remain an early Three.js playground capability; broad skeleton compatibility and actual game-ready animation validation are not complete.
- No production-grade vehicle physics or vehicle-controller generation pipeline is implemented.
- The orchestrator does not yet edit arbitrary GitHub game repositories or perform end-to-end Unity, Unreal and Godot integrations.
- Running provider requests cannot be force-cancelled; cancellation currently applies to queued tasks.
- The task dashboard/operations UI is not yet implemented. Agent access is through authenticated MCP/API tools.
- Agent API authentication depends on `ASSET_HUB_AGENT_SECRET` being present in the Edge Function environment. This secret was not exposed or inspected during the audit; test it using the trusted MCP runtime before relying on agent submission.
- The live Supabase migration history contains 12 entries, while the repository currently contains 6 migration files. Some earlier repository migration filenames/timestamps do not exactly match the applied live migration history. Migration-history reconciliation is still required before treating the repository as a fully reproducible database source of truth.
- No Vercel frontend deployment was performed in this milestone because no frontend files were changed.

## Storage and quota snapshot

The existing `givegigs-assets` bucket is public and has a 50 MiB per-file limit. The current Free-plan storage quota recorded in the library configuration is 1 GiB. After the smoke test, storage usage was one object totalling 21,956 bytes. The queue has no fixed total task-count cap, but binary storage is necessarily bounded by the existing plan quota; no upgrade or paid service was requested or initiated.

The smoke-test file is a small Kenney food prop used only to verify the acquisition pipeline. It is not a character-quality benchmark or a recommendation for the desired realistic-human character library. Kenney lists the Food Kit as CC0 on its official page: https://kenney.nl/assets/food-kit.

## Next engineering priorities

1. Reconcile live migration history with source-controlled migrations.
2. Add end-to-end MCP/API authentication tests and CI tests for the orchestrator.
3. Implement provider-aware acquisition jobs with strict licence gating and storage-quota checks.
4. Build safe binary processing and validation for GLB/glTF, FBX, OBJ and archive dependencies.
5. Add real character/skeleton inspection, animation retargeting diagnostics and playback tests.
6. Build vehicle and environment preparation adapters.
7. Add target-repository integration workflows with isolated branches, diffs, tests and rollback.
8. Build an authenticated operations dashboard for task queues, source health, logs, pause/resume and approvals.

## Engineering principle

A task being queued is not completion. A discovery record is not a hosted file. A downloaded file is not a validated asset. A validated model is not an integrated game feature. Each transition must be backed by a persisted result and a reproducible check.


## 2026-12-09 addendum — automatic 2D character discovery and acquisition

This addendum supersedes earlier statements in this file that the platform had only a Kenney GLB acquisition path or no 2D sprite acquisition.

### Live discovery provider

- Added and deployed Edge Function `asset-discovery-open-assets` (version 2).
- Added source `open-assets-archive` to `asset_hub_sources`, enabled with a 24-hour polling interval.
- Added the source to the durable orchestrator's provider map; `asset-orchestrator` is now version 8.
- The provider reads the public Open Assets Archive `all-assets.json`, `packs.json` and `manifest.json` catalogues.
- It imports only `sprite`, `sprite-sheet` and `tileset` records where both the asset and its pack declare CC0. It records art-style tags, inferred perspective, frame metadata, preview/source URLs and direct file URLs.
- Live worker task `e598648d-101f-432b-ad82-d6fb531bb37a` completed successfully: 10,668 records scanned; 7,141 CC0 2D records discovered and upserted; 3,527 non-2D records skipped; zero non-CC0 or missing-pack records imported.
- The live source catalogue currently has 7,141 2D records, all with a usable preview URL (using the PNG itself where a separate thumbnail is absent), including 671 records categorised as characters and 23 character sprite sheets. This is a metadata/discovery count, not a claim that every record is a distinct playable character.

### Automatic PNG acquisition

- The orchestrator now accepts CC0 PNG files from the Open Assets Archive allowlist, checks the source URL, PNG signature, dimensions, file-size cap and live storage quota, then calculates SHA-256 and uploads to the existing `givegigs-assets` bucket.
- Discovery automatically queued 11 multi-frame character sprite sheets for acquisition. All 11 acquisition tasks succeeded.
- The discovery refresh was run again after preview mapping was corrected; the provider successfully re-upserted all 7,141 records and confirmed all 7,141 now have a preview URL.
- The live catalogue now reports 11 hosted character sprite sheets. Total bucket usage after this work: 12 objects / 460,317 bytes (including the earlier GLB smoke-test asset).
- Verified sample: `Characters Sprite Sheet`, 1,798 × 1,798 PNG, 45 frames, 10 named animation sequences, 167,685 bytes, SHA-256 `83c92e5446c81e8a13d39a622661aaf71b8c27ec66f25b2eb91d1a59fe41c093`.
- Hosted file URL: https://qgthixledlyumemyrxra.supabase.co/storage/v1/object/public/givegigs-assets/assets/85ccaa46-bd70-4c37-8c53-6638a80f6452/kenney-new-platformer-pack-spritesheets-spritesheet-characters.png
- The worker currently queues multi-frame character sheets, not every isolated pose PNG. Individual sprite files are often a single pose and should not be represented as complete animated characters.

### Remaining 2D and character limitations

- PNG signature and dimensions are validated; sprite-sheet slicing, frame-to-animation reconstruction, playback and Phaser/Three.js/game-engine integration are not yet verified.
- The Open Assets Archive reports its 2D support as early-stage. Its manifest snapshot was generated 2026-07-05; the provider refreshes the current published catalogue, but this source is not a substitute for broader provider coverage.
- This initial source currently yields only a small number of shadow-warrior/ninja-tagged records. A much larger Ninja-Arashi-like side-scroller character collection still requires additional legally compatible sources and dedicated discovery adapters.
- Realistic 3D human character coverage is not expanded by this 2D provider. The separate 3D realistic-human pipeline, rig validation and animation retargeting remain unfinished.
- The hosted 2D files are source assets, not yet a complete visible animation gallery or playable character selector. The existing catalogue website can browse 2D records, but the dedicated 2D animation preview workflow remains future work.


## 2026-12-10 addendum — dedicated stylised 3D character providers

This work expands the 3D character catalogue only. It does not import city packs, architecture, generic props or unrelated environment assets.

### Providers and live discovery

- Added three enabled source records: `gobkit-cc0-characters`, `kaykit-adventurers` and `vuena-free-characters`.
- Added and deployed `asset-discovery-game-characters` (version 5), connected to `asset-orchestrator` (version 9).
- Added daily refresh at 02:37 UTC through Cron job `givegigs-asset-hub-character-sources-daily`.
- The source adapter is strict about provider URLs and CC0 scope; it upserts individual models by stable provider/model IDs and does not create duplicates on refresh.

#### Gobkit

- Imported 232 individual rigged GLB records: 28 humanoid character packs (224 models) plus the eight-model Minion Pack.
- All 232 have direct GLB URLs, source-declared CC0 1.0, rigged status and seven named animation clips per the current manifest.
- Excluded the 41 static nature props and all unrelated animal/insect/creature packs from this character collection.
- One direct file smoke test passed: `Archer.glb` returned HTTP 200, content type `model/gltf-binary`, 429,336 bytes. This verifies the source file is reachable, not full skeleton/material/animation compatibility.

#### KayKit Adventurers

- Imported five individual free-tier GLBs: Barbarian, Knight, Mage, Rogue and Rogue Hooded.
- Verified the official repository tree contains exactly these five free-tier model files and checked its root licence file for CC0. Paid Extra and Source Files tiers are excluded.
- Each record has an official raw GitHub GLB URL and a creator-provided sample image. Knight's GLB returned HTTP 206 for a 12-byte range request; the repository publishes a 3,659,532-byte file.
- The source pack's 75-animation figure is pack-level metadata only. Per-character clip counts and retargeting have not yet been validated from the binaries.

#### Vuena

- Indexed one pack-level record for the free CC0 sample: eight blocky humanoids (Hero, Knight, Wizard, Astronaut, Pirate, Robot, Zombie and Princess), ten animations, GLB/FBX formats and a 22-bone skeleton as described by the official page.
- The official itch.io page returned HTTP 429 to automated edge discovery. The pack record therefore uses the official page information previously inspected during research; the source metadata records that this was cached page evidence.
- No individual Vuena GLBs are claimed or previewed yet. The 4.9 MB free ZIP must still be obtained, extracted and inspected before individual character records can be published. Paid starter/full packs remain excluded.

### Live catalogue and preview verification

- The live database now contains 304 active 3D character catalogue records: 232 Gobkit models, 5 KayKit models, 1 Vuena pack record, plus 66 pre-existing 3D character records.
- The 237 new individual character models are external-provider files; none has been copied into Supabase Storage. The platform streams the original provider GLBs, preserving provenance and avoiding duplicate storage.
- `asset-catalog?category=characters&mediaType=3d&page=1&limit=100` returned HTTP 200, total 304 and 100 records on the first page.
- `asset-agent?action=resolve` returned HTTP 200 for Gobkit Archer and KayKit Knight and supplied direct `previewModelUrl` values. Unknown source file sizes remain null rather than being represented as zero.
- The character workspace now defaults to media type `3d`, keeping this AJay-like character collection separate from the existing 2D sprite collection.
- A Vercel preview deployment for branch `feature/givegigs-asset-hub-foundation` is READY: https://givegigs-asset-c9zl1c1fl-ombatijoseph913-3562.vercel.app
- The production alias `givegigs-asset-hub.vercel.app` has not been promoted to this branch. Production remains unchanged.

### Remaining validation and next work

1. Verify actual browser rendering and animation playback for multiple Gobkit and KayKit characters, not just resolver URLs and HTTP file responses.
2. Obtain and safely extract the Vuena free ZIP, then publish eight individual GLB previews.
3. Run structural GLB validation for meshes, materials, textures, skeletons, clip names and missing dependencies; test Three.js first, then Unity/Godot/Unreal metadata.
4. Add creator-specific character packs and additional legally compatible humanoid/enemy collections; avoid generic asset sources.
5. Consider hosting selected CC0 GLBs only after file validation, size checks and storage quota checks.

