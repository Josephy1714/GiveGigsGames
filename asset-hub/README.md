# GiveGigs Asset Hub

An agent-first asset discovery, preview, selection and approval layer for development work, backed by a curated library of openly licensed resources.

GiveGigs Asset Hub is an agent workflow, not a game engine or asset-export product. A connected AI agent identifies project needs, proposes suitable resources, gets developer approval (or explicit autonomous-selection permission), and then uses approved assets during implementation. The catalogue and MCP server provide search, preview, technical metadata, provenance and licence evidence.

## Principles

- **Curated first:** the initial library is sourced from established, legitimate open-asset collections. Personal uploads are optional, not a prerequisite.
- **Open licences only:** assets are admitted only when redistribution and the required attribution are clear. "Free to download" is not enough.
- **Lightweight by default:** prefer modular assets, efficient formats, sensible texture sizes, and selective agent integration over giant packs.
- **Agent-ready:** every asset has a stable ID and machine-readable manifest.\n- **Approval-first:** shortlist assets for a project and let the developer approve them before the agent integrates them.\n- **No export workflow:** the central action is selecting resources for an AI agent to use during development, not downloading an asset bundle.
- **Source-respecting:** preserve original authors, source URLs, licence text, attribution, and provenance.
- **Separate from the game portal:** this directory is self-contained and must not alter existing games or portal behaviour.

## Working interfaces

- Static catalogue UI: [`site/index.html`](site/index.html)
- Interactive model workspace: [`site/workspace.js`](site/workspace.js) — GLB orbit/zoom preview, embedded animation playback, and local-only GLB inspection.
- Read-only MCP server: [`mcp/README.md`](mcp/README.md)
- Source discovery and collection: [`scripts/`](scripts/)

## Top-level structure

- `catalog/` — searchable catalogue, taxonomy, and JSON schemas
- `docs/` — information architecture and contributor/consumer guidance
- `policies/` — asset admission, licensing, and lightweight standards
- `scripts/` — deterministic validation and maintenance utilities
- `sources/` — multi-provider registry and collection definitions
- `docs/MULTI_SOURCE_ECOSYSTEM.md` — provider coverage, integration modes, rights gates and expansion roadmap
- `assets/` — only assets approved for redistribution; organised by media and category
- `previews/` — optimised thumbnails and preview media
- `integrations/` — agent and engine integration documentation
- `mcp/` — Model Context Protocol server

## Asset lifecycle

1. Discover a candidate from an approved source.
2. Record source, author, exact licence, licence URL, and redistribution rights.
3. Reject or quarantine unclear, non-redistributable, or incompatible material.
4. Fetch only assets that may legally be redistributed.
5. Optimise a copy while preserving the original where required.
6. Validate files, size, dependencies, and metadata.
7. Generate previews and a manifest.
8. Add the asset to the catalogue and publish through a reviewed change.

## Important

Do not commit an asset merely because it is publicly downloadable. The source registry and each asset manifest must establish permission to redistribute the actual files. When rights are unclear, catalogue a link to the original source only if its terms permit that use; otherwise exclude it.

## Original committed starter catalogue (static seed)

As of this branch, the hosted catalogue contains **43 verified entries** across three media types and 122 hosted files:

- **2D:** 2 curated packs.
- **3D:** 16 models, including four animated KayKit adventurer characters.
- **VFX / lighting:** 25 low-resolution HDRIs.

All 43 entries have redistribution-verification metadata. The four KayKit character GLBs include embedded animation clips and are available for interactive browser preview. The original committed starter catalogue is separate from the live Supabase discovery index described below. The source registry tracks provider/source entries across hosted ingestion, API discovery, item-level review and workflow integrations. Registry entries do not count as published assets.

Current hosted collection:

- **2D:** curated Kenney Tiny Town and 1-Bit Pack subsets.
- **3D:** lightweight Poly Haven glTF props with their required buffers and textures.
- **VFX / lighting:** low-resolution Poly Haven HDRIs.

