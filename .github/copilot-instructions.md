# GiveGigs Asset Hub — mandatory coding-agent instructions

For every game, 3D, character, environment, physics, asset-import or playable-prototype task, first read `/AGENTS.md`, `asset-hub/integrations/AGENTS.md`, `asset-hub/integrations/AGENT_CONVERSATION.md`, `asset-hub/integrations/AGENT_GAME_BUILD.md` and `asset-hub/integrations/GAME_READY_ASSET_STANDARD.md`. Treat them as mandatory for GitHub Copilot, Codex and any other connected coding agent that can read repository instructions.

**Do not fake asset integration.** Search Asset Hub and use the actual approved/authorised downloaded models in the running scene. Do not make visible primitive boxes/capsules/cylinders/spheres, procedural mannequins, primitive buildings, billboards or skeleton-driven proxies as substitutes for real catalogue assets. The actual imported character mesh, materials, skinning and rig must render. Primitive geometry is permitted only for invisible collision shapes, debug overlays or temporary greyboxing explicitly requested by the developer; remove temporary greyboxing before delivery.

**Physics is mandatory.** Add appropriate collision to solid buildings, walls, floors, stairs, ramps, terrain and props. Align the player collider to the imported character and use swept movement/shape casts to prevent tunnelling. Test walls, doors, corners, stairs, slopes, ground seams, props, jumping and fast movement. Fix clipping, floor fall-through, floating and invisible barriers.

**Optimise without quality loss.** Preserve originals; create optimised copies; measure before/after file sizes; use validated mesh/texture compression, LODs, instancing and safe removal of unused data. Preserve silhouettes, UVs, materials, normals, facial detail, skeletons, weights and animation. Never blindly downscale or damage assets to hit a file-size target.

Run the actual game, test imported assets/animations/collision/controls, capture screenshots, fix and retest. Never claim success without runtime evidence. Preserve existing working features, licences and attribution.

The Asset Hub MCP server must be connected separately; repository instructions do not create an MCP connection. See `asset-hub/mcp/README.md`.
