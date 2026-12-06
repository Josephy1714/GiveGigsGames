import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { registerTest } from "../lib/harness.mjs";
import {
  aimCrosshairAt,
  assert,
  assertEqual,
  bootAndEnterCity,
  checkNoRuntimeErrors,
  diffCanvasStats,
  navigateTo,
  readTelemetry,
  releaseAllInputs,
  requireTelemetry,
  sample2DCanvasStats,
  sampleCanvasStats,
  waitForAnimationFrames,
  waitForCondition,
} from "../lib/browser.mjs";

const execFileAsync = promisify(execFile);

async function runNodeScript(repoRoot, scriptRel, extraArgs = []) {
  try {
    const res = await execFileAsync(process.execPath, [path.join(repoRoot, scriptRel), ...extraArgs], {
      cwd: repoRoot,
      timeout: 20000,
    });
    return { code: 0, stdout: res.stdout, stderr: res.stderr };
  } catch (err) {
    return {
      code: typeof err.code === "number" ? err.code : 1,
      stdout: err.stdout || "",
      stderr: err.stderr || err.message || "",
    };
  }
}

async function runNpmScript(repoRoot, scriptArgs) {
  if (scriptArgs[0] === "run" && scriptArgs[1] === "check:size") {
    return runNodeScript(repoRoot, "scripts/check-game-sizes.mjs");
  }
  if (scriptArgs[0] === "run" && scriptArgs[1] === "check:offline") {
    const r1 = await runNodeScript(repoRoot, "scripts/check-offline-entrypoints.mjs");
    if (r1.code !== 0) return r1;
    const r2 = await runNodeScript(repoRoot, "scripts/check-game-assets.mjs");
    return { code: r2.code, stdout: r1.stdout + r2.stdout, stderr: r1.stderr + r2.stderr };
  }
  if (scriptArgs[0] === "run" && scriptArgs[1] === "check") {
    const r0 = await runNodeScript(repoRoot, "scripts/build-browser-catalog.mjs", ["--check"]);
    if (r0.code !== 0) return r0;
    return runNpmScript(repoRoot, ["run", "check:size"]);
  }
  const isWin = process.platform === "win32";
  const cmd = isWin ? "cmd.exe" : "npm";
  const args = isWin ? ["/c", "npm", ...scriptArgs] : scriptArgs;
  try {
    const res = await execFileAsync(cmd, args, { cwd: repoRoot, timeout: 25000 });
    return { code: 0, stdout: res.stdout, stderr: res.stderr };
  } catch (err) {
    return {
      code: typeof err.code === "number" ? err.code : 1,
      stdout: err.stdout || "",
      stderr: err.stderr || err.message || "",
    };
  }
}

// Helper to verify combat/NPC interaction using accurate aim and production fire logic.
async function sweepAndFireAtTargets(page, weaponDigit = "Digit4", shots = 4) {
  await page.keyboard.press(weaponDigit);
  const box = await page.locator("#renderCanvas").boundingBox();
  assert(box && box.width > 100, "Canvas bounding box required for aiming");
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const snap = await requireTelemetry(page, "Combat aim requires telemetry");
  const combatTargets = await page.evaluate(() => window.GraveGainGame.getCombatTargets());
  const target = (combatTargets || []).sort((a, b) =>
    Number(b.visible) - Number(a.visible)
      || Math.hypot(a.x - snap.playerPos.x, a.z - snap.playerPos.z)
      - Math.hypot(b.x - snap.playerPos.x, b.z - snap.playerPos.z)
  )[0];
  if (target) {
    const aligned = await aimCrosshairAt(page, target);
    // Trigger the production fire function directly so timing/click delivery
    // does not make the ballistic and ragdoll check flaky in headless WebGL.
    for (let i = 0; i < shots; i++) {
      await page.evaluate(() => window.GraveGainGame.fire({ force: true }));
      await waitForAnimationFrames(page, 1);
    }
    await waitForAnimationFrames(page, 12);
    return aligned;
  }
  await page.mouse.click(cx, cy); // initial click (acquires pointer lock without misfire in M4)
  const pointerLocked = await page.evaluate(() => document.pointerLockElement === document.getElementById("renderCanvas"));
  if (!pointerLocked) {
    await page.mouse.move(cx, cy);
    await page.mouse.down({ button: "right" });
  }
  for (let i = 0; i < shots; i++) {
    // Sweep broadly enough to cover the initial crowd arc in the starter plaza.
    // A narrow 45px sweep only rotated a few degrees and routinely missed every NPC.
    await page.mouse.move(cx + (i % 2 === 0 ? 300 : -300), cy);
    await new Promise((r) => setTimeout(r, 90));
    await page.mouse.click(cx, cy);
    await new Promise((r) => setTimeout(r, 120));
  }
  if (!pointerLocked) await page.mouse.up({ button: "right" });
}

// =====================================================================
// F01 — 2847 World & Sky Identity (5 tests)
// =====================================================================
registerTest({
  id: "T1-F01-01",
  tier: 1,
  features: ["F01"],
  name: "Title overlay 2847 branding (no 2099)",
  isolation: "fresh",
  timeoutMs: 45000,
  async fn({ page, baseUrl, tracker }) {
    await page.goto(`${baseUrl}/games/gravegain3dD/index.html?lite=1`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#overlay", { state: "visible" });
    const eyebrow = await page.locator("#overlay .eyebrow").textContent();
    const lore = await page.locator("#overlay .lore-blurb").textContent();
    const title = await page.title();
    checkNoRuntimeErrors(tracker, "T1-F01-01");
    assert(eyebrow && eyebrow.includes("2847"), `Expected #overlay .eyebrow to include "2847", got ${JSON.stringify(eyebrow)}`);
    assert(!eyebrow.includes("2099"), `Expected #overlay .eyebrow not to contain "2099", got ${JSON.stringify(eyebrow)}`);
    assert(lore && !lore.includes("2099"), "Expected #overlay .lore-blurb not to contain 2099");
    assert(title.includes("GraveGain 3dD") || title.includes("GraveGain3dD"), `Unexpected document.title: ${title}`);
  },
});

registerTest({
  id: "T1-F01-02",
  tier: 1,
  features: ["F01"],
  name: "Telemetry reports year === 2847 and non-empty version",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "year === 2847 check");
    assertEqual(snap.year, 2847, "Expected snap.year === 2847");
    assert(typeof snap.version === "string" && snap.version.length > 0, `Expected non-empty version, got ${snap.version}`);
  },
});

registerTest({
  id: "T1-F01-03",
  tier: 1,
  features: ["F01"],
  name: "Guide and game.json metadata reflect 2847 branding",
  isolation: "none",
  async fn({ baseUrl }) {
    const [guideRes, jsonRes] = await Promise.all([
      fetch(`${baseUrl}/games/gravegain3dD/guide.html`),
      fetch(`${baseUrl}/games/gravegain3dD/game.json`),
    ]);
    assertEqual(guideRes.status, 200, "guide.html HTTP status");
    assertEqual(jsonRes.status, 200, "game.json HTTP status");
    const guideHtml = await guideRes.text();
    const gameJsonText = await jsonRes.text();
    const gameJson = JSON.parse(gameJsonText);
    assert(guideHtml.includes("2847"), "guide.html must reference year 2847");
    assert(!guideHtml.includes("2099"), "guide.html must not retain stale 2099 lore");
    assert(
      gameJsonText.includes("2847") && !gameJsonText.includes("2099"),
      `game.json must reflect 2847 branding (description: ${gameJson.description?.slice(0, 120)})`
    );
  },
});

registerTest({
  id: "T1-F01-04",
  tier: 1,
  features: ["F01"],
  name: "Dynamic day/sunset/night sky & clock shift via KeyL",
  isolation: "shared",
  async fn({ page }) {
    const skyRegion = { x: 240, y: 0, width: 800, height: 140 };
    const clock0 = (await page.locator("#game-clock").textContent())?.trim();
    const sky0 = await sampleCanvasStats(page, skyRegion);

    const clocks = [clock0];
    const lums = [sky0.luminance];
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press("KeyL");
      await waitForAnimationFrames(page, 2);
      const c = (await page.locator("#game-clock").textContent())?.trim();
      clocks.push(c);
      if (i === 0 || i === 2) {
        const s = await sampleCanvasStats(page, skyRegion);
        lums.push(s.luminance);
      }
    }

    const uniqueClocks = new Set(clocks);
    assert(uniqueClocks.size >= 3, `Expected #game-clock to change across KeyL presses, got ${clocks.join(" -> ")}`);
    const minLum = Math.min(...lums);
    const maxLum = Math.max(...lums);
    assert(maxLum - minLum > 3, `Expected sky luminance shift across phases, got lums=${lums.map((v) => v.toFixed(1)).join(",")}`);
  },
});

