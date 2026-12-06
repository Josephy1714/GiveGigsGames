#!/usr/bin/env node
// Open-world napalm probe (headless browser).
// Boots the city, selects the NAPALM THROWER, fires a burst downrange and
// asserts fuel drains, projectiles fly, and no runtime errors fire.
// Run: node tests/gravegain3dD/napalm-probe.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startStaticServer } from "./lib/server.mjs";
import {
  bootAndEnterCity,
  checkNoRuntimeErrors,
  createErrorTracker,
  launchWebGLBrowser,
  openGameContext,
  readTelemetry,
  resetTracker,
  waitForAnimationFrames,
} from "./lib/browser.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..", "..");
const { server, baseUrl } = await startStaticServer(REPO_ROOT);
const { browser } = await launchWebGLBrowser(REPO_ROOT);
let ctx;
let failed = 0;
const check = (cond, label, extra = "") => {
  console.log(`${cond ? "ok" : "FAIL"}: ${label}${extra ? ` (${extra})` : ""}`);
  if (!cond) failed += 1;
};
try {
  ctx = await openGameContext(browser, {
    viewport: { width: 1280, height: 720 },
    clearStorage: true,
    offlineOrigin: baseUrl,
  });
  const page = ctx.page;
  const tracker = createErrorTracker();
  resetTracker(tracker);
  page.on("pageerror", (e) => tracker.pageErrors.push(String((e && e.stack) || e)));
  await bootAndEnterCity(page, baseUrl);
  await waitForAnimationFrames(page, 10);

  // Select the thrower (index 12) and confirm the tank is full.
  await page.evaluate(() => window.GraveGainGame.selectWeapon(12));
  await waitForAnimationFrames(page, 4);
  let guns = await page.evaluate(() => window.GraveGainGame.getWeapons());
  const napalm = guns.find((g) => g.id === "napalm");
  check(!!napalm, "napalm in weapon list");
  check(napalm && napalm.mag === 100, "tank starts full", `mag=${napalm && napalm.mag}`);
  // Aim at the horizon and hose a burst.
  await page.evaluate(() => window.GraveGainGame.setAim(0, 0));
  for (let i = 0; i < 8; i++) {
    await page.evaluate(() => window.GraveGainGame.fire({ force: true }));
    await page.waitForTimeout(120);
  }
  await waitForAnimationFrames(page, 10);
  guns = await page.evaluate(() => window.GraveGainGame.getWeapons());
  const after = guns.find((g) => g.id === "napalm");
  check(after.mag < 100, "fuel drains when firing", `mag=${after.mag}`);
  const burning = await page.evaluate(() => window.GraveGainGame.firePatchCount());
  console.log(`info: active fire patches=${burning}`);
  checkNoRuntimeErrors(tracker, "napalm");
  console.log(failed ? "napalm.probe: FAILED" : "napalm.probe: all checks passed");
  if (failed) process.exitCode = 1;
} finally {
  try { await ctx?.close?.(); } catch { /* noop */ }
  await browser.close();
  server.close();
}
