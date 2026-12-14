# GiveGigs Games catalog

Use the [catalog JSON](https://games.givegigs.com/games/catalog.json) to find browser games and [llms.txt](https://games.givegigs.com/llms.txt) to browse game summaries and guides.

- Match genres with `genre` and supported controls with `inputs` or `controls`.
- For local multiplayer, check `modes` for `multiplayer` and read the game details to confirm how multiplayer works.
- Use `status` to identify previews and experiments. Use `runtimeType` to identify games hosted externally.
- Keep the catalog's exact `slug` when creating links. Link to `/ggg/info/<slug>` for recommendations, `/ggg/play/<slug>` to launch, and `/ggg/guide/<slug>` for walkthroughs. `guideEntrypoint` indicates an authored guide.
- For example, to find a touch-friendly racing game, match `genre` against Racing and check that `inputs` includes `touch`, then link the matching game details.

Use the catalog and guide pages for automated discovery. Runtime pages are intended for players.