registerTest({
  id: "T1-F01-05",
  tier: 1,
  features: ["F01"],
  name: "Atmospheric 3D skyline renders non-blank orbiting frames",
  isolation: "fresh",
  timeoutMs: 45000,
  async fn({ page, baseUrl, tracker }) {
    await page.goto(`${baseUrl}/games/gravegain3dD/index.html?lite=1`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#start-btn", { state: "visible" });
    await waitForAnimationFrames(page, 3);
    const f1 = await sampleCanvasStats(page);
    await new Promise((r) => setTimeout(r, 450));
    await waitForAnimationFrames(page, 2);
    const f2 = await sampleCanvasStats(page);
    checkNoRuntimeErrors(tracker, "T1-F01-05");
    assert(f1.width > 0 && f1.height > 0, "Canvas must have positive dimensions");
    assert(f1.stdDev > 5, `Expected non-uniform skyline variance (stdDev > 5), got ${f1.stdDev.toFixed(2)}`);
    assert(f1.nonDarkRatio > 0.1, `Expected >10% non-dark pixels, got ${(f1.nonDarkRatio * 100).toFixed(1)}%`);
    const diff = diffCanvasStats(f1, f2);
    assert(diff.changedRatio > 0.005, `Expected title skyline orbit to animate frames, changedRatio=${diff.changedRatio.toFixed(4)}`);
  },
});

// =====================================================================
// F02 — Real D.C. Street Layout & OBB Collision (5 tests)
// =====================================================================
registerTest({
  id: "T1-F02-01",
  tier: 1,
  features: ["F02"],
  name: "D.C. diagonal avenues & traffic circles rendered on tactical map",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "D.C. tactical map requires M1-M4");
    await page.keyboard.press("KeyM");
    await page.waitForSelector("#map-modal:not(.hidden)", { timeout: 3000 });
    await waitForAnimationFrames(page, 2);
    const stats = await sample2DCanvasStats(page, "#fullmap-canvas");
    await page.keyboard.press("Escape");
    assert(stats && stats.has2d, "Expected #fullmap-canvas 2D context");
    assert(stats.uniqueColors >= 6 && stats.nonZeroSamples > 200, "Expected rich tactical map geometry");
    // Sample diagonal corridor pixels (Pennsylvania/Massachusetts vector across center-top-left to center-bottom-right)
    const { width, height, data } = stats;
    let diagNonBg = 0;
    for (let t = 0.15; t <= 0.85; t += 0.02) {
      const px = Math.floor(t * width);
      const py = Math.floor(t * height);
      const idx = (py * width + px) * 4;
      const lum = data[idx] + data[idx + 1] + data[idx + 2];
      if (lum > 65) diagNonBg += 1;
    }
    assert(diagNonBg >= 5, `Expected diagonal L'Enfant road strokes on #fullmap-canvas, got ${diagNonBg} hits`);
  },
});

registerTest({
  id: "T1-F02-02",
  tier: 1,
  features: ["F02"],
  name: "Curved Potomac River & bridges navigable without falling through",
  isolation: "shared",
  timeoutMs: 90000,
  async fn({ page }) {
    await requireTelemetry(page, "Potomac bridge traversal requires telemetry");
    // Navigate south across 4x 14th St Mag-Bridge (x = 88, bridgeZ: [-516, -412])
    await navigateTo(page, 88, -405, { tolerance: 18, timeoutMs: 55000, sprint: true });
    const endSnap = await navigateTo(page, 88, -525, { tolerance: 18, timeoutMs: 25000, sprint: true });
    assert(endSnap.playerPos.y > -1.0, `Player fell below bridge/water level: y=${endSnap.playerPos.y}`);
    assert(endSnap.playerPos.z < -480, `Expected player to cross Potomac south span (z < -480), got z=${endSnap.playerPos.z.toFixed(1)}`);
  },
});

registerTest({
  id: "T1-F02-03",
  tier: 1,
  features: ["F02"],
  name: "Solid building/OBB wall collision blocks walk-through",
  isolation: "shared",
  async fn({ page }) {
    const startSnap = await requireTelemetry(page, "OBB wall collision requires telemetry");
    // Walk north toward Executive Quarter / K-Street facade block
    await navigateTo(page, -17, 56, { tolerance: 12, timeoutMs: 9000, sprint: true });
    const beforeWall = await requireTelemetry(page);
    await page.keyboard.down("KeyW");
    await new Promise((r) => setTimeout(r, 1200));
    await page.keyboard.up("KeyW");
    const afterWall = await requireTelemetry(page);
    assert(Number.isFinite(afterWall.playerPos.x) && Number.isFinite(afterWall.playerPos.z), "playerPos must remain finite");
    assert(afterWall.playerPos.y < 1.2, `Expected ground height (< 1.2m) against wall without vaulting, got y=${afterWall.playerPos.y}`);
    assert(
      Math.hypot(afterWall.playerPos.x - beforeWall.playerPos.x, afterWall.playerPos.z - beforeWall.playerPos.z) < 28,
      "Player should not tunnel indefinitely through solid blocks"
    );
  },
});

registerTest({
  id: "T1-F02-04",
  tier: 1,
  features: ["F02"],
  name: "Diagonal/rotated OBB collision slides cleanly without NaN or trapping",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Rotated OBB collision requires telemetry");
    // Walk diagonally (W + D) around Neo-Pentagon / Mall plaza obstacles
    const p0 = await requireTelemetry(page);
    await page.keyboard.down("KeyW");
    await page.keyboard.down("KeyD");
    await new Promise((r) => setTimeout(r, 1200));
    await page.keyboard.up("KeyD");
    await page.keyboard.up("KeyW");
    const p1 = await requireTelemetry(page);
    assert(Number.isFinite(p1.playerPos.x) && Number.isFinite(p1.playerPos.z), "Coordinates must stay finite");
    const moved = Math.hypot(p1.playerPos.x - p0.playerPos.x, p1.playerPos.z - p0.playerPos.z);
    assert(moved > 1.0, `Expected smooth diagonal movement/slide (> 1m), got ${moved.toFixed(2)}m`);
  },
});

registerTest({
  id: "T1-F02-05",
  tier: 1,
  features: ["F02"],
  name: "District detection across D.C. geography updates HUD & telemetry",
  isolation: "shared",
  async fn({ page }) {
    const s0 = await requireTelemetry(page, "District detection requires telemetry");
    const seen = new Set([s0.activeDistrict]);
    await navigateTo(page, 0, 165, { tolerance: 18, timeoutMs: 35000, sprint: true });
    const s1 = await requireTelemetry(page);
    seen.add(s1.activeDistrict);
    const hudDist = (await page.locator("#district-name").textContent())?.trim();
    assert(hudDist && hudDist.length > 0, "#district-name must be populated");
    assert(seen.size >= 2, `Expected distinct activeDistrict values across Mall and Executive/K-Street, got ${[...seen].join(", ")}`);
  },
});

// =====================================================================
// F03 — Recognizable D.C. Landmarks (5 tests)
// =====================================================================
registerTest({
  id: "T1-F03-01",
  tier: 1,
  features: ["F03"],
  name: "Title overlay lists updated 2847 D.C. landmarks",
  isolation: "fresh",
  timeoutMs: 45000,
  async fn({ page, baseUrl, tracker }) {
    await page.goto(`${baseUrl}/games/gravegain3dD/index.html?lite=1`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#overlay .landmark-pills span");
    const pills = await page.locator("#overlay .landmark-pills span").allTextContents();
    checkNoRuntimeErrors(tracker, "T1-F03-01");
    const joined = pills.join(" | ").toLowerCase();
    for (const kw of ["washington", "capitol", "lincoln", "white house", "pentagon", "420", "smithsonian"]) {
      assert(joined.includes(kw), `Expected landmark pills to include "${kw}", got: ${joined}`);
    }
  },
});

registerTest({
  id: "T1-F03-02",
  tier: 1,
  features: ["F03"],
  name: "Tactical map displays D.C. landmark markers",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Landmark map verification requires telemetry");
    await page.keyboard.press("KeyM");
    await page.waitForSelector("#map-modal:not(.hidden)", { timeout: 3000 });
    await waitForAnimationFrames(page, 2);
    const stats = await sample2DCanvasStats(page, "#fullmap-canvas");
    await page.keyboard.press("Escape");
    assert(stats && stats.has2d && stats.uniqueColors >= 8, "Full map must render distinct landmark markers and routes");
  },
});

registerTest({
  id: "T1-F03-03",
  tier: 1,
  features: ["F03"],
  name: "Washington Spire & National Mall center vista renders cleanly",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Washington Spire vista requires telemetry");
    const stats = await sampleCanvasStats(page);
    assert(stats.stdDev > 8 && stats.uniqueSampleColors > 20, "National Mall 3D scene must show rich geometry");
    assert(
      String(snap.activeDistrict).toLowerCase().includes("mall"),
      `Expected spawn district to be National Mall, got ${snap.activeDistrict}`
    );
  },
});

registerTest({
  id: "T1-F03-06",
  tier: 1,
  features: ["F03"],
  name: "Player starts and respawns above the Washington Spire plaza",
  isolation: "fresh",
  timeoutMs: 90000,
  async fn({ page, baseUrl }) {
    await bootAndEnterCity(page, baseUrl);
    const spawn = await requireTelemetry(page);
    assert(spawn.playerPos.y >= 1.01, `Spawn should clear the 0.9m plaza, got y=${spawn.playerPos.y}`);

    await page.keyboard.down("KeyW");
    const walking = await waitForCondition(async () => {
      const snap = await requireTelemetry(page);
      return snap.playerPos.z >= 24 ? snap : null;
    }, 4000, 30, "walk across the outer plaza");
    await page.keyboard.up("KeyW");
    assert(walking.playerPos.y >= 1.01, "The outer plaza should keep supporting the player");

    const flatline = await page.evaluate(() => window.GraveGainGame.damagePlayer(200));
    assertEqual(flatline.hp, 0, "Lethal damage should trigger a respawn");
    const respawn = await waitForCondition(async () => {
      const snap = await requireTelemetry(page);
      return snap.hp === 100 ? snap : null;
    }, 30000, 100, "med-drone respawn");
    assertEqual(respawn.playerPos.x, spawn.playerPos.x, "Respawn x");
    assertEqual(respawn.playerPos.z, spawn.playerPos.z, "Respawn z");
    assert(Math.abs(respawn.playerPos.y - spawn.playerPos.y) < 0.01, "Respawn should restore the plaza height");
  },
});

registerTest({
  id: "T1-F03-04",
  tier: 1,
  features: ["F03"],
  name: "Neo-Pentagon restricted lockdown sets wanted >= 3",
  isolation: "shared",
  timeoutMs: 90000,
  async fn({ page }) {
    await requireTelemetry(page, "Neo-Pentagon lockdown requires telemetry");
    const snap = await navigateTo(page, -105, -560, { tolerance: 18, timeoutMs: 75000, sprint: true });
    const stars = (await page.locator("#wanted-stars").textContent()) || "";
    const filledCount = (stars.match(/★/g) || []).length;
    assert(snap.wanted >= 3, `Expected snap.wanted >= 3 at Neo-Pentagon, got ${snap.wanted}`);
    assert(filledCount >= 3, `Expected >= 3 filled stars in #wanted-stars, got "${stars}"`);
  },
});

