// ESM loader hooks: redirect the game at Babylon + Havok to the headless stub.
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const STUBS = pathToFileURL(path.join(here, "babylon-stub.mjs")).href;

export async function resolve(specifier, context, next) {
  if (specifier.includes("babylon-lda")) {
    return { url: STUBS, shortCircuit: true };
  }
  if ((specifier === "./physics.js" || specifier.endsWith("/physics.js")) &&
      context.parentURL && context.parentURL.includes("zombie-cave-clearer")) {
    return { url: pathToFileURL(path.join(here, "physics-stub.mjs")).href, shortCircuit: true };
  }
  return next(specifier, context);
}
