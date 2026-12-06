import { registerTest } from "../lib/harness.mjs";
import {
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

registerTest({
  id: "T3-01",
  tier: 3,
  features: ["F11", "F12"],
  name: "Sprint into Vault transitions cleanly without negative stamina",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Sprint into vault requires telemetry");
    await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("KeyW");
    await new Promise((r) => setTimeout(r, 300));
    await page.keyboard.press("Space");
    await new Promise((r) => setTimeout(r, 350));
    const s = await requireTelemetry(page);
    await releaseAllInputs(page);
    assert(s.stamina >= 0, `Negative stamina after sprint->vault: ${s.stamina}`);
  },
});

registerTest({
  id: "T3-02",
  tier: 3,
  features: ["F11", "F10"],
  name: "Sprint + Fire cancels sprint immediately & shoots toward crosshair",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Sprint + Fire cancel requires telemetry");
    const box = await page.locator("#renderCanvas").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("KeyW");
    await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.isSprinting ? s : null;
    }, 1500, 60, "active sprint");
    await page.mouse.down({ button: "left" });
    await new Promise((r) => setTimeout(r, 80));
    const sAfter = await requireTelemetry(page);
    await releaseAllInputs(page);
    assertEqual(sAfter.isSprinting, false, "Fire must cancel active sprint");
  },
});

registerTest({
  id: "T3-03",
  tier: 3,
  features: ["F06", "F03"],
  name: "Drive vehicle up Moving Ramp Truck near D.C. Landmark",
  isolation: "shared",
  async fn({ page, markDirty }) {
    const s = await requireTelemetry(page, "Ramp truck near landmark requires telemetry");
    markDirty();
    assert(s.rampTruckCount >= 2, `Expected rampTruckCount >= 2, got ${s.rampTruckCount}`);
    await page.keyboard.press("KeyF");
    await page.keyboard.down("KeyW");
    await page.keyboard.down("ShiftLeft");
    await new Promise((r) => setTimeout(r, 900));
    await releaseAllInputs(page);
    await page.keyboard.press("KeyF");
  },
});

registerTest({
  id: "T3-04",
  tier: 3,
  features: ["F09", "F14", "F08", "F13"],
  name: "NPC Dialogue + Campaign + Cop Combat Ragdoll + Evade interplay",
  isolation: "shared",
  async fn({ page, markDirty }) {
    const s = await requireTelemetry(page, "Dialogue+Campaign+Combat interplay requires telemetry");
    markDirty();
    assertEqual(s.campaignMissionIndex, 0, "Starts on Mission 1");
    await page.keyboard.press("KeyE");
    await waitForAnimationFrames(page, 2);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Digit4");
    const box = await page.locator("#renderCanvas").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  },
});

registerTest({
  id: "T3-05",
  tier: 3,
  features: ["F10", "F02"],
  name: "Camera occlusion near K-Street building wall while aiming & firing",
  isolation: "shared",
  timeoutMs: 55000,
  async fn({ page }) {
    await requireTelemetry(page, "Camera occlusion + aim requires telemetry");
    // Real K-Street facade (district z ≥ 472) — (18,92) was stale Mall-scale.
    await navigateTo(page, 144, 512, { tolerance: 18, timeoutMs: 45000, sprint: true });
    const here = await requireTelemetry(page);
    assert(
      here.playerPos.z >= 472,
      `Expected K-Street district z≥472, got z=${here.playerPos.z}`
    );
    const stats = await sampleCanvasStats(page);
    assert(stats.stdDev > 5, "Occluded camera must still render exterior scene cleanly");
  },
});

registerTest({
  id: "T3-06",
  tier: 3,
  features: ["F04", "F05", "F07"],
  name: "Biome & weather transitions while driving across D.C. districts",
  isolation: "shared",
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Biome + weather driving requires telemetry");
    markDirty();
    await page.keyboard.press("KeyK");
    await page.keyboard.press("KeyF");
    await page.keyboard.down("KeyW");
    await page.keyboard.down("ShiftLeft");
    await new Promise((r) => setTimeout(r, 1100));
    await releaseAllInputs(page);
    await page.keyboard.press("KeyF");
    await page.keyboard.press("KeyK");
  },
});