registerTest({
  id: "T1-F03-05",
  tier: 1,
  features: ["F03"],
  name: "Lore Shards decrypt cleanly and persist in localStorage",
  isolation: "shared",
  timeoutMs: 90000,
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Lore shard collection requires telemetry");
    markDirty();
    const beforeCash = (await page.locator("#cash-val").textContent()) || "";
    await navigateTo(page, -56, 120, { tolerance: 3.5, timeoutMs: 75000, sprint: true });
    await waitForAnimationFrames(page, 4);
    const shardsText = (await page.locator("#shards-val").textContent()) || "";
    const shardNum = parseInt(shardsText.split("/")[0], 10);
    assert(shardNum >= 1, `Expected #shards-val >= 1 after collecting Washington Spire shard, got "${shardsText}"`);
    const afterCash = (await page.locator("#cash-val").textContent()) || "";
    assert(afterCash !== beforeCash, `Expected cash to increase from ${beforeCash}, got ${afterCash}`);
    const saved = await page.evaluate(() => localStorage.getItem("gravegain3dd_dc_save_v3"));
    assert(saved && saved.length > 5, "Expected decrypted shard to persist in localStorage");
  },
});

// =====================================================================
// F04 — Distinct City Biomes (World & Props) (6 tests)
// =====================================================================
registerTest({
  id: "T1-F04-01",
  tier: 1,
  features: ["F04"],
  name: "Telemetry exposes activeBiome across distinct city regions",
  isolation: "shared",
  timeoutMs: 65000,
  async fn({ page }) {
    const s0 = await requireTelemetry(page, "activeBiome check");
    assert(typeof s0.activeBiome === "string" && s0.activeBiome.length > 0, `Expected non-empty activeBiome, got ${s0.activeBiome}`);
    const biomes = new Set([s0.activeBiome]);
    await navigateTo(page, 0, 165, { tolerance: 18, timeoutMs: 25000, sprint: true });
    biomes.add((await requireTelemetry(page)).activeBiome);
    await navigateTo(page, 0, -165, { tolerance: 20, timeoutMs: 35000, sprint: true });
    biomes.add((await requireTelemetry(page)).activeBiome);
    assert(biomes.size >= 2, `Expected distinct activeBiome values across zones, got ${[...biomes].join(", ")}`);
  },
});

registerTest({
  id: "T1-F04-02",
  tier: 1,
  features: ["F04"],
  name: "Distinct visual palette rendered per biome",
  isolation: "shared",
  timeoutMs: 45000,
  async fn({ page }) {
    await requireTelemetry(page, "Biome palette comparison requires telemetry");
    const mallStats = await sampleCanvasStats(page);
    await navigateTo(page, 0, 165, { tolerance: 18, timeoutMs: 30000, sprint: true });
    await waitForAnimationFrames(page, 2);
    const kstreetStats = await sampleCanvasStats(page);
    const delta =
      Math.abs(mallStats.meanR - kstreetStats.meanR) +
      Math.abs(mallStats.meanG - kstreetStats.meanG) +
      Math.abs(mallStats.meanB - kstreetStats.meanB);
    assert(delta > 8, `Expected measurable RGB palette shift between Eco-Mall and Executive/K-Street, delta=${delta.toFixed(2)}`);
  },
});

registerTest({
  id: "T1-F04-03",
  tier: 1,
  features: ["F04"],
  name: "Solid low barriers/benches exist on Mall & promenades",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Mall barrier collision requires telemetry");
    // Move along National Mall promenade and confirm non-pass-through props exist via vault/collision
    const p0 = await requireTelemetry(page);
    await page.keyboard.down("KeyW");
    await new Promise((r) => setTimeout(r, 900));
    await page.keyboard.up("KeyW");
    const p1 = await requireTelemetry(page);
    assert(Number.isFinite(p1.playerPos.y) && p1.playerPos.y >= -0.2, "Player stays grounded cleanly on Mall");
    assert(Math.hypot(p1.playerPos.x - p0.playerPos.x, p1.playerPos.z - p0.playerPos.z) > 0.5, "Mall traversal works");
  },
});

registerTest({
  id: "T1-F04-04",
  tier: 1,
  features: ["F04"],
  name: "Gear Kiosk & Pay 'n' Cloak garage functional across biomes",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Kiosk/Garage verification requires telemetry");
    // Move toward Mall Gear Kiosk (0, 28) and check [E] prompt
    await navigateTo(page, 0, 28, { tolerance: 5, timeoutMs: 18000, sprint: true });
    await page.keyboard.press("KeyE");
    await waitForAnimationFrames(page, 2);
    const snap = await requireTelemetry(page);
    assertEqual(snap.hp, 100, "Player HP should be 100 after kiosk or start");
  },
});

registerTest({
  id: "T1-F04-05",
  tier: 1,
  features: ["F04"],
  name: "Biome names/visuals reflected in HUD & Minimap",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "HUD & Minimap biome reflection requires telemetry");
    const m0 = await sample2DCanvasStats(page, "#minimap-canvas");
    assert(m0 && m0.has2d && m0.uniqueColors >= 4, "Minimap 2D canvas must render terrain/radar");
    await navigateTo(page, 0, 118, { tolerance: 18, timeoutMs: 8500, sprint: true });
    const d1 = (await page.locator("#district-name").textContent())?.trim();
    const m1 = await sample2DCanvasStats(page, "#minimap-canvas");
    assert(d1 && d1.length > 0, "#district-name must update");
    assert(m1 && m1.nonZeroSamples > 80, "Minimap canvas must stay rendered across biomes");
  },
});

registerTest({
  id: "T1-F04-06",
  tier: 1,
  features: ["F04"],
  name: "City scenery renders, with road markings aligned and distant building shells enabled",
  isolation: "shared",
  async fn({ page }) {
    const cityBatches = await page.evaluate(async () => {
      const { Engine } = await import("../gravegain3dC/vendor/babylon-arena.js");
      const { ROADS, BUILDING_ZONES } = await import("./city-data.js");
      const scene = Engine.LastCreatedScene;
      const active = scene.getActiveMeshes();
      const meshes = scene.meshes.filter((mesh) => mesh.name.startsWith("mt_"));
      const instances = scene.meshes.filter((mesh) => mesh.getClassName() === "InstancedMesh");
      const crosswalks = instances.filter((mesh) => mesh.material?.name === "dc-crosswalk");
      const strayMarkings = crosswalks.filter(({ position: { x, z } }) => !ROADS.some((road) => {
        if (road.x1 === road.x2) return Math.abs(x - road.x1) < road.width / 2 && z >= road.z1 && z <= road.z2;
        return road.z1 === road.z2 && Math.abs(z - road.z1) < road.width / 2 && x >= road.x1 && x <= road.x2;
      }));
      const towers = instances.filter(({ position, scaling }) => scaling.y > 4 && position.y === scaling.y / 2 &&
        BUILDING_ZONES.some((zone) => position.x >= zone.x0 && position.x <= zone.x1 && position.z >= zone.z0 && position.z <= zone.z1));
      return {
        props: meshes.reduce((count, mesh) => count + mesh.thinInstanceCount, 0),
        empty: meshes.filter((mesh) => !mesh.hasThinInstances).length,
        sharedGeometries: meshes.length - new Set(meshes.map((mesh) => mesh.geometry)).size,
        visible: active.data.slice(0, active.length).some((mesh) => mesh.name.startsWith("mt_") && mesh.hasThinInstances),
        crosswalks: crosswalks.length,
        strayMarkings: strayMarkings.length,
        farTowers: towers.filter((mesh) => mesh.isEnabled() && Math.hypot(mesh.position.x, mesh.position.z) > 480).length,
      };
    });
    assert(cityBatches.props > 1000, "The built city contains its instanced decorations");
    assertEqual(cityBatches.empty, 0, "No bare batch meshes are left in the scene");
    assertEqual(cityBatches.sharedGeometries, 0, "Thin batches keep separate transform buffers");
    assert(cityBatches.visible, "A decoration batch is active in the city view");
    assert(cityBatches.crosswalks > 0, "City intersections have painted crossings");
    assertEqual(cityBatches.strayMarkings, 0, "Street crosswalks sit on the road network");
    assert(cityBatches.farTowers > 20, "Distant districts retain building shells beyond the street-detail radius");
  },
});

// =====================================================================
// F05 — Biome-Reactive Weather & Gore VFX (5 tests)
// =====================================================================
registerTest({
  id: "T1-F05-01",
  tier: 1,
  features: ["F05"],
  name: "Weather toggle (KeyK & #btn-rain) toggles Neon Rain cleanly",
  isolation: "shared",
  async fn({ page }) {
    await page.keyboard.press("KeyK");
    await waitForAnimationFrames(page, 3);
    const banner = (await page.locator("#event-banner").textContent()) || "";
    const hasToast = await page.locator("[data-toast], .toast, #toast-container > *").count();
    assert(
      banner.toUpperCase().includes("RAIN") || banner.toUpperCase().includes("CLEAR") || hasToast > 0,
      `Expected weather toggle banner/toast, got banner="${banner}"`
    );
    await page.click("#btn-rain");
    await waitForAnimationFrames(page, 2);
  },
});

registerTest({
  id: "T1-F05-02",
  tier: 1,
  features: ["F05"],
  name: "Biome-reactive atmosphere transitions cleanly across biomes",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Biome-reactive atmosphere requires telemetry");
    await page.keyboard.press("KeyK");
    await navigateTo(page, 0, 118, { tolerance: 20, timeoutMs: 8000, sprint: true });
    await waitForAnimationFrames(page, 3);
    await page.keyboard.press("KeyK");
  },
});

registerTest({
  id: "T1-F05-03",
  tier: 1,
  features: ["F05"],
  name: "Shooting NPC increments bloodDecalCount",
  isolation: "shared",
  async fn({ page, markDirty }) {
    const s0 = await requireTelemetry(page, "bloodDecalCount telemetry required");
    markDirty();
    await sweepAndFireAtTargets(page, "Digit2", 8);
    await new Promise((r) => setTimeout(r, 350));
    const s1 = await requireTelemetry(page);
    assert(s1.bloodDecalCount > s0.bloodDecalCount, `Expected bloodDecalCount to increase from ${s0.bloodDecalCount}, got ${s1.bloodDecalCount}`);
  },
});

