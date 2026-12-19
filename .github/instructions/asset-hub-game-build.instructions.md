---
applyTo: "**"
---

# Mandatory Asset Hub game-build rules

For every game/3D/character/environment/physics task, read `/AGENTS.md`, `asset-hub/integrations/AGENTS.md`, `asset-hub/integrations/AGENT_CONVERSATION.md`, `asset-hub/integrations/AGENT_GAME_BUILD.md` and `asset-hub/integrations/GAME_READY_ASSET_STANDARD.md` before editing.

- Use actual authorised Asset Hub files in the running game. Do not replace available catalogue characters, buildings, environments or props with visible primitive geometry, procedural mannequins, billboards or skeleton-only proxies. The actual imported skinned character mesh must render.
- Primitives are permitted only for invisible collision shapes, debug overlays or explicitly requested temporary greyboxing; remove temporary greyboxing before delivery.
- Add appropriate collision to all solid buildings, walls, floors, stairs, ramps, terrain and gameplay props. Align player collision with the real character and prevent tunnelling with swept movement/shape casts. Test walls, doors, stairs, slopes, ground seams, props, jumps and high-speed movement. Fix clipping and floor fall-through.
- Preserve original assets and optimise copies. Measure before/after bytes. Use validated LOD, instancing, mesh/texture compression and safe unused-data removal without damaging silhouette, UVs, materials, facial details, skinning, rigs or animation. Never blindly degrade quality to meet arbitrary file-size caps.
- Run the actual game, inspect screenshots, verify real asset rendering, animation and collision, fix defects and retest. A successful compile/deployment is not proof of integration or gameplay correctness.
- Preserve licences and attribution. Never claim a step is complete without runtime evidence.
