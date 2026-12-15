# 3dD local Babylon vendor bundle

`babylon-arena.js` is a byte-identical copy of
`games/gravegain3dC/vendor/babylon-arena.js` (Babylon.js subset, ESM, 19 exports).

It was vendored here (Dec 15, 2026) so GraveGain 3dD boots even if 3dC is moved
or renamed — previously all 20 3dD modules imported
`../gravegain3dC/vendor/babylon-arena.js` directly.

To rebuild from upstream instead of copying:

npx esbuild games/gravegain3dD/vendor/babylon-arena.entry.js --bundle --minify --format=esm --target=es2020 --outfile=games/gravegain3dD/vendor/babylon-arena.js

See `babylon-arena.entry.js` for the source entry; upstream license and notices
are in `LICENSE-babylon.md` / `NOTICE-babylon.md` (copied alongside).