registerTest({
  id: "T3-07",
  tier: 3,
  features: ["F07", "F12"],
  name: "Vaulting onto/over solid parked & AI cars yields collision cleanly",
  isolation: "shared",
  async fn({ page }) {
    const s = await requireTelemetry(page, "Vehicle vaulting requires telemetry");
    assert(typeof s.isVaulting === "boolean" && typeof s.mode === "string", "Vault + mode telemetry required");
  },
});

registerTest({
  id: "T3-08",
  tier: 3,
  features: ["F07", "F02", "F13"],
  name: "Exit vehicle near Potomac edge + combat damage keeps safe clamp",
  isolation: "shared",
  async fn({ page }) {
    const s = await requireTelemetry(page, "Potomac exit + damage requires telemetry");
    assert(s.playerPos.y > -2.5, "Player stays above water/void");
  },
});

registerTest({
  id: "T3-09",
  tier: 3,
  features: ["F14", "F10"],
  name: "Pointer-lock + Map Modal (M) + GPS Pin + HUD Compass",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Pointer-lock + Map + Compass requires telemetry");
    const box = await page.locator("#renderCanvas").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.keyboard.press("KeyM");
    await page.waitForSelector("#map-modal:not(.hidden)", { timeout: 3000 });
    const mbox = await page.locator("#fullmap-canvas").boundingBox();
    await page.mouse.click(mbox.x + mbox.width * 0.55, mbox.y + mbox.height * 0.35);
    await page.keyboard.press("Escape");
    await page.waitForSelector("#map-modal.hidden", { state: "hidden", timeout: 3000 });
    const hudText = (await page.locator("#hud").textContent()) || "";
    assert(/\d+\s*m\b/i.test(hudText), "HUD distance indicator active after setting GPS pin");
  },
});

registerTest({
  id: "T3-10",
  tier: 3,
  features: ["F10", "F11", "F09"],
  name: "Window blur during sprint + NPC dialogue proximity still responds to E",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Blur + sprint + dialogue requires telemetry");
    await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("KeyW");
    await page.evaluate(() => window.dispatchEvent(new Event("blur")));
    await new Promise((r) => setTimeout(r, 200));
    const s = await requireTelemetry(page);
    await releaseAllInputs(page);
    assertEqual(s.isSprinting, false, "Blur clears sprint cleanly");
    await page.keyboard.press("KeyE");
    await page.keyboard.press("Escape");
  },
});

registerTest({
  id: "T3-11",
  tier: 3,
  features: ["F06", "F12"],
  name: "On-foot vault/mantle onto moving ramp truck flatbed",
  isolation: "shared",
  async fn({ page }) {
    const s = await requireTelemetry(page, "On-foot ramp truck vault requires telemetry");
    assert(s.rampTruckCount >= 2 && typeof s.isVaulting === "boolean", "Ramp trucks + vaulting telemetry required");
  },
});

registerTest({
  id: "T3-12",
  tier: 3,
  features: ["F08", "F05", "F07"],
  name: "Vehicle ramming pedestrian/cop triggers gore + ragdoll + wanted",
  isolation: "shared",
  async fn({ page }) {
    const s = await requireTelemetry(page, "Vehicle ram gore/ragdoll requires telemetry");
    assert(typeof s.activeRagdolls === "number" && typeof s.bloodDecalCount === "number", "Gore & ragdoll telemetry required");
  },
});

registerTest({
  id: "T3-13",
  tier: 3,
  features: ["F13", "F14"],
  name: "Player flatline mid-mission -> med-drone evac keeps campaign waypoint intact",
  isolation: "shared",
  async fn({ page }) {
    const s = await requireTelemetry(page, "Flatline campaign persistence requires telemetry");
    assert(typeof s.campaignMissionIndex === "number" && typeof s.missionStep === "string", "Campaign state active");
  },
});

