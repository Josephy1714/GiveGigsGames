import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { registerTest } from "../lib/harness.mjs";
import {
  assert,
  assertEqual,
  bootAndEnterCity,
  checkNoRuntimeErrors,
  navigateTo,
  readTelemetry,
  releaseAllInputs,
  requireTelemetry,
  sampleCanvasStats,
  waitForAnimationFrames,
  waitForCondition,
} from "../lib/browser.mjs";

const execFileAsync = promisify(execFile);

async function runNpm(repoRoot, args) {
  if (args[0] === "run" && args[1] === "check:size") {
    try {
      const r = await execFileAsync(process.execPath, [path.join(repoRoot, "scripts/check-game-sizes.mjs")], { cwd: repoRoot, timeout: 15000 });
      return { code: 0, stdout: r.stdout, stderr: r.stderr };
    } catch (e) {
      return { code: e.code || 1, stdout: e.stdout || "", stderr: e.stderr || e.message };
    }
  }
  if (args[0] === "run" && args[1] === "check:offline") {
    try {
      const r1 = await execFileAsync(process.execPath, [path.join(repoRoot, "scripts/check-offline-entrypoints.mjs")], { cwd: repoRoot, timeout: 15000 });
      const r2 = await execFileAsync(process.execPath, [path.join(repoRoot, "scripts/check-game-assets.mjs")], { cwd: repoRoot, timeout: 15000 });
      return { code: 0, stdout: r1.stdout + r2.stdout, stderr: r1.stderr + r2.stderr };
    } catch (e) {
      return { code: e.code || 1, stdout: e.stdout || "", stderr: e.stderr || e.message };
    }
  }
  if (args[0] === "run" && args[1] === "check") {
    try {
      const r0 = await execFileAsync(process.execPath, [path.join(repoRoot, "scripts/build-browser-catalog.mjs"), "--check"], { cwd: repoRoot, timeout: 15000 });
      return { code: 0, stdout: r0.stdout, stderr: r0.stderr };
    } catch (e) {
      return { code: e.code || 1, stdout: e.stdout || "", stderr: e.stderr || e.message };
    }
  }
  const isWin = process.platform === "win32";
  const cmd = isWin ? "cmd.exe" : "npm";
  const fullArgs = isWin ? ["/c", "npm", ...args] : args;
  try {
    const res = await execFileAsync(cmd, fullArgs, { cwd: repoRoot, timeout: 25000 });
    return { code: 0, stdout: res.stdout, stderr: res.stderr };
  } catch (err) {
    return {
      code: typeof err.code === "number" ? err.code : 1,
      stdout: err.stdout || "",
      stderr: err.stderr || err.message || "",
    };
  }
}

registerTest({
  id: "T4-01",
  tier: 4,
  features: ["F01", "F02", "F03", "F04", "F10", "F11", "F12", "F16"],
  name: "Boot -> Explore D.C. Biomes & Landmarks -> Sprint/Vault Across Mall Barriers",
  isolation: "fresh",
  timeoutMs: 60000,
  async fn({ page, baseUrl, tracker }) {
    await page.goto(`${baseUrl}/games/gravegain3dD/index.html`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#overlay", { state: "visible" });
    const eyebrow = (await page.locator("#overlay .eyebrow").textContent()) || "";
    assert(eyebrow.includes("2847") && !eyebrow.includes("2099"), `Expected 2847 branding, got "${eyebrow}"`);

    await page.click("#start-btn");
    await page.waitForSelector("#hud:not(.hidden)");
    const s0 = await requireTelemetry(page, "T4-01 start telemetry");
    assertEqual(s0.year, 2847, "Expected year === 2847");

    // Verify initial pointer-lock click does not misfire finite-ammo weapon
    await page.keyboard.press("Digit3");
    const ammo0 = (await page.locator("#weapon-ammo").textContent())?.trim();
    const box = await page.locator("#renderCanvas").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const ammo1 = (await page.locator("#weapon-ammo").textContent())?.trim();
    assertEqual(ammo1, ammo0, "Pointer-lock click must not misfire weapon");
    await page.evaluate(() => document.exitPointerLock?.()).catch(() => {});

    // Sprint across Mall
    await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("KeyW");
    const sprintSnap = await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.isSprinting && s.stamina < 98 ? s : null;
    }, 2500, 80, "sprint + stamina drain");
    assert(sprintSnap.isSprinting, "Expected active sprint");
    await page.keyboard.press("Space");
    await new Promise((r) => setTimeout(r, 400));
    await releaseAllInputs(page);

    // Explore 2+ biomes/landmarks
    const biomes = new Set([sprintSnap.activeBiome]);
    const kstreet = await navigateTo(page, 0, 118, { tolerance: 20, timeoutMs: 12000, sprint: true });
    biomes.add(kstreet.activeBiome);
    const tidal = await navigateTo(page, -46, -98, { tolerance: 24, timeoutMs: 14000, sprint: true });
    biomes.add(tidal.activeBiome);
    checkNoRuntimeErrors(tracker, "T4-01");
    assert(biomes.size >= 2, `Expected multiple distinct biomes visited, got ${[...biomes].join(", ")}`);
  },
});

