#!/usr/bin/env node
// GraveGain3dD dynamic side-quest probe (headless browser).
// Boots the open world, checks giver posts + generated contracts exist,
// walks the offer flow (E-talk -> YES accept, NO decline) via debug hooks.
// Run: node tests/gravegain3dD/quests.probe.mjs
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

  // 1. Giver posts + generated contracts exist.
  const qs = await page.evaluate(() => window.GraveGainGame.questState());
  check(qs.posts.length === 4, "four giver posts", JSON.stringify(qs.posts.map((p) => p.giver)));
  check(qs.quests.length === 4, "four cycle-0 contracts", qs.quests.join(","));
  check(qs.quests.every((id) => /^q-[a-z]+-0$/.test(id)), "contract id shape");
  check(qs.offers.some((id) => id.startsWith("q-")), "contracts offered");

  // 2. Accept flow at the Warden post (Neo-Capitol Plaza 124,16).
  await page.evaluate(() => window.GraveGainGame.teleport(124, 0, 14));
  await waitForAnimationFrames(page, 6);
  const talked = await page.evaluate(() => window.GraveGainGame.tryTalkPedestrian());
  check(talked === true, "E-talk opens at giver post");
  await waitForAnimationFrames(page, 4);
  let snap = await readTelemetry(page);
  check(snap.dialogueOpen === true, "dialogue open");
  check(/WARDEN|VELOCITY|SIZZLE|PALE/.test(snap.activeNpcName), "giver name shown", snap.activeNpcName);
  const offerText = await page.evaluate(() => document.getElementById("npc-dialogue-text")?.innerText || "");
  check(/PAYOUT/.test(offerText), "offer shows payout");
  await page.evaluate(() => document.getElementById("npc-yes").click());
  await waitForAnimationFrames(page, 6);
  const qs2 = await page.evaluate(() => window.GraveGainGame.questState());
  check(qs2.activeId === "q-warden-0", "quest accepted and active", String(qs2.activeId));
  snap = await readTelemetry(page);
  check(snap.dialogueOpen === false, "dialogue closed after accept");

  // 3. Decline flow at the Sizzle post (K-Street 22,118).
  await page.evaluate(() => window.GraveGainGame.teleport(22, 0, 116));
  await waitForAnimationFrames(page, 6);
  await page.evaluate(() => window.GraveGainGame.tryTalkPedestrian());
  await waitForAnimationFrames(page, 4);
  await page.evaluate(() => document.getElementById("npc-no").click());
  await waitForAnimationFrames(page, 4);
  const qs3 = await page.evaluate(() => window.GraveGainGame.questState());
  check(qs3.activeId === "q-warden-0", "decline keeps prior mission", String(qs3.activeId));

  checkNoRuntimeErrors(tracker, "quests");
  console.log(failed ? "quests.probe: FAILED" : "quests.probe: all checks passed");
  if (failed) process.exitCode = 1;
} finally {
  try { await ctx?.close?.(); } catch { /* noop */ }
  await browser.close();
  server.close();
}
