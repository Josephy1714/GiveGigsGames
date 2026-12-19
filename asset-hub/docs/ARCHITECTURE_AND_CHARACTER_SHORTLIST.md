# Architecture and character expansion shortlist

This is a discovery shortlist, not a published catalogue. Links below point to original publishers or the creator's official distribution pages. Do not count these as hosted assets, do not mirror binaries, and do not tell an agent that a package has been integrated until the individual files and dependencies pass the admission and technical checks.

## Architecture and campus-like environments

### Closest match to the imported University of Nairobi campus

[Vinish.Dev — University Campus](https://vinish.dev/free-3d-models/public-place-scenes/university-campus) is the strongest first match found. Its scene description includes the same distinctive combination as our imported campus reference: library hall, two lecture blocks, lawn quad, fountain, glass cafe with terrace, bike racks, paths, benches, gate and car park. The publisher lists a 160 × 142 m scene, 116,154 triangles and a 2.4 MB GLB, with the quad, library, lecture block, cafe and bike racks also available as separate models. It is CC BY 4.0, so commercial use is allowed with creator credit. Treat this as a source match pending a binary/hash comparison with the already-imported project asset; do not import a duplicate blindly.

[Vinish.Dev — School Buildings](https://vinish.dev/free-3d-models/school-buildings) is a particularly useful expansion: ten separate buildings including a university hall, science building, campus library, cafeteria, high school, gym hall and classroom blocks. The publisher lists 7,195–47,024 triangles and 383 KB–2.1 MB per GLB, which is a promising mobile-friendly range. CC BY 4.0; preserve the required credit.

[Vinish.Dev — School Campus](https://vinish.dev/free-3d-models/public-place-scenes/school-campus) adds a complete campus-style scene with classroom blocks, sports hall, playground, basketball court, running track, bus drop-off and parking. It is CC BY 4.0 and should be reviewed as a coherent environment option.

[Vinish.Dev — School Classrooms and Corridor](https://vinish.dev/free-3d-models/work-interior-scenes/school-classrooms-corridor) adds playable interior spaces: locker corridor, classrooms, science lab, staff room and hall/stage. It is CC BY 4.0; inspect the full-scene 5.9 MB model and prefer separate room modules for mobile scenes.


| Candidate | Why it matters | Rights / format evidence | Next gate |
|---|---|---|---|
| [Quaternius Buildings Pack](https://quaternius.com/packs/buildings.html) | Nine standalone buildings; a first architecture category seed, though not a full campus | Publisher page lists CC0 and FBX/OBJ/Blend | Retrieve preview/archive, inspect individual building quality, convert selected models to GLB, validate size and scale |
| [Quaternius Ultimate Buildings Pack](https://quaternius.com/packs/ultimatetexturedbuildings.html) | 76 modular buildings and texture atlas palette variants; useful for a consistent school/campus blockout | Publisher page lists CC0 and FBX/OBJ/Blend | Inspect geometry, materials, modularity, archive contents and mobile suitability |
| [Quaternius Downtown City MegaKit](https://quaternius.com/packs/downtowncitymegakit.html) | 300+ modular pieces and seven example buildings; strongest broad city architecture kit in this initial shortlist | Publisher page lists CC0 and FBX/Blend/glTF; standard archive is reported at 223 MB on its itch.io page | Keep external until a selective, dependency-complete subset can be extracted and optimised; never import the full source archive into a mobile game |
| [Quaternius Modular Streets Pack](https://quaternius.com/packs/modularstreets) | Road and street modules to connect building clusters | Publisher page lists CC0 and FBX/OBJ/Blend | Review scale, road modularity and compatibility with the selected architecture set |

These are stylised environment packs. They can help construct a coherent playable campus, but they are not automatically a photorealistic university campus. For a result comparable to the imported University of Nairobi campus GLB, evaluate building silhouettes, windows, entrances, façade detail, rooflines, landscaping and material quality in a real scene before approval. If the visual gap is too large, keep searching for realistic architectural GLBs or create a custom campus kit rather than pretending a low-poly pack is equivalent.

## Characters and animation

[Vinish.Dev — Free Rigged People](https://vinish.dev/free-3d-models/people) is a strong realistic-style starting point for everyday NPCs: eight rigged people (casual, business, builder, soldier, doctor and runner roles), 13k–16k triangles and roughly 0.75–1.2 MB each, with idle, walk and run clips. The creator lists CC BY 4.0. This is a good first test set for human characters in a campus/life game.

[Vinish.Dev — 12 Rigged Base Bodies](https://vinish.dev/free-3d-models/base-bodies) provides six male and six female base bodies on one standard 65-bone skeleton, with fingers, and compatibility with 123 clips in the creator's animation library. CC BY 4.0. This can support a consistent NPC population, but clothing, face quality and customisation need inspection before it becomes the default character system.

[Vinish.Dev — 123 Animation Library](https://vinish.dev/free-3d-models/animation-library) provides clips for locomotion, jumps, climbing, sitting, everyday actions, fighting, sports, dance and emotions on the same 65-bone skeleton. CC BY 4.0. Validate clip retargeting and playback on the selected characters.


| Candidate | Why it matters | Rights / format evidence | Next gate |
|---|---|---|---|
| [KinemIQ Free Game Animations](https://github.com/Kinemiq/free-game-animations) | 35 CC0 humanoid clips, one shared skeleton, FBX and GLB; useful for locomotion, jumps, hit reactions and interactions | Repository README states CC0 1.0 for the free 35-clip pack | Verify repository release files and exact licence file; test retargeting on chosen character |
| [Quaternius Universal Base Characters](https://getassetpack.com/asset/universalbasecharacters) | Six rigged human base models, multiple proportions and mix-and-match hairstyles; more flexible than one-off NPCs | Creator's pack is described as CC0; use official Quaternius source page and pack licence as final evidence | Inspect official pack page/archive, skeleton and topology; test animations and facial detail |
| [Realistic Wizard — hrudmy](https://hrudmy.itch.io/wizard-rigged-3d-character) | A more detailed realistic character with 12 clips, humanoid skeleton and PBR textures | Creator page says free for commercial projects; this is not enough to assume CC0 or redistribution permission | External-only until exact licence and rehosting rights are verified; test the GLB and animation clips before recommending |
| [Quaternius Character Animation Library](https://quaternius.com) | Potential matching animation source for Quaternius humanoid characters | Verify exact source pack and licence per release | Do not infer individual character animation coverage from pack-level counts |

The hosted Vinish.Dev starter collection now includes 20 human character/base-body GLBs, 12 humanoid animation-library/mannequin GLBs and 10 standalone school/university building models, alongside 18 school/university environment scenes and components. These are imported binaries, not just catalogue links. Skeleton compatibility and clip playback still require per-character runtime checks before a game build assigns every clip. Character expansion should prioritise consistent rigs, usable face detail, expressive silhouettes, animation variety and retargeting. Avoid filling the category with dozens of near-identical low-detail models just to inflate totals.

## Live catalogue import status — 19 December 2026

The following Vinish.Dev source collections have now been added as 60 individual live catalogue records, each with an official preview image, direct GLB URL, source page, CC BY 4.0 licence and creator attribution:

| Collection | Records |
|---|---:|
| University campus scene and five components | 6 |
| School and university buildings | 10 |
| School campus scene and components | 6 |
| School interiors and classroom spaces | 6 |
| Rigged human characters | 8 |
| 65-bone humanoid base bodies | 12 |
| Humanoid animation collections and mannequins | 12 |
| **Total** | **60** |

All 60 Vinish.Dev GLBs are now mirrored in the public `givegigs-assets` Supabase Storage bucket (about 99.70 MiB). Each import validates the GLB v2 header and JSON chunk, checks the embedded creator credit, records a SHA-256 hash, and preserves the original URL, source page and CC BY 4.0 attribution. A follow-up inspection pass extracts embedded animation names and counts plus skin, node, mesh and material counts. The inspected character and animation GLBs contain 20 skinned character models and 131 animation-library/mannequin clip instances, plus 72 embedded clips in the 20 character models. The catalogue API now returns the hosted Storage URL for game use and previews; the original provider URL remains the provenance reference.

Four Quaternius CC0 architecture/environment pack records and one KinemIQ CC0 animation-pack record have also been added. Their archives remain external pending extraction, per-file manifest/size checks, and playable preview validation. The Hrudmy wizard is listed as external-only because commercial-use permission does not establish redistribution permission.

## Admission and quality gates

1. Capture exact publisher page, creator, release/version, source commit or archive hash, and licence evidence.
2. Determine whether the asset can be mirrored and redistributed. A free download or commercial-use statement alone is not blanket rehosting permission.
3. Record archive size and inspect contents before downloading large packs.
4. Generate a real preview for each admitted asset; 3D models need interactive preview, and animation-bearing models need verified playback.
5. Optimise only derivatives. Preserve original hashes and validate geometry, skeleton, skin weights, animation clips, materials and dependencies.
6. Test the selected set together in a sample campus scene and on the intended mobile target.
7. Promote only validated items into the hosted catalogue. External candidates remain visibly external and must not be included in hosted asset totals.


## Prototype Studio and hosted game-resource workflow

The Asset Hub now exposes `/studio.html` as Prototype Studio. It reads the live catalogue, supports character/rig, animation, world-building and gameplay-object filters, builds a project roster, and exports a versioned JSON blueprint plus an agent implementation prompt. The blueprint carries exact catalogue IDs, provider/source URLs, delivery status, licence and attribution metadata. It asks the downstream game agent to deliver a complete mobile-first playable loop with splash/loading, menus, character select, HUD, touch controls, pause/settings, progression, win/game-over and credits.

The `asset-import-vinish` Supabase Edge Function imports only allowlisted Vinish.Dev GLB hosts. It validates the GLB container, embedded creator credit and SHA-256 before upload, and supports a separate inspection mode for embedded animation/skeleton/mesh metadata. Its private import credential is stored as a hash in `asset_hub_import_credentials`; never expose the raw key in the browser or source control. The public catalogue returns Supabase Storage URLs for hosted files and retains original provider URLs for attribution/provenance.

The live Vinish.Dev category feed exposes 678 categories. The crawler has catalogued 7,899 unique model records across 653 categories, including nested scene packs, with official source pages, model thumbnails, CC BY 4.0 credit and category-sample-verified GLB URL patterns. The 60 high-priority GLBs listed above are mirrored; the remaining records are direct external assets and are not falsely marked hosted. The current Storage quota is 1 GiB, so binary mirroring is selective and should prioritize assets selected for an actual game prototype. The provider's category count and search manifest totals differ because of overlaps/pack structures; the database deduplicates by provider asset key. Other providers remain subject to their own redistribution permissions; free download alone is not sufficient for rehosting.
