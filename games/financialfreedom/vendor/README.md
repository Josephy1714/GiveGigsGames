# Babylon.js runtime

Financial Freedom uses a local Babylon.js 9.37.0 bundle. The IIFE format lets the neighborhood open from disk as well as from an HTTP host.

To rebuild from the repository root:

```sh
npx esbuild games/financialfreedom/vendor/babylon-neighborhood.entry.js --bundle --minify --format=iife --global-name=FFBabylon --legal-comments=inline --outfile=games/financialfreedom/vendor/babylon-neighborhood.js
```

The source entry uses `@babylonjs/core@9.37.0` and the resulting runtime is committed, so opening the game requires no package installation. See the included Apache 2.0 license and upstream notices.

The separate neighborhood car bundle adapts the stock Potomac GT-99,
Capitol Mag-Sedan, and K-Street Exec SUV from the repository's GraveGain 3dD
vehicle builder. It imports the shared exterior detail kit at build time.

```sh
npx esbuild games/financialfreedom/neighborhood-cars.entry.js --bundle --format=iife --global-name=FFCars --outfile=games/financialfreedom/neighborhood-cars.js
```
