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

`asset-orchestrator` is deployed and active (version 6 at this snapshot).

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

The initial acquisition worker supports a narrowly allowlisted Kenney CC0 single-file GLB import. It verifies the source page and redistribution metadata, enforces the existing Supabase per-file and storage quotas, checks the GLB v2 magic/version/declared length, calculates SHA-256, uploads to the existing bucket and records the hosted path.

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
- The first acquisition adapter only supports single-file Kenney CC0 GLB assets from one approved mirror. It does not yet support general provider downloads, ZIP extraction, FBX/OBJ/USD, multi-file dependencies or arbitrary binary formats.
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