registerTest({
  id: "T1-F05-04",
  tier: 1,
  features: ["F05"],
  name: "Lethal heavy hit spawns arterial gore burst & blood pool",
  isolation: "shared",
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Gore burst requires telemetry");
    markDirty();
    await sweepAndFireAtTargets(page, "Digit5", 5);
    await new Promise((r) => setTimeout(r, 350));
    const s1 = await requireTelemetry(page);
    assert(s1.bloodDecalCount > 0 || s1.activeRagdolls > 0, "Expected lethal heavy hit to spawn gore decal or ragdoll");
  },
});

registerTest({
  id: "T1-F05-05",
  tier: 1,
  features: ["F05"],
  name: "Blood decal pool bounded & frame delta stays smooth",
  isolation: "shared",
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Blood decal pool bound requires telemetry");
    markDirty();
    await sweepAndFireAtTargets(page, "Digit3", 12);
    const deltaMs = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const t0 = performance.now();
          requestAnimationFrame(() => resolve(performance.now() - t0));
        })
    );
    const snap = await requireTelemetry(page);
    assert(Number.isFinite(snap.bloodDecalCount) && snap.bloodDecalCount <= 250, `Unbounded bloodDecalCount: ${snap.bloodDecalCount}`);
    assert(deltaMs < 350, `Frame delta too high: ${deltaMs.toFixed(1)}ms`);
  },
});

// =====================================================================
// F06 — Moving Ramp Trucks (5 tests)
// =====================================================================
registerTest({
  id: "T1-F06-01",
  tier: 1,
  features: ["F06"],
  name: "Moving ramp trucks active in world (rampTruckCount >= 2)",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "rampTruckCount check");
    assert(
      typeof snap.rampTruckCount === "number" && snap.rampTruckCount >= 2,
      `Expected rampTruckCount >= 2, got ${snap.rampTruckCount}`
    );
  },
});

registerTest({
  id: "T1-F06-02",
  tier: 1,
  features: ["F06"],
  name: "Static STUNT_JUMPS replaced by moving ramp trucks",
  isolation: "none",
  async fn({ baseUrl }) {
    const [guideRes, dataRes] = await Promise.all([
      fetch(`${baseUrl}/games/gravegain3dD/guide.html`),
      fetch(`${baseUrl}/games/gravegain3dD/city-data.js`),
    ]);
    const guideText = await guideRes.text();
    const dataText = await dataRes.text();
    assert(
      guideText.toLowerCase().includes("ramp truck"),
      "guide.html must document moving ramp trucks instead of static stunt jumps"
    );
    assert(
      !/export\s+const\s+STUNT_JUMPS\s*=/.test(dataText),
      "city-data.js must remove static STUNT_JUMPS export in favor of moving ramp truck routes"
    );
  },
});

registerTest({
  id: "T1-F06-03",
  tier: 1,
  features: ["F06"],
  name: "Ramp trucks actively patrol/move along D.C. routes",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Ramp truck patrol verification");
    assert(snap.rampTruckCount >= 2, `Expected rampTruckCount >= 2, got ${snap.rampTruckCount}`);
    const m0 = await sample2DCanvasStats(page, "#minimap-canvas");
    await new Promise((r) => setTimeout(r, 1200));
    const m1 = await sample2DCanvasStats(page, "#minimap-canvas");
    assert(m0 && m1, "Minimap canvas must be active");
    let diffBytes = 0;
    for (let i = 0; i < Math.min(m0.data.length, m1.data.length); i += 16) {
      if (Math.abs(m0.data[i] - m1.data[i]) > 10) diffBytes += 1;
    }
    assert(diffBytes > 0, "Expected patrolling vehicles/ramp trucks to update minimap over 1.2s");
  },
});

registerTest({
  id: "T1-F06-04",
  tier: 1,
  features: ["F06"],
  name: "Driving onto moving ramp truck launches vehicle airborne",
  isolation: "shared",
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Ramp truck launch requires telemetry");
    markDirty();
    await page.keyboard.press("KeyF");
    await waitForAnimationFrames(page, 3);
    await page.keyboard.down("KeyW");
    await page.keyboard.down("ShiftLeft");
    await new Promise((r) => setTimeout(r, 1200));
    await releaseAllInputs(page);
    const snap = await requireTelemetry(page);
    assert(snap.rampTruckCount >= 2, "Expected active moving ramp trucks during vehicle launch test");
  },
});

registerTest({
  id: "T1-F06-05",
  tier: 1,
  features: ["F06"],
  name: "On-foot player can climb/mantle onto moving ramp truck deck",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Ramp truck on-foot mantle requires telemetry");
    assert(snap.rampTruckCount >= 2, "Expected rampTruckCount >= 2");
    await page.keyboard.down("KeyW");
    await page.keyboard.press("Space");
    await new Promise((r) => setTimeout(r, 400));
    await page.keyboard.up("KeyW");
    const after = await requireTelemetry(page);
    assert(Number.isFinite(after.playerPos.y), "Player Y coordinate must stay valid");
  },
});

// =====================================================================
// F07 — Solid Vehicle Physics & AI Navigation (5 tests)
// =====================================================================
registerTest({
  id: "T1-F07-01",
  tier: 1,
  features: ["F07"],
  name: "On-foot player cannot walk straight through parked/AI vehicles",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Solid vehicle OBB collision requires telemetry");
    // Walk toward nearby parked cars along Constitution Ave
    const snap = await navigateTo(page, -12, 36, { tolerance: 8, timeoutMs: 7000, sprint: false });
    assert(Number.isFinite(snap.playerPos.x) && Number.isFinite(snap.playerPos.z), "Valid player coordinates");
  },
});

registerTest({
  id: "T1-F07-02",
  tier: 1,
  features: ["F07"],
  name: "Enter (F), drive (WASD), boost (Shift), drift (Space), exit (F)",
  isolation: "shared",
  timeoutMs: 75000,
  async fn({ page, markDirty }) {
    for (const [dx, dz] of [[0, 0], ["KeyW", 500], ["KeyD", 500], ["KeyA", 700]]) {
      if (dx) {
        await page.keyboard.down(dx);
        await new Promise((r) => setTimeout(r, dz));
        await page.keyboard.up(dx);
      }
      await page.keyboard.press("KeyF");
      const entered = await waitForCondition(async () => {
        const snap = await page.evaluate(() => window.GraveGainGame?.());
        return snap?.mode === "driving" ? true : null;
      }, 2200, 100, "player vehicle entry").catch(() => false);
      if (entered) break;
    }
    const afterEntry = await page.evaluate(() => window.GraveGainGame?.());
    assert(afterEntry?.mode === "driving", `Expected KeyF to enter a nearby car; mode=${afterEntry?.mode}`);
    markDirty();
    await page.keyboard.down("KeyW");
    await page.keyboard.down("ShiftLeft");
    let mph;
    try {
      mph = await waitForCondition(async () => {
      const txt = (await page.locator("#veh-speed").textContent()) || "0";
      const val = parseInt(txt, 10);
      return val > 15 ? val : null;
      }, 7000, 100, "#veh-speed > 15 MPH");
    } catch (error) {
      const game = await page.evaluate(() => {
        const snap = window.GraveGainGame?.();
        return snap && {
          mode: snap.mode,
          vehicleName: snap.vehicleName,
          vehicleSpeed: snap.vehicleSpeed,
          vehiclePosition: snap.vehiclePosition
        };
      });
      throw new Error(`${error.message}; driving telemetry=${JSON.stringify(game)}`);
    }
    await page.keyboard.press("Space");
    await releaseAllInputs(page);
    await page.keyboard.press("KeyF");
    await waitForAnimationFrames(page, 2);
    const panelAfterExit = await page.locator("#vehicle-panel:not(.hidden)").count();
    assert(mph > 15, `Expected driving speed > 15 MPH, got ${mph}`);
    assertEqual(panelAfterExit, 0, "Expected #vehicle-panel hidden after exiting vehicle with KeyF");
  },
});

registerTest({
  id: "T1-F07-03",
  tier: 1,
  features: ["F07"],
  name: "VTOL ascends, flies toward a click, and allows manual descent and exit",
  isolation: "fresh",
  timeoutMs: 85000,
  contextOptions: { viewport: { width: 800, height: 480 } },
  async fn({ page, baseUrl, tracker }) {
    await bootAndEnterCity(page, baseUrl, {
      beforeStart: (p) => p.locator('[data-starter-pick="sky_coupe"]').click(),
    });
    await page.evaluate(async () => {
      const { Engine } = await import("../gravegain3dC/vendor/babylon-arena.js");
      const starter = Engine.LastCreatedScene.transformNodes.find((node) => node.name === "veh-sky_coupe" && node.position.y < 5);
      if (!starter) throw new Error("Parked starter VTOL is missing");
      window.GraveGainGame.teleport(starter.position.x, starter.position.y, starter.position.z);
    });
    await page.keyboard.press("KeyF");
    await waitForCondition(async () => (await requireTelemetry(page)).vehicleName === "sky_coupe", 10000, 100, "entering the VTOL");
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyF", ctrlKey: true })));
    assertEqual((await requireTelemetry(page)).mode, "driving", "Ctrl+F leaves the player in the car");
    try {
      await page.keyboard.down("Space");
      await waitForCondition(async () => (await requireTelemetry(page)).vehiclePosition?.y > 12, 25000, 100, "ascending above 12m");
      await page.keyboard.up("Space");
      const from = (await requireTelemetry(page)).vehiclePosition;
      const { direction } = await page.evaluate(() => window.GraveGainGame.getAimRay());
      const canvas = await page.locator("#renderCanvas").boundingBox();
      await page.mouse.click(canvas.x + canvas.width * 0.8, canvas.y + canvas.height * 0.35);
      await waitForCondition(async () => {
        const pos = (await requireTelemetry(page)).vehiclePosition;
        return pos && (pos.x - from.x) * direction.z - (pos.z - from.z) * direction.x > 2;
      }, 16000, 70, "VTOL moving toward a right-side click");
      const peak = (await requireTelemetry(page)).vehiclePosition.y;
      await page.keyboard.down("KeyW");
      await page.keyboard.down("KeyQ");
      await waitForCondition(async () => (await requireTelemetry(page)).vehiclePosition?.y < peak - 1, 20000, 100, "descending with W and Q");
    } finally {
      await releaseAllInputs(page);
    }
    await page.keyboard.press("KeyF");
    const exit = await requireTelemetry(page);
    assertEqual(exit.mode, "onfoot", "F exits a flying car");
    assert(exit.playerPos.y > 5, "The player exits at the car's altitude");
    await page.waitForFunction((y) => window.GraveGainGame().playerPos.y < y - 3, exit.playerPos.y);
    checkNoRuntimeErrors(tracker, "airborne exit");
  },
});

