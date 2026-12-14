# Online leaderboards

`/api/scores` serves Neon Snake, AI Whack-a-Mole, Treasure Hunters, Neon Breaker, and GRIDLOCK. GRIDLOCK ranks the highest campaign stage cleared. The public boards roll over at midnight Eastern and Monday midnight Eastern. Friends boards are accessible to anyone with their share link.

Apply [the migration](leaderboards.sql) from the Supabase SQL editor. Supply these server-only Vercel variables for the intended environment.

- `LEADERBOARD_SUPABASE_URL` holds the HTTPS project URL.
- `LEADERBOARD_SUPABASE_SERVICE_KEY` holds the server-only service role key.
- `LEADERBOARD_SECRET` holds an independent random secret of at least 32 characters. It signs per-run tokens and salts network and browser hashes.
- Set `LEADERBOARD_ENABLED=0` for a planned outage. Replay and local results remain available while the service is offline.

Review the request volume and row counts in the hosting and database dashboards. Use `node --test tests/leaderboards.test.mjs` for the API contract. In a deployed preview, start each game from Play, complete a qualifying run, post under a recognizably labeled test name, and verify it appears in Today, This week, All time, and a fresh browser using a Friends link. Public boards can take 30 seconds to refresh. Remove the test rows after the preview.

The caps in [leaderboard-config.json](leaderboard-config.json) are provisional. Calibrate them from representative legitimate runs before rollout. Tokens, score caps, and duration checks deter casual spam. The browser supplies the score, so the board cannot independently verify how it was earned.

Review flagged or hidden rows in Supabase using `gg_game_scores`. Reports appear in `gg_score_reports`. Three distinct reporting hashes hide a row. To restore an approved row, clear its reports and set `hidden` and `flagged` to false in the same transaction. To remove a row, delete its score by UUID. Its reports are removed automatically.

Public API responses expose rank, display name, score, score UUID, and submission time. Raw addresses and user-agent strings are not written to the database. The shipped SQL keeps all valid scores, including results used to calculate all-time and friend rankings. Older submission-rate rows can be pruned independently.

```sql
delete from public.gg_score_submissions
where created_at < now() - interval '7 days';
```
