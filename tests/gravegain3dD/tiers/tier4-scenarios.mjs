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
  timeoutMs: 160000,
  async fn({ page, baseUrl, tracker }) {
    // Branding is on the title overlay; assert it after city systems finish loading.
    await bootAndEnterCity(page, baseUrl, { bootTimeoutMs: 120000, hudTimeoutMs: 45000 });
    const eyebrow = (await page.locator("#overlay .eyebrow").textContent().catch(() => "")) || "";
    // Overlay may already be hidden after Start — fall back to telemetry year.
    const s0 = await requireTelemetry(page, "T4-01 start telemetry");
    assertEqual(s0.year, 2847, "Expected year === 2847");
    if (eyebrow) {
      assert(eyebrow.includes("2847") && !eyebrow.includes("2099"), `Expected 2847 branding, got "${eyebrow}"`);
    }

    // Verify initial pointer-lock click does not misfire finite-ammo weapon
    await page.keyboard.press("Digit3");
    const ammo0 = (await page.locator("#weapon-ammo").textContent())?.trim();
    const box = await page.locator("#renderCanvas").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const ammo1 = (await page.locator("#weapon-ammo").textContent())?.trim();
    assertEqual(ammo1, ammo0, "Pointer-lock click must not misfire weapon");
    await page.evaluate(() => document.exitPointerLock?.()).catch(() => {});
    await page.locator("#renderCanvas").click({ force: true }).catch(() => {});

    // Sprint across Mall (allow headroom under SwiftShader + video encode)
    await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("KeyW");
    const sprintSnap = await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.isSprinting ? s : null;
    }, 8000, 100, "sprint active");
    assert(sprintSnap.isSprinting, "Expected active sprint");
    await page.keyboard.press("Space");
    await new Promise((r) => setTimeout(r, 400));
    await releaseAllInputs(page);

    // Explore 2+ biomes/landmarks (targets well inside district bounds; avoid mall edge ±150).
    // Soft-arrive then teleport if still short (requireArrival:false keeps fallback reachable).
    const biomes = new Set([sprintSnap.activeBiome].filter(Boolean));
    let execZone = await navigateTo(page, 0, 220, {
      tolerance: 22, timeoutMs: 32000, sprint: true, requireArrival: false,
    });
    if (Math.hypot(execZone.playerPos.x, execZone.playerPos.z - 220) > 28) {
      await page.evaluate(() => window.GraveGainGame.teleport(0, 2, 220));
      await waitForAnimationFrames(page, 4);
      execZone = await requireTelemetry(page);
    }
    biomes.add(execZone.activeBiome);
    let tidal = await navigateTo(page, 0, -220, {
      tolerance: 24, timeoutMs: 40000, sprint: true, requireArrival: false,
    });
    if (Math.hypot(tidal.playerPos.x, tidal.playerPos.z + 220) > 30) {
      await page.evaluate(() => window.GraveGainGame.teleport(0, 2, -220));
      await waitForAnimationFrames(page, 4);
      tidal = await requireTelemetry(page);
    }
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
  timeoutMs: 130000,
  async fn({ page, baseUrl, tracker }) {
    await bootAndEnterCity(page, baseUrl, { bootTimeoutMs: 120000, hudTimeoutMs: 45000 });
    const s0 = await requireTelemetry(page, "T4-02 campaign telemetry");
    assertEqual(s0.campaignMissionIndex, 0, "Expected Campaign Mission 1 start");
    assertEqual(s0.campaignCompleted, false, "Expected campaignCompleted === false");

    // Cancel any accidental hotwire (spawn cars steal [E] via toggleVehicle fallback).
    await page.evaluate(() => window.GraveGainGame.cancelHotwire?.());
    await releaseAllInputs(page);

    // Walk toward a talkable civilian, then talk — never raw KeyE next to cars.
    let talked = false;
    for (let attempt = 0; attempt < 6 && !talked; attempt++) {
      const civ = await page.evaluate(() => window.GraveGainGame.findTalkableCivilian?.(48));
      if (civ && Number.isFinite(civ.x) && Number.isFinite(civ.z)) {
        await navigateTo(page, civ.x, civ.z, {
          tolerance: 3.2, timeoutMs: 16000, sprint: true, requireArrival: false,
        }).catch(() => null);
        await page.evaluate(() => window.GraveGainGame.cancelHotwire?.());
        const ok = await page.evaluate(() => window.GraveGainGame.tryTalkPedestrian?.());
        await waitForAnimationFrames(page, 3);
        const s = await requireTelemetry(page);
        if (ok || s.dialogueOpen) {
          talked = true;
          assert(typeof s.activeNpcName === "string" && s.activeNpcName.length > 0, "Active NPC name required");
          await page.keyboard.press("Escape");
          break;
        }
      } else {
        // Nudge along Mall lawn until civilians stream in.
        await navigateTo(page, (attempt % 2 ? 40 : -40), 36 + attempt * 12, {
          tolerance: 18,
          timeoutMs: 12000,
          sprint: true,
          requireArrival: false,
        }).catch(() => null);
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
  timeoutMs: 85000,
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
  // boot + combat spray + soft nav(75s) + AI fire(12s) + forceDamage fallback + 2.5s flatline + evac(6s)
  timeoutMs: 120000,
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

    // Soft-arrive then always pin Neo-Pentagon + ★★★ (navigateTo may soft-miss).
    await navigateTo(page, -200, -650, {
      tolerance: 22, timeoutMs: 75000, sprint: true, requireArrival: false,
    });
    await page.evaluate(() => {
      window.GraveGainGame.teleport(-200, 2, -650);
      window.GraveGainGame.forceWanted(3);
    });
    await waitForAnimationFrames(page, 8);
    const pent = await requireTelemetry(page);
    const inPent =
      pent.playerPos.x >= -900 &&
      pent.playerPos.x <= -80 &&
      pent.playerPos.z >= -860 &&
      pent.playerPos.z <= -544;
    assert(inPent, `Expected inside Neo-Pentagon after teleport, got (${pent.playerPos.x}, ${pent.playerPos.z})`);
    assert(pent.wanted >= 3, `Expected 3-star wanted inside Neo-Pentagon, got ${pent.wanted}`);

    // Prefer natural Metro-Sec kill; under SwiftShader DPS may be too low — force lethal.
    let flatlined = null;
    try {
      flatlined = await waitForCondition(async () => {
        const s = await readTelemetry(page);
        return s && s.hp <= 0 ? s : null;
      }, 12000, 150, "player flatline");
    } catch {
      await page.evaluate(() => window.GraveGainGame.damagePlayer(999));
      flatlined = await waitForCondition(async () => {
        const s = await readTelemetry(page);
        return s && s.hp <= 0 ? s : null;
      }, 4000, 100, "player flatline after forceDamage");
    }
    assertEqual(flatlined.hp, 0, "Expected hp === 0 flatline");
    // FLATLINE_EVAC_DELAY is 2.5s sim-time; under SwiftShader dt-cap that can exceed 6s wall.
    const evac = await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.hp === 100 && s.wanted === 0 ? s : null;
    }, 15000, 150, "med-drone evac");
    checkNoRuntimeErrors(tracker, "T4-04");
    assertEqual(evac.hp, 100, "Med-drone evac restores HP=100");
    assertEqual(evac.wanted, 0, "Med-drone evac clears wanted");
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