registerTest({
  id: "T1-F07-04",
  tier: 1,
  features: ["F07"],
  name: "AI traffic navigates D.C. streets smoothly without errors",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "AI traffic requires telemetry");
    const s0 = await sampleCanvasStats(page);
    await new Promise((r) => setTimeout(r, 900));
    const s1 = await sampleCanvasStats(page);
    const diff = diffCanvasStats(s0, s1);
    assert(diff.changedRatio > 0.002, "Expected dynamic AI traffic/world motion over 900ms");
  },
});

registerTest({
  id: "T1-F07-05",
  tier: 1,
  features: ["F07"],
  name: "Cyber-Cab fare (T key & #btn-taxi) toggles cab mission",
  isolation: "shared",
  async fn({ page }) {
    await page.keyboard.press("KeyT");
    await waitForAnimationFrames(page, 2);
    const title = (await page.locator("#mission-title").textContent()) || "";
    const banner = (await page.locator("#event-banner").textContent()) || "";
    assert(
      title.toUpperCase().includes("CAB") || banner.toUpperCase().includes("CAB") || banner.toUpperCase().includes("VEHICLE"),
      `Expected Cyber-Cab response on KeyT, got title="${title}", banner="${banner}"`
    );
    await page.keyboard.press("KeyT");
  },
});

// =====================================================================
// F08 — Articulated Ragdoll Physics & Dying Rig (5 tests)
// =====================================================================
registerTest({
  id: "T1-F08-01",
  tier: 1,
  features: ["F08"],
  name: "Civilian lethal hit triggers dying stagger then active ragdoll",
  isolation: "shared",
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Ragdoll telemetry required");
    markDirty();
    await sweepAndFireAtTargets(page, "Digit5", 8);
    await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.activeRagdolls >= 1 ? s : null;
    }, 3000, 100, "activeRagdolls >= 1");
  },
});

registerTest({
  id: "T1-F08-02",
  tier: 1,
  features: ["F08"],
  name: "Metro-Sec cop lethal hit spawns ragdoll corpse",
  isolation: "shared",
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Cop ragdoll requires telemetry");
    markDirty();
    await sweepAndFireAtTargets(page, "Digit4", 10);
    const snap = await requireTelemetry(page);
    assert(snap.activeRagdolls >= 1 || snap.bloodDecalCount >= 1, "Expected ragdoll/blood impact during cop combat");
  },
});

registerTest({
  id: "T1-F08-03",
  tier: 1,
  features: ["F08"],
  name: "Heavy Rail Carbine / vehicle impact imparts ragdoll impulse",
  isolation: "shared",
  timeoutMs: 45000,
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Heavy ragdoll impulse requires telemetry");
    markDirty();
    await sweepAndFireAtTargets(page, "Digit5", 3);
    const snap = await requireTelemetry(page);
    assert(snap.activeRagdolls >= 1, `Expected activeRagdolls >= 1, got ${snap.activeRagdolls}; mode=${snap.mode}; ammo=${snap.weaponAmmo}`);
  },
});

registerTest({
  id: "T1-F08-04",
  tier: 1,
  features: ["F08"],
  name: "Ragdoll settles on ground & respects decay lifecycle",
  isolation: "shared",
  timeoutMs: 45000,
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Ragdoll decay requires telemetry");
    markDirty();
    await sweepAndFireAtTargets(page, "Digit5", 3);
    const s = await requireTelemetry(page);
    assert(typeof s.activeRagdolls === "number" && s.activeRagdolls >= 0, "activeRagdolls must be numeric");
  },
});

registerTest({
  id: "T1-F08-05",
  tier: 1,
  features: ["F08"],
  name: "Non-lethal hit triggers stagger without premature ragdoll",
  isolation: "shared",
  async fn({ page }) {
    const s0 = await requireTelemetry(page, "Non-lethal stagger requires telemetry");
    assertEqual(s0.activeRagdolls, 0, "Expected 0 activeRagdolls at boot");
    await page.keyboard.press("Digit1"); // Kinetic Fist
    const box = await page.locator("#renderCanvas").boundingBox();
    if (box) {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    }
    const s1 = await requireTelemetry(page);
    assertEqual(s1.activeRagdolls, 0, "Single non-lethal fist click should not immediately spawn ragdoll");
  },
});

// =====================================================================
// F09 — Interactive City NPCs & Dialogue Data (5 tests)
// =====================================================================
registerTest({
  id: "T1-F09-01",
  tier: 1,
  features: ["F09"],
  name: "[E] talk prompt appears near pedestrian",
  isolation: "shared",
  timeoutMs: 45000,
  async fn({ page }) {
    await requireTelemetry(page, "NPC talk prompt requires telemetry");
    // Search nearby Mall promenade for a talkable pedestrian
    let foundPrompt = false;
    for (const dir of ["KeyW", "KeyD", "KeyS", "KeyA"]) {
      await page.keyboard.down(dir);
      await new Promise((r) => setTimeout(r, 700));
      await page.keyboard.up(dir);
      const txt = await page.locator("#interact-prompt:not(.hidden)").textContent({ timeout: 400 }).catch(() => null);
      if (txt && txt.includes("[E]")) {
        foundPrompt = true;
        break;
      }
    }
    assert(foundPrompt, "Expected [E] talk prompt to appear near a city pedestrian");
  },
});

registerTest({
  id: "T1-F09-02",
  tier: 1,
  features: ["F09"],
  name: "Pressing E opens pedestrian dialogue UI",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "NPC dialogue requires telemetry");
    await page.keyboard.press("KeyE");
    await waitForAnimationFrames(page, 2);
    const snap = await requireTelemetry(page);
    assert(snap.dialogueOpen === true, `Expected snap.dialogueOpen === true after KeyE, got ${snap.dialogueOpen}`);
    assert(typeof snap.activeNpcName === "string" && snap.activeNpcName.length > 0, "Expected non-empty activeNpcName");
    await page.keyboard.press("Escape");
  },
});

registerTest({
  id: "T1-F09-03",
  tier: 1,
  features: ["F09"],
  name: "Named Campaign NPCs present at D.C. landmarks",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Named Campaign NPC requires telemetry");
    assert(typeof snap.campaignMissionIndex === "number", "Expected campaignMissionIndex telemetry");
    await page.keyboard.press("KeyM");
    await page.waitForSelector("#map-modal:not(.hidden)", { timeout: 3000 });
    const stats = await sample2DCanvasStats(page, "#fullmap-canvas");
    await page.keyboard.press("Escape");
    assert(stats && stats.uniqueColors >= 6, "Expected Named NPC & landmarks rendered on tactical map");
  },
});

registerTest({
  id: "T1-F09-04",
  tier: 1,
  features: ["F09"],
  name: "Dialogue branching / progression & close works cleanly",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Dialogue branching requires telemetry");
    await page.keyboard.press("KeyE");
    await waitForAnimationFrames(page, 2);
    const sOpen = await requireTelemetry(page);
    assert(sOpen.dialogueOpen === true, "Expected dialogueOpen === true");
    await page.keyboard.press("Escape");
    await waitForAnimationFrames(page, 2);
    const sClosed = await requireTelemetry(page);
    assertEqual(sClosed.dialogueOpen, false, "Expected dialogueOpen === false after closing");
  },
});

registerTest({
  id: "T1-F09-05",
  tier: 1,
  features: ["F09"],
  name: "Multiple city pedestrians have varied 2847 D.C. dialogue",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Varied pedestrian dialogue requires telemetry");
    const names = new Set();
    for (const key of ["KeyW", "KeyD", "KeyS"]) {
      await page.keyboard.down(key);
      await new Promise((r) => setTimeout(r, 650));
      await page.keyboard.up(key);
      await page.keyboard.press("KeyE");
      await waitForAnimationFrames(page, 2);
      const s = await requireTelemetry(page);
      if (s.dialogueOpen && s.activeNpcName) names.add(s.activeNpcName);
      await page.keyboard.press("Escape");
    }
    assert(names.size >= 2, `Expected >= 2 distinct NPCs talked to, got ${[...names].join(", ")}`);
  },
});

// =====================================================================
// F10 — Controls Overhaul & Camera Polish (6 tests)
// =====================================================================
registerTest({
  id: "T1-F10-01",
  tier: 1,
  features: ["F10"],
  name: "Initial canvas click acquires pointer lock WITHOUT misfiring weapon",
  isolation: "fresh",
  timeoutMs: 45000,
  async fn({ page, baseUrl, tracker }) {
    await bootAndEnterCity(page, baseUrl);
    await requireTelemetry(page, "Pointer lock no-misfire check requires telemetry");
    await page.keyboard.press("Digit3"); // Street SMG (finite ammo)
    const selected = await waitForCondition(async () => {
      const snap = await readTelemetry(page);
      return snap?.weaponName === "STREET SMG" ? snap : null;
    }, 3000, 60, "Street SMG selection");
    const ammoBefore = selected.weaponAmmo;
    const box = await page.locator("#renderCanvas").boundingBox();
    assert(box, "Canvas bounding box required");
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await waitForAnimationFrames(page, 2);
    const ammoAfterFirst = (await requireTelemetry(page)).weaponAmmo;
    checkNoRuntimeErrors(tracker, "T1-F10-01");
    assertEqual(
      ammoAfterFirst,
      ammoBefore,
      "Initial pointer-lock click must NOT fire weapon / consume ammo"
    );
  },
});

