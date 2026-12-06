import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  launchWebGLBrowser,
  openGameContext,
  bootAndEnterCity,
  readTelemetry,
  resetTracker,
  releaseAllInputs,
  checkNoRuntimeErrors,
} from "./browser.mjs";
import { startStaticServer } from "./server.mjs";

/** @type {string|null|undefined} undefined = not probed yet */
let cachedFfmpegPath;
let warnedFfmpegMissing = false;

function resolveFfmpeg() {
  if (cachedFfmpegPath !== undefined) return cachedFfmpegPath;

  const candidates = [
    "ffmpeg",
    process.env.FFMPEG_PATH,
    "C:\\ffmpeg\\bin\\ffmpeg.exe",
    "C:\\Program Files\\ffmpeg\\bin\\ffmpeg.exe",
    "C:\\Program Files (x86)\\ffmpeg\\bin\\ffmpeg.exe",
    process.env.LOCALAPPDATA
      ? path.join(process.env.LOCALAPPDATA, "Microsoft", "WinGet", "Links", "ffmpeg.exe")
      : null,
    process.env.USERPROFILE
      ? path.join(process.env.USERPROFILE, "scoop", "shims", "ffmpeg.exe")
      : null,
    process.env.ProgramData
      ? path.join(process.env.ProgramData, "chocolatey", "bin", "ffmpeg.exe")
      : null,
    "/usr/bin/ffmpeg",
    "/usr/local/bin/ffmpeg",
    "/opt/homebrew/bin/ffmpeg",
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (candidate !== "ffmpeg" && !fs.existsSync(candidate)) continue;
    const probe = spawnSync(candidate, ["-version"], {
      encoding: "utf8",
      windowsHide: true,
    });
    if (probe.error || probe.status !== 0) continue;
    cachedFfmpegPath = candidate;
    return cachedFfmpegPath;
  }

  cachedFfmpegPath = null;
  return null;
}

/**
 * Soft-fail: write sibling .mp4 via libx264/yuv420p when ffmpeg is available.
 * @returns {string|null} mp4 path on success
 */
export function maybeTranscodeWebmToMp4(webmPath) {
  if (!webmPath || !fs.existsSync(webmPath)) return null;
  const ffmpeg = resolveFfmpeg();
  if (!ffmpeg) {
    if (!warnedFfmpegMissing) {
      warnedFfmpegMissing = true;
      console.log("  (ffmpeg not found — keeping .webm only; install ffmpeg for sibling .mp4)");
    }
    return null;
  }

  const mp4Path = webmPath.replace(/\.webm$/i, ".mp4");
  try {
    const ff = spawnSync(
      ffmpeg,
      ["-y", "-i", webmPath, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-an", mp4Path],
      { encoding: "utf8", windowsHide: true }
    );
    if (ff.status === 0 && fs.existsSync(mp4Path)) {
      console.log(`  🎥 mp4 ${path.basename(mp4Path)}`);
      return mp4Path;
    }
    const detail = (ff.stderr || ff.stdout || "encode failed").trim().slice(0, 160);
    console.log(`  (ffmpeg mp4 skip: ${detail})`);
  } catch (err) {
    console.log(`  (ffmpeg mp4 skip: ${err?.message || err})`);
  }
  return null;
}

/** Keep named artifacts; drop Playwright hash-named leftovers. */
export function cleanupAnonymousWebms(videoDir) {
  if (!videoDir || !fs.existsSync(videoDir)) return 0;
  let removed = 0;
  for (const name of fs.readdirSync(videoDir)) {
    if (!/\.webm$/i.test(name)) continue;
    if (/-PASS\.webm$/i.test(name)) continue;
    if (/-FAIL\.webm$/i.test(name)) continue;
    if (/^shared-session-.*\.webm$/i.test(name)) continue;
    try {
      fs.unlinkSync(path.join(videoDir, name));
      removed += 1;
      console.log(`  🗑 cleaned ${name}`);
    } catch {
      // ignore locked/missing
    }
  }
  return removed;
}

function finalizeSavedVideo(webmPath, videoDir) {
  if (webmPath && fs.existsSync(webmPath)) {
    console.log(`  🎥 saved ${path.basename(webmPath)}`);
    maybeTranscodeWebmToMp4(webmPath);
  }
  cleanupAnonymousWebms(videoDir);
}

export const ALL_FEATURES = [
  "F01", "F02", "F03", "F04", "F05", "F06", "F07", "F08",
  "F09", "F10", "F11", "F12", "F13", "F14", "F15", "F16",
];

const registry = [];
const registeredIds = new Set();

export function registerTest({ id, tier, features, name, isolation = "shared", contextOptions = null, blockExternal = false, timeoutMs, fn }) {
  if (!id || typeof id !== "string") {
    throw new Error(`Invalid test id: ${id}`);
  }
  if (registeredIds.has(id)) {
    throw new Error(`Duplicate test id registered: ${id}`);
  }
  if (![1, 2, 3, 4].includes(tier)) {
    throw new Error(`Invalid tier (${tier}) for test ${id}`);
  }
  if (!Array.isArray(features) || features.length === 0) {
    throw new Error(`Test ${id} must declare at least one feature tag`);
  }
  for (const f of features) {
    if (!ALL_FEATURES.includes(f)) {
      throw new Error(`Unknown feature tag "${f}" on test ${id}`);
    }
  }
  if (typeof fn !== "function") {
    throw new Error(`Test ${id} missing fn`);
  }

  registeredIds.add(id);
  registry.push({
    id,
    tier,
    features,
    name: name || id,
    isolation,
    contextOptions,
    blockExternal,
    timeoutMs: timeoutMs ?? (tier === 4 ? 60000 : 25000),
    fn,
  });
}

export function getRegistry() {
  return [...registry];
}

export function validateRegistry() {
  const coverage = Object.fromEntries(ALL_FEATURES.map((f) => [f, 0]));
  const tiers = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const t of registry) {
    tiers[t.tier] += 1;
    for (const f of t.features) {
      coverage[f] += 1;
    }
  }
  const missingFeatures = ALL_FEATURES.filter((f) => coverage[f] === 0);
  return {
    total: registry.length,
    tiers,
    coverage,
    missingFeatures,
    valid: registry.length >= 184 && missingFeatures.length === 0 && registeredIds.size === registry.length,
  };
}

