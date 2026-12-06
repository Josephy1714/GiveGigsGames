# Information Architecture

## Browse taxonomy

The catalogue uses a consistent hierarchy: **media type → category → subcategory → asset**.

### 2D
- Characters: heroes, NPCs, enemies, creatures
- Animation: sprite sheets, frame sequences, effects
- Environments: tilesets, terrain, platformer sets, backgrounds
- Props: furniture, tools, weapons, pickups, vehicles
- UI: icons, buttons, HUD elements, menus
- Effects: particles, decals, impact effects

### 3D
- Characters: humanoids, creatures, NPCs, enemies
- Animation: rigged clips, locomotion, combat, interaction
- Environments: modular kits, buildings, terrain, vegetation
- Props: furniture, tools, weapons, pickups, vehicles
- Architecture: interiors, exteriors, modular structures
- VFX: meshes, particle textures, effect prefabs

### Shared production resources
- Materials and textures: PBR maps, tileable surfaces, decals
- Audio: sound effects, ambience, music (licence checked separately)
- Fonts: bitmap and scalable fonts
- Shaders: reusable shader snippets and materials
- Complete packs: coherent collections with per-file manifests

## Facets and filters

Every catalogue entry should support as many applicable facets as possible:
- Media: 2D, 3D, audio, font, shader, material, VFX
- Category and tags
- Style: pixel art, low-poly, stylised, realistic, hand-painted, vector
- Format: PNG, WebP, SVG, GLB, glTF, OBJ, WAV, OGG, etc.
- Engine/framework compatibility: engine-neutral, Three.js, Godot, Unity, web
- Licence family and attribution requirement
- Download size and texture dimensions
- 3D technical data: polygon/triangle count, rigged status, skeleton, animation clips
- Dependencies and pack membership
- Source, author, and verification status

## Naming conventions

- Stable IDs: lowercase kebab-case, e.g. `3d-character-lowpoly-robot-001`.
- Files: lowercase kebab-case; no spaces; preserve meaningful extensions.
- Categories: singular nouns in metadata; plural folder names.
- One asset per directory unless it is a coherent pack.
- Keep source files, optimised files, and previews distinct.
- Never encode mutable properties such as licence status in an asset ID.

## Asset directory convention

```text
assets/
  2d/
    characters/<asset-id>/
    environments/<asset-id>/
    props/<asset-id>/
    ui/<asset-id>/
    animation/<asset-id>/
  3d/
    characters/<asset-id>/
    environments/<asset-id>/
    props/<asset-id>/
    architecture/<asset-id>/
    animation/<asset-id>/
  shared/
    materials/<asset-id>/
    audio/<asset-id>/
    fonts/<asset-id>/
    shaders/<asset-id>/
    vfx/<asset-id>/
```

## Catalogue rules

- The catalogue is an index, not a duplicate of every manifest.
- Every published asset has exactly one stable ID and one manifest.
- Every asset must include provenance and licence fields.
- Search results must expose size and licence before download.
- Large packs should be split into modular assets where licensing and packaging allow.
- External-only assets must be clearly distinguished from files mirrored into this repository.