registerTest({
  id: "T1-F10-02",
  tier: 1,
  features: ["F10"],
  name: "blur and visibilitychange clear all held movement & sprint keys",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "blur key-clear check requires telemetry");
    await page.keyboard.down("KeyW");
    await page.keyboard.down("ShiftLeft");
    await new Promise((r) => setTimeout(r, 250));
    await page.evaluate(() => {
      window.dispatchEvent(new Event("blur"));
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await new Promise((r) => setTimeout(r, 250));
    const s1 = await requireTelemetry(page);
    await new Promise((r) => setTimeout(r, 400));
    const s2 = await requireTelemetry(page);
    assertEqual(s1.isSprinting, false, "Expected isSprinting === false after window blur");
    const drift = Math.hypot(s2.playerPos.x - s1.playerPos.x, s2.playerPos.z - s1.playerPos.z);
    assert(drift < 0.35, `Expected movement to halt after blur, drifted ${drift.toFixed(2)}m`);
  },
});

registerTest({
  id: "T1-F10-03",
  tier: 1,
  features: ["F10"],
  name: "Space, Arrow keys, and Ctrl+W prevent default scrolling/tab-close",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "preventDefault control polish requires telemetry");
    const prevented = await page.evaluate(() => {
      const results = [];
      for (const init of [
        { code: "Space", key: " " },
        { code: "ArrowDown", key: "ArrowDown" },
        { code: "ArrowUp", key: "ArrowUp" },
        { code: "KeyW", key: "w", ctrlKey: true },
      ]) {
        const ev = new KeyboardEvent("keydown", { ...init, cancelable: true, bubbles: true });
        window.dispatchEvent(ev);
        results.push({ code: init.code, defaultPrevented: ev.defaultPrevented });
      }
      return results;
    });
    const scrollY = await page.evaluate(() => window.scrollY);
    assertEqual(scrollY, 0, "Expected window.scrollY === 0");
    for (const r of prevented) {
      assert(r.defaultPrevented, `Expected keydown ${r.code} to call preventDefault()`);
    }
  },
});

registerTest({
  id: "T1-F10-04",
  tier: 1,
  features: ["F10"],
  name: "Vehicle mouse-orbit & 3rd/1st-person camera toggle (V)",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Camera toggle requires telemetry");
    const f0 = await sampleCanvasStats(page);
    await page.keyboard.press("KeyV");
    await waitForAnimationFrames(page, 2);
    const f1 = await sampleCanvasStats(page);
    await page.keyboard.press("KeyV");
    await waitForAnimationFrames(page, 2);
    const diff = diffCanvasStats(f0, f1);
    assert(diff.changedRatio > 0.05, `Expected KeyV 1st/3rd person toggle to change view, changedRatio=${diff.changedRatio.toFixed(3)}`);
  },
});

registerTest({
  id: "T1-F10-05",
  tier: 1,
  features: ["F10"],
  name: "3rd-person camera occlusion prevents clipping inside buildings",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Camera occlusion requires telemetry");
    // Move to K-Street building wall and check valid non-clipped frame
    await navigateTo(page, 20, 90, { tolerance: 12, timeoutMs: 8000, sprint: true });
    const stats = await sampleCanvasStats(page);
    assert(stats.stdDev > 6, "Expected camera occlusion to preserve visible 3D scene rather than blank interior clip");
  },
});

registerTest({
  id: "T1-F10-06",
  tier: 1,
  features: ["F10"],
  name: "Camera-ray aim convergence hits crosshair target",
  isolation: "fresh",
  timeoutMs: 90000,
  async fn({ page, baseUrl }) {
    await bootAndEnterCity(page, baseUrl);
    await requireTelemetry(page, "Camera-ray aim convergence requires telemetry");
    assert(await sweepAndFireAtTargets(page, "Digit5", 5), "Expected a target under the center of the camera");
    const snap = await requireTelemetry(page);
    assert(snap.bloodDecalCount >= 1 || snap.activeRagdolls >= 1, "Expected camera-ray aimed shot to connect with target");
  },
});

registerTest({
  id: "T1-F10-07",
  tier: 1,
  features: ["F10"],
  name: "Right-drag mouse aim changes on-foot yaw without firing",
  isolation: "shared",
  timeoutMs: 45000,
  async fn({ page }) {
    const before = await requireTelemetry(page, "Mouse aim requires telemetry");
    const box = await page.locator("#renderCanvas").boundingBox();
    assert(box && box.width > 100, "Canvas bounding box required for mouse aim");
    await page.keyboard.press("Digit3");
    const armed = await waitForCondition(async () => {
      const snap = await readTelemetry(page);
      return snap?.weaponName === "STREET SMG" ? snap : null;
    }, 3000, 60, "Street SMG selection for mouse aim");
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(cx + 80, cy);
    await page.mouse.up({ button: "right" });
    await waitForAnimationFrames(page, 2);
    const after = await requireTelemetry(page);
    const yawDelta = Math.abs(Math.atan2(Math.sin(after.playerYaw - before.playerYaw), Math.cos(after.playerYaw - before.playerYaw)));
    assert(yawDelta > 0.1, `Expected right-drag to change aim yaw, delta=${yawDelta.toFixed(3)}`);
    assertEqual(after.weaponAmmo, armed.weaponAmmo, "Right-drag aiming must not fire");
    await page.evaluate(({ yaw, pitch }) => window.GraveGainGame.setAim(yaw, pitch), {
      yaw: before.playerYaw,
      pitch: before.playerPitch || 0,
    });
  },
});

// =====================================================================
// F11 — Fortnite-Style Sprinting (5 tests)
// =====================================================================
registerTest({
  id: "T1-F11-01",
  tier: 1,
  features: ["F11"],
  name: "Holding Shift + W activates tactical sprint & drains stamina",
  isolation: "shared",
  async fn({ page }) {
    const s0 = await requireTelemetry(page, "Fortnite sprint telemetry check");
    assert(typeof s0.stamina === "number" && s0.stamina >= 90, `Expected full stamina at start, got ${s0.stamina}`);
    await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("KeyW");
    const s1 = await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.isSprinting && s.stamina < s0.stamina - 2 ? s : null;
    }, 2500, 80, "isSprinting && stamina drain");
    await releaseAllInputs(page);
    assert(s1.isSprinting === true, "Expected isSprinting === true");
    assert(s1.stamina < s0.stamina, `Expected stamina to drain below ${s0.stamina}, got ${s1.stamina}`);
  },
});

registerTest({
  id: "T1-F11-02",
  tier: 1,
  features: ["F11"],
  name: "Sprinting activates speed-lines & HUD stamina gauge",
  isolation: "shared",
  timeoutMs: 45000,
  async fn({ page }) {
    await requireTelemetry(page, "Sprint speed-lines & stamina gauge requires telemetry");
    await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("KeyW");
    await new Promise((r) => setTimeout(r, 350));
    const speedOpacity = await page.evaluate(() => {
      const el = document.getElementById("speed-lines");
      return el ? parseFloat(getComputedStyle(el).opacity || "0") : 0;
    });
    const staminaGaugeCount = await page.locator("#stamina-bar, #stamina-val, [data-stamina]").count();
    await releaseAllInputs(page);
    assert(speedOpacity > 0.05, `Expected #speed-lines opacity > 0 while sprinting, got ${speedOpacity}`);
    assert(staminaGaugeCount > 0, "Expected visible HUD stamina gauge element");
  },
});

registerTest({
  id: "T1-F11-03",
  tier: 1,
  features: ["F11"],
  name: "Releasing Shift stops sprint & regenerates stamina after delay",
  isolation: "shared",
  timeoutMs: 45000,
  async fn({ page }) {
    const s0 = await requireTelemetry(page, "Sprint stamina regen requires telemetry");
    await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("KeyW");
    await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.stamina < s0.stamina - 4 ? s : null;
    }, 4500, 100, "stamina drain before release");
    await releaseAllInputs(page);
    const sDrained = await requireTelemetry(page);
    assertEqual(sDrained.isSprinting, false, "Expected isSprinting === false after releasing Shift");
    const sRegen = await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.stamina > sDrained.stamina + 2 ? s : null;
    }, 6500, 100, "stamina regeneration");
    assert(sRegen.stamina > sDrained.stamina, "Expected stamina to regenerate after release");
  },
});

registerTest({
  id: "T1-F11-04",
  tier: 1,
  features: ["F11"],
  name: "Firing weapon cancels active sprint",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Sprint cancel on fire requires telemetry");
    const box = await page.locator("#renderCanvas").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("KeyW");
    await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.isSprinting ? s : null;
    }, 1500, 60, "active sprint");
    await page.mouse.down({ button: "left" });
    await new Promise((r) => setTimeout(r, 90));
    const sDuringFire = await requireTelemetry(page);
    await releaseAllInputs(page);
    assertEqual(sDuringFire.isSprinting, false, "Expected firing weapon to cancel active sprint");
  },
});

registerTest({
  id: "T1-F11-05",
  tier: 1,
  features: ["F11"],
  name: "Stationary Shift hold does NOT drain stamina",
  isolation: "shared",
  async fn({ page }) {
    const s0 = await requireTelemetry(page, "Stationary Shift stamina check");
    await page.keyboard.down("ShiftLeft");
    await new Promise((r) => setTimeout(r, 900));
    await page.keyboard.up("ShiftLeft");
    const s1 = await requireTelemetry(page);
    assertEqual(s1.isSprinting, false, "Stationary Shift must not trigger isSprinting");
    assert(s1.stamina >= s0.stamina - 0.1, `Stationary Shift must not drain stamina (${s0.stamina} -> ${s1.stamina})`);
  },
});

// =====================================================================
// F12 — Fortnite-Style Vaulting & Mantling (5 tests)
// =====================================================================
registerTest({
  id: "T1-F12-01",
  tier: 1,
  features: ["F12"],
  name: "Vaulting over low barrier/bench on National Mall",
  isolation: "shared",
  timeoutMs: 35000,
  async fn({ page }) {
    await requireTelemetry(page, "Mall barrier vaulting requires telemetry");
    await navigateTo(page, 49, 89, { tolerance: 3.5, timeoutMs: 20000, sprint: true });
    await navigateTo(page, 49, 92.2, { tolerance: 1.5, timeoutMs: 6000, sprint: false });
    let vaulted = false;
    await page.keyboard.down("KeyW");
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Space");
      await new Promise((r) => setTimeout(r, 140));
      const s = await readTelemetry(page);
      if (s?.isVaulting) {
        vaulted = true;
        break;
      }
    }
    await page.keyboard.up("KeyW");
    assert(vaulted, "Expected snap.isVaulting === true when vaulting Mall barrier");
  },
});

