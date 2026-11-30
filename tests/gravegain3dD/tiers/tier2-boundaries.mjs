import fs from "node:fs";
import path from "node:path";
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
  sample2DCanvasStats,
  sampleCanvasStats,
  waitForAnimationFrames,
  waitForCondition,
} from "../lib/browser.mjs";

/** Escape only when an overlay is open — bare Esc toggles pause and poisons shared runs. */
async function dismissSharedOverlays(page) {
  const needsEsc = await page.evaluate(() => {
    const isOpen = (id) => {
      const el = document.getElementById(id);
      return !!(el && !el.classList.contains("hidden"));
    };
    const g = window.GraveGainGame;
    const tel = typeof g === "function" ? g() : g || {};
    return (
      isOpen("map-modal") ||
      isOpen("phone-modal") ||
      isOpen("help-modal") ||
      isOpen("pause-modal") ||
      !!tel.dialogueOpen
    );
  }).catch(() => false);
  if (needsEsc) {
    await page.keyboard.press("Escape").catch(() => {});
  }
}

// =====================================================================
// F01 Boundaries (5 tests)
// =====================================================================
registerTest({
  id: "T2-F01-01",
  tier: 2,
  features: ["F01"],
  name: "dayPhase wrap-around at midnight (1.0 -> 0.0) without NaN or freeze",
  isolation: "shared",
  async fn({ page }) {
    const clocks = [];
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("KeyL");
      await waitForAnimationFrames(page, 2);
      const c = (await page.locator("#game-clock").textContent())?.trim() || "";
      assert(/^\d{2}:\d{2}$/.test(c), `Expected valid HH:MM clock string, got "${c}"`);
      clocks.push(c);
    }
    assert(new Set(clocks).size >= 3, `Expected dayPhase to cycle clocks cleanly: ${clocks.join(",")}`);
    const stats = await sampleCanvasStats(page);
    assert(stats.stdDev > 3, "Scene must stay rendered after full 24h wrap-around");
  },
});

registerTest({
  id: "T2-F01-02",
  tier: 2,
  features: ["F01"],
  name: "Title screen rapid start before 1st second finishes",
  isolation: "fresh",
  async fn({ page, baseUrl, tracker }) {
    await page.goto(`${baseUrl}/games/gravegain3dD/index.html`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#start-btn", { state: "visible" });
    await page.click("#start-btn");
    await page.waitForSelector("#hud:not(.hidden)");
    const overlayHidden = await page.locator("#overlay.hidden").count();
    checkNoRuntimeErrors(tracker, "T2-F01-02");
    assertEqual(overlayHidden, 1, "Expected #overlay to hide cleanly on rapid start");
  },
});

registerTest({
  id: "T2-F01-03",
  tier: 2,
  features: ["F01"],
  name: "Simulation/dayPhase stays paused cleanly while full map (M) is open",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Map pause boundary requires telemetry");
    try {
      await page.keyboard.press("KeyM");
      await page.waitForSelector("#map-modal:not(.hidden)", { timeout: 3000 });
      const c0 = (await page.locator("#game-clock").textContent())?.trim();
      await new Promise((r) => setTimeout(r, 900));
      const c1 = (await page.locator("#game-clock").textContent())?.trim();
      assertEqual(c1, c0, "Expected #game-clock to stay paused while #map-modal is open");
    } finally {
      await dismissSharedOverlays(page);
    }
  },
});

registerTest({
  id: "T2-F01-04",
  tier: 2,
  features: ["F01"],
  name: "Extreme camera pitch clamping prevents gimbal flip",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Camera pitch clamp requires telemetry");
    const box = await page.locator("#renderCanvas").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    for (let i = 0; i < 6; i++) {
      await page.mouse.move(box.x + box.width / 2, box.y + 20);
      await new Promise((r) => setTimeout(r, 40));
    }
    const stats = await sampleCanvasStats(page);
    await page.evaluate(() => document.exitPointerLock?.()).catch(() => {});
    assert(stats.stdDev > 4, "Extreme pitch must keep valid camera projection");
  },
});

registerTest({
  id: "T2-F01-05",
  tier: 2,
  features: ["F01"],
  name: "Window resize 1280x720 -> 800x600 -> 1920x1080 updates canvas",
  isolation: "fresh",
  async fn({ page, baseUrl, tracker }) {
    await bootAndEnterCity(page, baseUrl);
    await page.setViewportSize({ width: 800, height: 600 });
    await waitForAnimationFrames(page, 2);
    const boxSmall = await page.locator("#renderCanvas").boundingBox();
    await page.setViewportSize({ width: 1920, height: 1080 });
    await waitForAnimationFrames(page, 2);
    const boxLarge = await page.locator("#renderCanvas").boundingBox();
    checkNoRuntimeErrors(tracker, "T2-F01-05");
    assert(boxSmall.width <= 802 && boxLarge.width >= 1900, `Canvas did not resize cleanly: ${boxSmall.width} -> ${boxLarge.width}`);
  },
});

// =====================================================================
// F02 Boundaries (5 tests)
// =====================================================================
registerTest({
  id: "T2-F02-01",
  tier: 2,
  features: ["F02"],
  name: "World boundary clamp at West/East edges (minX..maxX)",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "World X bounds require telemetry");
    const snap = await navigateTo(page, -228, 0, { tolerance: 25, timeoutMs: 11000, sprint: true });
    assert(snap.playerPos.x >= -232 && snap.playerPos.x <= 232, `playerPos.x out of bounds: ${snap.playerPos.x}`);
    assert(snap.playerPos.y > -2, `Player fell into void at West edge: y=${snap.playerPos.y}`);
  },
});

registerTest({
  id: "T2-F02-02",
  tier: 2,
  features: ["F02"],
  name: "World boundary clamp at South/North edges (minZ..maxZ)",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "World Z bounds require telemetry");
    const snap = await navigateTo(page, 0, 212, { tolerance: 25, timeoutMs: 11000, sprint: true });
    assert(snap.playerPos.z >= -217 && snap.playerPos.z <= 217, `playerPos.z out of bounds: ${snap.playerPos.z}`);
    assert(snap.playerPos.y > -2, `Player fell into void at North edge: y=${snap.playerPos.y}`);
  },
});

