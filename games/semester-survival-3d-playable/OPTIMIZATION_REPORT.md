# Semester Survival 3D — Asset Optimization Report

## Result

- Baseline: **6,203,885 bytes** (5.916 MiB), 82 tracked files before optimization.
- Optimized: **3,088,130 bytes** (2.945 MiB), 86 tracked files.
- Saved: **3,115,755 bytes** (**50.22%**).
- The game folder is now approximately **3 MB** without removing the Jay character, authored animations, campus scene, road, fountain, or gameplay source.

## Main asset changes

| Asset | Before | After | Reduction |
|---|---:|---:|---:|
| Jay character GLB | 2,196,476 B | 1,087,316 B | 50.5% |
| UoN campus GLB | 2,521,448 B | 843,200 B | 66.6% |
| Title artwork | 848,039 B | 263,642 B | 68.9% |

- Jay geometry uses glTF quantization while retaining the existing animation clips and rig.
- The campus GLB uses Draco geometry compression.
- Draco's matching WebAssembly decoder and wrapper are bundled locally in `assets/draco/`; the game does not need to fetch the decoder from a third-party CDN.
- Title artwork is WebP at 1280 px wide.

## Verification

- GitHub Actions asset optimization job: **passed**.
- Runner module tests: **87 passed, 0 failed**.
- Jay GLB validation: **passed**.
- Campus GLB validation: **passed**.
- The campus asset regression test still verifies the authored road, ground, and fountain.
- Headless Chromium browser smoke passed: the Three.js renderer reached ready state, WebGL2 initialized, Jay's five authored clips loaded, and no uncaught page errors were reported. Renderer-ready is reached only after the campus GLB loader resolves.
- No other games or catalogue entries were changed.

## Scope and remaining QA

Changes are isolated to the Semester Survival 3D game and its dedicated optimization workflow. The original 2D runner and the rest of GiveGigsGames remain untouched.

The automated module tests, glTF processing, and focused browser asset-load smoke passed. A full visual inspection on physical Android devices and a deployment-preview review remain separate QA steps.
