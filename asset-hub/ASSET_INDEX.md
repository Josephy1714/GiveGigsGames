# GiveGigs Asset Index (AI-agent entry point)

This file is the fast entry point for coding agents connected to this repository. Read it before searching the tree.

## What is actually hosted in this branch

The curated hosted library lives under `asset-hub/assets/`. It is not the same thing as the much larger discovery catalogue in Supabase.

### 3D characters currently committed

| Asset ID | Style | Format | File | Licence | Rig / animation |
|---|---|---|---|---|---|
| `kaykit-adventurers-barbarian` | Stylized low-poly fantasy | GLB | `asset-hub/assets/3d/characters/kaykit-adventurers-barbarian/model.glb` | CC0 1.0 | 76 embedded clips recorded in manifest |
| `kaykit-adventurers-knight` | Stylized low-poly fantasy | GLB | `asset-hub/assets/3d/characters/kaykit-adventurers-knight/model.glb` | CC0 1.0 | 76 embedded clips recorded in manifest |
| `kaykit-adventurers-mage` | Stylized low-poly fantasy | GLB | `asset-hub/assets/3d/characters/kaykit-adventurers-mage/model.glb` | CC0 1.0 | 76 embedded clips recorded in manifest |
| `kaykit-adventurers-rogue` | Stylized low-poly fantasy | GLB | `asset-hub/assets/3d/characters/kaykit-adventurers-rogue/model.glb` | CC0 1.0 | 76 embedded clips recorded in manifest |

Each character folder includes a `manifest.json` with source provenance, exact licence evidence, file checksum and technical notes. Preview images are under `asset-hub/previews/`.

**Current gap:** the four hosted humanoids are stylized low-poly fantasy characters. They are not photorealistic contemporary humans. Do not describe them as realistic AAA human characters.

## Better human-character source now available

### Microsoft Rocketbox — realistic / high-definition humanoids

- Upstream repository: https://github.com/microsoft/Microsoft-Rocketbox
- Official repository describes 115 rigged avatars, high-definition, with relatively low-poly meshes.
- Licence: MIT, with the upstream `LICENSE.md` notice required in redistributed copies.
- Formats: FBX with texture maps and separate facial FBX variants for many characters.
- Best use: realistic-looking NPCs, crowd characters, VR/social avatars and human characters that need a rig.
- Important: rigged does not mean a full game animation set is included. Inspect and retarget/add animations before shipping.
- Status in this repository: **external source; not mirrored into GiveGigs yet**.

To bring selected avatars into a game project, run the helper script from the project root. To make selected avatars part of the shared GiveGigs repository for every connected agent, run **Actions → Import Microsoft Rocketbox characters** on this branch. The workflow defaults to two sample adults; edit the comma-separated avatar folder IDs to choose more. It commits only the selected folders plus MIT notices and per-character manifests. The workflow is manual and does not bulk-import all 115 avatars.

```bash
python asset-hub/scripts/fetch_rocketbox_avatars.py --avatars Female_Adult_01,Male_Adult_01 --destination public/assets/characters/rocketbox --apply
```

The script defaults to a dry run. It sparse-clones only the selected avatar folders and preserves the MIT licence and source notice. Choose additional avatar folder IDs from the upstream `Assets/Avatars/` tree. Do not copy the entire 115-avatar library by default.

## Stylized / cartoon character sources

- **KayKit Adventurers (hosted):** four CC0 animated GLBs are already in this repository. Upstream evidence: https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0
- **KayKit Skeletons (external candidate):** stylized rigged skeleton enemies; official source says CC0 and includes animation clips. Source: https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0. Not hosted here yet.
- **Quaternius Ultimate Animated Character Pack (external candidate):** stylized animated characters; the legacy pack page identifies CC0 and commercial use. Source: https://quaternius.com/packs/ultimatedanimatedcharacter.html. Check and preserve the exact licence file supplied with the downloaded pack. Quaternius also has a newer QAL licence for newer releases, so never assume every Quaternius pack is CC0.
- **Quaternius Universal Animation Library:** source-declared retarget-friendly humanoid clips; useful to animate supported humanoid rigs. Source: https://quaternius.com/packs/universalanimationlibrary.html. Check the exact current pack licence before mirroring.

## Mixamo workflow (not a mirrored source)

Adobe says Mixamo characters and animations may be used royalty-free in personal, commercial and non-profit projects, including video games. It requires an Adobe ID. It is a user-driven source, not a public mirror for GiveGigs to redistribute. Source/licence FAQ: https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html

## Agent workflow