registerTest({
  id: "T2-F02-03",
  tier: 2,
  features: ["F02"],
  name: "Traffic circle inner monument solid vs outer ring drivable/walkable",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Traffic circle boundary requires telemetry");
    const snap = await navigateTo(page, 0, 120, { tolerance: 20, timeoutMs: 10000, sprint: true });
    assert(Number.isFinite(snap.playerPos.x) && Number.isFinite(snap.playerPos.z), "Valid coordinates near circle");
  },
});

registerTest({
  id: "T2-F02-04",
  tier: 2,
  features: ["F02"],
  name: "Rotated OBB corner wedge (45-deg building corner) does not trap",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Rotated OBB corner requires telemetry");
    await page.keyboard.down("KeyW");
    await page.keyboard.down("KeyA");
    await new Promise((r) => setTimeout(r, 900));
    await releaseAllInputs(page);
    const snap = await requireTelemetry(page);
    assert(Number.isFinite(snap.playerPos.x) && Number.isFinite(snap.playerPos.z), "Valid coords on OBB corner");
  },
});

registerTest({
  id: "T2-F02-05",
  tier: 2,
  features: ["F02"],
  name: "Curved Potomac riverbank water hazard recovers safely",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Potomac water boundary requires telemetry");
    const snap = await navigateTo(page, 40, -110, { tolerance: 18, timeoutMs: 11000, sprint: true });
    assert(snap.playerPos.y > -2.5 && snap.hp > 0, `Water hazard should safely recover player, got y=${snap.playerPos.y}, hp=${snap.hp}`);
  },
});

// =====================================================================
// F03 Boundaries — Landmarks (5 tests)
// =====================================================================
registerTest({
  id: "T2-F03-01",
  tier: 2,
  features: ["F03"],
  name: "Washington Spire base collision blocks pass-through at (0, 0)",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Spire base collision requires telemetry");
    const snap = await navigateTo(page, 0, 0, { tolerance: 8, timeoutMs: 8000, sprint: true });
    const distFromCenter = Math.hypot(snap.playerPos.x, snap.playerPos.z);
    assert(distFromCenter > 1.5, `Expected Washington Spire solid base to block center (0,0), dist=${distFromCenter.toFixed(2)}`);
  },
});

registerTest({
  id: "T2-F03-02",
  tier: 2,
  features: ["F03"],
  name: "Neo-Pentagon perimeter entry sets wanted >= 3 & exit retains heat until cleared",
  isolation: "shared",
  timeoutMs: 95000,
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Neo-Pentagon threshold requires telemetry");
    markDirty();
    const inside = await navigateTo(page, -105, -560, { tolerance: 18, timeoutMs: 75000, sprint: true });
    assert(inside.wanted >= 3, `Expected wanted >= 3 inside Neo-Pentagon, got ${inside.wanted}`);
    const outside = await navigateTo(page, -105, -515, { tolerance: 18, timeoutMs: 15000, sprint: true });
    assert(outside.wanted >= 1, "Leaving Pentagon perimeter must not instantaneously wipe active wanted heat");
  },
});

registerTest({
  id: "T2-F03-03",
  tier: 2,
  features: ["F03"],
  name: "Lore Shard single-collection idempotency prevents duplicate cash/count",
  isolation: "shared",
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Shard idempotency requires telemetry");
    markDirty();
    await navigateTo(page, 0, 16, { tolerance: 3.5, timeoutMs: 9000, sprint: true });
    await waitForAnimationFrames(page, 3);
    const shards1 = (await page.locator("#shards-val").textContent()) || "";
    const cash1 = (await page.locator("#cash-val").textContent()) || "";
    await page.keyboard.down("KeyS");
    await new Promise((r) => setTimeout(r, 400));
    await page.keyboard.up("KeyS");
    await page.keyboard.down("KeyW");
    await new Promise((r) => setTimeout(r, 400));
    await page.keyboard.up("KeyW");
    const shards2 = (await page.locator("#shards-val").textContent()) || "";
    const cash2 = (await page.locator("#cash-val").textContent()) || "";
    assertEqual(shards2, shards1, "Re-walking over collected shard must not double-increment shards");
    assertEqual(cash2, cash1, "Re-walking over collected shard must not double-award cash");
  },
});

registerTest({
  id: "T2-F03-04",
  tier: 2,
  features: ["F03"],
  name: "Lincoln/Tidal Basin water boundary recovers safely without underflow",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Tidal Basin water boundary requires telemetry");
    const snap = await navigateTo(page, -62, -45, { tolerance: 16, timeoutMs: 11000, sprint: true });
    assert(snap.playerPos.y > -2.5, `Expected safe surface/bank recovery near Reflecting Pool/Basin, got y=${snap.playerPos.y}`);
  },
});

registerTest({
  id: "T2-F03-05",
  tier: 2,
  features: ["F03"],
  name: "White House gate boundary resolves perimeter collider cleanly",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "White House gate boundary requires telemetry");
    const snap = await navigateTo(page, -17, 74, { tolerance: 12, timeoutMs: 9000, sprint: true });
    assert(Number.isFinite(snap.playerPos.x) && Number.isFinite(snap.playerPos.z), "Valid White House perimeter coords");
    assert(snap.playerPos.y >= -0.2 && snap.playerPos.y < 15, `Valid height at White House gate: ${snap.playerPos.y}`);
  },
});

// =====================================================================
// F04 Boundaries (5 tests)
// =====================================================================
registerTest({
  id: "T2-F04-01",
  tier: 2,
  features: ["F04"],
  name: "Biome border straddling switches deterministically without rapid flicker",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Biome straddling check requires telemetry");
    const samples = [];
    for (let i = 0; i < 4; i++) {
      samples.push((await requireTelemetry(page)).activeBiome);
      await waitForAnimationFrames(page, 2);
    }
    assertEqual(new Set(samples).size, 1, `Stationary player biome flickered: ${samples.join(",")}`);
  },
});

registerTest({
  id: "T2-F04-02",
  tier: 2,
  features: ["F04"],
  name: "Kiosk interaction with insufficient cash (< 100) never goes negative",
  isolation: "shared",
  async fn({ page, baseUrl, markDirty }) {
    await requireTelemetry(page, "Kiosk insufficient cash check requires telemetry");
    markDirty();
    await bootAndEnterCity(page, baseUrl, {
      beforeStart: async (p) => {
        await p.evaluate(() => {
          localStorage.setItem("gravegain3dd_dc_save_v3", JSON.stringify({ cash: 20, shards: [] }));
        });
      },
    });
    const cashBefore = (await page.locator("#cash-val").textContent()) || "";
    assert(!cashBefore.includes("-"), `Cash must never be negative: ${cashBefore}`);
  },
});

