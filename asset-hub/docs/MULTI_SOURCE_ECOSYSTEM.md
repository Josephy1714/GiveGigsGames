# GiveGigs multi-source asset ecosystem

## Product direction

GiveGigs is a unified discovery, curation, optimisation and developer-delivery layer across independent game-asset ecosystems. It is not a mirror of one provider and it is not a rehost of every file found online.

The catalogue should cover characters, creatures, rigs and animation clips; environments, modular kits, props, vehicles and weapons; 2D sprites, tilesets, UI, icons and fonts; PBR materials, textures, HDRIs and VFX; sound effects, ambience, music and voice assets; shaders, tools, sample projects and engine integrations.

## Source strategy and current integration status

| Provider | Coverage | Integration mode | Current gate |
|---|---|---|---|
| Poly Haven | 3D props, materials, HDRIs | Public API + curated hosted files | Existing importer |
| Kenney | 2D/3D packs, UI, audio | Official pack pages + pinned archive subsets | Existing curated collector |
| KayKit | Rigged characters, skeletons, animation, modular environments | GitHub pack repositories; curate and optimise individual assets | CC0 evidence captured; file-size/curation pending |
| ambientCG | PBR materials, HDRIs, selected models | Official API v3 | API discovery registered; importer adapter pending |
| OpenGameArt | 2D, 3D, UI, music and SFX | Per-submission discovery and review | Per-item licence gate; no bulk mirroring |
| itch.io | Creator packs across all media | Search/link-out and creator-authorised imports | Per-pack terms; no site-wide licence |
| Sketchfab | Characters, creatures, props, environments | Per-model metadata and download review | Per-model licence and download permission |
| Freesound | SFX, ambience and recordings | API search only after commercial API permission | API commercial approval required; per-sound licence |
| Mixamo | Humanoid rigging and animation workflow | User-directed workflow/link-out | Integration only; do not mirror or rehost downloaded files |
| Sonniss GameAudioGDC | Large sound-effects libraries | Official bundle download and licence review | Bundle-specific licence and archive curation pending |
| Game-icons.net | UI icons and interface symbols | Official repository/package integration | Per-pack licence and notices review |
| Khronos glTF Sample Assets | Test/reference 3D models and animations | Official GitHub repositories | Per-sample licence and technical metadata review |
| Smithsonian Open Access | Scanned historical objects and props | API/search; only CC0-badged records | Record-level rights and cultural-heritage review |
| Wikimedia Commons | Broad 2D/3D/audio media | Structured search and per-file review | Per-file licence and provenance |
| Incompetech | Music | Track metadata and link-out | Track-specific commercial terms/attribution |

This is a provider registry, not a claim that every provider is already imported or approved for mirroring. The site must distinguish Hosted by GiveGigs, External source, Workflow integration and Under review.

## Rights and source boundaries

1. A provider's reputation does not grant a blanket licence to every item on that provider.
2. Verify the exact pack, model, sound or track licence, including bundled third-party content.
3. OpenGameArt, itch.io, Sketchfab, Freesound and Wikimedia require item-level checks.
4. Freesound's API terms state that free API use is non-commercial and commercial use requires a separate agreement. Do not activate the API connector for a commercial GiveGigs service without that permission.
5. Mixamo is a workflow destination, not a source for a mirrored GiveGigs animation library. Never scrape or rehost its downloaded content.
6. Quaternius' current library contains terms that restrict standalone asset redistribution. Do not bulk mirror it. Only use a specific pack if its own licence explicitly allows the intended redistribution.
7. Preserve attribution and provenance even when a licence does not require public credit. Show rights details in the asset panel and provide a generated credits manifest for projects.
8. Never imply an external source's file is hosted or vetted by GiveGigs.

## Ingestion and quality pipeline

Every provider adapter should emit a normalized candidate record: provider and stable provider asset ID; title, description, creator, canonical source URL and retrieval timestamp; media type, category, tags and engine compatibility; exact licence name, licence URL, evidence URL, attribution text and redistribution decision; original files, dependency graph, file sizes and checksums; preview candidates and technical metadata; hosting decision and reason.