export function parseCliArgs(argv) {
  const args = {
    all: false,
    tiers: new Set(),
    filter: null,
    jsonPath: null,
    screenshotsDir: null,
    videoDir: null,
    headed: false,
    selfCheck: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--all") {
      args.all = true;
    } else if (a === "--headed") {
      args.headed = true;
    } else if (a === "--self-check") {
      args.selfCheck = true;
    } else if (a === "--tier") {
      const val = argv[++i];
      if (!val) throw new Error("--tier requires a value");
      for (const part of val.split(",")) {
        const n = Number(part.trim());
        if (![1, 2, 3, 4].includes(n)) throw new Error(`Invalid --tier value: ${part}`);
        args.tiers.add(n);
      }
    } else if (a.startsWith("--tier=")) {
      const val = a.slice("--tier=".length);
      for (const part of val.split(",")) {
        const n = Number(part.trim());
        if (![1, 2, 3, 4].includes(n)) throw new Error(`Invalid --tier value: ${part}`);
        args.tiers.add(n);
      }
    } else if (a === "--filter") {
      const val = argv[++i];
      if (!val) throw new Error("--filter requires a pattern");
      args.filter = val;
    } else if (a.startsWith("--filter=")) {
      args.filter = a.slice("--filter=".length);
    } else if (a === "--json") {
      const val = argv[++i];
      if (!val) throw new Error("--json requires a path");
      args.jsonPath = val;
    } else if (a.startsWith("--json=")) {
      args.jsonPath = a.slice("--json=".length);
    } else if (a === "--screenshots") {
      const val = argv[++i];
      if (!val) throw new Error("--screenshots requires a directory");
      args.screenshotsDir = val;
    } else if (a.startsWith("--screenshots=")) {
      args.screenshotsDir = a.slice("--screenshots=".length);
    } else if (a === "--video") {
      const val = argv[++i];
      if (!val) throw new Error("--video requires a directory");
      args.videoDir = val;
    } else if (a.startsWith("--video=")) {
      args.videoDir = a.slice("--video=".length);
    } else {
      throw new Error(`Unknown CLI argument: ${a}`);
    }
  }

  if (!args.all && args.tiers.size === 0) {
    args.all = true;
  }
  return args;
}

export function buildFilterMatcher(pattern) {
  if (!pattern) return () => true;
  const regexMatch = pattern.match(/^\/(.+)\/([gimsuy]*)$/);
  if (regexMatch) {
    const flags = regexMatch[2].includes("i") ? regexMatch[2] : `${regexMatch[2]}i`;
    const re = new RegExp(regexMatch[1], flags);
    return (t) => re.test(`${t.tier}:${t.id}:${t.features.join(",")}:${t.name}`);
  }
  const needle = pattern.toLowerCase();
  return (t) =>
    `${t.tier}:${t.id}:${t.features.join(",")}:${t.name}`.toLowerCase().includes(needle);
}