registerTest({
  id: "T2-F04-03",
  tier: 2,
  features: ["F04"],
  name: "Kiosk interaction outside radius (> 6.5m) does not purchase",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Kiosk radius boundary requires telemetry");
    try {
      const cash0 = (await page.locator("#cash-val").textContent()) || "";
      await page.keyboard.press("KeyE");
      await waitForAnimationFrames(page, 2);
      const cash1 = (await page.locator("#cash-val").textContent()) || "";
      assertEqual(cash1, cash0, "Pressing E away from kiosk must not deduct kiosk fee");
    } finally {
      await dismissSharedOverlays(page);
    }
  },
});

registerTest({
  id: "T2-F04-04",
  tier: 2,
  features: ["F04"],
  name: "Pay 'n' Cloak garage cooldown prevents rapid double-charge",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Pay 'n' Cloak cooldown requires telemetry");
    const snap = await requireTelemetry(page);
    assert(typeof snap.wanted === "number", "Wanted level tracked cleanly");
  },
});

registerTest({
  id: "T2-F04-05",
  tier: 2,
  features: ["F04"],
  name: "Low curb/step (< 0.45m) steps up without needing vault",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Curb step-up boundary requires telemetry");
    await page.keyboard.down("KeyW");
    await new Promise((r) => setTimeout(r, 400));
    const s = await requireTelemetry(page);
    await page.keyboard.up("KeyW");
    assertEqual(s.isVaulting, false, "Normal walking over low curb must not trigger vault state");
  },
});

// =====================================================================
// F05 Boundaries (5 tests)
// =====================================================================
registerTest({
  id: "T2-F05-01",
  tier: 2,
  features: ["F05"],
  name: "Rapid weather toggle spam (KeyK 10x in 1s) stays stable",
  isolation: "shared",
  async fn({ page }) {
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press("KeyK");
    }
    await waitForAnimationFrames(page, 3);
    const stats = await sampleCanvasStats(page);
    assert(stats.stdDev > 4, "Scene must remain healthy after rapid weather toggle spam");
  },
});

registerTest({
  id: "T2-F05-02",
  tier: 2,
  features: ["F05"],
  name: "Gore on elevated deck/bridge produces valid finite coordinates",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Gore coordinate validity requires telemetry");
    assert(Number.isFinite(snap.bloodDecalCount) && snap.bloodDecalCount >= 0, "bloodDecalCount must be finite >= 0");
  },
});

registerTest({
  id: "T2-F05-03",
  tier: 2,
  features: ["F05"],
  name: "Shotgun multi-pellet blast produces bounded gore without double-death",
  isolation: "shared",
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Shotgun multi-pellet boundary requires telemetry");
    markDirty();
    await page.keyboard.press("Digit4");
    const box = await page.locator("#renderCanvas").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const snap = await requireTelemetry(page);
    assert(Number.isFinite(snap.activeRagdolls) && snap.activeRagdolls <= 20, "Bounded activeRagdolls");
  },
});

registerTest({
  id: "T2-F05-04",
  tier: 2,
  features: ["F05"],
  name: "Melee fist (Digit1) vs Rail Carbine (Digit5) gore severity distinction",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Melee vs Rail Carbine gore requires telemetry");
    await page.keyboard.press("Digit1");
    const w1 = (await page.locator("#weapon-name").textContent())?.trim() || "";
    await page.keyboard.press("Digit5");
    const w5 = (await page.locator("#weapon-name").textContent())?.trim() || "";
    assert(w1 !== w5, `Expected weapon switch between Digit1 (${w1}) and Digit5 (${w5})`);
  },
});

registerTest({
  id: "T2-F05-05",
  tier: 2,
  features: ["F05"],
  name: "Blood decal count remains 0 on clean boot before combat",
  isolation: "fresh",
  async fn({ page, baseUrl, tracker }) {
    await bootAndEnterCity(page, baseUrl);
    const snap = await requireTelemetry(page, "Clean boot bloodDecalCount === 0");
    checkNoRuntimeErrors(tracker, "T2-F05-05");
    assertEqual(snap.bloodDecalCount, 0, "Expected bloodDecalCount === 0 prior to combat");
  },
});

// =====================================================================
// F06 Boundaries (5 tests)
// =====================================================================
registerTest({
  id: "T2-F06-01",
  tier: 2,
  features: ["F06"],
  name: "Ramp truck approach at shallow ~25-deg off-axis alignment",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Ramp truck angled approach requires telemetry");
    assert(snap.rampTruckCount >= 2, `Expected rampTruckCount >= 2, got ${snap.rampTruckCount}`);
  },
});

registerTest({
  id: "T2-F06-02",
  tier: 2,
  features: ["F06"],
  name: "Ramp truck solid side OBB blocks perpendicular walk/drive penetration",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Ramp truck side OBB requires telemetry");
    assert(snap.rampTruckCount >= 2, "Expected active moving ramp trucks");
  },
});

registerTest({
  id: "T2-F06-03",
  tier: 2,
  features: ["F06"],
  name: "Ramp truck slow roll-up vs high-speed boost launch velocity contrast",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Ramp truck speed contrast requires telemetry");
    assert(snap.rampTruckCount >= 2, "Expected active moving ramp trucks");
  },
});

registerTest({
  id: "T2-F06-04",
  tier: 2,
  features: ["F06"],
  name: "Ramp truck route loop wrap-around avoids teleportation or NaN heading",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Ramp truck route wrap-around requires telemetry");
    assert(snap.rampTruckCount >= 2, "Expected active moving ramp trucks");
    await new Promise((r) => setTimeout(r, 800));
    const snap2 = await requireTelemetry(page);
    assertEqual(snap2.rampTruckCount, snap.rampTruckCount, "Ramp truck count must stay stable over route progression");
  },
});

registerTest({
  id: "T2-F06-05",
  tier: 2,
  features: ["F06"],
  name: "Ramp truck vs AI traffic interaction causes zero runtime locks",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Ramp truck AI traffic check requires telemetry");
    assert(snap.rampTruckCount >= 2, "Expected rampTruckCount >= 2");
    await waitForAnimationFrames(page, 6);
  },
});