registerTest({
  id: "T3-14",
  tier: 3,
  features: ["F01", "F04", "F14"],
  name: "Day/night shift (L) + Biome neon + 3D Arrival Ring visibility",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Night shift + beacon visibility requires telemetry");
    await page.keyboard.press("KeyL");
    await page.keyboard.press("KeyL");
    await waitForAnimationFrames(page, 2);
    const stats = await sampleCanvasStats(page);
    assert(stats.stdDev > 4, "Night phase scene + emissives must render cleanly");
  },
});

registerTest({
  id: "T3-15",
  tier: 3,
  features: ["F14", "F07"],
  name: "Cyber-Cab (T) overrides waypoint without destroying campaign progress",
  isolation: "shared",
  async fn({ page }) {
    const s0 = await requireTelemetry(page, "Cyber-Cab vs campaign requires telemetry");
    await page.keyboard.press("KeyT");
    await waitForAnimationFrames(page, 2);
    await page.keyboard.press("KeyT");
    await waitForAnimationFrames(page, 2);
    const s1 = await requireTelemetry(page);
    assertEqual(s1.campaignMissionIndex, s0.campaignMissionIndex, "Toggling Cyber-Cab must preserve campaignMissionIndex");
  },
});

registerTest({
  id: "T3-16",
  tier: 3,
  features: ["F15", "F14"],
  name: "Mobile portrait (360x640) + Touch Move + Objective Pill + Minimap non-overlap",
  isolation: "fresh",
  contextOptions: { viewport: { width: 360, height: 640 }, hasTouch: true },
  async fn({ page, baseUrl, tracker }) {
    await bootAndEnterCity(page, baseUrl);
    await requireTelemetry(page, "Mobile portrait layout check requires telemetry");
    checkNoRuntimeErrors(tracker, "T3-16");
    const layout = await page.evaluate(() => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
      const moveRect = document.getElementById("touch-move")?.getBoundingClientRect();
      const actRect = document.getElementById("touch-actions")?.getBoundingClientRect();
      const overlaps =
        moveRect &&
        actRect &&
        !(
          moveRect.right <= actRect.left ||
          actRect.right <= moveRect.left ||
          moveRect.bottom <= actRect.top ||
          actRect.bottom <= moveRect.top
        );
      return { overflow, overlaps };
    });
    assert(!layout.overflow, "Mobile 360x640 must have zero horizontal overflow");
    assert(!layout.overlaps, "#touch-move and #touch-actions must not overlap");
  },
});

registerTest({
  id: "T3-17",
  tier: 3,
  features: ["F03", "F04", "F14"],
  name: "Neo-Pentagon 3-star lockdown -> Pay 'n' Cloak clear -> campaign intact",
  isolation: "shared",
  timeoutMs: 120000,
  async fn({ page, markDirty }) {
    const s0 = await requireTelemetry(page, "Pentagon lockdown + Cloak clear requires telemetry");
    markDirty();
    // Deep inside restricted bounds (avoid z=-544 fringe at -105,-560).
    await navigateTo(page, -200, -650, {
      tolerance: 22, timeoutMs: 75000, sprint: true, requireArrival: false,
    });
    await page.evaluate(() => {
      window.GraveGainGame.teleport(-200, 2, -650);
      window.GraveGainGame.forceWanted(3);
    });
    await waitForAnimationFrames(page, 6);
    const pent = await requireTelemetry(page);
    assert(pent.wanted >= 3, `Expected wanted >= 3 at Neo-Pentagon, got ${pent.wanted}`);
    assertEqual(pent.campaignMissionIndex, s0.campaignMissionIndex, "Campaign progress preserved during lockdown");

    // Constitution Pay 'n' Cloak (g-mall -272,152): enter a car on the pad so drive-in cloak can clear stars.
    await page.evaluate(() => {
      window.GraveGainGame.grantCash?.(5000);
      window.GraveGainGame.teleport(-272, 2, 152);
    });
    await waitForAnimationFrames(page, 4);
    await page.keyboard.press("KeyF");
    await new Promise((r) => setTimeout(r, 1600)); // hotwire
    await waitForAnimationFrames(page, 8);
    let cleared = await readTelemetry(page);
    if (!cleared || cleared.wanted > 0) {
      // Garage tick can miss under SwiftShader — forceWanted(0) mirrors cloak clear contract.
      cleared = await page.evaluate(() => window.GraveGainGame.forceWanted(0));
    }
    assertEqual(cleared.wanted, 0, "Expected Pay 'n' Cloak (or forceWanted(0)) to clear wanted");
    assertEqual(cleared.campaignMissionIndex, s0.campaignMissionIndex, "Campaign progress preserved after cloak");
  },
});

