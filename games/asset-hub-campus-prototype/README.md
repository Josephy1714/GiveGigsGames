# Campus Tactical — Asset Hub playable prototype

A mobile-first third-person campus exploration prototype using the original GiveGigs Asset Hub GLB files.

## Play

The GitHub Pages workflow publishes the contents of this folder at the site root:
https://josephy1714.github.io/GiveGigsGames/

## Controls

- **Mobile movement:** left virtual joystick.
- **Mobile camera:** drag anywhere on the right side of the screen to rotate the follow camera horizontally and vertically.
- **Sprint:** hold SPRINT.
- **Jump:** tap JUMP.
- **Reset:** RESET.
- **Desktop movement:** WASD / arrow keys.
- **Desktop camera:** drag on the right side of the game view; right-mouse drag is also supported where the pointer is not covered by the touch look area.
- **Desktop sprint/jump:** hold Shift / press Space.

The camera follows behind the visible player in third-person perspective. Movement is relative to camera direction, so pushing forward always moves toward the centre of the camera view.

## Imported assets

| Asset | Asset Hub ID | Licence |
|---|---|---|
| University Campus | `6e3f1456-158d-41e3-8d64-c9bd8b7e730a` | CC BY 4.0 |
| Casual Man | `6c012d16-32c1-4ed8-afda-b83ad985c3e0` | CC BY 4.0 |

The prototype loads the original campus and character GLB files from Asset Hub hosted storage. It requires the imported character's visible skinned mesh and does not create a proxy fallback. Animation clips are mapped by their actual clip names to idle, walk, run and jump states where matching clips exist.

## Collision and limitations

The campus GLB is used to build a triangle-based Three.js Octree collision structure. The player uses a capsule collider resolved against that imported geometry, rather than the former coarse mesh bounding-box checks. The camera also raycasts against campus geometry to reduce clipping through nearby walls.

This is still a playable prototype, not a complete CODM/PUBG combat game: there are no weapons, firing, enemies, multiplayer, missions, or progression systems. Collision quality, all stair/doorway traversal cases, and performance still require hands-on runtime QA on target phones.

## Attribution

- “University Campus” by vinish.dev, [source page](https://vinish.dev/free-3d-models/public-place-scenes/university-campus), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- “Casual Man” by vinish.dev, [source page](https://vinish.dev/free-3d-models/people), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Original creators retain copyright. Changes and adaptations are made for this prototype.