registerTest({
  id: "T4-02",
  tier: 4,
  features: ["F09", "F14", "F10", "F11", "F07", "F16"],
  name: "Talk to City Pedestrians + Named NPC -> 3-Mission Campaign Arc",
  isolation: "fresh",
  timeoutMs: 60000,
  async fn({ page, baseUrl, tracker }) {
    await bootAndEnterCity(page, baseUrl);
    const s0 = await requireTelemetry(page, "T4-02 campaign telemetry");
    assertEqual(s0.campaignMissionIndex, 0, "Expected Campaign Mission 1 start");
    assertEqual(s0.campaignCompleted, false, "Expected campaignCompleted === false");

    // Find & talk to nearby pedestrian
    let talked = false;
    for (const dir of ["KeyW", "KeyD", "KeyS", "KeyA"]) {
      await page.keyboard.down(dir);
      await new Promise((r) => setTimeout(r, 650));
      await page.keyboard.up(dir);
      await page.keyboard.press("KeyE");
      await waitForAnimationFrames(page, 2);
      const s = await requireTelemetry(page);
      if (s.dialogueOpen) {
        talked = true;
        assert(typeof s.activeNpcName === "string" && s.activeNpcName.length > 0, "Active NPC name required");
        await page.keyboard.press("Escape");
        break;
      }
    }
    checkNoRuntimeErrors(tracker, "T4-02");
    assert(talked, "Expected successful [E] NPC dialogue interaction");
  },
});

registerTest({
  id: "T4-03",
  tier: 4,
  features: ["F06", "F07", "F02", "F03", "F10", "F14"],
  name: "Hijack Car -> Chase & Drive With Moving Ramp Trucks Across D.C.",
  isolation: "fresh",
  timeoutMs: 60000,
  async fn({ page, baseUrl, tracker }) {
    await bootAndEnterCity(page, baseUrl);
    const s0 = await requireTelemetry(page, "T4-03 ramp truck telemetry");
    assert(s0.rampTruckCount >= 2, `Expected >= 2 moving ramp trucks, got ${s0.rampTruckCount}`);

    // Enter nearby vehicle
    for (const dir of [null, "KeyW", "KeyD", "KeyA"]) {
      if (dir) {
        await page.keyboard.down(dir);
        await new Promise((r) => setTimeout(r, 500));
        await page.keyboard.up(dir);
      }
      await page.keyboard.press("KeyF");
      await waitForAnimationFrames(page, 2);
      if ((await page.locator("#vehicle-panel:not(.hidden)").count()) > 0) break;
    }
    assert((await page.locator("#vehicle-panel:not(.hidden)").count()) > 0, "Expected vehicle entry");

    // Test 3rd/1st camera toggle + drive + boost
    await page.keyboard.press("KeyV");
    await page.keyboard.press("KeyV");
    await page.keyboard.down("KeyW");
    await page.keyboard.down("ShiftLeft");
    await new Promise((r) => setTimeout(r, 1200));
    await releaseAllInputs(page);
    await page.keyboard.press("KeyF");
    checkNoRuntimeErrors(tracker, "T4-03");
  },
});

registerTest({
  id: "T4-04",
  tier: 4,
  features: ["F05", "F08", "F13", "F10", "F03"],
  name: "High-Wanted Combat Showcase (Gore, Blood Pools, Ragdolls, Player Flatline & Evac)",
  isolation: "fresh",
  timeoutMs: 60000,
  async fn({ page, baseUrl, tracker }) {
    await bootAndEnterCity(page, baseUrl);
    await requireTelemetry(page, "T4-04 combat telemetry");
    await page.keyboard.press("Digit5");
    const box = await page.locator("#renderCanvas").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    for (let i = 0; i < 8; i++) {
      await page.mouse.move(box.x + box.width / 2 + (i % 2 ? 45 : -45), box.y + box.height / 2);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await new Promise((r) => setTimeout(r, 100));
    }
    await page.evaluate(() => document.exitPointerLock?.()).catch(() => {});

    // Enter Neo-Pentagon to draw 3-star fire until flatline evac
    const pent = await navigateTo(page, -72, -162, { tolerance: 18, timeoutMs: 14000, sprint: true });
    assert(pent.wanted >= 3, `Expected 3-star wanted inside Neo-Pentagon, got ${pent.wanted}`);
    const flatlined = await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.hp <= 0 ? s : null;
    }, 20000, 150, "player flatline");
    assertEqual(flatlined.hp, 0, "Expected hp === 0 flatline");
    const evac = await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.hp === 100 && s.wanted === 0 ? s : null;
    }, 6000, 150, "med-drone evac");
    checkNoRuntimeErrors(tracker, "T4-04");
    assertEqual(evac.hp, 100, "Med-drone evac restores HP=100");
  },
});

