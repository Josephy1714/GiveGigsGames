# Campus Explorer — Asset Hub playable prototype

A small third-person campus exploration build using the actual imported GiveGigs Asset Hub GLB files.

## Play

Open the deployed Pages site at `/games/asset-hub-campus-prototype/`.

- Desktop: WASD / arrow keys to move; hold Shift to run.
- Mobile: use the left joystick; hold RUN to sprint.
- Reset: ↺ button.
- Asset credits: press the info button.

## Imported assets

| Asset | Asset Hub ID | Source inspection | Licence |
|---|---|---|---|
| University Campus | `6e3f1456-158d-41e3-8d64-c9bd8b7e730a` | GLB v2; 41 meshes, 153 nodes, 69 materials; approx. 2.52 MB | CC BY 4.0 |
| Casual Man | `6c012d16-32c1-4ed8-afda-b83ad985c3e0` | GLB v2; skinned character, 17-bone skeleton; embedded Idle/Walk/Run clips; approx. 890 KB | CC BY 4.0 |

The game loads both original GLB files directly from the Asset Hub hosted storage. The character's original skinned mesh is rendered; the earlier visible proxy workaround has been removed. The runtime refuses to silently substitute a proxy if the skinned mesh cannot be found.

## Runtime systems

- Three.js third-person camera and keyboard/touch movement.
- Imported animation clips mapped to idle, walk and run states using clip-name matching.
- Runtime collision bounds generated from imported campus mesh bounds. Character movement is blocked against those bounds on each axis to reduce wall/prop clipping.
- Responsive renderer, capped device pixel ratio, shadow settings and lightweight static scene setup.

Collision bounds are simplified axis-aligned boxes generated from the campus meshes. They are a practical prototype collision layer, not hand-authored per-building convex colliders or a full rigid-body simulation. The prototype does not yet include NPCs, missions, save data, or full progression.

## Attribution

- “University Campus” by vinish.dev, [source page](https://vinish.dev/free-3d-models/public-place-scenes/university-campus), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- “Casual Man” by vinish.dev, [source page](https://vinish.dev/free-3d-models/people), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Original creators retain copyright. Changes and adaptations are made for this prototype.