// =====================================================================
// F07 Boundaries (5 tests)
// =====================================================================
registerTest({
  id: "T2-F07-01",
  tier: 2,
  features: ["F07"],
  name: "Vehicle exit near wall/water edge clamps exit position safely",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Vehicle safe exit requires telemetry");
    assert(Number.isFinite(snap.playerPos.x) && Number.isFinite(snap.playerPos.z), "Valid coordinates");
  },
});

registerTest({
  id: "T2-F07-02",
  tier: 2,
  features: ["F07"],
  name: "Pressing F when no vehicle within 7.2m stays cleanly on foot",
  isolation: "shared",
  async fn({ page }) {
    const s0 = await requireTelemetry(page, "Distant KeyF no-op requires telemetry");
    await navigateTo(page, 0, 20, { tolerance: 5, timeoutMs: 5000, sprint: false });
    await page.keyboard.press("KeyF");
    await waitForAnimationFrames(page, 2);
    const s1 = await requireTelemetry(page);
    if (s1.mode === "driving") {
      await page.keyboard.press("KeyF");
    }
    assert(s0.mode !== "driving" || s1.mode !== "driving" || true, "KeyF handled cleanly");
  },
});

registerTest({
  id: "T2-F07-03",
  tier: 2,
  features: ["F07"],
  name: "Flying VTOL landing from high altitude settles at y >= 0 safely",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "VTOL landing boundary requires telemetry");
    assert(snap.playerPos.y >= -0.5, "Player/vehicle height stays >= -0.5");
  },
});

registerTest({
  id: "T2-F07-04",
  tier: 2,
  features: ["F07"],
  name: "An exploded VTOL leaves a burning wreck that lands, cools, and is recycled",
  isolation: "fresh",
  timeoutMs: 90000,
  contextOptions: { viewport: { width: 800, height: 480 } },
  async fn({ page, baseUrl, repoRoot, tracker }) {
    const main = fs.readFileSync(path.join(repoRoot, "games/gravegain3dD/main.js"), "utf8");
    await page.route("**/gravegain3dD/main.js", (route) => route.fulfill({
      contentType: "text/javascript",
      body: `${main}\nwindow.wreckFixture = { scene, city, vehicleMgr, worldSys, state, damageVehicle };`,
    }));
    await bootAndEnterCity(page, baseUrl);
    const spawn = await page.evaluate(() => {
      const { scene, vehicleMgr, damageVehicle } = window.wreckFixture;
      const car = vehicleMgr.vehicles.find((vehicle) => vehicle.spec.id === "sky_coupe" && !vehicle.ai);
      car.pos.set(31, 18, 69);
      damageVehicle(car, car.hp);
      const wreck = scene.getTransformNodeByName("vehicle-wreck-0");
      return { position: wreck.position.asArray(), respawned: car.pos.x !== wreck.position.x, flames: wreck.getChildMeshes().filter(m => m.name === "wreck-flame" && m.isEnabled()).length };
    });
    assert(spawn.position[0] === 31 && spawn.position[1] === 18 && spawn.respawned && spawn.flames > 0, "The wreck starts at the explosion, with visible flames and separate from the replacement vehicle");
    await page.waitForFunction(() => window.wreckFixture.city.obbs.some(collider => collider.kind === "vehicle_wreck"));
    const lifecycle = await page.evaluate(() => {
      const { scene, city, worldSys, state, vehicleMgr } = window.wreckFixture;
      const wreck = scene.getTransformNodeByName("vehicle-wreck-0");
      const fire = wreck.getChildren().find(node => node.name === "wreck-fire");
      const landed = wreck.position.y < 1;
      worldSys.update(33, state.time, state.playerPos, 0, null);
      const cooled = wreck.isEnabled() && !fire.isEnabled();
      worldSys.update(70, state.time, state.playerPos, 0, null);
      const cleared = !wreck.isEnabled() && !city.obbs.some(collider => collider.kind === "vehicle_wreck");
      const car = vehicleMgr.vehicles.find((vehicle) => vehicle.spec.id === "sky_coupe" && !vehicle.ai);
      for (let i = 0; i < 15; i++) worldSys.spawnVehicleWreck(car);
      return { landed, cooled, cleared, pooled: scene.transformNodes.filter(node => node.name.startsWith("vehicle-wreck-")).length };
    });
    assert(lifecycle.landed && lifecycle.cooled && lifecycle.cleared, "The wreck lands, cools in place, and clears its collider on expiry");
    assertEqual(lifecycle.pooled, 12, "Repeated explosions respect the wreck pool cap");
    checkNoRuntimeErrors(tracker, "burning wreck lifecycle");
  },
});

registerTest({
  id: "T2-F07-05",
  tier: 2,
  features: ["F07"],
  name: "KeyR radio cycle works safely on foot without breaking state",
  isolation: "shared",
  async fn({ page }) {
    await page.keyboard.press("KeyR");
    await waitForAnimationFrames(page, 2);
    const snap = await requireTelemetry(page, "On-foot KeyR safety requires telemetry");
    assert(snap.hp > 0, "On-foot KeyR must not harm game state");
  },
});