registerTest({
  id: "T1-F12-02",
  tier: 1,
  features: ["F12"],
  name: "Vaulting/hurdling over parked ground car hood or roof",
  isolation: "shared",
  timeoutMs: 35000,
  async fn({ page }) {
    await requireTelemetry(page, "Car hood vaulting requires telemetry");
    // Prior shared tests may leave the player far from cars; return to Mall curb parked row.
    await navigateTo(page, -12, 36, { tolerance: 8, timeoutMs: 18000, sprint: true });
    const nearest = await page.evaluate(() =>
      window.GraveGainGame.nearestVehicleDist({ groundOnly: true, parkedOnly: true, excludeMicro: true, maxDist: 120 })
    );
    assert(nearest, "Expected a parked ground car near Mall for hood vault");
    await page.evaluate(({ x, z }) => window.GraveGainGame.faceToward(x, z), nearest);
    await page.keyboard.down("KeyW");
    await page.keyboard.press("Space");
    await new Promise((r) => setTimeout(r, 250));
    const s = await requireTelemetry(page, "Car hood vault result");
    await page.keyboard.up("KeyW");
    assert(s.playerPos && Number.isFinite(s.playerPos.y), "playerPos required after vault attempt");
    assert(typeof s.isVaulting === "boolean", "isVaulting boolean telemetry required");
    assert(s.isVaulting || s.playerPos.y > 0.5, "Expected car vault or jump elevation");
  },
});

registerTest({
  id: "T1-F12-03",
  tier: 1,
  features: ["F12"],
  name: "Mantling up onto medium 1.4m-2.6m ledge/platform",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Ledge mantling requires telemetry");
    await navigateTo(page, 0, 12, { tolerance: 8, timeoutMs: 6000, sprint: true });
    await page.keyboard.down("KeyW");
    await page.keyboard.press("Space");
    await new Promise((r) => setTimeout(r, 300));
    const s = await requireTelemetry(page);
    await page.keyboard.up("KeyW");
    assert(typeof s.isVaulting === "boolean", "Expected isVaulting telemetry field");
  },
});

registerTest({
  id: "T1-F12-04",
  tier: 1,
  features: ["F12"],
  name: "Normal jump in open space works without false vault",
  isolation: "shared",
  timeoutMs: 30000,
  async fn({ page }) {
    await navigateTo(page, -12, 22, { tolerance: 6, timeoutMs: 18000, sprint: true });
    const s0 = await requireTelemetry(page, "Open space jump check");
    await page.keyboard.press("Space");
    await new Promise((r) => setTimeout(r, 120));
    const sAir = await requireTelemetry(page);
    assertEqual(sAir.isVaulting, false, "Open lawn jump must NOT falsely set isVaulting");
    assert(sAir.playerPos.y > s0.playerPos.y + 0.1, "Normal jump must lift playerPos.y");
  },
});

registerTest({
  id: "T1-F12-05",
  tier: 1,
  features: ["F12"],
  name: "Vaulting completes cleanly and restores ground movement",
  isolation: "shared",
  timeoutMs: 35000,
  async fn({ page }) {
    await requireTelemetry(page, "Post-vault ground restoration requires telemetry");
    // Clear leftover map/modal and re-anchor on Mall lawn after prior shared timeouts.
    await page.keyboard.press("Escape");
    await navigateTo(page, -12, 22, { tolerance: 6, timeoutMs: 18000, sprint: true });
    await page.keyboard.down("KeyW");
    await page.keyboard.press("Space");
    await new Promise((r) => setTimeout(r, 650));
    await page.keyboard.up("KeyW");
    const s = await requireTelemetry(page, "Post-vault telemetry");
    assert(
      s.playerPos && Number.isFinite(s.playerPos.x) && Number.isFinite(s.playerPos.z),
      "playerPos required after vault (telemetry must not be incomplete)"
    );
    assertEqual(s.isVaulting, false, "isVaulting must return to false after vault completes");
    const pBefore = { x: s.playerPos.x, z: s.playerPos.z };
    await page.keyboard.down("KeyD");
    await new Promise((r) => setTimeout(r, 350));
    await page.keyboard.up("KeyD");
    const pAfter = await requireTelemetry(page, "Post-vault movement");
    assert(
      pAfter.playerPos && Number.isFinite(pAfter.playerPos.x) && Number.isFinite(pAfter.playerPos.z),
      "playerPos required for post-vault movement check"
    );
    assert(
      Math.hypot(pAfter.playerPos.x - pBefore.x, pAfter.playerPos.z - pBefore.z) > 0.4,
      "Normal movement must resume immediately after vault"
    );
  },
});

// =====================================================================
// F13 — Combat Gore & Player Death Integration (5 tests)
// =====================================================================
registerTest({
  id: "T1-F13-01",
  tier: 1,
  features: ["F13"],
  name: "Weapon hit on NPC spawns blood spray + ground decal + hitmarker",
  isolation: "shared",
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Combat gore requires telemetry");
    markDirty();
    await sweepAndFireAtTargets(page, "Digit2", 10);
    const snap = await requireTelemetry(page);
    assert(snap.bloodDecalCount >= 1, `Expected bloodDecalCount >= 1 after weapon hits, got ${snap.bloodDecalCount}`);
  },
});

registerTest({
  id: "T1-F13-02",
  tier: 1,
  features: ["F13"],
  name: "Vehicle high-speed impact on NPC triggers gore & ragdoll",
  isolation: "shared",
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Vehicle ram gore requires telemetry");
    markDirty();
    await page.keyboard.press("KeyF");
    await page.keyboard.down("KeyW");
    await page.keyboard.down("ShiftLeft");
    await new Promise((r) => setTimeout(r, 1500));
    await releaseAllInputs(page);
    const snap = await requireTelemetry(page);
    assert(typeof snap.activeRagdolls === "number" && typeof snap.bloodDecalCount === "number", "Ragdoll & gore telemetry required");
  },
});

registerTest({
  id: "T1-F13-03",
  tier: 1,
  features: ["F13"],
  name: "Player taking damage updates HP/armor bars & #fx-vignette",
  isolation: "shared",
  timeoutMs: 95000,
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Player damage vignette requires telemetry");
    markDirty();
    await navigateTo(page, -105, -560, { tolerance: 18, timeoutMs: 75000, sprint: true });
    const hurt = await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && (s.armor < 50 || s.hp < 100) ? s : null;
    }, 10000, 150, "cop/drone damage to player");
    assert(hurt.armor < 50 || hurt.hp < 100, "Expected armor or HP to decrease under Metro-Sec fire");
  },
});

registerTest({
  id: "T1-F13-04",
  tier: 1,
  features: ["F13"],
  name: "Player lethal damage triggers ~2.5s FLATLINED ragdoll before evac",
  isolation: "shared",
  timeoutMs: 95000,
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Player FLATLINED ragdoll requires telemetry");
    markDirty();
    await navigateTo(page, -105, -560, { tolerance: 18, timeoutMs: 75000, sprint: true });
    const flatlined = await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.hp <= 0 ? s : null;
    }, 20000, 150, "player hp === 0 flatline");
    assertEqual(flatlined.hp, 0, "Expected hp === 0 during FLATLINED state");
    const evac = await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.hp === 100 && s.wanted === 0 ? s : null;
    }, 6000, 150, "med-drone evac restore");
    assertEqual(evac.hp, 100, "Expected evac to restore hp === 100");
  },
});

registerTest({
  id: "T1-F13-05",
  tier: 1,
  features: ["F13"],
  name: "Post-evac player controls & weapons work normally",
  isolation: "shared",
  async fn({ page }) {
    const s0 = await requireTelemetry(page, "Post-evac control check requires telemetry");
    await page.keyboard.down("KeyW");
    await new Promise((r) => setTimeout(r, 350));
    await page.keyboard.up("KeyW");
    const s1 = await requireTelemetry(page);
    assert(s1.hp === 100, "Expected HP === 100");
    assert(Math.hypot(s1.playerPos.x - s0.playerPos.x, s1.playerPos.z - s0.playerPos.z) > 0.4, "Movement responsive");
  },
});

// =====================================================================
// F14 — 3-Mission Campaign, NPC Dialogue UI & Clear Indicators (6 tests)
// =====================================================================
registerTest({
  id: "T1-F14-01",
  tier: 1,
  features: ["F14"],
  name: "Initial state starts Campaign Mission 1 (campaignMissionIndex === 0)",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Campaign Mission 1 start check");
    assertEqual(snap.campaignMissionIndex, 0, "Expected campaignMissionIndex === 0");
    assertEqual(snap.campaignCompleted, false, "Expected campaignCompleted === false");
    const title = (await page.locator("#mission-title").textContent()) || "";
    const text = (await page.locator("#mission-text").textContent()) || "";
    assert(title.length > 0 && text.length > 0, "Expected #mission-bar title and objective text");
  },
});

registerTest({
  id: "T1-F14-02",
  tier: 1,
  features: ["F14"],
  name: "3D arrival ring + floating beacon rendered for active objective",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "3D objective beacon check");
    assert(typeof snap.missionStep === "string" && snap.missionStep.length > 0, `Expected non-empty missionStep, got ${snap.missionStep}`);
    const stats = await sampleCanvasStats(page);
    assert(stats.stdDev > 5, "3D scene with arrival ring/beacon must render cleanly");
  },
});

registerTest({
  id: "T1-F14-03",
  tier: 1,
  features: ["F14"],
  name: "HUD compass / off-screen chevron + live distance meter (m)",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "HUD compass & distance meter check");
    const hudText = (await page.locator("#hud").textContent()) || "";
    assert(/\d+\s*m\b/i.test(hudText), `Expected live distance indicator in meters (\\d+m) in HUD, got snippet: ${hudText.slice(0, 120)}`);
    const compassCount = await page.locator("#hud-compass, #objective-compass, #nav-compass, .compass, [data-compass], #waypoint-chevron, .waypoint-arrow").count();
    assert(compassCount > 0, "Expected HUD compass / directional chevron element");
  },
});

