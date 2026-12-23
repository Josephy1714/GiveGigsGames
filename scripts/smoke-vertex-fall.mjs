import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"]
});
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  const base = process.env.ARCADE_SMOKE_URL || "http://127.0.0.1:4173";
  await page.goto(base + "/games/vertex-fall/index.html", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: /THE WAY/ }).waitFor();
  assert.equal(await page.locator("#game-canvas").count(), 1);
  assert.equal(await page.evaluate(() => Boolean(document.querySelector("#game-canvas").getContext("webgl"))), true);
  assert.equal(await page.locator("#play-endless").isVisible(), true);
  assert.equal(await page.locator("#play-daily").isVisible(), true);
  assert.equal(await page.locator("#play-overdrive").isVisible(), true);
  await page.locator("#play-endless").click();
  await page.waitForFunction(() => !document.querySelector("#hud").hidden, null, { timeout: 5000 });
  await page.waitForTimeout(3400);
  assert.equal(await page.locator("#pause-button").isVisible(), true);
  await page.locator("#pause-button").click();
  assert.equal(await page.locator("#pause-screen").isVisible(), true);
  await page.locator("#resume-button").click();
  assert.equal(await page.locator("#pause-screen").isVisible(), false);
  await page.locator('[data-ability="phase"]').click();
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(700);
  const canvasSize = await page.locator("#game-canvas").evaluate(el => ({ width: el.width, height: el.height }));
  assert.ok(canvasSize.width > 0 && canvasSize.height > 0);
  await page.locator("#pause-button").click();
  await page.locator("#exit-button").click();
  await page.locator("#play-daily").click();
  await page.waitForFunction(() => !document.querySelector("#hud").hidden);
  await page.waitForTimeout(3300);
  assert.equal(await page.locator("#run-sector").count(), 1);

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  mobile.on("pageerror", error => errors.push(error.message));
  await mobile.goto(base + "/games/vertex-fall/index.html", { waitUntil: "domcontentloaded" });
  await mobile.getByRole("heading", { name: /THE WAY/ }).waitFor();
  const mobileLayout = await mobile.evaluate(() => {
    const arena = document.querySelector("#arena").getBoundingClientRect();
    const body = document.body.getBoundingClientRect();
    return { arenaWidth: arena.width, arenaHeight: arena.height, bodyWidth: body.width, viewportWidth: innerWidth };
  });
  assert.ok(mobileLayout.arenaHeight > mobileLayout.arenaWidth, "Phone layout should present a portrait playfield");
  assert.ok(mobileLayout.bodyWidth <= mobileLayout.viewportWidth + 1, "Phone layout must not overflow horizontally");
  await mobile.locator("#play-endless").click();
  await mobile.waitForFunction(() => !document.querySelector("#hud").hidden);
  await mobile.waitForTimeout(3300);
  assert.equal(await mobile.locator("#pause-button").isVisible(), true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