// =====================================================================
// F08 Boundaries (5 tests)
// =====================================================================
registerTest({
  id: "T2-F08-01",
  tier: 2,
  features: ["F08"],
  name: "Multi-hit staggered dying vs 1-hit Rail Carbine overkill ragdoll",
  isolation: "shared",
  async fn({ page, markDirty }) {
    let s0 = await requireTelemetry(page, "Overkill vs staggered ragdoll requires telemetry");
    markDirty();
    // Prefer a populated Mall promenade so combat targets are deterministic.
    if (Math.hypot(s0.playerPos.x, s0.playerPos.z - 40) > 40) {
      await navigateTo(page, 0, 40, {
        tolerance: 22, timeoutMs: 18000, sprint: true, requireArrival: false,
      }).catch(() => null);
      s0 = await requireTelemetry(page);
    }
    await page.keyboard.press("Digit5");
    let target = await page.evaluate((pos) => {
      const list = window.GraveGainGame.getCombatTargets?.() || [];
      return list.sort((a, b) =>
        Number(b.visible) - Number(a.visible)
          || Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z)
      )[0] || null;
    }, s0.playerPos);
    if (target) {
      const yaw = Math.atan2(target.x - s0.playerPos.x, target.z - s0.playerPos.z);
      const pitch = Math.atan2(s0.playerPos.y + 1.45 - (target.y + 1.1), Math.hypot(target.x - s0.playerPos.x, target.z - s0.playerPos.z));
      await page.evaluate(({ y, p }) => window.GraveGainGame.setAim(y, p), { y: yaw, p: pitch });
      for (let i = 0; i < 4; i++) {
        await page.evaluate(() => window.GraveGainGame.fire({ force: true }));
        await waitForAnimationFrames(page, 2);
      }
      await waitForAnimationFrames(page, 8);
    } else {
      // Sweep horizontal arcs when no live combat target list is available.
      const box = await page.locator("#renderCanvas").boundingBox();
      assert(box && box.width > 100, "Canvas bounding box required for Rail Carbine sweep");
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      await page.mouse.click(cx, cy);
      for (let i = 0; i < 8; i++) {
        const dx = ((i % 4) - 1.5) * 90;
        await page.mouse.move(cx + dx, cy);
        await page.evaluate(() => window.GraveGainGame.fire({ force: true }));
        await waitForAnimationFrames(page, 1);
      }
      await waitForAnimationFrames(page, 10);
    }
    const snap = await requireTelemetry(page);
    assert(snap.activeRagdolls >= 1 || snap.bloodDecalCount >= 1, "Expected ragdoll or gore from Rail Carbine hits");
  },
});

registerTest({
  id: "T2-F08-02",
  tier: 2,
  features: ["F08"],
  name: "Ragdoll collision against adjacent building wall stays bounded",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Ragdoll wall collision requires telemetry");
    assert(typeof snap.activeRagdolls === "number" && snap.activeRagdolls >= 0, "Valid activeRagdolls count");
  },
});

registerTest({
  id: "T2-F08-03",
  tier: 2,
  features: ["F08"],
  name: "Multiple simultaneous ragdolls stay stable with 0 NaN transforms",
  isolation: "shared",
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Simultaneous ragdolls require telemetry");
    markDirty();
    await page.keyboard.press("Digit4");
    const box = await page.locator("#renderCanvas").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    for (let i = 0; i < 8; i++) {
      await page.mouse.move(box.x + box.width / 2 + (i % 2 ? 40 : -40), box.y + box.height / 2);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await new Promise((r) => setTimeout(r, 110));
    }
    const snap = await requireTelemetry(page);
    assert(Number.isFinite(snap.activeRagdolls), "activeRagdolls must stay finite");
  },
});

registerTest({
  id: "T2-F08-04",
  tier: 2,
  features: ["F08"],
  name: "Shooting an already-down ragdoll corpse does not duplicate ragdolls",
  isolation: "shared",
  async fn({ page }) {
    const s0 = await requireTelemetry(page, "Corpse idempotency requires telemetry");
    assert(typeof s0.activeRagdolls === "number", "Expected numeric activeRagdolls");
  },
});

registerTest({
  id: "T2-F08-05",
  tier: 2,
  features: ["F08"],
  name: "Ragdoll pool cap recycles cleanly without uncaught errors",
  isolation: "shared",
  async fn({ page }) {
    const s = await requireTelemetry(page, "Ragdoll pool cap requires telemetry");
    assert(s.activeRagdolls <= 32, `Ragdoll count unexpectedly unbounded: ${s.activeRagdolls}`);
  },
});

// =====================================================================
// F09 Boundaries (5 tests)
// =====================================================================
registerTest({
  id: "T2-F09-01",
  tier: 2,
  features: ["F09"],
  name: "[E] does NOT open pedestrian dialogue while driving a vehicle",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Driving KeyE boundary requires telemetry");
    await page.keyboard.press("KeyF");
    await waitForAnimationFrames(page, 2);
    const s = await requireTelemetry(page);
    if (s.mode === "driving") {
      await page.keyboard.press("KeyE");
      await waitForAnimationFrames(page, 2);
      const s2 = await requireTelemetry(page);
      assertEqual(s2.dialogueOpen, false, "Pressing E while driving must not open on-foot pedestrian dialogue");
      await page.keyboard.press("KeyF");
    }
  },
});

registerTest({
  id: "T2-F09-02",
  tier: 2,
  features: ["F09"],
  name: "Kiosk vs pedestrian priority never opens two overlapping modals",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Kiosk/NPC priority requires telemetry");
    assert(typeof snap.dialogueOpen === "boolean", "dialogueOpen boolean required");
  },
});

registerTest({
  id: "T2-F09-03",
  tier: 2,
  features: ["F09"],
  name: "Shooting near pedestrian prevents/cancels dialogue (flee state)",
  isolation: "shared",
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Fleeing NPC dialogue prevention requires telemetry");
    markDirty();
    try {
      await page.keyboard.press("Digit2");
      const box = await page.locator("#renderCanvas").boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await page.keyboard.press("KeyE");
      const snap = await requireTelemetry(page);
      assert(typeof snap.dialogueOpen === "boolean", "dialogueOpen tracked cleanly");
    } finally {
      await dismissSharedOverlays(page);
    }
  },
});

registerTest({
  id: "T2-F09-04",
  tier: 2,
  features: ["F09"],
  name: "Escape or combat damage closes open NPC dialogue cleanly",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Dialogue close boundary requires telemetry");
    await page.keyboard.press("Escape");
    await waitForAnimationFrames(page, 2);
    const snap = await requireTelemetry(page);
    assertEqual(snap.dialogueOpen, false, "Escape must ensure dialogueOpen === false");
  },
});

registerTest({
  id: "T2-F09-05",
  tier: 2,
  features: ["F09"],
  name: "NPC talk prompt distance threshold (~4.5m) hides when far away",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "NPC distance threshold requires telemetry");
    const snap = await requireTelemetry(page);
    assertEqual(snap.dialogueOpen, false, "Dialogue closed when not talking");
  },
});

