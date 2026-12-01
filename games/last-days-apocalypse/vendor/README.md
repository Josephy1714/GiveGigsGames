# Last Days: Apocalypse — Babylon.js bundle

Local tree-shaken Babylon.js 9.37.0 modules including `WebGPUEngine` (primary) and `Engine` (WebGL2 fallback), plus `ArcRotateCamera`.

Rebuild from repo root:

```sh
npm install --no-save --package-lock=false @babylonjs/core@9.37.0 esbuild@0.25.12
npx esbuild games/last-days-apocalypse/vendor/babylon-lda.entry.js --bundle --minify --format=esm --target=es2020 --outfile=games/last-days-apocalypse/vendor/babylon-lda.js
```
