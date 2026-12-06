# Lightweight Asset Standard

The library is designed for browser and mobile game projects. The figures below are preferred admission targets, not guarantees that every source asset will fit.

## Preferred targets

| Asset class | Preferred target |
|---|---:|
| 2D icon | 5–50 KB |
| Small sprite | 50–250 KB |
| Sprite sheet | 100–500 KB |
| Texture image | 100–500 KB |
| 3D prop | 50–300 KB |
| 3D character | 300 KB–1 MB |
| Animation clip | 50–300 KB |
| Short sound effect | 10–100 KB |
| Modular environment piece | 50–500 KB |

## Admission ceiling

- Default maximum for an individual hosted asset file: **2 MB**.
- Default maximum for one complete hosted asset, including all required dependencies: **8 MB total**.
- Maximum of **12 files per asset**. Assets that exceed any limit are rejected rather than partially imported.
- Default total hosted-library budget: **100 MB** across all catalogue entries. New imports stop before exceeding this repository-wide ceiling.
- Larger files or packs require an explicit exception, a documented reason, and a delivery plan that does not burden the main repository.
- A complete asset pack must be modular; do not force users to download unrelated content.
- Keep previews separate and substantially smaller than source files.

## Optimisation guidance

- Images: prefer WebP/PNG/SVG according to transparency and use; preserve source originals when redistribution terms require it.
- 3D: prefer GLB/glTF; remove unused data, compress textures, reduce redundant materials, and provide LODs only when useful.
- Audio: use efficient formats such as OGG where supported; preserve quality appropriate to the use.
- Never degrade an asset silently. Record processing steps and retain source provenance.
- Validate visual and functional quality after optimisation.

## Delivery

The catalogue must expose file size, format, and whether the file is hosted or external before a developer downloads it. Prefer individual-file retrieval and selective pack downloads.
