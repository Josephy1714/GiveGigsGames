# GiveGigs Asset Hub

A curated, lightweight, agent-accessible library of free and openly licensed 2D and 3D game-development assets.

GiveGigs Asset Hub is a library, not a game engine. It helps developers discover assets, inspect their technical and licensing details, and retrieve only the files they need. AI coding agents can use the same catalogue through a small MCP interface.

## Principles

- **Curated first:** the initial library is sourced from established, legitimate open-asset collections. Personal uploads are optional, not a prerequisite.
- **Open licences only:** assets are admitted only when redistribution and the required attribution are clear. "Free to download" is not enough.
- **Lightweight by default:** prefer modular assets, efficient formats, sensible texture sizes, and per-asset downloads over giant packs.
- **Agent-ready:** every asset has a stable ID and machine-readable manifest.
- **Source-respecting:** preserve original authors, source URLs, licence text, attribution, and provenance.
- **Separate from the game portal:** this directory is self-contained and must not alter existing games or portal behaviour.

## Working interfaces

- Static catalogue UI: [`site/index.html`](site/index.html)
- Read-only MCP server: [`mcp/README.md`](mcp/README.md)
- Source discovery and collection: [`scripts/`](scripts/)

## Top-level structure

- `catalog/` — searchable catalogue, taxonomy, and JSON schemas
- `docs/` — information architecture and contributor/consumer guidance
- `policies/` — asset admission, licensing, and lightweight standards
- `scripts/` — deterministic validation and maintenance utilities
- `sources/` — approved source registry and collection definitions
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

## Poly Haven import

Poly Haven assets are CC0 and may be redistributed. Its live API separately requires
a unique User-Agent and clear Poly Haven credit in the interface; the catalogue UI
includes that credit.

The discovery job only builds a candidate queue. To inspect or import candidates,
run `asset-hub/scripts/import_polyhaven.py`:

```bash
# Inspect the first 12 candidates without changing files
python asset-hub/scripts/import_polyhaven.py --limit 12

# Inspect one exact source asset
python asset-hub/scripts/import_polyhaven.py --source-id wooden_crate_01

# Import one exact asset after reviewing the dry-run output
python asset-hub/scripts/import_polyhaven.py --source-id wooden_crate_01 --apply
```

The GitHub Actions workflow `.github/workflows/asset-hub-polyhaven-import.yml`
provides the same process through a manual dispatch. It is intentionally not
scheduled: importing binary assets requires a deliberate review. The importer
prefers 1K files, falls back to 2K, rejects files above 2 MB, caps an asset at
8 MB, verifies API sizes and MD5 checksums, and records SHA-256 hashes. Models
with required dependencies above the file ceiling are skipped rather than
silently importing an incomplete asset.

The first import should be run as a dry run. Review the candidate IDs and output
before dispatching with `apply=true`.
