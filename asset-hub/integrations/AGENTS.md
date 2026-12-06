# Coding-agent integration contract

Use this contract when a developer asks an AI coding agent to add an Asset Hub resource to a game.

## Before changing the game

1. Search with `search_assets` using the requested asset type, style, engine, and relevant terms.
2. Inspect candidates with `get_asset` and `get_asset_manifest`.
3. Confirm the exact licence and source with `get_attribution`. Never infer redistribution permission from a free download.
4. Check every file's format, size, dependency and total asset size. Prefer the smallest complete set that meets the game requirement.
5. If no suitable hosted asset exists, use an external source only when the catalogue explicitly marks its licence and external delivery URL.

## Integration rules

- Retrieve files using `get_asset_download`. Hosted paths are relative to the Asset Hub checkout.
- Copy only the files needed by the game. Preserve relative paths for glTF dependencies and sprite-sheet metadata.
- Keep the game project's existing directory conventions, import pipeline, naming, and asset references.
- Do not copy the entire Asset Hub library into a game.
- Do not exceed the 2 MB per-file and 8 MB per-asset default budget without explicit approval.
- Do not modify unrelated gameplay, scenes, portal pages, build settings, or other games.
- Keep the original source and required licence/attribution notice in the game project.
- If an asset requires conversion, record the change and retain the original where practical.

## After integration

1. Update only the necessary references and import settings.
2. Run the project's existing validation/build/test commands.
3. Report which asset ID was used, files copied, total size, licence, source, and any adaptations.
4. Show the diff and wait for approval before committing or pushing changes.

## Example task

> Search GiveGigs Asset Hub for a lightweight low-poly wooden crate suitable for my existing Three.js game. Check the source, licence, file sizes and dependencies. Copy only the required files into the game's existing asset directory, preserve all model references, update the relevant scene reference, and run the existing checks. Do not modify unrelated files.