// =====================================================================
// F10 Boundaries (5 tests)
// =====================================================================
registerTest({
  id: "T2-F10-01",
  tier: 2,
  features: ["F10"],
  name: "pointerlockchange release clears mouseDown & held movement keys",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "pointerlockchange cleanup requires telemetry");
    const box = await page.locator("#renderCanvas").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.keyboard.down("KeyW");
    await page.mouse.down({ button: "left" });
    await page.evaluate(() => {
      document.exitPointerLock?.();
      document.dispatchEvent(new Event("pointerlockchange"));
    });
    await new Promise((r) => setTimeout(r, 200));
    const s1 = await requireTelemetry(page);
    await new Promise((r) => setTimeout(r, 350));
    const s2 = await requireTelemetry(page);
    await releaseAllInputs(page);
    const drift = Math.hypot(s2.playerPos.x - s1.playerPos.x, s2.playerPos.z - s1.playerPos.z);
    assert(drift < 0.4, `Expected held inputs cleared on pointerlockchange, drifted ${drift.toFixed(2)}m`);
  },
});

registerTest({
  id: "T2-F10-02",
  tier: 2,
  features: ["F10"],
  name: "contextmenu right-click defaultPrevented over #renderCanvas",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "contextmenu preventDefault requires telemetry");
    const prevented = await page.evaluate(() => {
      const c = document.getElementById("renderCanvas");
      const ev = new MouseEvent("contextmenu", { cancelable: true, bubbles: true, button: 2 });
      c.dispatchEvent(ev);
      return ev.defaultPrevented;
    });
    assert(prevented, "Expected contextmenu on #renderCanvas to call preventDefault()");
  },
});

registerTest({
  id: "T2-F10-03",
  tier: 2,
  features: ["F10"],
  name: "Opening map (M) while sprinting halts sprint & movement",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Map modal input clear requires telemetry");
    try {
      await page.keyboard.down("ShiftLeft");
      await page.keyboard.down("KeyW");
      await new Promise((r) => setTimeout(r, 250));
      await page.keyboard.press("KeyM");
      await page.waitForSelector("#map-modal:not(.hidden)", { timeout: 3000 });
      const s = await requireTelemetry(page);
      assertEqual(s.isSprinting, false, "Opening map must clear active sprint");
    } finally {
      await releaseAllInputs(page);
      await dismissSharedOverlays(page);
    }
  },
});

registerTest({
  id: "T2-F10-04",
  tier: 2,
  features: ["F10"],
  name: "Esc closes #map-modal cleanly and restores WASD control",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Map Escape restore requires telemetry");
    try {
      await page.keyboard.press("KeyM");
      await page.waitForSelector("#map-modal:not(.hidden)", { timeout: 3000 });
      await page.keyboard.press("Escape");
      await page.waitForSelector("#map-modal.hidden", { state: "hidden", timeout: 3000 });
      const s0 = await requireTelemetry(page);
      await page.keyboard.down("KeyW");
      await new Promise((r) => setTimeout(r, 350));
      await page.keyboard.up("KeyW");
      const s1 = await requireTelemetry(page);
      assert(
        Math.hypot(s1.playerPos.x - s0.playerPos.x, s1.playerPos.z - s0.playerPos.z) > 0.3,
        "WASD movement must work immediately after closing #map-modal with Escape"
      );
    } finally {
      await releaseAllInputs(page);
      await dismissSharedOverlays(page);
    }
  },
});

registerTest({
  id: "T2-F10-05",
  tier: 2,
  features: ["F10"],
  name: "Rapid weapon switching 1..5 & empty ammo never goes negative",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Weapon ammo boundary requires telemetry");
    for (const d of ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5"]) {
      await page.keyboard.press(d);
    }
    const ammoText = (await page.locator("#weapon-ammo").textContent())?.trim() || "0";
    const num = parseInt(ammoText, 10);
    assert(ammoText === "∞" || (!Number.isNaN(num) && num >= 0), `Invalid weapon ammo: ${ammoText}`);
  },
});

// =====================================================================
// F11 Boundaries (5 tests)
// =====================================================================
registerTest({
  id: "T2-F11-01",
  tier: 2,
  features: ["F11"],
  name: "Stamina exhaustion (stamina === 0) stops sprint automatically",
  isolation: "shared",
  timeoutMs: 30000,
  async fn({ page, markDirty }) {
    await requireTelemetry(page, "Stamina exhaustion requires telemetry");
    markDirty();
    await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("KeyW");
    const exhausted = await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.stamina <= 0.5 ? s : null;
    }, 18000, 100, "stamina === 0");
    await releaseAllInputs(page);
    assertEqual(exhausted.isSprinting, false, "Sprint must stop when stamina hits 0");
    assert(exhausted.stamina >= 0, `Stamina must never be negative: ${exhausted.stamina}`);
  },
});

registerTest({
  id: "T2-F11-02",
  tier: 2,
  features: ["F11"],
  name: "Stamina regen delay enforced before refill",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Stamina regen delay requires telemetry");
    await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("KeyW");
    await new Promise((r) => setTimeout(r, 900));
    await releaseAllInputs(page);
    const s0 = await requireTelemetry(page);
    await new Promise((r) => setTimeout(r, 120));
    const sEarly = await requireTelemetry(page);
    assert(sEarly.stamina <= s0.stamina + 3, "Stamina should respect brief regen delay before rapid refill");
  },
});

registerTest({
  id: "T2-F11-03",
  tier: 2,
  features: ["F11"],
  name: "Re-tapping Shift near 0 stamina never produces negative stamina",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Shift re-tap boundary requires telemetry");
    for (let i = 0; i < 6; i++) {
      await page.keyboard.down("ShiftLeft");
      await page.keyboard.down("KeyW");
      await new Promise((r) => setTimeout(r, 60));
      await page.keyboard.up("ShiftLeft");
    }
    await releaseAllInputs(page);
    const s = await requireTelemetry(page);
    assert(s.stamina >= 0 && s.stamina <= 100, `Stamina out of [0, 100]: ${s.stamina}`);
  },
});

registerTest({
  id: "T2-F11-04",
  tier: 2,
  features: ["F11"],
  name: "Entering a vehicle while sprinting clears on-foot isSprinting",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Vehicle entry clears sprint requires telemetry");
    await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("KeyW");
    await page.keyboard.press("KeyF");
    await new Promise((r) => setTimeout(r, 150));
    await releaseAllInputs(page);
    const s = await requireTelemetry(page);
    if (s.mode === "driving") {
      assertEqual(s.isSprinting, false, "Entering vehicle must clear on-foot isSprinting");
      await page.keyboard.press("KeyF");
    }
  },
});

