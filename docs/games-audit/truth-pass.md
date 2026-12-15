# Truth pass (static) — 2026-12-15T23:17:55.593Z

68/68 games pass all static gates (entrypoint + <10MB + controls + details entry + info page).

Interactive gates still open for every game: input-changes-state, pause/resume, game-over/restart, zero console errors, mobile viewport, touch controls — via `npm run test:mobile` + `gameplay-tester --game <slug>`.

| check | failing count | slugs |
| --- | --- | --- |
| entrypoint missing | 0 | — |
| ≥10MB package | 0 | — |
| controls missing | 0 | — |
| details entry missing | 0 | — |
| info page missing | 0 | — |
| no shell wiring | 22 | santa-race-war, zombie-cave-clearer, nitro-strikers, gravegainvrA, last-days-apocalypse, gravegain2dF, gravegain2dD, gravegain2dE, ecosystemic-evolver, financialfreedom, battlesharks, gravegain2dC, global-fashion-model-life, gravegain2d, gravegain3d, gravegain3dC, gravegain3dD, gravegain-rpg-podcast-bot, gravegain3dE, template-demo, country-generalizer, semester-survival-runner |
| v2-bridge only | 33 | venturemechanically, serversavershield, assassinanimals, battlesharks2, gravegain2dA, gravegain2dB, gravegain3dA, gravegain1dA, demolichdom, fridgesimulator, discoveramerica, orbitaldrift, soundpainter2, soundpainter, friendslop, gravegain5dA, gravegain4dA, starship-simulator, temple-of-lost-revenue, the-ai-expedition, the-cave-of-bottlenecks, the-lost-city-of-customers, the-madi-ai-universe, the-pipeline-mountain, the-revenue-jungle, the-speed-portal, treasure-hunters, gravegain1d, gravegain1dB, gravegain3dB, gravegain4d, gravegain5d, semester-survival |
| postMessage only | 1 | semester-survival-3d-playable |