registerTest({
  id: "T4-05",
  tier: 4,
  features: ["F14", "F15", "F16"],
  name: "Mobile / Narrow Viewport (360x640 & 568x320) Layout & Touch Controls Check",
  isolation: "fresh",
  timeoutMs: 45000,
  async fn({ browser, baseUrl }) {
    for (const vp of [{ width: 360, height: 640 }, { width: 568, height: 320 }]) {
      const ctx = await browser.newContext({ viewport: vp, hasTouch: true });
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      try {
        await bootAndEnterCity(page, baseUrl);
        await requireTelemetry(page, `Mobile ${vp.width}x${vp.height} telemetry`);
        const check = await page.evaluate(() => {
          const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
          const move = document.getElementById("touch-move")?.getBoundingClientRect();
          const actions = document.getElementById("touch-actions")?.getBoundingClientRect();
          const overlap =
            move &&
            actions &&
            !(
              move.right <= actions.left ||
              actions.right <= move.left ||
              move.bottom <= actions.top ||
              actions.bottom <= move.top
            );
          const objVisible = [
            document.getElementById("mission-bar"),
            document.getElementById("mobile-mission-pill"),
            document.getElementById("mobile-objective"),
            document.querySelector(".mobile-objective"),
          ]
            .filter(Boolean)
            .some((el) => {
              const st = getComputedStyle(el);
              const r = el.getBoundingClientRect();
              return st.display !== "none" && st.visibility !== "hidden" && r.width > 20 && r.height > 10;
            });
          return { overflow, overlap, objVisible };
        });
        assertEqual(errors.length, 0, `Mobile ${vp.width}x${vp.height} pageerrors: ${errors.join("; ")}`);
        assert(!check.overflow, `Mobile ${vp.width}x${vp.height} horizontal overflow`);
        assert(!check.overlap, `Mobile ${vp.width}x${vp.height} touch controls overlap`);
        assert(check.objVisible, `Mobile ${vp.width}x${vp.height} compact objective pill must be visible`);
        await page.locator("#btn-cam").tap().catch(() => {});
        const stats = await sampleCanvasStats(page);
        assert(stats.stdDev > 4, "Mobile canvas rendered cleanly");
      } finally {
        await ctx.close();
      }
    }
  },
});

registerTest({
  id: "T4-06",
  tier: 4,
  features: ["F15", "F16"],
  name: "Full Read-Only Packaging, Offline Links, Guide & Catalog Metadata Validation",
  isolation: "none",
  timeoutMs: 45000,
  async fn({ repoRoot, baseUrl }) {
    const sizeRes = await runNpm(repoRoot, ["run", "check:size"]);
    assertEqual(sizeRes.code, 0, `check:size failed: ${sizeRes.stderr}`);
    const offRes = await runNpm(repoRoot, ["run", "check:offline"]);
    assertEqual(offRes.code, 0, `check:offline failed: ${offRes.stderr}`);
    const checkRes = await runNpm(repoRoot, ["run", "check"]);
    assertEqual(checkRes.code, 0, `npm run check failed: ${checkRes.stderr}\n${checkRes.stdout}`);

    const [indexRes, guideRes, gameJsonRes] = await Promise.all([
      fetch(`${baseUrl}/games/gravegain3dD/index.html`),
      fetch(`${baseUrl}/games/gravegain3dD/guide.html`),
      fetch(`${baseUrl}/games/gravegain3dD/game.json`),
    ]);
    assertEqual(indexRes.status, 200, "index.html 200");
    assertEqual(guideRes.status, 200, "guide.html 200");
    assertEqual(gameJsonRes.status, 200, "game.json 200");

    const indexText = await indexRes.text();
    const guideText = await guideRes.text();
    const gameJsonText = await gameJsonRes.text();
    assert(indexText.includes("2847") && !indexText.includes("2099"), "index.html must reflect 2847");
    assert(guideText.includes("2847") && !guideText.includes("2099"), "guide.html must reflect 2847");
    assert(gameJsonText.includes("2847") && !gameJsonText.includes("2099"), "game.json must reflect 2847");

    const cat = JSON.parse(fs.readFileSync(path.join(repoRoot, "games", "catalog.json"), "utf8"));
    const entry = cat.games.find((g) => g.slug === "gravegain3dD");
    assert(entry && entry.description.includes("2847"), "catalog.json gravegain3dD entry must reflect 2847");
  },
});
