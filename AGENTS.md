# GiveGigsGames — mandatory instructions for every coding agent

Before modifying this repository, read this file and the task-relevant project instructions. For any game, 3D scene, character, environment, asset-import or physics task, you MUST read:
1. `.github/copilot-instructions.md`
2. `asset-hub/integrations/AGENTS.md`
3. `asset-hub/integrations/AGENT_CONVERSATION.md`
4. `asset-hub/integrations/AGENT_GAME_BUILD.md`
5. `asset-hub/integrations/GAME_READY_ASSET_STANDARD.md`

These are operational requirements, not optional suggestions. Apply them even when the task arrives through GitHub Copilot, Codex, a connected GitHub App, an MCP client or another coding agent. If you cannot read a required file, say so and do not claim compliance.

## Non-negotiable game rules
- Use actual authorised Asset Hub files in the running game. Never substitute visible primitive shapes, procedural mannequins, primitive buildings, billboards or skeleton-only proxy characters for suitable catalogue assets.
- The actual imported character mesh/materials/skin must render. A proxy is not an acceptable finished character.
- Add correctly sized collision to all solid buildings, walls, floors, stairs, ramps, terrain and gameplay props. Prevent clipping, tunnelling and floor fall-through; test walls, doors, corners, stairs, slopes, props and high-speed movement.
- Optimise asset copies for minimum practical file/runtime cost while preserving visual quality, geometry silhouettes, UVs, textures, facial detail, rigs, skin weights and animation. Measure before/after sizes; never blindly degrade assets.
- Preserve existing working game functionality and architecture. Never claim assets were fetched, integrated, rigged, animated, collision-tested, built or runtime-verified without evidence.
- Follow exact licensing/approval rules and preserve attribution.
- Run the real game, inspect screenshots, fix defects and retest before reporting completion.

The canonical execution and quality requirements are in `asset-hub/integrations/AGENT_GAME_BUILD.md` and `asset-hub/integrations/GAME_READY_ASSET_STANDARD.md`. These are the required files; do not refer agents to similarly named root-level files that do not exist. A successful build or deployment alone does not satisfy them.
