import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createRequire } from "node:module";

export const SWIFTSHADER_ARGS = [
  "--use-gl=angle",
  "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader",
  "--enable-webgl",
  "--ignore-gpu-blocklist",
];

export function resolvePlaywright(repoRoot) {
  const require = createRequire(import.meta.url);
  const candidates = [];
  if (process.env.ARCADE_PLAYWRIGHT_PATH) {
    candidates.push(process.env.ARCADE_PLAYWRIGHT_PATH);
  }
  candidates.push("playwright");
  candidates.push(path.resolve(repoRoot, "..", "GiveGigs", "v7", "node_modules", "playwright"));

  for (const candidate of candidates) {
    try {
      const mod = require(candidate);
      if (mod?.chromium) return mod;
    } catch {
      // try next candidate
    }
  }
  throw new Error(
    `Unable to resolve Playwright from any candidate: ${candidates.join(", ")}`
  );
}

export function resolveBrowserExecutable(chromium) {
  try {
    const defaultPath = chromium.executablePath?.();
    if (defaultPath && fs.existsSync(defaultPath)) {
      return { executablePath: defaultPath, label: "playwright-chromium" };
    }
  } catch {
    // fallback below
  }

  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    const msPlaywright = path.join(localAppData, "ms-playwright");
    if (fs.existsSync(msPlaywright)) {
      for (const entry of fs.readdirSync(msPlaywright)) {
        if (!entry.startsWith("chromium")) continue;
        for (const sub of ["chrome-win", "chrome-win64"]) {
          const exe = path.join(msPlaywright, entry, sub, "chrome.exe");
          if (fs.existsSync(exe)) {
            return { executablePath: exe, label: `ms-playwright:${entry}` };
          }
        }
      }
    }
  }

  const fallbacks = [
    { path: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", label: "chrome" },
    { path: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", label: "msedge" },
  ];
  for (const fb of fallbacks) {
    if (fs.existsSync(fb.path)) {
      return { executablePath: fb.path, label: fb.label };
    }
  }

  throw new Error("No Chromium/Chrome/Edge executable found for Playwright WebGL launch.");
}

export async function launchWebGLBrowser(repoRoot, options = {}) {
  const playwright = resolvePlaywright(repoRoot);
  const { executablePath, label } = resolveBrowserExecutable(playwright.chromium);
  const browser = await playwright.chromium.launch({
    headless: !options.headed,
    executablePath,
    args: [...SWIFTSHADER_ARGS],
  });
  return { browser, browserLabel: label, playwright };
}

export function createErrorTracker() {
  return {
    pageErrors: [],
    consoleErrors: [],
    consoleWarnings: [],
    failedRequests: [],
    httpErrors: [],
    externalRequests: [],
  };
}

export function resetTracker(tracker) {
  tracker.pageErrors.length = 0;
  tracker.consoleErrors.length = 0;
  tracker.consoleWarnings.length = 0;
  tracker.failedRequests.length = 0;
  tracker.httpErrors.length = 0;
  tracker.externalRequests.length = 0;
}

export async function aimCrosshairAt(page, target) {
  // The chase camera moves as the player turns, so correct against the rendered sight line.
  for (let i = 0; i < 6; i++) {
    const aligned = await page.evaluate((point) => {
      const game = window.GraveGainGame;
      const { playerYaw, playerPitch } = game();
      const { origin, direction } = game.getAimRay();
      const x = point.x - origin.x;
      const y = point.y + 1.1 - origin.y;
      const z = point.z - origin.z;
      const yaw = Math.atan2(x, z) - Math.atan2(direction.x, direction.z);
      const yawError = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      const pitchError = Math.atan2(-y, Math.hypot(x, z)) - Math.atan2(-direction.y, Math.hypot(direction.x, direction.z));
      if (Math.hypot(yawError, pitchError) < 0.02) return true;
      game.setAim(playerYaw + yawError, playerPitch + pitchError);
      return false;
    }, target);
    if (aligned) return true;
    await waitForAnimationFrames(page, 2);
  }
  return false;
}

export function checkNoRuntimeErrors(tracker, label = "") {
  const issues = [];
  if (tracker.pageErrors.length) issues.push(`pageErrors: ${tracker.pageErrors.join(" | ")}`);
  if (tracker.consoleErrors.length) issues.push(`consoleErrors: ${tracker.consoleErrors.join(" | ")}`);
  if (tracker.failedRequests.length) issues.push(`failedRequests: ${tracker.failedRequests.join(" | ")}`);
  if (tracker.httpErrors.length) issues.push(`httpErrors: ${tracker.httpErrors.join(" | ")}`);
  if (tracker.externalRequests.length) issues.push(`externalRequests: ${tracker.externalRequests.join(" | ")}`);
  if (issues.length > 0) {
    throw new Error(`Runtime errors${label ? ` (${label})` : ""}: ${issues.join("; ")}`);
  }
}

export async function openGameContext(browser, options = {}) {
  const {
    viewport = { width: 1280, height: 720 },
    hasTouch = false,
    clearStorage = true,
    initScript = null,
    offlineOrigin = null,
    blockExternal = false,
    videoDir = null,
    videoSize = null,
  } = options;

  const contextOptions = { viewport, hasTouch };
  if (videoDir) {
    contextOptions.recordVideo = {
      dir: videoDir,
      size: videoSize || { width: viewport.width || 1280, height: viewport.height || 720 },
    };
  }
  const context = await browser.newContext(contextOptions);
  if (clearStorage) {
    await context.addInitScript(() => {
      try {
        localStorage.clear();
      } catch {
        // ignore
      }
    });
  }
  if (initScript) {
    await context.addInitScript(initScript);
  }

  const page = await context.newPage();
  const heldKeys = new Set();
  const heldMouse = new Set();
  const origKeyDown = page.keyboard.down.bind(page.keyboard);
  const origKeyUp = page.keyboard.up.bind(page.keyboard);
  const origMouseDown = page.mouse.down.bind(page.mouse);
  const origMouseUp = page.mouse.up.bind(page.mouse);
  page.keyboard.down = async (key, opts) => {
    heldKeys.add(key);
    return origKeyDown(key, opts);
  };
  page.keyboard.up = async (key) => {
    heldKeys.delete(key);
    return origKeyUp(key);
  };
  page.mouse.down = async (opts) => {
    heldMouse.add(opts?.button || "left");
    return origMouseDown(opts);
  };
  page.mouse.up = async (opts) => {
    heldMouse.delete(opts?.button || "left");
    return origMouseUp(opts);
  };
  page._heldInputs = { heldKeys, heldMouse };
  const tracker = createErrorTracker();
  page._errorTracker = tracker;

  if (offlineOrigin && blockExternal) {
    await page.route("**/*", (route) => {
      const url = route.request().url();
      if (
        url.startsWith(offlineOrigin) ||
        url.startsWith("data:") ||
        url.startsWith("blob:") ||
        url.startsWith("about:")
      ) {
        return route.continue();
      }
      tracker.externalRequests.push(url);
      return route.abort("blockedbyclient");
    });
  } else if (offlineOrigin) {
    page.on("request", (req) => {
      const url = req.url();
      if (
        !url.startsWith(offlineOrigin) &&
        !url.startsWith("data:") &&
        !url.startsWith("blob:") &&
        !url.startsWith("about:")
      ) {
        tracker.externalRequests.push(url);
      }
    });
  }

  page.on("pageerror", (err) => {
    tracker.pageErrors.push(err?.message || String(err));
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      tracker.consoleErrors.push(msg.text());
    } else if (msg.type() === "warning") {
      tracker.consoleWarnings.push(msg.text());
    }
  });
  page.on("requestfailed", (req) => {
    const url = req.url();
    const errText = req.failure()?.errorText || "failed";
    if (!offlineOrigin || url.startsWith(offlineOrigin)) {
      tracker.failedRequests.push(`${url} (${errText})`);
    }
  });
  page.on("response", (res) => {
    if (res.status() >= 400) {
      const url = res.url();
      if (!offlineOrigin || url.startsWith(offlineOrigin)) {
        tracker.httpErrors.push(`${res.status()} ${url}`);
      }
    }
  });

  return {
    context,
    page,
    tracker,
    async close(saveAsPath = null) {
      const video = videoDir ? page.video() : null;
      await context.close().catch(() => {});
      if (!video) return null;
      if (saveAsPath) {
        try {
          await video.saveAs(saveAsPath);
          await video.delete().catch(() => {});
          return fs.existsSync(saveAsPath) ? saveAsPath : null;
        } catch {
          // Video may be empty if the page never painted; ignore.
          // Leave hash-named file for harness cleanupAnonymousWebms if present.
          return null;
        }
      }
      await video.delete().catch(() => {});
      return null;
    },
  };
}