1. Start with this index; do not search thousands of unrelated game files first.
2. For hosted files, read the adjacent `manifest.json` and verify the actual file path exists.
3. For external sources, inspect the source's current licence and required notices before downloading.
4. Choose style deliberately: `realistic`, `stylized`, `low-poly`, or `cartoon`. Do not substitute low-poly fantasy models when the brief requests realistic humans.
5. Check skeleton, bind pose, scale, materials, textures, facial blendshapes, animation clips, and engine importer compatibility.
6. Keep original source notices and create a project-level `THIRD_PARTY_ASSETS.md` recording source, licence, exact files, modifications and checksums.
7. Only copy assets needed by the current project. Do not dump the full source library into a game.
8. Do not claim an external candidate is hosted, rig-tested, animation-tested or game-ready until those checks have actually passed.

## Useful repository locations

- Hosted assets: `asset-hub/assets/`
- Per-asset manifests: next to each hosted asset
- Source registries: `asset-hub/sources/`
- Preview media: `asset-hub/previews/`
- Agent API contract: `asset-hub/AGENT_API.md`
- MCP setup: `asset-hub/mcp/README.md`
- This index: `asset-hub/ASSET_INDEX.md`


## Production asset sources beyond characters

Read [catalog/production-assets.json](catalog/production-assets.json) for the structured source registry and [AGENT_GAME_ASSET_PIPELINE.md](AGENT_GAME_ASSET_PIPELINE.md) for the end-to-end import, rigging, animation, controller, city, road and vehicle workflow.

### Animation sets for a Mixamo-style character

- **Rocketbox:** the upstream README records 417 animation clips. The MIT library includes everyday interactions, gestures, sitting, turning, walking, running and idle clips. It is not a complete action-game combat set.
- **Quaternius Universal Animation Library:** 120+ CC0 humanoid clips, including locomotion, combat, crawling, swimming, sitting and death; designed for retargeting.
- **Mixamo:** user-selected characters can be auto-rigged and animated with thousands of motion-captured clips. The user downloads the exported files; GiveGigs must not redistribute Mixamo's standalone source files.

To fetch a selected Rocketbox clip subset into a target game project, run:

\`\`\`bash
python asset-hub/scripts/fetch_rocketbox_animation_set.py --profile locomotion --destination public/assets/animations/rocketbox
\`\`\`

This is a dry run. Add \`--apply\` to download only matching clips and the MIT notice. Use \`--profile interaction\` for gestures and everyday actions. Retarget clips to the chosen character skeleton and test them before binding gameplay controls. Jump/combat/hit-reaction clips may need a different source such as Mixamo or Quaternius UAL.


### Characters, zombies and action animation packs

- [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html): six humanoid bases with male/female and body-proportion variants, rigged for retargeting; CC0.
- [Quaternius Zombie Apocalypse Kit](https://quaternius.com/packs/zombieapocalypsekit.html): four playable characters with 20 animations each, four enemies, two dogs, plus environment and vehicle models; CC0.
- [Quaternius Animated Zombie Pack](https://quaternius.com/packs/animatedzombie.html): animated zombie character; CC0.
- [Quaternius Universal Animation Library 2](https://quaternius.com/packs/universalanimationlibrary2.html): 130+ retarget-ready clips including melee/armed combos, parkour and zombie locomotion; CC0.

### Cities, highways and vehicles

| Need | Source | Licence / notes |
|---|---|---|
| Downtown city blocks | [Quaternius Downtown City MegaKit](https://quaternius.com/packs/downtowncitymegakit.html) | CC0 pack; 300+ modular models, FBX/Blend/glTF |
| Commercial buildings | [Kenney City Kit (Commercial)](https://kenney.nl/assets/city-kit-commercial) | CC0 |
| Suburban buildings | [Kenney City Kit (Suburban)](https://kenney-assets.itch.io/city-kit-suburban) | CC0; 35+ models |
| Roads and highways | [Kenney City Kit (Roads)](https://kenney-assets.itch.io/city-kit-roads) | CC0; highway pieces, barriers and street details |
| Modular streets | [Quaternius Modular Streets](https://quaternius.com/packs/modularstreets.html) | CC0 pack |
| Cars | [Kenney Car Kit](https://kenney.nl/assets/car-kit) | CC0; 45 models |
| Toy vehicles | [Kenney Toy Car Kit](https://kenney.nl/assets/toy-car-kit) | CC0; 100 models |
| Racing vehicles / track props | [Kenney Racing Kit](https://kenney.nl/assets/racing-kit) | CC0; 110 files |

These are source references, not files already mirrored in GiveGigs. A static car mesh is not automatically drivable; inspect wheels, pivots, colliders and physics requirements first.

