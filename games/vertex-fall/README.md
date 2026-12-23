# VERTEX: FALL

**Created by Joseph Ombati — Creator & Game Director**

A vertical 3D survival arcade game set inside a colossal energy megastructure. Steer an unstable energy core through rotating cutters, pulse gates, crush shutters and electrical fields. Collect shards, chain near-misses and use abilities to survive deeper sectors.

## Development

This game is being developed independently in the GiveGigsGames fork on `feature/vertex-fall`. It will be added to the main catalogue only after gameplay, responsive behaviour and repository checks have been verified.

Read [DESIGN.md](DESIGN.md) for the full game design, mechanics, art direction, retention systems, technical boundaries and acceptance gates.

## Controls

- **Touch:** drag to steer.
- **Keyboard:** WASD / arrow keys to steer.
- **Q:** Phase Shield.
- **E:** Magnet Core.
- **R:** Time Break.
- **F:** Overdrive.
- **P / Escape:** pause.

## Progress and online features

The preview build uses local browser persistence. Daily challenge seeds and local records can be deterministic, but global leaderboards, accounts and cloud synchronization must not be represented as available until a real backend is integrated and tested.

## Credits

- **Joseph Ombati** — Creator & Game Director.
- Third-party libraries, fonts, audio and any licensed assets will be listed here with their exact sources and licences before release.

## Current implementation

The feature branch now contains the standalone WebGL runtime, touch/keyboard/mouse controls, three run modes, hazard patterns, four active abilities, second-chance recovery, daily seeded challenge, local daily directives, local login streak, XP, shard rewards, cosmetic core collection, responsive layouts, fullscreen and install prompts. This is a local-preview implementation; browser/device verification and online services remain separate release gates.

Global leaderboards, account login, cross-device cloud saves and live tournaments are not included because the current public testing environment does not expose a verified cloud-save or leaderboard API. The interface does not fabricate online players or scores.

## Release status

Preview implementation on `feature/vertex-fall`. Not yet merged to `main` or runtime-verified.
