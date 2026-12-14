# GiveGigsGames

An open HTML5 browser-game framework, arcade shell, procedural 3D model library, and automated gameplay testing suite powering **[games.givegigs.com](https://games.givegigs.com/)**.

This repository hosts the **full public testing library** — released games, works in progress, experiments, and previews — separate from the curated catalog at [givegigs.com/games](https://givegigs.com/games/).

> **Build the next game in the arcade.** [Fork GiveGigsGames](https://github.com/mattyjacks/GiveGigsGames), follow [CONTRIBUTING.md](CONTRIBUTING.md), keep every game strictly under **10 MB**, and [open a pull request](https://github.com/mattyjacks/GiveGigsGames/compare). New games, bug fixes, walkthroughs, 3D models, audio, and ideas are welcome.

---

## Quick start — play online, locally, or offline

### 1. Play online right now

Open **[games.givegigs.com](https://games.givegigs.com/)** in any desktop or mobile browser. No account, installation, or build step is required.

### 2. Run the full arcade locally (recommended)

For full `/ggg/*` routes, the **Shared 3D Model Library** (`/models/`), and the **Automated Gameplay Tester & Local Companion Bridge** (`/tester/`), clone or download the repository and run (Node.js 22+):

```sh
npm run tester:bridge
```

Then open <http://127.0.0.1:42069/>. This local server mirrors all hosted `/ggg/*` route rewrites from [`vercel.json`](vercel.json) and enables the Tester Studio's Local Companion Bridge.

If you do not have Node.js installed and only want a static file server, use Python 3:

```sh
python -m http.server 4173
```

Then open <http://localhost:4173/>. On a plain static server, direct files (`/games/<slug>/index.html`, `/tester/`, `/models/`) and query-parameter URLs (`play.html?game=<slug>`, `game.html?game=<slug>`, `ggg-guide.html?game=<slug>`, `roadmap.html?game=<slug>`) work directly, while pretty `/ggg/*` paths require `npm run tester:bridge` or Vercel.

### 3. Play individual games offline (desktop & mobile)

Static games are built with portable relative links so they can run directly from a downloaded copy:

1. Open [GiveGigsGames on GitHub](https://github.com/mattyjacks/GiveGigsGames) and choose **Code → Download ZIP** (or pull the repo).
2. Extract the archive on your computer, Android device, or iPhone/iPad (using the Files app).
3. Open a static game's entrypoint directly — for example, `games/platform-wars/index.html` or `games/gravegain2dD/index.html`.

**Offline & platform caveats:**

- **Arcade shell pages** (`index.html`, `play.html`, `game.html`, `ggg-guide.html`, `roadmap.html`, `models/index.html`, `tester/index.html`) use root-absolute `/...` paths designed for HTTP hosting (`npm run tester:bridge`, `npm run serve`, or Vercel) rather than `file://`.
- **Mobile `file://` support varies**: Android browsers commonly open local `.html` files directly from the Files app; iOS/iPadOS may restrict local file execution and require Safari's share/open flow or a local HTTP server.
- **ES modules & browser APIs**: Titles that use JavaScript ES modules (such as Starship Simulator at [`games/spaceships/index.html`](games/spaceships/index.html)) or browser features blocked on `file://` (such as storage or workers in strict browsers) should be opened over HTTP via `npm run tester:bridge` or `python -m http.server 4173`.
- **Online-only features**: Optional cloud saves, multiplayer, and third-party features require an internet connection.

---

## Arcade features & routes

The hosted Vercel deployment ([`vercel.json`](vercel.json)) and `npm run tester:bridge` expose clear routes for every catalog entry, alongside dedicated tools for browsing 3D assets and testing builds:

| Hosted / Bridge Route | Local Static Equivalent | Purpose |
| :--- | :--- | :--- |
| `/ggg/` (and `/`) | `index.html` | Full searchable game library and save backup/restore manager. |
| `/ggg/play/<slug>` | `play.html?game=<slug>` | Framed game player with Game Info modal, controls summary, fullscreen toggle, and links to Guide, Roadmap, and direct launch. |
| `/ggg/test/<slug>` | `tester/index.html?game=<slug>` | Automated Gameplay Tester & AI Debugger Studio with responsive viewport presets. |
| `/ggg/info/<slug>` | Generated from `game.html` | Game details, runtime requirements, controls, and featured gameplay screenshots. |
| `/ggg/guide/<slug>` | Generated from `ggg-guide.html` | Walkthrough page — embeds the game's authored `guideEntrypoint` when available, or displays a generated starter guide. |
| `/ggg/roadmap/<slug>` | `roadmap.html?game=<slug>` | Living improvement ideas generated from the game's catalog profile (genre, inputs, modes, tags). |
| `/models/` | `models/index.html` | **Shared 3D Model Library** for inspecting and copying procedural Three.js assets. |
| `/tester/` | `tester/index.html` | Standalone Automated Gameplay Tester Studio (catalog games, custom URLs, screen capture, native windows). |

For example, `platform-wars` resolves at `/ggg/play/platform-wars`, `/ggg/test/platform-wars`, `/ggg/info/platform-wars`, `/ggg/guide/platform-wars`, and `/ggg/roadmap/platform-wars`.

The `shelf` field in `games/catalog.json` controls visibility. `canonical` is the default 30-game library, `lab` is visible through the shelf selector, and `hidden` keeps an existing URL available without listing it. The initial shelf uses catalog status, package size, genre coverage, and one representative per overlapping family. The main shelf uses GraveGain 1dA, Moonlit Run, GraveGain 3dA, GraveGain 4dA and GraveGain 5dA, plus Semester Survival 3D, Sound Painter 2 and BattleSharks. Fight of Farms is in the Lab during its preview.

`npm run catalog:build` generates the offline catalog, discovery pages, sitemap, and `llms.txt`. Submit `https://games.givegigs.com/sitemap.xml` to Search Console and Bing after verifying it on the deployed site.

The service worker caches the library and recently requested game files on HTTPS and localhost. Game files enter the cache as the browser loads them, so a title may require a connection for stages or assets it hasn't loaded yet. Earth Criminal Simulator's runtime is served over the network. To disable offline caching in a deployment, set `enabled` to `false` in `sw.js` so the worker clears its caches and unregisters.

The Vercel Analytics pilot emits `game_card_click` from the library and `game_start`, `first_input`, `alive_30s`, `game_over`, `replay`, and share events from Neon Breaker. Custom events require a Vercel plan that supports them. Verify the event counts in the deployed project's Analytics tab before using them to rank games.

Daily Game rolls over at midnight Eastern. Starting December 15, 2026, it cycles through CountryGeneralizer, AI Whack-a-Mole, Neon Snake, GRIDLOCK City Escape, and Neon Breaker in that order. Each date has a fixed seed and one saved result per browser. The previous seven dates are available for practice. Daily results are included in the library's existing save backup, and streaks are rebuilt from those results. Run `node --test tests/daily-game.test.mjs` to check the rotation and rollover.

Weekly challenges change on Monday at midnight Eastern. The first eight targets are provisional until player results support calibration. Playlist pages under `/collections/<id>` use the order in `games/catalog.json`. The passport tracks curated library coverage, genres, collection stamps, and earned badges. Local weekly and passport saves are included in the library backup. Run `node --test tests/arcade-progress.test.mjs` to check the weekly rollover and badge rules.

### Shared arcade player v1

The Play route loads `ggg/shell/shell.v1.js` and `shell.v1.css`. The first adapters cover Neon Breaker, Neon Snake, Neon Invaders, Neon Racer, Neon Void Runner, AI Whack-a-Mole, GRIDLOCK, Platform Wars, Santa Survivors, and The Revenue Dragon.

Games opt in with `games/_shared/shell-adapter.v1.js`. Call `GGGShellAdapter.connect(slug, adapter)` after game initialization. Provide a `state()` method and add pause, resume, restart, mute, and settings methods where supported. Call the returned session’s `update("start" | "pause" | "resume")` after transitions and `finished({ score, unit, legacyBest, detail })` when a run ends. The adapter returns no session in standalone pages, so retain the game's own controls. Keep Daily result cards, campaign progression, and local multiplayer result screens in the game where they provide mode-specific actions.

The shell stores shared audio settings in `arcade:settings` and normal-run bests in `arcade:<slug>:best`. Both are included in backups. The shell's expanded audio and motion settings currently apply to Neon Breaker. Other adapters expose the controls their games implement.

The optional online leaderboard service uses Supabase for daily, weekly, all-time, and friend-link boards. See [the leaderboard runbook](servers/leaderboards.md) for deployment, moderation, and verification.

### Catalog search, filtering & sorting

The main library (`index.html`) defaults to a **Grid** layout (10 games per page with **Show 10 more** and **Show all** controls) and includes a **List** toggle, plus:

- **Typo-tolerant search** across game titles, genres, descriptions, and tags.
- **Sort options**: Featured first, Recently Updated, File size · largest first, Title A–Z, Genre A–Z, Tag A–Z, Most tags, and Fewest tags.
- **Collection filter**: All games, Favorites, Recently played, and Downloadable browser games (`runtimeType: "static"`).
- **Input & mode filters**: Filter by `touch`, `keyboard`, or `gamepad`, and by `solo` or `multiplayer`.
- **Multi-tag picker**: Search tags and match **any** or **all** selected tags.

### Shared 3D Model Library (`/models/`)

Open [`models/index.html`](models/index.html) (or `/models/` when served) to browse procedural Three.js models collected from across GiveGigsGames — characters, enemies, weapons, spaceships, worlds, and 4D/abstract geometry:

- Search and filter by **game** or **category**.
- Click any model to open the interactive 3D inspector (**Auto-Rotate**, **Wireframe**, **Reset View**, and an **Animation** selector for rigged models).
- Copy the standalone `build(THREE)` function directly into your own game or project.

### Local saves, backup & restore

**`games.givegigs.com` is a public testing environment: it has no user accounts, cloud saves, or cross-device sync.** Progress is saved in the current browser's `localStorage` and is scoped to that browser origin.

On the home page under **Back up or restore game saves**:

- Download individual `localStorage` entries as structured `.txt` files (`givegigsgames-save` format), or click **Download all saves** to export `givegigsgames-backup.txt` (`givegigsgames-backup` format).
- Upload saved `.txt` or `.json` files later to restore them in the current browser through an interactive confirmation dialog (entries matching existing keys remain unchecked by default so you do not overwrite progress accidentally). Reload the game after restoring.

### Universal gamepad support

[`games/_shared/gamepad-adapter.js`](games/_shared/gamepad-adapter.js) is wired into the arcade shell and into static games (loaded automatically via [`games/_shared/game-select.js`](games/_shared/game-select.js)), mapping standard controller sticks, D-pad, buttons, and cursor emulation to keyboard and pointer events.

---

## Automated Gameplay Tester & AI Debugger Studio (`/tester/`)

Open `/tester/` (or `/ggg/test/<slug>`) on the web or locally to playtest and debug any GiveGigsGames title, any arbitrary web game URL, or any desktop game window:

- **100% offline — zero API keys required**: Run deterministic tests using per-game playbooks, reflex drivers, **GiveGigs BotScript** JSON rules, and DOM/canvas heuristics.
- **Bring Your Own API Key (BYOK)**: Connect **OpenRouter**, **OpenAI**, **Google Gemini**, **DeepSeek**, any **Custom OpenAI-compatible** endpoint, or local **Ollama / LM Studio**. API keys stay in your browser (`sessionStorage` or optional `localStorage`) and are sent directly to your chosen provider.
- **Multiple target modes**:
  1. **Catalog / Web Game (Iframe)** with viewport presets (`390×844` phone portrait, `844×390` phone landscape, `768×1024` tablet, `1280×720` desktop) and a live bot cursor & heatmap overlay.
  2. **Custom Web Game URL** for any `http://` or `https://` game.
  3. **Screen / Window Capture** (`getDisplayMedia`) to inspect and test any external browser tab or desktop window visually.
  4. **Local Native Bridge** (`npm run tester:bridge` + [`scripts/input_sim.py`](scripts/input_sim.py) on Windows) for Win32 desktop game input, window screenshots, and static source-code auditing.
- **Five Studio panels**:
  - **Auto-Tester & API Key**: Target/driver controls, foveated vision (640×360 overview + detail crops), adaptive tick timing, live reasoning, and console log.
  - **Vision & Timeline**: Frame scrubber with captured overview frames and detail crops.
  - **Bugs, Audits & Fixer**: Automated live DOM/WebGL/asset/overflow audit, bridge static source audit, AI fix suggestions, ready-to-paste **AI Mega-Prompt** generator, and Markdown/JSON session export.
  - **Replays, BotScript & State**: Record/replay/export/import action sequences, save/restore `localStorage` checkpoints, and edit deterministic BotScript presets.
  - **25 AI QA Plays**: Curated QA and creative analysis prompts with BYOK or offline fallback.

### CLI & Bridge commands

```sh
npm run tester:bridge                                           # Serve arcade + /ggg/* routes + Local Bridge on http://127.0.0.1:42069
npm run tester:self-test                                        # Run unit/integration checks on tester engines
node scripts/gameplay-tester.mjs --game gravegain2dD --steps 8  # Run headless Playwright gameplay test on a catalog game
node scripts/gameplay-tester.mjs --url https://example.com/game --steps 8
node scripts/gameplay-tester.mjs --audit gravegain2dD           # Run static source-code audit on a local game folder
node scripts/gameplay-tester.mjs --native "Window Title" --steps 8
```

---

## Repository layout

| Path | Description |
| :--- | :--- |
| [`games/catalog.json`](games/catalog.json) | Source-of-truth game catalog (slugs, metadata, tags, inputs, modes, entrypoints, guides, screenshots). |
| [`games/catalog-data.js`](games/catalog-data.js) | Auto-generated JS catalog (including computed `packageBytes`) so the arcade loads without `fetch`. |
| `games/<slug>/` | Self-contained static game folders (each strictly under 10,000,000 bytes). |
| `games/_shared/` | Centrally maintained arcade UI bridge ([`game-select.js`](games/_shared/game-select.js), [`game-interface.css`](games/_shared/game-interface.css), [`gamepad-adapter.js`](games/_shared/gamepad-adapter.js)). |
| `games/shared/` & `games/html/` | Centrally maintained shared game runtimes, audio engines, UI helpers, and vendor libraries (such as Three.js). |
| `games/images/screenshots/` | Featured gameplay screenshots referenced by `featuredScreenshots`. |
| [`models/`](models/index.html) | Shared 3D Model Library UI and procedural Three.js model catalog ([`models/catalog.js`](models/catalog.js)). |
| [`templates/vanilla-game/`](templates/vanilla-game/) | Minimal plain HTML/CSS/JS starter template for new games. |
| [`tester/`](tester/index.html) | Automated Gameplay Tester & AI Debugger Studio frontend and `tester/engine/` modules. |
| `scripts/` | Catalog generator, CI validation checks, Playwright smoke test, gameplay tester CLI/bridge, and GiveGigs sync script. |
| [`vercel.json`](vercel.json) | Redirect and rewrite rules for `/ggg/*` routes and HTTP cache revalidation for files under `/games/` so browsers can reuse unchanged game files. |
| `backup/mjgames1/` | Gitignored local snapshot directory (not tracked or published). |

---

## Development scripts & syncing to GiveGigs

Tooling requires **Node.js 22+** (Python 3 is optional for `npm run serve` and native Win32 bridge input).

```sh
npm run catalog:build   # Regenerate games/catalog-data.js from games/catalog.json
npm run check           # Verify catalog freshness + size limits + offline relative paths & assets
npm run check:size      # Check every static game folder is strictly under 10,000,000 bytes
npm run check:offline   # Check portable relative links and local HTML asset resolution
npm run test:mobile     # Open catalog play routes at phone width and exercise selected touch controls
npm run serve           # Start a basic Python static server on port 4173
```

The smoke suite uses Playwright. Set `ARCADE_BROWSER` to `firefox` or `webkit` to test another engine, `ARCADE_SMOKE_ORIENTATION=landscape` for a shorter phone viewport, `ARCADE_SMOKE_INPUT=desktop` for mouse and keyboard, or `ARCADE_SMOKE_GAMES` to a comma-separated list of game slugs for a focused run.

### Syncing to the GiveGigs Next.js app

GiveGigs can mirror `games/` and `games/catalog.json` directly into its Next.js repository (`public/games/` and `src/lib/games-catalog.generated.json`) using [`scripts/sync-to-givegigs.mjs`](scripts/sync-to-givegigs.mjs):

```sh
node scripts/sync-to-givegigs.mjs /path/to/GiveGigs/v7
```

Set `NEXT_PUBLIC_GAMES_ORIGIN` in GiveGigs when hosting the game runtime on a separate origin.

---

### Deploy, rollback and accounts

- **Deploy**: Vercel builds every push to the `main` branch of [mattyjacks/GiveGigsGames](https://github.com/mattyjacks/GiveGigsGames) with `npm run catalog:build` as the build command ([`vercel.json`](vercel.json)). Pushing is the deploy; there is no manual upload step.
- **Rollback**: In Vercel → Deployments, promote the last known-good deployment (Instant Rollback), or check out that commit and run `npx vercel --prod`.
- **Secrets**: none in this repository. The arcade shell and the three showcase pages ship no keys; the Tester's BYOK provider keys stay in the visitor's own browser storage.
- **Accounts**: the Vercel project, the `games.givegigs.com` domain and Vercel Web Analytics belong to the repository owner. Game saves live only in each visitor's browser — there is no database or server-side state to back up.

### Showcase redesign (November 2026)

The game library, the 3D model library and the devtools screens were rebuilt around bigger game art and far less interface chrome. Tokens and components are documented in [`docs/redesign/DESIGN.md`](docs/redesign/DESIGN.md); the audit, test plan and test report are in the same folder.

---

## Contributing, privacy, analytics & licensing

- **Contribute**: Read [CONTRIBUTING.md](CONTRIBUTING.md), copy [`templates/vanilla-game/`](templates/vanilla-game/), and [open a pull request](https://github.com/mattyjacks/GiveGigsGames/compare). Have a pitch or bug? [Open an issue](https://github.com/mattyjacks/GiveGigsGames/issues/new/choose).
- **Legal & Privacy**: Review the [Terms of Use](terms.html) and [Privacy Policy](privacy.html) for details on per-game licenses, browser-local storage, and third-party requests.
- **Analytics**: Vercel Web Analytics is wired into the arcade HTML pages and activates only on hosted HTTP/HTTPS deployments with Analytics enabled in Vercel (`file://` and `localhost`/`127.0.0.1` sessions are excluded).
- **Public visibility**: Every tracked file in this repository is publicly readable, including previews and experiments. Review all code, third-party assets, and license notices before merging.

## Rebuilding Ecosystemic Evolver

The arcade ships the browser bundle under `games/ecosystemic-evolver/`. The game source lives in `website-dev/mattyjacks7`. Install that project's dependencies and install esbuild 0.25.12 in this arcade checkout with `npm install --no-save --package-lock=false esbuild@0.25.12`. Then run `node scripts/build-ecosystemic-evolver.mjs` followed by `npm run catalog:build`. The build script accepts a source directory as its first argument when the repositories are not siblings. Include the updated game bundle and catalog in the same change.
