#!/usr/bin/env node
/**
 * Capture Phase 1 demo screenshots + short video for GraveGain3dD mall slice.
 *
 * Usage: node tests/gravegain3dD/capture-phase1-media.mjs
 *
 * Writes PNGs (and optional webm) into:
 *   - /opt/cursor/artifacts/
 *   - <mediaOut> (default: Agent Store media/mall-slice-phase1)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startStaticServer } from "./lib/server.mjs";
import {
  bootAndEnterCity,
  launchWebGLBrowser,
  navigateTo,
  openGameContext,
  releaseAllInputs,
  requireTelemetry,
  waitForAnimationFrames,
  waitForCondition,
} from "./lib/browser.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..", "..");

const ARTIFACTS_DIR = process.env.PHASE1_ARTIFACTS_DIR || "/opt/cursor/artifacts";
const MEDIA_DIR =
  process.env.PHASE1_MEDIA_DIR ||
  "/cursor/stores/bc-ac6c0a6f-0d0d-435f-b8a4-13cd40279f66/media/mall-slice-phase1";

const forceMobileControlsScript = () => {
  const apply = () => {
    if (!document.head) return;
    if (document.getElementById("phase1-mobile-force")) return;
    const style = document.createElement("style");
    style.id = "phase1-mobile-force";
    style.textContent = `
      #mobile-controls { display: block !important; }
      #mobile-mission-pill { display: block !important; }
      #mission-bar { display: none !important; }
    `;
    document.head.appendChild(style);
  };
  if (document.head) apply();
  else document.addEventListener("DOMContentLoaded", apply);
};

async function shot(page, destDirs, filename) {
  await waitForAnimationFrames(page, 2);
  const buf = await page.screenshot({ type: "png", fullPage: false });
  const paths = [];
  for (const dir of destDirs) {
    fs.mkdirSync(dir, { recursive: true });
    const out = path.join(dir, filename);
    fs.writeFileSync(out, buf);
    paths.push(out);
  }
  console.log(`  ✓ ${filename} (${buf.length} bytes)`);
  return paths;
}

async function copyFileToDirs(src, destDirs, filename) {
  const paths = [];
  for (const dir of destDirs) {
    fs.mkdirSync(dir, { recursive: true });
    const out = path.join(dir, filename);
    fs.copyFileSync(src, out);
    paths.push(out);
  }
  return paths;
}

async function captureDesktopStills(browser, baseUrl, destDirs) {
  const created = [];
  const ctx = await openGameContext(browser, {
    viewport: { width: 1280, height: 720 },
    clearStorage: true,
    offlineOrigin: baseUrl,
  });
  try {
    const page = ctx.page;
    await bootAndEnterCity(page, baseUrl, { framesAfterStart: 4 });
    await page.waitForSelector("#weapon-name", { state: "visible", timeout: 8000 });
    // Settle a couple frames so the Mall skyline paints
    await waitForAnimationFrames(page, 6);
    created.push(...(await shot(page, destDirs, "desktop-boot.png")));

    // Switch to a Phase-1 weapon so HUD name is clearly new
    await page.keyboard.press("Digit6");
    await waitForAnimationFrames(page, 2);
    let snap = await requireTelemetry(page);
    if (snap.weaponName !== "BUBBLE BLASTER") {
      await page.keyboard.press("Digit7");
      await waitForAnimationFrames(page, 2);
      snap = await requireTelemetry(page);
    }
    const weaponHud = ((await page.locator("#weapon-name").textContent()) || "").trim();
    console.log(`  weapon HUD: ${weaponHud} (telemetry=${snap.weaponName})`);
    created.push(...(await shot(page, destDirs, "desktop-weapon-switch.png")));

    // Jump / vault: keep the highest-apex still (third-person follow cam is subtle)
    await releaseAllInputs(page);
    await waitForCondition(async () => {
      const s = await requireTelemetry(page);
      return s && !s.isVaulting && s.mode === "onfoot" ? s : null;
    }, 2500, 80, "grounded before jump");
    await page.keyboard.down("KeyW");
    await new Promise((r) => setTimeout(r, 450));
    await page.keyboard.up("KeyW");
    await releaseAllInputs(page);

    let bestJump = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      await page.keyboard.down("Space");
      await waitForAnimationFrames(page, 1);
      await page.keyboard.up("Space");
      for (let i = 0; i < 14; i++) {
        await new Promise((r) => setTimeout(r, 30));
        const s = await requireTelemetry(page);
        if (!bestJump || s.playerPos.y > bestJump.y) {
          await waitForAnimationFrames(page, 1);
          const buf = await page.screenshot({ type: "png", fullPage: false });
          bestJump = { y: s.playerPos.y, vault: !!s.isVaulting, buf };
        }
        if (s.playerPos.y < 0.35 && i > 5) break;
      }
      await new Promise((r) => setTimeout(r, 450));
    }
    // Best-effort vault near South Gate barrier
    try {
      await navigateTo(page, -32, 38, { tolerance: 5, timeoutMs: 16000, sprint: true });
      await page.keyboard.down("KeyW");
      await page.keyboard.down("ShiftLeft");
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press("Space");
        for (let j = 0; j < 5; j++) {
          await new Promise((r) => setTimeout(r, 40));
          const s = await requireTelemetry(page);
          if (s.isVaulting || (bestJump && s.playerPos.y > bestJump.y) || s.playerPos.y > 0.9) {
            const buf = await page.screenshot({ type: "png", fullPage: false });
            if (!bestJump || s.playerPos.y >= bestJump.y || s.isVaulting) {
              bestJump = { y: s.playerPos.y, vault: !!s.isVaulting, buf };
            }
          }
        }
      }
    } catch (err) {
      console.log(`  vault optional skip: ${err.message}`);
    } finally {
      await releaseAllInputs(page);
    }
    if (!bestJump) throw new Error("Failed to capture elevated jump/vault still");
    console.log(`  jump/vault apex y=${bestJump.y.toFixed(2)} vault=${bestJump.vault}`);
    for (const dir of destDirs) {
      fs.mkdirSync(dir, { recursive: true });
      const out = path.join(dir, "desktop-jump-or-vault.png");
      fs.writeFileSync(out, bestJump.buf);
      created.push(out);
    }
    console.log(`  ✓ desktop-jump-or-vault.png (${bestJump.buf.length} bytes)`);
  } finally {
    await ctx.close();
  }
  return created;
}

async function captureMobileGun(browser, baseUrl, destDirs) {
  const created = [];
  const ctx = await openGameContext(browser, {
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    clearStorage: true,
    offlineOrigin: baseUrl,
    initScript: forceMobileControlsScript,
  });
  try {
    const page = ctx.page;
    await bootAndEnterCity(page, baseUrl, { framesAfterStart: 3 });
    await page.locator("#btn-weapon").waitFor({ state: "visible", timeout: 5000 });
    // Switch once so GUN control looks active / HUD shows a name
    await page.locator("#btn-weapon").click();
    await waitForAnimationFrames(page, 3);
    const visible = await page.locator("#btn-weapon").isVisible();
    console.log(`  #btn-weapon visible=${visible}`);
    created.push(...(await shot(page, destDirs, "mobile-gun-controls.png")));
  } finally {
    await ctx.close();
  }
  return created;
}

async function captureVideo(browser, playwright, baseUrl, destDirs) {
  const videoTmp = fs.mkdtempSync(path.join("/tmp", "gg3dd-phase1-vid-"));
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: videoTmp, size: { width: 1280, height: 720 } },
  });
  await context.addInitScript(() => {
    try {
      localStorage.clear();
    } catch {
      /* ignore */
    }
  });
  const page = await context.newPage();
  try {
    await bootAndEnterCity(page, baseUrl, { framesAfterStart: 3 });
    await page.waitForSelector("#weapon-name", { state: "visible", timeout: 8000 });
    // Cycle a few Phase-1 weapons
    for (const digit of ["Digit6", "Digit7", "Digit8", "Digit9", "Digit0"]) {
      await page.keyboard.press(digit);
      await waitForAnimationFrames(page, 3);
      await new Promise((r) => setTimeout(r, 280));
    }
    // Jump
    await page.keyboard.down("Space");
    await waitForAnimationFrames(page, 2);
    await page.keyboard.up("Space");
    await new Promise((r) => setTimeout(r, 700));
    // Extra bracket cycles
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("BracketRight");
      await waitForAnimationFrames(page, 2);
      await new Promise((r) => setTimeout(r, 220));
    }
    await new Promise((r) => setTimeout(r, 400));
  } finally {
    await page.close();
    await context.close();
  }

  const webms = fs.readdirSync(videoTmp).filter((f) => f.endsWith(".webm"));
  if (!webms.length) {
    console.log("  ⚠ no webm produced");
    return [];
  }
  const src = path.join(videoTmp, webms[0]);
  const created = await copyFileToDirs(src, destDirs, "desktop-weapon-jump.webm");
  console.log(`  ✓ desktop-weapon-jump.webm (${fs.statSync(src).size} bytes)`);

  // Optional mp4 via ffmpeg if available
  try {
    const { spawnSync } = await import("node:child_process");
    const mp4Tmp = path.join(videoTmp, "desktop-weapon-jump.mp4");
    const ff = spawnSync(
      "ffmpeg",
      ["-y", "-i", src, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-an", mp4Tmp],
      { encoding: "utf8" }
    );
    if (ff.status === 0 && fs.existsSync(mp4Tmp)) {
      const mp4s = await copyFileToDirs(mp4Tmp, destDirs, "desktop-weapon-jump.mp4");
      created.push(...mp4s);
      console.log(`  ✓ desktop-weapon-jump.mp4`);
    } else {
      console.log(`  (ffmpeg mp4 skip: ${ff.stderr?.slice(0, 120) || "not available"})`);
    }
  } catch (err) {
    console.log(`  (ffmpeg mp4 skip: ${err.message})`);
  }

  return created;
}

async function main() {
  const destDirs = [ARTIFACTS_DIR, MEDIA_DIR];
  for (const d of destDirs) fs.mkdirSync(d, { recursive: true });

  console.log("=== GraveGain3dD Phase 1 media capture ===");
  console.log(`artifacts → ${ARTIFACTS_DIR}`);
  console.log(`media     → ${MEDIA_DIR}`);

  const server = await startStaticServer(REPO_ROOT);
  const { browser, playwright } = await launchWebGLBrowser(REPO_ROOT, { headed: false });
  const all = [];
  try {
    console.log("\n[Desktop stills]");
    all.push(...(await captureDesktopStills(browser, server.baseUrl, destDirs)));

    console.log("\n[Mobile gun controls]");
    all.push(...(await captureMobileGun(browser, server.baseUrl, destDirs)));

    console.log("\n[Desktop video: weapon cycle + jump]");
    all.push(...(await captureVideo(browser, playwright, server.baseUrl, destDirs)));
  } finally {
    await browser.close();
    await server.close();
  }

  const unique = [...new Set(all)];
  console.log("\nCreated files:");
  for (const p of unique) console.log(`  ${p}`);
  console.log(`\nDone (${unique.length} paths).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