Candidate lifecycle: discovered -> metadata-enriched -> rights-reviewed -> technical-validated -> optimised -> previewed -> published.

A candidate may instead be external-only, rejected or quarantined. No uncertain candidate enters the hosted catalogue.

## Lightweight quality standard

- Prefer GLB/glTF for web/mobile 3D delivery, with embedded dependencies where practical.
- Prefer 1K textures; use 2K only when the asset needs it.
- Target under 2 MB per delivered file and under 8 MB per asset bundle.
- Optimise mesh, texture, audio and preview derivatives without silently altering the creator's source.
- Never break a glTF dependency graph to meet a size target. If it cannot be safely optimised, keep it external or reject it.
- Keep the original source hash, processed hash, transformation notes and tool versions.
- Validate previews and actual downloads, not just metadata.

## Roadmap

### Phase 1 — Expand coverage
Add curated character/animation packs from KayKit; add ambientCG materials/HDRIs; expand Kenney 2D, 3D, UI and audio collections. Implement dedicated adapters rather than stretching the ZIP collector to fit every API.

### Phase 2 — Long-tail discovery
Add external discovery connectors for OpenGameArt, itch.io and Sketchfab with per-item licence gates. Show external-only results clearly and avoid copying files without permission.

### Phase 3 — Audio and motion
Add a commercial-approved Freesound connector or a curated set of separately licensed audio packs; add Sonniss bundle intake; add Mixamo workflow guidance and compatible open character/animation packs.

### Phase 4 — Developer ecosystem
Add engine-aware packages and one-click exports for Godot, Unity, Unreal and Three.js; dependency-aware bundles; MCP search/download/installation tools; creator submissions and provenance reports.

## Success metrics

Track unique providers, published assets per media type, hosted vs external-only counts, licence coverage, broken download rate, preview coverage, median bundle size, compatibility metadata coverage and successful agent-assisted asset integrations. Do not inflate the published asset count with search results that are not downloadable or rights-reviewed.

## Implementation status — 2026-12-06

- **Poly Haven:** existing API discovery and bounded importer.
- **ambientCG:** official API v3 metadata discovery adapter added at
  `scripts/discover_ambientcg.py`; execution and importer remain pending.
- **KayKit Adventurers + Skeletons:** official GitHub tree discovery adapter
  added at `scripts/discover_kaykit_characters.py`. It records model file
  sizes, Git blob SHAs, source commit, sample-preview metadata and CC0 evidence.
  The collection workflow refreshes this metadata on its scheduled run.
- **KayKit character binaries:** the 9 free-tier GLB character models inspected
  in the two repositories range from approximately 3.59 MB to 4.86 MB. These
  exceed the current 2 MiB per-file ceiling and are flagged for optimisation;
  they are not yet hosted or published. Pack-level animation counts documented
  by KayKit (75 Adventurers; 90+ Skeletons) are stored as pack-level metadata,
  not as verified per-character clip counts.

The next technical gate is a reproducible GLB optimisation and validation stage:
download only the exact CC0 GLB, optimise a derivative, validate that geometry,
skin weights, skeleton hierarchy and animation tracks remain intact, then admit
only outputs that satisfy the existing delivery limits. Do not weaken the
catalogue validator or publish unverified derivatives to make the numbers fit.


## Specialist source implementation update — 2026-12-07

- **Quaternius CC0 pack records:** added verified publisher-page entries for RPG Character Pack, Ultimate Animated Character Pack, Animated Zombie Pack, Cars Pack, Public Transport Pack and Modular Streets Pack. The live entries are external pack references, not binary mirrors. Each page's licence is recorded separately; newer QAL-licensed releases must not inherit an old CC0 label.
- **Preview enrichment:** the live catalogue API resolves missing image metadata from Open Graph/Twitter image tags on allowlisted Quaternius and KayKit source pages and caches the result on the asset record. It does not scrape asset binaries or generate false preview images.
- **Mixamo:** exposed as a workflow integration only. The developer signs in and exports from Mixamo; GiveGigs does not scrape or redistribute Mixamo files.
- **Sketchfab:** exposed as a discovery destination. A future API adapter requires supported API access and per-model download/licence validation; no model is admitted merely because it is marked downloadable.
