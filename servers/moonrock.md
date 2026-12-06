# MoonRock multiplayer realm

Launch with Node 22 or later.

```sh
node servers/moonrock.mjs
```

Open the realm on port 4183. For hosting, set `MOONROCK_HOST` and `MOONROCK_PORT` as needed and place `MOONROCK_SAVE_FILE` on private persistent storage. The default save path is `~/.moonrock/realm.json`. Run one server process per save file. Serve the web client and realm API from the same HTTPS origin. The server sets the multiplayer entrypoint marker. The static arcade entrypoint runs the solo campaign.

The current server hosts a 32-player realm. The browser session token retains the character across reloads and server restarts. A disconnected character remains in the realm for two minutes, after which an unprotected logout drops the carried pack. Town banks keep their contents across PvE and PvP deaths.

```sh
node tests/gravegain3dE/campaign.mjs
node tests/gravegain3dE/realm.mjs
node tests/gravegain3dE/server.mjs
```