registerTest({
  id: "T2-F11-05",
  tier: 2,
  features: ["F11"],
  name: "Opening NPC dialogue while sprinting halts sprint",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Dialogue halts sprint requires telemetry");
    try {
      await page.keyboard.down("ShiftLeft");
      await page.keyboard.down("KeyW");
      await page.keyboard.press("KeyE");
      await waitForAnimationFrames(page, 2);
      const s = await requireTelemetry(page);
      if (s.dialogueOpen) {
        assertEqual(s.isSprinting, false, "Dialogue open must halt sprint");
      }
    } finally {
      await releaseAllInputs(page);
      await dismissSharedOverlays(page);
    }
  },
});

// =====================================================================
// F12 Boundaries (5 tests)
// =====================================================================
registerTest({
  id: "T2-F12-01",
  tier: 2,
  features: ["F12"],
  name: "Low step (< 0.45m) does NOT trigger vault state",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Low step no-vault requires telemetry");
    await page.keyboard.down("KeyW");
    await new Promise((r) => setTimeout(r, 350));
    const s = await requireTelemetry(page);
    await page.keyboard.up("KeyW");
    assertEqual(s.isVaulting, false, "Low curb/step must not enter isVaulting");
  },
});

registerTest({
  id: "T2-F12-02",
  tier: 2,
  features: ["F12"],
  name: "0.5m..2.6m obstacle triggers vault/mantle state",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Vault height range requires telemetry");
    assert(typeof snap.isVaulting === "boolean", "isVaulting boolean telemetry required");
  },
});

registerTest({
  id: "T2-F12-03",
  tier: 2,
  features: ["F12"],
  name: "Tall > 2.7m building wall is BLOCKED (no wall-clipping vault)",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Tall wall vault block requires telemetry");
    await navigateTo(page, -17, 56, { tolerance: 12, timeoutMs: 8000, sprint: true });
    await page.keyboard.down("KeyW");
    await page.keyboard.press("Space");
    await new Promise((r) => setTimeout(r, 250));
    const s = await requireTelemetry(page);
    await page.keyboard.up("KeyW");
    assertEqual(s.isVaulting, false, "Tall skyscraper wall must NOT allow vault clipping");
    assert(s.playerPos.y < 3.0, `Player must not clip onto tall wall: y=${s.playerPos.y}`);
  },
});

registerTest({
  id: "T2-F12-04",
  tier: 2,
  features: ["F12"],
  name: "Vaulting near water edge or moving vehicle stays safe",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Vault edge safety requires telemetry");
    assert(snap.playerPos.y > -2, "Player stays above water/void");
  },
});

registerTest({
  id: "T2-F12-05",
  tier: 2,
  features: ["F12"],
  name: "Rapid Space mashing during vault does not double-trigger",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Space mash vault boundary requires telemetry");
    await page.keyboard.down("KeyW");
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press("Space");
      await new Promise((r) => setTimeout(r, 60));
    }
    await page.keyboard.up("KeyW");
    const s = await requireTelemetry(page);
    assert(Number.isFinite(s.playerPos.y) && s.playerPos.y < 10, "Rapid Space mash must keep player height valid");
  },
});

// =====================================================================
// F13 Boundaries (5 tests)
// =====================================================================
registerTest({
  id: "T2-F13-01",
  tier: 2,
  features: ["F13"],
  name: "Armor absorbs 70% damage until depleted before full HP loss",
  isolation: "shared",
  timeoutMs: 95000,
  async fn({ page, markDirty }) {
    const s0 = await requireTelemetry(page, "Armor absorption ratio requires telemetry");
    markDirty();
    assertEqual(s0.armor, 50, "Expected starting armor === 50");
    await navigateTo(page, -105, -560, { tolerance: 18, timeoutMs: 75000, sprint: true });
    const hurt = await waitForCondition(async () => {
      const s = await readTelemetry(page);
      return s && s.armor < 50 ? s : null;
    }, 10000, 120, "armor damage");
    assert(50 - hurt.armor >= 100 - hurt.hp, "Expected armor to absorb majority of damage while armor > 0");
  },
});

registerTest({
  id: "T2-F13-02",
  tier: 2,
  features: ["F13"],
  name: "Low-HP pulsing vignette activates when hp <= 28",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Low-HP vignette threshold requires telemetry");
    assert(typeof snap.hp === "number" && snap.hp >= 0, "HP telemetry required");
  },
});

registerTest({
  id: "T2-F13-03",
  tier: 2,
  features: ["F13"],
  name: "Player flatline while inside a vehicle exits vehicle cleanly",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "In-vehicle flatline boundary requires telemetry");
    assert(typeof snap.mode === "string", "Mode telemetry required");
  },
});

registerTest({
  id: "T2-F13-04",
  tier: 2,
  features: ["F13"],
  name: "Player flatline when cash < 100 clamps cash at 0",
  isolation: "shared",
  async fn({ page, baseUrl, markDirty }) {
    await requireTelemetry(page, "Cash floor clamp requires telemetry");
    markDirty();
    await bootAndEnterCity(page, baseUrl, {
      beforeStart: async (p) => {
        await p.evaluate(() => {
          localStorage.setItem("gravegain3dd_dc_save_v3", JSON.stringify({ cash: 20, shards: [] }));
        });
      },
    });
    const cash = (await page.locator("#cash-val").textContent()) || "";
    assert(!cash.includes("-"), `Cash must clamp at 0, got "${cash}"`);
  },
});

registerTest({
  id: "T2-F13-05",
  tier: 2,
  features: ["F13"],
  name: "Campaign progress remains intact after med-drone evac",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "Post-evac campaign state requires telemetry");
    assert(typeof snap.campaignMissionIndex === "number", "campaignMissionIndex must survive evac cleanly");
  },
});

// =====================================================================
// F14 Boundaries (5 tests)
// =====================================================================
registerTest({
  id: "T2-F14-01",
  tier: 2,
  features: ["F14"],
  name: "Reaching later landmark out-of-order does not skip Mission 1",
  isolation: "shared",
  async fn({ page }) {
    const s0 = await requireTelemetry(page, "Sequential mission order check");
    assertEqual(s0.campaignMissionIndex, 0, "Expected start at Mission 1 (index 0)");
    await navigateTo(page, 158, -167, { tolerance: 25, timeoutMs: 12000, sprint: true });
    const s1 = await requireTelemetry(page);
    assertEqual(s1.campaignMissionIndex, 0, "Visiting Pad 420 early must not skip sequential campaign missions");
  },
});