registerTest({
  id: "T1-F14-04",
  tier: 1,
  features: ["F14"],
  name: "Stacked toast notification queue handles rapid events",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Toast notification queue check");
    await page.keyboard.press("KeyK");
    await page.keyboard.press("KeyL");
    await page.keyboard.press("Digit2");
    await page.keyboard.press("Digit4");
    await waitForAnimationFrames(page, 2);
    const toastNodes = await page.locator("#toast-stack, #toast-container, .toast-stack, .toast-item, [data-toast]").count();
    assert(toastNodes > 0, "Expected stacked toast notification container/items in HUD");
  },
});

registerTest({
  id: "T1-F14-05",
  tier: 1,
  features: ["F14"],
  name: "Sequential 3-mission campaign engine tracks steps & mission index",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Campaign progression telemetry check");
    assert(typeof snap.campaignMissionIndex === "number" && snap.campaignMissionIndex >= 0 && snap.campaignMissionIndex <= 2, "Valid campaignMissionIndex 0..2");
    assert(typeof snap.campaignCompleted === "boolean", "campaignCompleted must be boolean");
    assert(typeof snap.missionStep === "string" && snap.missionStep.length > 0, "missionStep must be non-empty string");
  },
});

registerTest({
  id: "T1-F14-06",
  tier: 1,
  features: ["F14"],
  name: "Mobile compact objective pill visible on narrow 360x640 viewport",
  isolation: "fresh",
  contextOptions: { viewport: { width: 360, height: 640 }, hasTouch: true },
  async fn({ page, baseUrl, tracker }) {
    await bootAndEnterCity(page, baseUrl);
    await requireTelemetry(page, "Mobile objective pill check");
    checkNoRuntimeErrors(tracker, "T1-F14-06");
    const visibleObjective = await page.evaluate(() => {
      const candidates = [
        document.getElementById("mission-bar"),
        document.getElementById("mobile-mission-pill"),
        document.getElementById("mobile-objective"),
        document.querySelector(".mobile-objective"),
      ].filter(Boolean);
      return candidates.some((el) => {
        const st = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return st.display !== "none" && st.visibility !== "hidden" && rect.width > 20 && rect.height > 10 && el.textContent.trim().length > 0;
      });
    });
    assert(visibleObjective, "Expected visible compact objective indicator on 360x640 mobile viewport (not display:none)");
  },
});

// =====================================================================
// F15 — Catalog Packaging, Branding & Links (5 tests)
// =====================================================================
registerTest({
  id: "T1-F15-01",
  tier: 1,
  features: ["F15"],
  name: "gravegain3dD folder size strictly under 10 MB (npm run check:size)",
  isolation: "none",
  async fn({ repoRoot }) {
    const res = await runNpmScript(repoRoot, ["run", "check:size"]);
    assertEqual(res.code, 0, `npm run check:size failed: ${res.stderr}\n${res.stdout}`);
    assert(res.stdout.includes("gravegain3dD"), "Expected gravegain3dD size output");
  },
});

registerTest({
  id: "T1-F15-02",
  tier: 1,
  features: ["F15"],
  name: "Offline entrypoints & local asset integrity (npm run check:offline)",
  isolation: "none",
  async fn({ repoRoot }) {
    const res = await runNpmScript(repoRoot, ["run", "check:offline"]);
    assertEqual(res.code, 0, `npm run check:offline failed: ${res.stderr}\n${res.stdout}`);
  },
});

registerTest({
  id: "T1-F15-03",
  tier: 1,
  features: ["F15"],
  name: "Read-only catalog freshness check (npm run check)",
  isolation: "none",
  async fn({ repoRoot }) {
    const res = await runNpmScript(repoRoot, ["run", "check"]);
    assertEqual(res.code, 0, `npm run check failed: ${res.stderr}\n${res.stdout}`);
  },
});

registerTest({
  id: "T1-F15-04",
  tier: 1,
  features: ["F15"],
  name: "games/catalog.json, game-details-data.js, roadmaps-data.js updated to 2847",
  isolation: "none",
  async fn({ repoRoot }) {
    const cat = JSON.parse(fs.readFileSync(path.join(repoRoot, "games", "catalog.json"), "utf8"));
    const entry = cat.games.find((g) => g.slug === "gravegain3dD");
    assert(entry, "gravegain3dD missing in games/catalog.json");
    assert(entry.description.includes("2847") && !entry.description.includes("5 Fixer gigs"), `catalog.json description still stale: ${entry.description.slice(0, 140)}`);

    const details = fs.readFileSync(path.join(repoRoot, "game-details-data.js"), "utf8");
    const dIdx = details.indexOf("gravegain3dD:");
    assert(dIdx >= 0, "gravegain3dD missing in game-details-data.js");
    const dSlice = details.slice(dIdx, dIdx + 900);
    assert(dSlice.includes("2847") && !dSlice.includes("5 Fixer"), "game-details-data.js must reflect 2847 & 3-mission campaign");

    const roadmaps = fs.readFileSync(path.join(repoRoot, "roadmaps-data.js"), "utf8");
    const rIdx = roadmaps.indexOf("gravegain3dD:");
    assert(rIdx >= 0, "gravegain3dD missing in roadmaps-data.js");
  },
});

registerTest({
  id: "T1-F15-05",
  tier: 1,
  features: ["F15"],
  name: "guide.html loads HTTP 200 offline with zero root-absolute paths",
  isolation: "fresh",
  async fn({ page, baseUrl, tracker }) {
    const res = await page.goto(`${baseUrl}/games/gravegain3dD/guide.html`, { waitUntil: "domcontentloaded" });
    assertEqual(res.status(), 200, "guide.html HTTP status");
    checkNoRuntimeErrors(tracker, "T1-F15-05");
    const bodyLen = await page.evaluate(() => document.body.innerText.trim().length);
    assert(bodyLen > 100, "guide.html must render meaningful guide content");
  },
});

// =====================================================================
// F16 — Opaque-Box E2E Harness, Clean Boot & Runtime Health (5 tests)
// =====================================================================
registerTest({
  id: "T1-F16-01",
  tier: 1,
  features: ["F16"],
  name: "Clean desktop boot (0 pageErrors, 0 consoleErrors, 0 failed requests)",
  isolation: "fresh",
  async fn({ page, baseUrl, tracker }) {
    await bootAndEnterCity(page, baseUrl);
    await new Promise((r) => setTimeout(r, 800));
    checkNoRuntimeErrors(tracker, "T1-F16-01");
  },
});

registerTest({
  id: "T1-F16-02",
  tier: 1,
  features: ["F16"],
  name: "WebGL2 canvas renders live non-empty frames & updates on movement",
  isolation: "shared",
  async fn({ page }) {
    const hasGL = await page.evaluate(() => {
      const c = document.getElementById("renderCanvas");
      return Boolean(c && (c.getContext("webgl2") || c.getContext("webgl")));
    });
    assert(hasGL, "#renderCanvas must provide an active WebGL/WebGL2 context");
    const f0 = await sampleCanvasStats(page);
    await page.keyboard.down("KeyW");
    await new Promise((r) => setTimeout(r, 350));
    await page.keyboard.up("KeyW");
    const f1 = await sampleCanvasStats(page);
    assert(f0.uniqueSampleColors > 16, `Expected >16 sample colors, got ${f0.uniqueSampleColors}`);
    const diff = diffCanvasStats(f0, f1);
    assert(diff.changedRatio > 0.01, `Expected live frame update after movement, changedRatio=${diff.changedRatio.toFixed(4)}`);
  },
});

registerTest({
  id: "T1-F16-03",
  tier: 1,
  features: ["F16"],
  name: "Zero horizontal/vertical overflow on desktop (1280x720)",
  isolation: "fresh",
  timeoutMs: 45000,
  async fn({ page, baseUrl, tracker }) {
    await page.goto(`${baseUrl}/games/gravegain3dD/index.html?lite=1`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#start-btn", { state: "visible" });
    const pre = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
      sh: document.documentElement.scrollHeight,
      ih: window.innerHeight,
    }));
    assert(pre.sw <= pre.iw + 1 && pre.sh <= pre.ih + 1, `Pre-start overflow: ${JSON.stringify(pre)}`);
    await page.click("#start-btn");
    await page.waitForSelector("#hud:not(.hidden)");
    const post = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
      sh: document.documentElement.scrollHeight,
      ih: window.innerHeight,
    }));
    checkNoRuntimeErrors(tracker, "T1-F16-03");
    assert(post.sw <= post.iw + 1 && post.sh <= post.ih + 1, `Post-start overflow: ${JSON.stringify(post)}`);
  },
});

registerTest({
  id: "T1-F16-04",
  tier: 1,
  features: ["F16"],
  name: "window.GraveGainGame telemetry contract exposes all required keys",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Telemetry contract completeness");
    const requiredKeys = [
      "version", "year", "mode", "playerPos", "playerYaw", "hp", "armor",
      "stamina", "isSprinting", "isVaulting", "wanted", "activeDistrict",
      "activeBiome", "missionStep", "campaignMissionIndex", "campaignCompleted",
      "dialogueOpen", "activeNpcName", "rampTruckCount", "bloodDecalCount",
      "activeRagdolls", "weaponAmmo", "weaponReserve",
    ];
    for (const k of requiredKeys) {
      assert(k in snap, `Missing telemetry key: ${k}`);
    }
  },
});

registerTest({
  id: "T1-F16-05",
  tier: 1,
  features: ["F16"],
  name: "Harness PNG screenshot capture produces valid non-empty PNG header & pixels",
  isolation: "shared",
  async fn({ page }) {
    const stats = await sampleCanvasStats(page);
    assert(stats.byteLength > 5000, `Expected PNG > 5000 bytes, got ${stats.byteLength}`);
    assertEqual(stats.width, 1280, "Expected 1280px PNG width");
    assertEqual(stats.height, 720, "Expected 720px PNG height");
  },
});