async function withTimeout(promise, timeoutMs, label) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`Test timed out after ${timeoutMs}ms (${label})`)),
          timeoutMs
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function runTestSuite(repoRoot, options = {}) {
  const selectedTiers = options.all || !options.tiers?.size ? new Set([1, 2, 3, 4]) : options.tiers;
  const matcher = buildFilterMatcher(options.filter);
  const candidates = registry.filter((t) => selectedTiers.has(t.tier) && matcher(t));

  if (options.filter && candidates.length === 0) {
    console.error(`No tests matched filter: ${options.filter}`);
    return {
      exitCode: 1,
      report: {
        timestamp: new Date().toISOString(),
        browser: null,
        url: null,
        summary: { total: 0, passed: 0, failed: 0, skipped: 0, durationMs: 0 },
        results: [],
        error: `No tests matched filter: ${options.filter}`,
      },
    };
  }

  if (candidates.length === 0) {
    console.error("No tests selected to run.");
    return {
      exitCode: 1,
      report: {
        timestamp: new Date().toISOString(),
        browser: null,
        url: null,
        summary: { total: 0, passed: 0, failed: 0, skipped: 0, durationMs: 0 },
        results: [],
        error: "No tests selected",
      },
    };
  }

  const suiteStart = Date.now();
  const serverHandle = await startStaticServer(repoRoot);
  const needsBrowser = candidates.some((t) => t.isolation !== "none");
  let browserHandle = null;
  let sharedCtx = null;
  let sharedDirty = false;
  const videoDir = options.videoDir
    ? path.resolve(repoRoot, options.videoDir)
    : null;
  // Keep capture modest: full 1280x720 encode + SwiftShader saturates CPU and can stall city boot.
  const videoSize = { width: 960, height: 540 };
  if (videoDir) {
    fs.mkdirSync(videoDir, { recursive: true });
    console.log(`Recording Playwright videos → ${videoDir} (${videoSize.width}x${videoSize.height})`);
  }
  let sharedVideoSeq = 0;

  // Order execution phases: none -> shared -> fresh (ensures at most 1 WebGL context active at once)
  const orderMap = new Map(candidates.map((t, idx) => [t.id, idx]));
  const orderedCandidates = [
    ...candidates.filter((t) => t.isolation === "none"),
    ...candidates.filter((t) => t.isolation === "shared"),
    ...candidates.filter((t) => t.isolation === "fresh"),
  ];

  const closeSharedPage = async (label = "shared-session") => {
    if (sharedCtx) {
      const saveAs = videoDir
        ? path.join(videoDir, `${label}-${String(++sharedVideoSeq).padStart(2, "0")}.webm`)
        : null;
      await sharedCtx.close(saveAs);
      finalizeSavedVideo(saveAs, videoDir);
      sharedCtx = null;
      sharedDirty = false;
    }
  };

  const ensureSharedPage = async () => {
    if (!sharedCtx) {
      sharedCtx = await openGameContext(browserHandle.browser, {
        viewport: { width: 1280, height: 720 },
        clearStorage: true,
        offlineOrigin: serverHandle.baseUrl,
        videoDir,
        videoSize,
      });
      await bootAndEnterCity(sharedCtx.page, serverHandle.baseUrl);
      checkNoRuntimeErrors(sharedCtx.tracker, "shared boot");
      sharedDirty = false;
    } else if (sharedDirty) {
      await releaseAllInputs(sharedCtx.page);
      await sharedCtx.page.evaluate(() => {
        try {
          localStorage.clear();
          document.exitPointerLock?.();
        } catch {
          // ignore
        }
      }).catch(() => {});
      await bootAndEnterCity(sharedCtx.page, serverHandle.baseUrl);
      resetTracker(sharedCtx.tracker);
      sharedDirty = false;
    } else {
      await releaseAllInputs(sharedCtx.page);
      resetTracker(sharedCtx.tracker);
    }
    return sharedCtx;
  };

  const results = [];
  let passed = 0;
  let failed = 0;
  let skipped = 0;

  try {
    if (needsBrowser) {
      browserHandle = await launchWebGLBrowser(repoRoot, { headed: options.headed });
    }

    for (const test of orderedCandidates) {
      if (test.isolation === "fresh" && sharedCtx) {
        await closeSharedPage();
      }
      const t0 = Date.now();
      let status = "passed";
      let errorMsg = null;
      const diagnostics = {};

      let freshHandle = null;
      try {
        if (test.isolation === "none") {
          await withTimeout(
            test.fn({
              repoRoot,
              baseUrl: serverHandle.baseUrl,
              diagnostics,
              screenshotsDir: options.screenshotsDir || null,
            }),
            test.timeoutMs,
            test.id
          );
        } else if (test.isolation === "fresh") {
          await withTimeout(
            (async () => {
              const ctxFactory = (opts = {}) =>
                openGameContext(browserHandle.browser, {
                  viewport: { width: 1280, height: 720 },
                  clearStorage: true,
                  offlineOrigin: serverHandle.baseUrl,
                  videoDir,
                  videoSize,
                  ...opts,
                });
              freshHandle = await ctxFactory({
                ...(test.contextOptions || {}),
                blockExternal: Boolean(test.blockExternal),
              });
              await test.fn({
                repoRoot,
                baseUrl: serverHandle.baseUrl,
                browser: browserHandle.browser,
                page: freshHandle.page,
                context: freshHandle.context,
                tracker: freshHandle.tracker,
                openContext: ctxFactory,
                diagnostics,
                screenshotsDir: options.screenshotsDir || null,
                videoDir,
              });
            })(),
            test.timeoutMs,
            test.id
          );
        } else {
          // shared isolation
          await withTimeout(
            (async () => {
              const session = await ensureSharedPage();
              const preSnap = await readTelemetry(session.page);
              try {
                await test.fn({
                  repoRoot,
                  baseUrl: serverHandle.baseUrl,
                  browser: browserHandle.browser,
                  page: session.page,
                  context: session.context,
                  tracker: session.tracker,
                  markDirty: () => {
                    sharedDirty = true;
                  },
                  diagnostics,
                  screenshotsDir: options.screenshotsDir || null,
                  videoDir,
                });
                checkNoRuntimeErrors(session.tracker, test.id);
              } finally {
                await releaseAllInputs(session.page).catch(() => {});
                if (preSnap !== null) {
                  const postSnap = await readTelemetry(session.page).catch(() => null);
                  if (
                    postSnap &&
                    (postSnap.hp < 95 ||
                      postSnap.wanted > 0 ||
                      postSnap.mode !== "on_foot" ||
                      postSnap.dialogueOpen ||
                      postSnap.campaignMissionIndex > 0 ||
                      Math.hypot(
                        postSnap.playerPos.x - preSnap.playerPos.x,
                        postSnap.playerPos.z - preSnap.playerPos.z
                      ) > 15)
                  ) {
                    sharedDirty = true;
                  }
                }
              }
            })(),
            test.timeoutMs,
            test.id
          );
        }
        passed += 1;
      } catch (err) {
        status = "failed";
        failed += 1;
        errorMsg = err?.message || String(err);
        if (test.isolation === "shared" && sharedCtx) {
          if (sharedCtx.tracker.pageErrors.length || sharedCtx.tracker.consoleErrors.length) {
            sharedDirty = true;
          }
        }
      } finally {
        if (freshHandle) {
          const finalSave = videoDir
            ? path.join(videoDir, `${test.id}-${errorMsg ? "FAIL" : "PASS"}.webm`)
            : null;
          await freshHandle.close(finalSave);
          finalizeSavedVideo(finalSave, videoDir);
          freshHandle = null;
          // Timeout/orphan page ops can kill Chromium under SwiftShader+video; relaunch if needed.
          if (browserHandle?.browser && !browserHandle.browser.isConnected()) {
            console.warn("  ⚠ browser disconnected — relaunching WebGL Chromium");
            await browserHandle.browser.close().catch(() => {});
            browserHandle = await launchWebGLBrowser(repoRoot, { headed: options.headed });
          }
        }
      }

      const durationMs = Date.now() - t0;
      results.push({
        id: test.id,
        tier: test.tier,
        features: test.features,
        name: test.name,
        status,
        durationMs,
        error: errorMsg,
        diagnostics: Object.keys(diagnostics).length ? diagnostics : undefined,
      });

      const icon = status === "passed" ? "PASS" : "FAIL";
      console.log(
        `[${icon}] ${test.id} (T${test.tier} ${test.features.join("+")}) ${test.name} (${durationMs}ms)${
          errorMsg ? ` -> ${errorMsg.split("\n")[0].slice(0, 140)}` : ""
        }`
      );
    }
  } finally {
    await closeSharedPage();
    if (browserHandle?.browser) {
      await browserHandle.browser.close().catch(() => {});
    }
    await serverHandle.close();
    // Sweep any hash-named leftovers left after the last context close.
    cleanupAnonymousWebms(videoDir);
  }

  results.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));

  const totalDurationMs = Date.now() - suiteStart;
  const report = {
    timestamp: new Date().toISOString(),
    browser: browserHandle?.browserLabel || null,
    url: `${serverHandle.baseUrl}/games/gravegain3dD/index.html`,
    summary: {
      total: results.length,
      passed,
      failed,
      skipped,
      durationMs: totalDurationMs,
    },
    results,
  };

  if (options.jsonPath) {
    const absJson = path.resolve(repoRoot, options.jsonPath);
    fs.mkdirSync(path.dirname(absJson), { recursive: true });
    fs.writeFileSync(absJson, JSON.stringify(report, null, 2), "utf8");
  }

  console.log(
    `\nSummary: ${passed}/${results.length} passed, ${failed} failed, ${skipped} skipped in ${(
      totalDurationMs / 1000
    ).toFixed(2)}s`
  );

  const exitCode = failed === 0 && passed > 0 ? 0 : 1;
  return { exitCode, report };
}
