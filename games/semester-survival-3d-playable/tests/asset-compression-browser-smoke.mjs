import test from "node:test";
import assert from "node:assert/strict";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");

test("compressed Jay and UoN campus GLBs load in a real WebGL browser", async () => {
  const browser = await chromium.launch({
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-webgl",
      "--ignore-gpu-blocklist"
    ]
  });
  const page = await browser.newPage({
    viewport: { width: 412, height: 915 },
    deviceScaleFactor: 1
  });
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  try {
    await page.goto("http://127.0.0.1:4173/?smoke=1", {
      waitUntil: "domcontentloaded"
    });
    const world = page.locator("#three-world");
    await page.waitForFunction(
      () => document.querySelector("#three-world")?.dataset.rendererReady === "true",
      null,
      { timeout: 60000 }
    );

    const diagnostics = await world.evaluate(node => {
      const canvas = node.querySelector("canvas");
      return {
        canvas: Boolean(canvas),
        canvasWidth: canvas?.width || 0,
        webgl2: Boolean(canvas?.getContext("webgl2")),
        jayClipCount: Number(node.dataset.jayClipCount),
        jayClips: (node.dataset.jayClips || "").split(","),
        runMotionFallback: node.dataset.jayRunMotionFallback === "true",
        campusRoadSource: node.dataset.campusRoadSource || "",
        rendererReady: node.dataset.rendererReady === "true"
      };
    });

    assert.equal(diagnostics.rendererReady, true, "the Three.js renderer must finish loading both GLB assets");
    assert.ok(diagnostics.canvas, "the renderer must mount a canvas");
    assert.ok(diagnostics.canvasWidth > 0, "the canvas must have a drawing buffer");
    assert.ok(diagnostics.webgl2, "the renderer must acquire WebGL2");
    assert.ok(diagnostics.jayClipCount >= 5, "Jay's authored animation clips must load");
    for (const clip of ["idle", "run", "jump", "slide", "fall"]) {
      assert.ok(diagnostics.jayClips.includes(clip), "missing Jay animation clip: " + clip);
    }
    assert.equal(diagnostics.runMotionFallback, false, "the authored run animation must remain active");
    assert.deepEqual(pageErrors, [], "the browser must not report uncaught page errors");
  } finally {
    await browser.close();
  }
});
