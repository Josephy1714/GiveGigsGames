# Decisions log — GiveGigs 68-game push (Dec 15, 2026)

Source: architect workflow (6 parallel audits + synthesis). Verdicts recorded here;
only Matthew can clear the needs-Matthew rows.

## Decided (no owner input needed — proceed)

- D1. Missing `game-details-data.js` entries: DONE — added 9 (zombie-cave-clearer,
  gridlock-city-escape, gravegainvrA, last-days-apocalypse, gravegain2dF,
  gravegain-rpg-podcast-bot, gravegain3dE, country-generalizer,
  semester-survival-3d-playable). File now 68/68, `node --check` clean.
- D2. `scripts/truth-pass.mjs` added: static per-game gates (entrypoint, <10MB,
  controls, details entry, info page) → `docs/games-audit/truth-pass.json/md`.
  Result: 68/68 static pass.
- D3. Size claim: every game <10MB on disk (check:size exit 0). Grave Gain 3D
  headline figure retired until measured: boot 3.07MB + on-demand stream 30.26MB
  = 33.33MB total; ~38.9MB figure unreproduced (even +2.26MB cross-imported
  babylon-arena.js reaches only ~35.6MB).
- D4. template-demo stays `shelf=hidden` (already set) — not in public catalog.
- D5. ads.txt already live with real publisher ID (pub-3430068432135682, matches
  AdSense tags). llms.txt, robots.txt, sitemap.xml, OG/Twitter/JSON-LD VideoGame
  per game, PWA manifest, analytics events all present.

## Needs Matthew (open)

- M1. AdSense publisher ID: RESOLVED — ads.txt already carries the real ID.
- M2. Relax canonical-shelf-only related-games rule so soundpainter2 /
  gravegain1d show Related games, or keep empty sections?
- M3. Normalize GraveGain title casing catalog-wide (2DC vs `1D` vs 2dF …) +
  align gravegain1d / the-cave-of-bottlenecks game.json to catalog?
- M4. Expand gravegain2dF catalog controls (currently generic but accurate)?
- M5. Fix `renderGuide` double-article ("Open the The Cave of Bottlenecks")?
- M6. Adopt Core Web Vitals budgets in CI, or keep size/entrypoint/smoke gates?
- M7. Shared-vendor migration for three.js / Havok / Babylon (saves MBs, touches
  many games) — schedule as phase 2?
- M8. Valley play hooks (`window.GIVEGIGS_GAME`, seeded RNG, pause/step,
  captureStream, live state feed): no such API/harness exists in repo (searched
  2420 files, 0 hits). If an external Valley harness requires hooks, supply its
  expected hook names; otherwise build shell-side additions in
  `ggg/shell/shell.v1.js` + `games/_shared/shell-adapter.v1.js`.
- M9. The "12 UNKNOWN info pages" and `games-test-results.md` (68 enumerated)
  from the brief: NOT FOUND in repo (git + filesystem search). `_discovery/info`
  already has exactly 68/68 slugs. Resend with file/line pointers if they live
  elsewhere.
- M10. Wont-start repairs: DONE where approved by severity order —
  lastwordszombies + overtake wired to shell-adapter v1 (state/pause/resume/
  restart/getScore + session update/finished hooks, `node --check` clean);
  gravegain3dA got a determinate boot loader (`__ggBootStage` pattern port);
  3dD decoupled from 3dC (vendored `babylon-arena.js` copied byte-identical
  into `games/gravegain3dD/vendor/`, 20 imports rewritten, 0 cross-refs left,
  size 5.34MB <10MB); revenue-dragon + cave game.json CDN refs corrected to
  the jsdelivr fallback the pages actually use; 2dF catalog controls expanded
  (Tab/Enter/Space + farm/raid verbs); gravegain1d title/genre + cave genre
  aligned to catalog; `renderGuide` double-article fixed and verified live in
  regenerated `_discovery` ("Open the Cave of Bottlenecks").
- M11. Pre-existing failures (NOT regressions — zero diff under
  `games/zombie-cave-clearer/`): `test:zombie-sim` + `test:zombie-boot` fail at
  `view.js:497 mesh.getVerticesData is not a function` (stub gap, Node 22).
  `test:zombie-cave-clearer` (units) passes. `test:mobile` cannot run here:
  Playwright chromium_headless_shell missing (`npx playwright install` never
  run). Interactive gates (input/pause/game-over/console-errors/mobile/touch
  per game) remain unverified in this environment.
- M12. 3dD megadetail 404s (FOUND + FIXED while verifying F1): the 3dD
  phase-1/self-check suites failed boot on
  `/games/_stream/gravegain3dD/city-data.js` 404. Root cause: pre-existing
  broken relative imports (`'../city-data.js'`) in
  `games/_stream/gravegain3dD/megadetail/georgetown-row.js` (GEORGETOWN_CANAL)
  and `street-nav.js` (terrainHeight). Fixed to
  `'../../../gravegain3dD/city-data.js'` (targets verified exported).
  New gate `npm run check:stream` (`scripts/check-stream-imports.mjs`,
  wired into `npm run check`) resolves every relative ESM specifier under
  `games/_stream`; currently 0 broken. Phase-1 re-run in flight.