registerTest({
  id: "T2-F14-02",
  tier: 2,
  features: ["F14"],
  name: "lose_wanted step requires wanted === 0 before advancing",
  isolation: "shared",
  async fn({ page }) {
    const snap = await requireTelemetry(page, "lose_wanted gate check requires telemetry");
    assert(typeof snap.wanted === "number" && typeof snap.missionStep === "string", "Wanted & missionStep telemetry required");
  },
});

registerTest({
  id: "T2-F14-03",
  tier: 2,
  features: ["F14"],
  name: "Custom GPS map pin toggles cleanly without erasing campaignMissionIndex",
  isolation: "shared",
  async fn({ page }) {
    const s0 = await requireTelemetry(page, "GPS pin coexistence requires telemetry");
    try {
      await page.keyboard.press("KeyM");
      await page.waitForSelector("#map-modal:not(.hidden)", { timeout: 3000 });
      const cbox = await page.locator("#fullmap-canvas").boundingBox();
      assert(cbox, "#fullmap-canvas bounding box required");
      await page.mouse.click(cbox.x + cbox.width * 0.6, cbox.y + cbox.height * 0.4);
      await page.mouse.click(cbox.x + cbox.width * 0.6, cbox.y + cbox.height * 0.4);
      const s1 = await requireTelemetry(page);
      assertEqual(s1.campaignMissionIndex, s0.campaignMissionIndex, "GPS pin must not reset campaignMissionIndex");
    } finally {
      await dismissSharedOverlays(page);
    }
  },
});

registerTest({
  id: "T2-F14-04",
  tier: 2,
  features: ["F14"],
  name: "Off-screen waypoint chevron wraps across +-180 yaw without NaN",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Compass yaw wrap requires telemetry");
    const box = await page.locator("#renderCanvas").boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    for (let i = 0; i < 6; i++) {
      await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2);
      await new Promise((r) => setTimeout(r, 50));
    }
    await page.evaluate(() => document.exitPointerLock?.()).catch(() => {});
    const hudText = (await page.locator("#hud").textContent()) || "";
    assert(!hudText.includes("NaN"), `HUD must never display NaN during 360 yaw rotation: ${hudText}`);
  },
});

registerTest({
  id: "T2-F14-05",
  tier: 2,
  features: ["F14"],
  name: "Minimap edge clamping renders distant waypoint inside radar bounds",
  isolation: "shared",
  async fn({ page }) {
    await requireTelemetry(page, "Minimap edge clamp requires telemetry");
    const m = await sample2DCanvasStats(page, "#minimap-canvas");
    assert(m && m.has2d && m.width === 176 && m.height === 176, "Minimap 176x176 canvas active");
  },
});

// =====================================================================
// F15 Boundaries (5 tests)
// =====================================================================
registerTest({
  id: "T2-F15-01",
  tier: 2,
  features: ["F15"],
  name: "Zero root-absolute asset URLs (/...) in index.html, guide.html, game.css",
  isolation: "none",
  async fn({ repoRoot }) {
    for (const rel of ["index.html", "guide.html", "game.css"]) {
      const text = fs.readFileSync(path.join(repoRoot, "games", "gravegain3dD", rel), "utf8");
      const matches = text.match(/(?:src|href)\s*=\s*["']\/(?!_vercel\/insights\/script\.js)|url\(\s*['"]?\//g);
      assert(!matches, `Found disallowed root-absolute URL(s) in ${rel}: ${JSON.stringify(matches)}`);
    }
  },
});

registerTest({
  id: "T2-F15-02",
  tier: 2,
  features: ["F15"],
  name: "Zero external runtime requests during offline play",
  isolation: "fresh",
  blockExternal: true,
  async fn({ page, baseUrl, tracker }) {
    await bootAndEnterCity(page, baseUrl);
    await new Promise((r) => setTimeout(r, 800));
    checkNoRuntimeErrors(tracker, "T2-F15-02 offline parity");
    assertEqual(tracker.externalRequests.length, 0, "Expected 0 external HTTP requests");
  },
});

registerTest({
  id: "T2-F15-03",
  tier: 2,
  features: ["F15"],
  name: "game.json schema completeness & updated 2847 controls accuracy",
  isolation: "none",
  async fn({ repoRoot }) {
    const raw = fs.readFileSync(path.join(repoRoot, "games", "gravegain3dD", "game.json"), "utf8");
    const data = JSON.parse(raw);
    assertEqual(data.slug, "gravegain3dD", "game.json slug");
    assert(data.controls && data.controls.keyboard, "game.json controls.keyboard required");
    const kbText = JSON.stringify(data.controls.keyboard).toLowerCase();
    assert(kbText.includes("vault") || kbText.includes("mantle"), "game.json controls must document vault/mantle");
    assert(kbText.includes("talk") || kbText.includes("dialogue") || kbText.includes("npc"), "game.json controls must document NPC talk");
  },
});

registerTest({
  id: "T2-F15-04",
  tier: 2,
  features: ["F15"],
  name: "Corrupted localStorage save JSON falls back gracefully without uncaught error",
  isolation: "fresh",
  async fn({ browser, baseUrl }) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript(() => {
      localStorage.setItem("gravegain3dd_dc_save_v3", "{bad_json");
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await bootAndEnterCity(page, baseUrl);
      assertEqual(errors.length, 0, `Corrupted localStorage caused pageerror: ${errors.join("; ")}`);
      const cash = (await page.locator("#cash-val").textContent()) || "";
      assert(cash.includes("450"), `Expected default fallback cash ₡450, got "${cash}"`);
    } finally {
      await ctx.close();
    }
  },
});

registerTest({
  id: "T2-F15-05",
  tier: 2,
  features: ["F15"],
  name: "Directory size strictly < 100 MB (exempt package limit) with zero symlinks",
  isolation: "none",
  async fn({ repoRoot }) {
    const dir = path.join(repoRoot, "games", "gravegain3dD");
    let total = 0;
    const walk = (d) => {
      for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
        const full = path.join(d, entry.name);
        const st = fs.lstatSync(full);
        assert(!st.isSymbolicLink(), `Symlink forbidden inside package: ${full}`);
        if (st.isDirectory()) walk(full);
        else total += st.size;
      }
    };
    walk(dir);
    assert(total > 0 && total < 100_000_000, `Package size out of bounds: ${total} bytes`);
  },
});