The original static seed is data-driven from `catalog/assets.json`; the deployed website now reads its live inventory and filters from the Supabase `asset-catalog` API. The model workspace uses Google’s `<model-viewer>` web component to preview hosted GLB models with orbit/zoom controls and embedded animation selection/playback. Creators can also open a local `.glb` file for temporary in-browser inspection; local files are not uploaded or saved. This is a preview workflow, not an auto-rigging or animation-authoring service. The catalogue UI now uses Add to project selections rather than direct asset download buttons. Persistent project review sessions are implemented as a Supabase migration and Edge Function. The connected agent creates a unique review link, the developer approves or rejects a selected subset, and the agent retrieves the recorded decision by session ID. Deployment and environment configuration are documented in `mcp/README.md`. Until a dedicated Supabase project is provisioned and configured, the persistent review flow remains unconnected.

Kenney's official asset pages are the licence evidence. Because the publisher's download URLs are dynamic, the selected archive binaries are retrieved from a community-maintained mirror. Each mirrored archive is pinned by expected byte size and SHA-256, and each asset manifest records the mirror URL and checksum. Only explicitly allowlisted files are imported.

## Multi-source expansion

GiveGigs is designed to combine specialist sources for characters, animation, 2D, 3D, environments, materials, audio, UI and effects. Read [MULTI_SOURCE_ECOSYSTEM.md](docs/MULTI_SOURCE_ECOSYSTEM.md) for the provider matrix and implementation gates. New sources are not automatically treated as redistributable: per-item rights and technical validation remain mandatory.

## Preview the website locally

Run a static server from the `asset-hub` directory so the browser can fetch the JSON catalogue and previews:

```bash
cd asset-hub
python -m http.server 8000
```

Open `http://localhost:8000/site/` in a browser. The site is static and does not require a build step or API key.

## Poly Haven discovery and import

Poly Haven assets are CC0 and may be redistributed. Its live API separately requires
a unique User-Agent and clear Poly Haven credit in the interface; the catalogue UI
includes that credit.

The discovery script refreshes the candidate queue from the official API. The importer balances models, materials and HDRIs, prefers 1K files, falls back to 2K, and rejects incomplete dependency sets. It verifies file sizes and MD5 checksums when supplied, then records SHA-256 hashes.

Dry-run examples:

```bash
# Inspect a balanced selection of up to 50 live candidates
python asset-hub/scripts/discover_polyhaven.py
python asset-hub/scripts/import_polyhaven.py --limit 50 --max-imports 8

# Inspect one exact source asset
python asset-hub/scripts/import_polyhaven.py --source-id wooden_crate_01

# Import only after reviewing the dry-run output
python asset-hub/scripts/import_polyhaven.py --source-id wooden_crate_01 --apply
```

## Automated collection and storage limits

The import workflow runs on relevant source/importer changes and weekly on the default
branch. It refreshes candidate metadata, imports up to eight eligible Poly Haven assets
per run, and imports the approved checksum-pinned Kenney subsets. It is a bounded
collection cycle, not an unfiltered bulk mirror. The workflow uses a **40 MB per-run import budget** and
a **100 MB total hosted-library ceiling**. Each asset is limited to **2 MB per file**,
**8 MB total**, and **12 files**. Assets with oversized required dependencies are
skipped rather than partially imported.

The manual workflow supports dry-run or apply mode. The default script behaviour is
always dry-run; binary writes require the explicit `--apply` flag.

## Publishing on GitHub Pages

The repository includes `.github/workflows/asset-hub-pages.yml`. After this
branch is merged into `main`, enable **Settings → Pages → Build and deployment →
GitHub Actions** in the repository. The workflow publishes the complete
`asset-hub/` directory, including the catalogue and hosted asset files. The
root `asset-hub/index.html` redirects to the catalogue UI in `site/`.

The expected project-site URL is
`https://josephy1714.github.io/GiveGigsGames/` (the root redirect opens the
catalogue). The site is not live from this feature branch until the PR is merged
and Pages is enabled.

## Coding-agent integration

The read-only MCP server exposes search, asset details, technical manifests,
permitted file paths, and licence/attribution details. See
[`mcp/README.md`](mcp/README.md) for setup and example agent instructions.
The agent must have this repository checkout available locally; the server does not
write into the game project or push changes on the developer's behalf.


## ambientCG API v3 discovery