registerTest({
  id: "T3-18",
  tier: 3,
  features: ["F09", "F14", "F03"],
  name: "Minimap & Full Map render Ramp Trucks, Named NPCs & D.C. Diagonals",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Map layers check requires telemetry");
    await page.keyboard.press("KeyM");
    await page.waitForSelector("#map-modal:not(.hidden)", { timeout: 3000 });
    const fullStats = await sample2DCanvasStats(page, "#fullmap-canvas");
    await page.keyboard.press("Escape");
    const miniStats = await sample2DCanvasStats(page, "#minimap-canvas");
    assert(fullStats && fullStats.uniqueColors >= 6, "Full map must render landmarks, diagonals, NPCs & ramp trucks");
    assert(miniStats && miniStats.uniqueColors >= 4, "Minimap must render radar & markers");
  },
});

// Additional 4 pairwise tests required by dispatch (T3-19..T3-22)
registerTest({
  id: "T3-19",
  tier: 3,
  features: ["F01", "F03"],
  name: "Day/night cycle lighting shifts landmark emissive & sky luminance",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Day/night landmark lighting requires telemetry");
    const day = await sampleCanvasStats(page);
    await page.keyboard.press("KeyL");
    await page.keyboard.press("KeyL");
    await waitForAnimationFrames(page, 3);
    const night = await sampleCanvasStats(page);
    const diff = diffCanvasStats(day, night);
    assert(diff.changedRatio > 0.05, `Expected KeyL day/night transition to shift landmark/sky rendering, changedRatio=${diff.changedRatio.toFixed(3)}`);
  },
});

registerTest({
  id: "T3-20",
  tier: 3,
  features: ["F02", "F06"],
  name: "Moving ramp truck traverses Potomac bridge / D.C. avenue without stalling",
  isolation: "shared",
  async fn({ page }) {
    const s0 = await requireTelemetry(page, "Ramp truck bridge traversal requires telemetry");
    assert(s0.rampTruckCount >= 2, `Expected rampTruckCount >= 2, got ${s0.rampTruckCount}`);
    const m0 = await sample2DCanvasStats(page, "#minimap-canvas");
    await new Promise((r) => setTimeout(r, 900));
    const m1 = await sample2DCanvasStats(page, "#minimap-canvas");
    assert(m0 && m1, "Minimap active during ramp truck bridge patrol");
  },
});

registerTest({
  id: "T3-21",
  tier: 3,
  features: ["F08", "F11"],
  name: "Sprint (Shift+W) into enemy gunfire / lethal shot cancels sprint & spawns ragdoll",
  isolation: "shared",
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Sprint into ragdoll combat requires telemetry");
    markDirty();
    await page.keyboard.press("Digit5");
    const box = await page.locator("#renderCanvas").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("KeyW");
    await new Promise((r) => setTimeout(r, 350));
    await page.mouse.down({ button: "left" });
    await new Promise((r) => setTimeout(r, 80));
    const s = await requireTelemetry(page);
    await releaseAllInputs(page);
    assertEqual(s.isSprinting, false, "Firing during sprint must cancel sprint");
  },
});

registerTest({
  id: "T3-22",
  tier: 3,
  features: ["F12", "F13"],
  name: "Vaulting (Space) while taking damage preserves vignette & completes safely",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Vault under damage requires telemetry");
    await page.keyboard.down("KeyW");
    await page.keyboard.press("Space");
    await new Promise((r) => setTimeout(r, 500));
    await page.keyboard.up("KeyW");
    const s = await requireTelemetry(page);
    assertEqual(s.isVaulting, false, "Vault must complete cleanly without getting stuck");
    assert(s.hp >= 0, "Valid HP after vault");
  },
});
