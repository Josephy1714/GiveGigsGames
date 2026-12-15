# Arcade localStorage keys

Namespace prefix used by the shared shell and library: `arcade:` and legacy `gg:` dual-read where noted.

| Key | Owner | Shape |
| --- | --- | --- |
| `arcade:settings` | shell | `{ muted, musicVol, sfxVol, reduceMotion, screenShake, … }` |
| `arcade:favorites` / `gg:favorites` | library | slug array |
| `arcade:recents` / `gg:recents` | library | `[{ slug, at }]` |
| `arcade:<slug>:best` | shell / games | `{ v, score, at, stats? }` |
| `arcade:<slug>:save` | game | `{ v, updatedAt, data }` |
| `arcade:daily` / `gg:daily:*` | daily-game | date, slug, streak, freezes |
| `arcade:profile` | library | favorites, passport, achievements |

Rules: never wipe existing favorites/recents/saves on migrate; dual-read old keys; games write new state through shell helpers when adopted.