ambientCG candidates can be refreshed without downloading binaries:

```bash
python asset-hub/scripts/discover_ambientcg.py
# Narrow discovery or change the per-type candidate cap
python asset-hub/scripts/discover_ambientcg.py --types material,hdri --limit-per-type 50
```

This writes `sources/ambientcg-candidates.json`. It is a metadata-only review queue, not a published catalogue: each candidate still needs a format/resolution decision, complete-map and dependency checks, file-size validation, checksum capture, and a reviewed import. The script uses the official v3 API and does not scrape pages or fetch asset archives. ambientCG notes that its API is operated as a small project and may not provide enterprise-level reliability; cache discovery results and avoid making the live API a hard runtime dependency.


## KayKit character discovery

The official KayKit Adventurers and Skeletons repositories can be scanned for
CC0 GLB character candidates and matching sample images:

```bash
python asset-hub/scripts/discover_kaykit_characters.py
python asset-hub/scripts/discover_kaykit_characters.py --pack adventurers
python asset-hub/scripts/discover_kaykit_characters.py --pack skeletons
```

The metadata-only scan writes `sources/kaykit-character-candidates.json`.
It records the source repository commit, Git blob SHAs, exact file sizes,
download URLs, CC0 evidence and pack-level animation counts. Pack-level
animation counts are not misrepresented as per-character clip counts.

The current character GLBs exceed the library's 2 MiB per-file limit, so they
are marked `oversized-needs-optimisation`. They are not imported automatically.
A future optimiser/importer must validate the resulting GLB and confirm that
skin weights, skeleton hierarchy and animation tracks survive before a
candidate can be promoted. This discovery adapter does not download binaries.


## KayKit GLB optimisation review

Oversized KayKit character GLBs can be processed without relaxing the 2 MiB
per-file or 8 MiB per-asset limits:

```bash
# Refresh the official repository metadata first
python asset-hub/scripts/discover_kaykit_characters.py

# Dry-run candidate selection (no downloads)
python asset-hub/scripts/optimise_kaykit_glb.py

# Build review-only derivatives for all candidates
python asset-hub/scripts/optimise_kaykit_glb.py --apply

# Or process one exact candidate ID
python asset-hub/scripts/optimise_kaykit_glb.py --candidate-id kaykit-adventurers-<character> --apply
```

The optimiser verifies each source against its Git blob SHA, limits source
downloads to 10 MiB, uses glTF Transform quantization and WebP texture
compression, and deliberately disables mesh simplification, scene flattening,
mesh joining, instancing, palette conversion, animation resampling and pruning. Disabling pruning keeps skin objects and rig metadata intact even when a source GLB has unusual scene references. It then
runs the glTF validator and compares node hierarchy, skin joints, skeleton
references, animation names, channels and samplers before/after optimisation.
Only models and previews that fit the existing delivery limits are written
under `staging/kaykit-review/`. Results remain review-only: no catalogue entry
or hosted asset is created automatically.

A manual GitHub Actions workflow, **Asset Hub KayKit Optimisation Review**,
runs the same process and uploads the derivatives plus a JSON report as a
14-day workflow artifact. Inspect the model in a viewer/engine and complete
human visual and animation review before any candidate is promoted to the
published catalogue.


## KayKit review and explicit publication

The KayKit review workflow produces optimised derivatives as a downloadable review
artifact. Successful optimisation is **not** automatic publication: a human must
inspect the previews and approve the exact candidate IDs.

After reviewing the candidates, use the manual
[Publish Approved KayKit Characters workflow](../.github/workflows/asset-hub-publish-kaykit.yml)
on this feature branch. Supply only the approved comma-separated candidate IDs and
type `PUBLISH` in the confirmation field. The workflow rediscovers the official
Adventurers pack, rebuilds the review derivatives, verifies their checksums and
final GLB validity, writes manifests and catalogue records, runs the complete
catalogue validator, and commits the approved files. It cannot publish candidates
that did not pass the review report, exceed the size limits, or have unverified
redistribution rights.

