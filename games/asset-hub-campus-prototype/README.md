# Campus Explorer — Asset Hub playable prototype

A deliberately small, playable 3D campus exploration build. This is a prototype, not a full game.

## Play

Open `/games/asset-hub-campus-prototype/` on the deployed GiveGigsGames site.

- Desktop: WASD or arrow keys to move; hold Shift to run.
- Mobile: use the on-screen joystick; hold RUN to sprint.
- Reset: ↺ button.
- Asset credits: press the info button.

## Real Asset Hub assets integrated

| Asset | Asset Hub ID | Technical verification | Licence |
|---|---|---|---|
| University Campus | `6e3f1456-158d-41e3-8d64-c9bd8b7e730a` | GLB v2, 2,521,448 bytes, 41 meshes, 153 nodes, 69 materials | CC BY 4.0 |
| Casual Man | `6c012d16-32c1-4ed8-afda-b83ad985c3e0` | GLB v2, 890,320 bytes, 1 skinned mesh, 1 skin, 17 bones, Idle/Walk/Run clips | CC BY 4.0 |

Both assets are served from the Asset Hub's hosted Supabase Storage collection. The imported Casual Man skeleton (17 bones) and its embedded Idle/Walk/Run clips drive the playable avatar. The original skinned mesh is hidden because it does not render reliably in the current Three.js browser runtime; the visible avatar is a lightweight articulated proxy attached to the imported skeleton. This is a rendering fallback, not a claim that the original mesh is currently displayed.

## Attribution

- "University Campus" by vinish.dev, https://vinish.dev/free-3d-models/public-place-scenes/university-campus, licensed under CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
- "Casual Man" by vinish.dev, https://vinish.dev/free-3d-models/people, licensed under CC BY 4.0: https://creativecommons.org/licenses/by/4.0/

Changes and adaptations are made for this prototype. The original creator retains copyright.

## Scope and limitations

This prototype provides a third-person camera, keyboard/touch movement, running, idle/walk/run animation switching, a campus environment, and a simple playable exploration loop. It does not yet implement detailed collision meshes, NPC crowds, missions, save data, or a full game progression system. The avatar proxy currently prioritizes visibility and animation in this prototype; character-to-building occlusion and full imported-mesh rendering remain follow-up work.