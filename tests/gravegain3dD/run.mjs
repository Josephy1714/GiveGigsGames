import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { parseCliArgs, runTestSuite, validateRegistry } from "./lib/harness.mjs";
import { startStaticServer } from "./lib/server.mjs";
import { buildRoadGraph, MISSIONS } from "../../games/gravegain3dD/city-data.js";
import {
  bootAndEnterCity,
  checkNoRuntimeErrors,
  launchWebGLBrowser,
  openGameContext,
  sampleCanvasStats,
} from "./lib/browser.mjs";
import { captureVisualRubric } from "./lib/screenshots.mjs";

// Load all 4 test tiers into the registry
import "./tiers/tier1-features.mjs";
import "./tiers/tier2-boundaries.mjs";
import "./tiers/tier3-pairwise.mjs";
import "./tiers/tier4-scenarios.mjs";

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..", "..");

async function runNpm(repoRoot, args) {
  const isWin = process.platform === "win32";
  const cmd = isWin ? "cmd.exe" : "npm";
  const fullArgs = isWin ? ["/c", "npm", ...args] : args;
  try {
    // check:offline walks every game folder — allow headroom after a heavy WebGL boot.
    const res = await execFileAsync(cmd, fullArgs, { cwd: repoRoot, timeout: 120000 });
    return { code: 0, stdout: res.stdout, stderr: res.stderr };
  } catch (err) {
    return {
      code: typeof err.code === "number" ? err.code : 1,
      stdout: err.stdout || "",
      stderr: err.stderr || err.message || "",
    };
  }
}

async function runSelfCheck(options) {
  console.log("=== GraveGain3dD E2E Self-Check ===");

  // (a) Registry check: >= 184 unique tests covering all F01..F16
  const reg = validateRegistry();
  console.log(
    `[a] Registry: total=${reg.total}, tiers=${JSON.stringify(reg.tiers)}, missingFeatures=${JSON.stringify(
      reg.missingFeatures
    )}`
  );
  if (!reg.valid) {
    throw new Error(`Registry validation failed: ${JSON.stringify(reg)}`);
  }

  // (a2) Runtime data contracts: vehicle traffic consumes neighbor IDs from
  // every road node, and all mission consumers expect nonempty step arrays.
  const graph = buildRoadGraph();
  const invalidNodes = graph.nodes.filter((node, index) =>
    node.id !== index ||
    !Array.isArray(node.neighbors) ||
    node.neighbors.length === 0 ||
    node.neighbors.some((id) => !Number.isInteger(id) || !graph.nodes[id])
  );
  const invalidMissions = MISSIONS.filter((mission) =>
    !Array.isArray(mission.steps) ||
    mission.steps.length === 0 ||
    mission.steps.some((step) => !Number.isFinite(step.x) || !Number.isFinite(step.z))
  );
  if (invalidNodes.length || invalidMissions.length) {
    throw new Error(
      `Runtime data contract failed: invalidNodes=${invalidNodes.length}, invalidMissions=${invalidMissions.map((m) => m.id).join(",")}`
    );
  }
  console.log(`[a2] Runtime data: roadNodes=${graph.nodes.length}, missions=${MISSIONS.length}, schemas valid`);

  // (a3) Node unit contracts: guns, attachments, lighting, missions, save schema
  const unitRunner = path.join(__dirname, "run-units.mjs");
  const unitRes = spawnSync(process.execPath, [unitRunner], { cwd: REPO_ROOT, encoding: "utf8" });
  if (unitRes.status !== 0) {
    throw new Error(`Unit suite failed:\n${unitRes.stdout || ""}${unitRes.stderr || ""}`);
  }
  console.log("[a3] Node unit suite: guns/attachments/lighting/missions/save-schema OK");

  const syntaxRes = spawnSync(process.execPath, [path.join(__dirname, "syntax-megadetail.unit.mjs")], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  });
  if (syntaxRes.status !== 0) {
    console.warn(
      `[a3b] Megadetail syntax guard FAILED (blocks WebGL boot until source fix):\n${syntaxRes.stdout || ""}${syntaxRes.stderr || ""}`
    );
  } else {
    console.log("[a3b] Megadetail syntax guard OK");
  }

  // (b) Ephemeral HTTP server check: 200 on index.html, 204 on /favicon.ico and /_vercel/insights/script.js
  const server = await startStaticServer(REPO_ROOT);
  try {
    const [idxRes, favRes, vercelRes] = await Promise.all([
      fetch(`${server.baseUrl}/games/gravegain3dD/index.html`),
      fetch(`${server.baseUrl}/favicon.ico`),
      fetch(`${server.baseUrl}/_vercel/insights/script.js`),
    ]);
    console.log(
      `[b] HTTP server (${server.baseUrl}): index=${idxRes.status}, favicon=${favRes.status}, vercel=${vercelRes.status}`
    );
    if (idxRes.status !== 200 || favRes.status !== 204 || vercelRes.status !== 204) {
      throw new Error(
        `Unexpected HTTP statuses: index=${idxRes.status}, favicon=${favRes.status}, vercel=${vercelRes.status}`
      );
    }

    // (c) Playwright + SwiftShader WebGL2 boot & PNG capture
    const { browser, browserLabel } = await launchWebGLBrowser(REPO_ROOT, { headed: options.headed });
    try {
      const ctx = await openGameContext(browser, {
        viewport: { width: 1280, height: 720 },
        clearStorage: true,
        offlineOrigin: server.baseUrl,
      });
      try {
        await bootAndEnterCity(ctx.page, server.baseUrl);
        checkNoRuntimeErrors(ctx.tracker, "self-check boot");
        const hasGL = await ctx.page.evaluate(() => {
          const c = document.getElementById("renderCanvas");
          return Boolean(c && (c.getContext("webgl2") || c.getContext("webgl")));
        });
        const stats = await sampleCanvasStats(ctx.page);
        if (!hasGL || stats.byteLength <= 5000 || stats.stdDev <= 3) {
          throw new Error(
            `WebGL2 self-check failed: hasGL=${hasGL}, bytes=${stats.byteLength}, stdDev=${stats.stdDev}`
          );
        }
        console.log(
          `[c] WebGL2 boot (${browserLabel}): 0 errors, PNG=${stats.byteLength} bytes, stdDev=${stats.stdDev.toFixed(
            2
          )}`
        );
      } finally {
        await ctx.close();
      }
    } finally {
      await browser.close();
    }
  } finally {
    await server.close();
  }

  // (d) Read-only packaging checks: check:size & check:offline
  const sizeRes = await runNpm(REPO_ROOT, ["run", "check:size"]);
  if (sizeRes.code !== 0) {
    throw new Error(`npm run check:size failed: ${sizeRes.stderr}\n${sizeRes.stdout}`);
  }
  const offRes = await runNpm(REPO_ROOT, ["run", "check:offline"]);
  if (offRes.code !== 0) {
    throw new Error(`npm run check:offline failed: ${offRes.stderr}\n${offRes.stdout}`);
  }
  console.log("[d] Packaging checks: check:size=0, check:offline=0");
  console.log("Self-check PASSED.");
  return 0;
}