Current review result: four Adventurers models fit the 2 MiB file limit at 1K
textures and are awaiting human approval: `kaykit-adventurers-barbarian`,
`kaykit-adventurers-knight`, `kaykit-adventurers-mage`, and
`kaykit-adventurers-rogue`. The hooded Rogue preview is not
checksum-pinned, and the four Skeleton models remain above the current file limit;
none of those five candidates is eligible for publication.


## Live automatic discovery

The deployed Asset Hub has a separate, continuously refreshed Supabase catalogue. Discovery is scheduled daily (all times UTC) and is idempotent: provider IDs are upserted, and missing records are only reconciled when a complete provider inventory has been received or a source returns a definitive unavailable response.

| Daily schedule (UTC) | Source | Discovery |
| --- | --- | --- |
| 02:17 | Poly Haven | HDRIs, textures and 3D models |
| 02:47 | Wikimedia Commons | Bitmap, audio and video files; item-level licence checks and rate-limit retries |
| 03:17 | Kenney | 3D model catalogue plus CC0 audio files |

All source registry entries use a 24-hour poll interval. Provider binaries remain hosted by their publishers/mirrors; GiveGigs indexes metadata, previews, direct file URLs, published byte sizes, source links and licence evidence. It does not mirror files into GiveGigs storage by default.

### Current live index snapshot — 7 December 2026

- **Kenney CC0 3D:** 1,883 models from 19 packs. The upstream repository LICENSE and README state CC0 1.0.
- **Kenney audio:** 1,286 individual audio files from 16 packs that explicitly declare CC0 and redistributability in the source pack catalogue.
- **Poly Haven:** 2,397 HDRIs, textures and 3D models under CC0.
- **Wikimedia Commons:** only item-level rights-cleared files are active; 306 candidates are held for licence review rather than being presented as approved assets.

Active counts in the six requested discovery categories at this snapshot: **44 characters, 3 zombies, 83 buildings/architectural pieces, 58 vehicles, 117 road/street pieces and 1,302 audio items**. Counts can change on subsequent source refreshes. Category tiles and workspace tabs query the full server-side catalogue rather than only the currently loaded page.

### Operations and verification

- Edge Functions: `asset-discovery` (Poly Haven), `asset-discovery-wikimedia`, `asset-discovery-kenney`, and `asset-catalog`.
- The discovery endpoints authenticate scheduled/manual triggers with a server-side secret; no service-role credential is shipped to the browser.
- The catalogue endpoint reports file formats and byte sizes from source metadata; unknown sizes remain explicitly unverified.
- Wikimedia discovery retries transient HTTP 429/5xx responses with backoff. Non-redistributable or unclear licences are quarantined for review.
- To inspect source health, query `asset_hub_sources.last_success_at` and `last_error`; discovery runs are recorded in `asset_hub_discovery_runs` for the Poly Haven and Wikimedia connectors. Kenney records its last check/success directly on its source rows.


## Specialist character, vehicle and environment sources — 2026-12-07

The live catalogue now includes additional Quaternius packs whose individual official pages explicitly identify CC0, including RPG Character Pack (6 rigged/animated characters), Ultimate Animated Character Pack (52 characters), Animated Zombie Pack, Cars Pack (8 cars), Public Transport Pack (12 vehicles), and Modular Streets Pack (25 modular road pieces). These are catalogued as external packs: GiveGigs links to the publisher's own download page and does not claim to host the pack binaries. Pack-specific licence evidence is retained on each record; do not apply Quaternius' older CC0 terms to newer packs that use the Quaternius Asset License (QAL).

The catalogue API now resolves missing pack thumbnails from the source page's Open Graph/Twitter image metadata for allowlisted KayKit and Quaternius pages, stores the discovered preview URL on the asset record, and returns it on subsequent catalogue requests. This is a metadata/preview fetch, not binary mirroring. The API limits enrichment to ten missing previews per request and leaves unresolved previews blank rather than fabricating artwork.

The site has a specialist source studio with direct workflow links for Adobe Mixamo, Quaternius, Sketchfab and KayKit. Mixamo is a user-directed rigging/animation workflow: users sign in and export from Adobe themselves. GiveGigs does not scrape Mixamo or mirror its character/animation files. Sketchfab entries remain subject to each model's download and licence permissions; a downloadable flag alone is not a redistribution licence.