export async function waitForAnimationFrames(page, count = 2) {
  await page.evaluate(
    (n) =>
      new Promise((resolve) => {
        let rem = Math.max(1, n);
        const step = () => {
          rem -= 1;
          if (rem <= 0) resolve();
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
    count
  );
}

export async function bootAndEnterCity(page, baseUrl, options = {}) {
  // Software WebGL keeps landmarks and colliders with lighter street dressing.
  const bootQuery = options.bootQuery ?? "lite=1";
  const url = `${baseUrl}/games/gravegain3dD/index.html${bootQuery ? `?${bootQuery}` : ""}`;
  const bootTimeoutMs = options.bootTimeoutMs ?? 60000;
  const hudTimeoutMs = options.hudTimeoutMs ?? 30000;
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForSelector("#start-btn", { state: "attached", timeout: 20000 });
  // Playwright: pageFunction, arg, options — options must be the 3rd argument.
  await page.waitForFunction(
    () => {
      const start = document.getElementById("start-btn");
      const graphicsError = document.getElementById("graphics-status");
      return (start && !start.disabled) || (graphicsError && !graphicsError.classList.contains("hidden"));
    },
    undefined,
    { timeout: bootTimeoutMs }
  );
  const graphicsFailure = await page.evaluate(() => {
    const status = document.getElementById("graphics-status");
    return status && !status.classList.contains("hidden") ? status.innerText : "";
  });
  if (graphicsFailure) {
    const warnings = page._errorTracker?.consoleWarnings?.slice(-6).join(" | ");
    throw new Error(`3D game startup failed: ${graphicsFailure.replace(/\s+/g, " ").trim()}${warnings ? ` (browser warnings: ${warnings})` : ""}`);
  }
  if (typeof options.beforeStart === "function") {
    await options.beforeStart(page);
  }
  // Character creation gates the title menu: accept defaults and enter.
  const creationVisible = await page.evaluate(() => {
    const el = document.getElementById("creation");
    return !!el && !el.classList.contains("hidden");
  });
  if (creationVisible) {
    await page.click("#creation-enter");
  }
  await page.click("#start-btn");
  await page.waitForSelector("#hud:not(.hidden)", { timeout: hudTimeoutMs });
  await waitForAnimationFrames(page, options.framesAfterStart ?? 2);
  return readTelemetry(page);
}

export async function readTelemetry(page) {
  return page.evaluate(() => {
    const g = window.GraveGainGame;
    if (g === undefined || g === null) return null;
    const val = typeof g === "function" ? g() : g;
    return val ? JSON.parse(JSON.stringify(val)) : null;
  });
}

export async function requireTelemetry(page, detail = "") {
  const snap = await readTelemetry(page);
  if (!snap) {
    throw new Error(
      `window.GraveGainGame telemetry is missing (expected M1-M4 telemetry contract)${detail ? ` — ${detail}` : ""}`
    );
  }
  return snap;
}

export async function waitForCondition(fn, timeoutMs = 4000, intervalMs = 80, label = "condition") {
  const deadline = Date.now() + timeoutMs;
  let lastVal = null;
  while (Date.now() <= deadline) {
    lastVal = await fn();
    if (lastVal) return lastVal;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`Timed out after ${timeoutMs}ms waiting for ${label} (last=${JSON.stringify(lastVal)})`);
}

export async function releaseAllInputs(page) {
  const held = page._heldInputs;
  if (held) {
    for (const k of [...held.heldKeys]) {
      await page.keyboard.up(k).catch(() => {});
    }
    for (const btn of [...held.heldMouse]) {
      await page.mouse.up({ button: btn }).catch(() => {});
    }
    return;
  }
  for (const k of ["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "Space"]) {
    await page.keyboard.up(k).catch(() => {});
  }
}

// Pure-Node PNG decoder (8-bit RGB/RGBA) for opaque-box pixel buffer inspection
export function decodePngBuffer(pngBuffer) {
  const sig = "89504e470d0a1a0a";
  if (!Buffer.isBuffer(pngBuffer) || pngBuffer.length < 24) {
    throw new Error("Invalid PNG buffer");
  }
  if (pngBuffer.subarray(0, 8).toString("hex") !== sig) {
    throw new Error("Buffer does not start with PNG signature");
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];

  while (offset + 8 <= pngBuffer.length) {
    const length = pngBuffer.readUInt32BE(offset);
    const type = pngBuffer.subarray(offset + 4, offset + 8).toString("ascii");
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd > pngBuffer.length) break;

    const chunkData = pngBuffer.subarray(dataStart, dataEnd);
    if (type === "IHDR") {
      width = chunkData.readUInt32BE(0);
      height = chunkData.readUInt32BE(4);
      bitDepth = chunkData[8];
      colorType = chunkData[9];
    } else if (type === "IDAT") {
      idatChunks.push(chunkData);
    } else if (type === "IEND") {
      break;
    }
    offset = dataEnd + 4; // skip CRC
  }

  if (!width || !height || bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`Unsupported PNG format: ${width}x${height} depth=${bitDepth} colorType=${colorType}`);
  }

  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const pixels = Buffer.alloc(width * height * 4);

  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
  };

  let inPos = 0;
  const prevRow = Buffer.alloc(stride);
  const currRow = Buffer.alloc(stride);

  for (let y = 0; y < height; y++) {
    const filter = raw[inPos++];
    for (let i = 0; i < stride; i++) {
      const x = raw[inPos++];
      const a = i >= bpp ? currRow[i - bpp] : 0;
      const b = prevRow[i];
      const c = i >= bpp ? prevRow[i - bpp] : 0;
      let val;
      if (filter === 0) val = x;
      else if (filter === 1) val = (x + a) & 0xff;
      else if (filter === 2) val = (x + b) & 0xff;
      else if (filter === 3) val = (x + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (x + paeth(a, b, c)) & 0xff;
      else throw new Error(`Unsupported PNG filter ${filter}`);
      currRow[i] = val;
    }

    for (let x = 0; x < width; x++) {
      const src = x * bpp;
      const dst = (y * width + x) * 4;
      pixels[dst] = currRow[src];
      pixels[dst + 1] = currRow[src + 1];
      pixels[dst + 2] = currRow[src + 2];
      pixels[dst + 3] = bpp === 4 ? currRow[src + 3] : 255;
    }
    currRow.copy(prevRow);
  }

  return { width, height, pixels };
}

export async function sampleCanvasStats(page, region = null) {
  const pngBuffer = await page.screenshot({
    type: "png",
    ...(region ? { clip: region } : {}),
  });
  const { width, height, pixels } = decodePngBuffer(pngBuffer);

  const rx = 0;
  const ry = 0;
  const rw = width;
  const rh = height;

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumL = 0;
  let sumL2 = 0;
  let nonDark = 0;
  let count = 0;
  const colorBuckets = new Set();

  const step = Math.max(1, Math.floor(Math.min(rw, rh) / 96));
  for (let y = ry; y < ry + rh; y += step) {
    for (let x = rx; x < rx + rw; x += step) {
      const idx = (y * width + x) * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      sumR += r;
      sumG += g;
      sumB += b;
      sumL += lum;
      sumL2 += lum * lum;
      if (lum > 18) nonDark += 1;
      colorBuckets.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
      count += 1;
    }
  }

  const meanL = count ? sumL / count : 0;
  const variance = count ? Math.max(0, sumL2 / count - meanL * meanL) : 0;
  return {
    width,
    height,
    byteLength: pngBuffer.length,
    meanR: count ? sumR / count : 0,
    meanG: count ? sumG / count : 0,
    meanB: count ? sumB / count : 0,
    luminance: meanL,
    stdDev: Math.sqrt(variance),
    uniqueSampleColors: colorBuckets.size,
    nonDarkRatio: count ? nonDark / count : 0,
    pixels,
    pngBuffer,
  };
}

export function diffCanvasStats(a, b) {
  const len = Math.min(a.pixels.length, b.pixels.length);
  let diffSum = 0;
  let changedPixels = 0;
  let sampled = 0;
  for (let i = 0; i < len; i += 16) {
    const dr = Math.abs(a.pixels[i] - b.pixels[i]);
    const dg = Math.abs(a.pixels[i + 1] - b.pixels[i + 1]);
    const db = Math.abs(a.pixels[i + 2] - b.pixels[i + 2]);
    const d = (dr + dg + db) / 3;
    diffSum += d;
    if (d > 6) changedPixels += 1;
    sampled += 1;
  }
  return {
    meanAbsDiff: sampled ? diffSum / sampled : 0,
    changedRatio: sampled ? changedPixels / sampled : 0,
  };
}

export async function sample2DCanvasStats(page, selector) {
  return page.evaluate((sel) => {
    const c = document.querySelector(sel);
    if (!c) return null;
    const ctx = c.getContext("2d");
    if (!ctx) return { width: c.width, height: c.height, has2d: false };
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    const colors = new Set();
    let nonZero = 0;
    for (let i = 0; i < d.length; i += 16) {
      const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
      if (a > 0 && (r > 15 || g > 15 || b > 15)) nonZero += 1;
      colors.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
    }
    return {
      width: c.width,
      height: c.height,
      has2d: true,
      nonZeroSamples: nonZero,
      uniqueColors: colors.size,
      data: Array.from(d),
    };
  }, selector);
}

// Closed-loop real keyboard/mouse navigation using window.GraveGainGame telemetry (never teleports!)
// Contract: requireArrival defaults to true — if final dist > tolerance, throws with x/z/dist/target.
// Pass { requireArrival: false } for intentional soft navigation (best-effort repositioning).
export async function navigateTo(page, targetX, targetZ, opts = {}) {
  const {
    tolerance = 10,
    timeoutMs = 14000,
    sprint = true,
    useVehicle = false,
    requireArrival = true,
  } = opts;

  let snap = await requireTelemetry(page, "navigateTo requires telemetry");
  const distToTarget = (s) => Math.hypot(targetX - s.playerPos.x, targetZ - s.playerPos.z);
  if (distToTarget(snap) <= tolerance) return snap;

  // Vehicle steering uses the keyboard. Walking needs actual relative mouse
  // motion, and clicking while already locked would fire the equipped weapon.
  const walking = !useVehicle && snap.mode !== "driving";
  const box = walking ? await page.locator("#renderCanvas").boundingBox() : null;
  const centerX = box ? box.x + box.width / 2 : 0;
  const centerY = box ? box.y + box.height / 2 : 0;
  const isLocked = () => document.pointerLockElement === document.getElementById("renderCanvas");
  let pointerLocked = false;
  let mouseX = centerX;
  if (box) {
    pointerLocked = await page.evaluate(isLocked);
    if (!pointerLocked) {
      await page.mouse.click(centerX, centerY);
      const acquired = await page.waitForFunction(isLocked, null, { timeout: 1200 }).catch(() => null);
      pointerLocked = !!acquired;
      await acquired?.dispose();
    }
    await page.mouse.move(centerX, centerY);
    if (!pointerLocked) await page.mouse.down({ button: "right" });
    snap = await requireTelemetry(page);
  }

  async function turnByPixels(pixels) {
    if (!box) return;
    if (!pointerLocked && Math.abs(mouseX + pixels - centerX) > box.width * 0.42) {
      await page.mouse.up({ button: "right" });
      await page.mouse.move(centerX, centerY);
      await page.mouse.down({ button: "right" });
      mouseX = centerX;
    }
    mouseX += pixels;
    await page.mouse.move(mouseX, centerY);
  }

  // Probe forward vector & yaw steering sign cleanly
  const startPos = { ...snap.playerPos };
  const startYaw = snap.playerYaw ?? 0;

  await page.keyboard.down("KeyW");
  await new Promise((r) => setTimeout(r, 180));
  await page.keyboard.up("KeyW");
  const afterStep = await requireTelemetry(page, "navigateTo probe step");
  const stepDx = afterStep.playerPos.x - startPos.x;
  const stepDz = afterStep.playerPos.z - startPos.z;
  const stepDist = Math.hypot(stepDx, stepDz);

  // Determine how yaw maps to world forward direction
  // Compare (sin(yaw), cos(yaw)) vs (-sin(yaw), -cos(yaw)) vs (cos(yaw), sin(yaw))
  let yawMode = "sin_cos";
  if (stepDist > 0.05) {
    const candidates = [
      { name: "sin_cos", fx: Math.sin(startYaw), fz: Math.cos(startYaw) },
      { name: "neg_sin_cos", fx: -Math.sin(startYaw), fz: -Math.cos(startYaw) },
      { name: "sin_neg_cos", fx: Math.sin(startYaw), fz: -Math.cos(startYaw) },
      { name: "cos_sin", fx: Math.cos(startYaw), fz: Math.sin(startYaw) },
    ];
    let bestDot = -Infinity;
    for (const c of candidates) {
      const dot = (stepDx * c.fx + stepDz * c.fz) / stepDist;
      if (dot > bestDot) {
        bestDot = dot;
        yawMode = c.name;
      }
    }
  }

  const getForwardYaw = (dx, dz) => {
    if (yawMode === "neg_sin_cos") return Math.atan2(-dx, -dz);
    if (yawMode === "sin_neg_cos") return Math.atan2(dx, -dz);
    if (yawMode === "cos_sin") return Math.atan2(dz, dx);
    return Math.atan2(dx, dz);
  };

  // Probe mouse steering polarity if on foot
  let mouseSign = 1;
  if (box && afterStep.mode !== "driving") {
    const y0 = afterStep.playerYaw ?? 0;
    await turnByPixels(40);
    await new Promise((r) => setTimeout(r, 60));
    const y1 = (await requireTelemetry(page))?.playerYaw ?? y0;
    const dy = Math.atan2(Math.sin(y1 - y0), Math.cos(y1 - y0));
    if (dy < 0) mouseSign = -1;
  }

  const deadline = Date.now() + timeoutMs;
  let lastPos = afterStep.playerPos;
  let stuckTicks = 0;

  try {
    await page.keyboard.down("KeyW");
    if (sprint) await page.keyboard.down("ShiftLeft");

    while (Date.now() < deadline) {
      snap = await requireTelemetry(page);
      const dx = targetX - snap.playerPos.x;
      const dz = targetZ - snap.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= tolerance) break;

      const desiredYaw = getForwardYaw(dx, dz);
      const curYaw = snap.playerYaw ?? 0;
      const err = Math.atan2(Math.sin(desiredYaw - curYaw), Math.cos(desiredYaw - curYaw));

      if (snap.mode === "driving" || useVehicle) {
        if (err > 0.12) {
          await page.keyboard.down("KeyD");
          await page.keyboard.up("KeyA");
        } else if (err < -0.12) {
          await page.keyboard.down("KeyA");
          await page.keyboard.up("KeyD");
        } else {
          await page.keyboard.up("KeyA");
          await page.keyboard.up("KeyD");
        }
      } else {
        const movePx = Math.max(-180, Math.min(180, err * 140 * mouseSign));
        if (Math.abs(movePx) > 3) {
          await turnByPixels(movePx);
        }
      }

      const moved = Math.hypot(snap.playerPos.x - lastPos.x, snap.playerPos.z - lastPos.z);
      if (moved < 0.25) {
        stuckTicks += 1;
        if (stuckTicks >= 3) {
          // Try vault/jump and slight sidestep to clear low barriers
          await page.keyboard.press("Space");
          await page.keyboard.down(stuckTicks % 2 === 0 ? "KeyD" : "KeyA");
          await new Promise((r) => setTimeout(r, 220));
          await page.keyboard.up("KeyD");
          await page.keyboard.up("KeyA");
          stuckTicks = 0;
        }
      } else {
        stuckTicks = 0;
      }
      lastPos = snap.playerPos;
      await new Promise((r) => setTimeout(r, 110));
    }
  } finally {
    await releaseAllInputs(page);
  }

  snap = await requireTelemetry(page, "navigateTo final snap");
  const finalDist = distToTarget(snap);
  if (requireArrival && finalDist > tolerance) {
    const x = snap.playerPos?.x;
    const z = snap.playerPos?.z;
    throw new Error(
      `navigateTo failed to reach target within ${timeoutMs}ms: ` +
        `final=(${Number(x).toFixed(2)}, ${Number(z).toFixed(2)}) ` +
        `dist=${finalDist.toFixed(2)} > tolerance=${tolerance} ` +
        `target=(${targetX}, ${targetZ})`
    );
  }
  return snap;
}

export function assert(condition, message) {
  if (!condition) {
    throw new Error(message || "Assertion failed");
  }
}

export function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(
      `${message || "Expected equality"}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
    );
  }
}