async function main() {
  let options;
  try {
    options = parseCliArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`CLI argument error: ${err.message}`);
    process.exit(1);
  }

  if (options.selfCheck) {
    try {
      const code = await runSelfCheck(options);
      process.exit(code);
    } catch (err) {
      console.error(`Self-check FAILED: ${err.message}`);
      process.exit(1);
    }
  }

  // Handle pure --screenshots <dir> invocation vs combined --all --screenshots <dir>
  const explicitSuiteFlags = process.argv.slice(2).some(
    (a) => a === "--all" || a === "--tier" || a.startsWith("--tier=") || a === "--filter" || a.startsWith("--filter=") || a === "--json" || a.startsWith("--json=")
  );

  let exitCode = 0;

  if (!options.screenshotsDir || explicitSuiteFlags) {
    const { exitCode: suiteCode } = await runTestSuite(REPO_ROOT, options);
    exitCode = suiteCode;
  }

  if (options.screenshotsDir) {
    console.log(`\nCapturing 22 visual rubric screenshots into ${options.screenshotsDir}...`);
    const shotReport = await captureVisualRubric(REPO_ROOT, options.screenshotsDir, {
      headed: options.headed,
    });
    console.log(`Captured ${shotReport.count}/22 screenshots in ${shotReport.outDir}`);
    if (shotReport.warnings.length > 0) {
      console.log(`Screenshot diagnostics (${shotReport.warnings.length}): ${shotReport.warnings.join(" | ")}`);
    }
    if (shotReport.count !== 22) {
      console.error(`Expected 22 screenshots, got ${shotReport.count}`);
      exitCode = 1;
    }
  }

  process.exit(exitCode);
}

main().catch((err) => {
  console.error("Fatal runner error:", err);
  process.exit(1);
});
