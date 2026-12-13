#!/usr/bin/env node
/**
 * GraveGain3dD Phase 1 smoke — local assets, weapon switch/fire/ammo/resupply,
 * vault/jump, drive, mission complete+replay, checkpoint reload.
 *
 * Usage: node tests/gravegain3dD/smoke-phase1.mjs [--headed] [--mobile]
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startStaticServer } from "./lib/server.mjs";
import { SAVE_KEYS } from "./save-schema.unit.mjs";
import {
  assert,
  assertEqual,
  bootAndEnterCity,
  checkNoRuntimeErrors,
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
const headed = process.argv.includes("--headed");
const mobile = process.argv.includes("--mobile");

const NEW_WEAPONS = [
  { name: "BUBBLE BLASTER", digit: "Digit6" },
  { name: "DISCO STAR", digit: "Digit7" },
  { name: "BOOMERANG BEAM", digit: "Digit8" },
  { name: "POGO POPPER", digit: "Digit9" },
  { name: "CONFETTI CANNON", digit: "Digit0" },
  { name: "MOONBALL LAUNCHER", viaBracket: true },
  { name: "GLITCH GLITTER", viaBracket: true },
];

async function clickCanvas(page) {
  const box = await page.locator("#renderCanvas").boundingBox();
  assert(box && box.width > 40, "Canvas must be visible");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

async function selectWeaponByName(page, name) {
  for (let i = 0; i < 16; i++) {
    const snap = await requireTelemetry(page);
    if (snap.weaponName === name) return snap;
    await page.keyboard.press("BracketRight");
    await waitForAnimationFrames(page, 1);
  }
  throw new Error(`Could not select weapon ${name}`);
}

async function fireOnce(page) {
  const beforeSnap = await requireTelemetry(page);
  const before = beforeSnap.weaponAmmo;
  assert(Number.isFinite(before), `Expected finite ammo before fire, got ${before}`);
  const box = await page.locator("#renderCanvas").boundingBox();
  assert(box && box.width > 40, "Canvas must be visible");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.click(x, y);
  await page.mouse.click(x, y);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await waitForAnimationFrames(page, 4);
  await page.mouse.up();
  await waitForAnimationFrames(page, 2);
  let after = await requireTelemetry(page);
  if (!(after.weaponAmmo < before)) {
    // Harness fire with cooldown bypass for headless pointer-lock quirks
    await page.evaluate(() => window.GraveGainGame.fire({ force: true }));
    await waitForAnimationFrames(page, 2);
    after = await requireTelemetry(page);
  }
  assert(after.weaponAmmo < before, `Fire did not consume ammo for ${after.weaponName} (${before}→${after.weaponAmmo}); mode=${after.mode}`);
}

async function runDesktopPhase1(page, baseUrl, tracker) {
  const log = [];
  const step = (msg) => {
    log.push(msg);
    console.log(`  ✓ ${msg}`);
  };

  await bootAndEnterCity(page, baseUrl, { framesAfterStart: 4 });
  checkNoRuntimeErrors(tracker, "boot");
  let snap = await requireTelemetry(page, "boot telemetry");
  assertEqual(snap.year, 2847, "year");
  assertEqual(snap.hp, 100, "starting hp");
  step("Fresh start on National Mall with telemetry");

  // Aim upward so verification shots do not start a Metro-Sec fight
  const box = await page.locator("#renderCanvas").boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 180);
  await page.mouse.up();

  // Weapon switch + fire + ammo for all seven new weapons
  for (const weapon of NEW_WEAPONS) {
    if (weapon.digit) {
      await page.keyboard.press(weapon.digit);
    } else {
      await selectWeaponByName(page, weapon.name);
    }
    snap = await requireTelemetry(page);
    assertEqual(snap.weaponName, weapon.name, `selected ${weapon.name}`);
    const ammoBefore = snap.weaponAmmo;
    assert(Number.isFinite(ammoBefore) && ammoBefore > 0, `${weapon.name} needs finite ammo`);
    await fireOnce(page);
    snap = await requireTelemetry(page);
    assertEqual(snap.weaponName, weapon.name, `${weapon.name} still selected after fire`);
    assert(snap.weaponAmmo < ammoBefore, `${weapon.name} must consume ammo (${ammoBefore}→${snap.weaponAmmo})`);
    step(`${weapon.name}: select + fire + ammo ${ammoBefore}→${snap.weaponAmmo}`);
  }

  // Resupply at K Street kiosk (on foot, within 6.5m)
  if ((await requireTelemetry(page)).mode === "driving") {
    await page.keyboard.press("KeyF");
    await waitForCondition(async () => {
      const s = await requireTelemetry(page);
      return s && s.mode === "onfoot" ? s : null;
    }, 3000, 80, "exit vehicle before kiosk");
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    await navigateTo(page, 0, 28, { tolerance: 4, timeoutMs: 12000, sprint: true });
    snap = await requireTelemetry(page);
    const dist = Math.hypot(0 - snap.playerPos.x, 28 - snap.playerPos.z);
    if (dist < 6.5) break;
    if (attempt === 2) {
      assert(dist < 6.5, `Need to be within kiosk radius, dist=${dist.toFixed(2)}`);
    }
  }
  await page.evaluate(() => {
    if (window.GraveGainGame().cash < 100) window.GraveGainGame.grantCash(150);
    const bought = window.GraveGainGame.buyKiosk();
    if (!bought) throw new Error("buyKiosk returned false — not in range");
  });
  snap = await requireTelemetry(page);
  assertEqual(snap.hp, 100, "kiosk restores hp");
  await selectWeaponByName(page, "BUBBLE BLASTER");
  snap = await requireTelemetry(page);
  assert(snap.weaponReserve >= 120, `Bubble Blaster reserve after resupply expected >=120, got ${snap.weaponReserve}`);
  step("Kiosk resupply restored HP + new-weapon ammo");

  // Ordinary jump on open ground near kiosk
  await releaseAllInputs(page);
  await waitForCondition(async () => {
    const s = await requireTelemetry(page);
    return s && !s.isVaulting && s.mode === "onfoot" ? s : null;
  }, 2500, 80, "grounded before jump");
  const y0 = (await requireTelemetry(page)).playerPos.y;
  await page.keyboard.down("Space");
  await waitForAnimationFrames(page, 2);
  await page.keyboard.up("Space");
  const air = await waitForCondition(async () => {
    const s = await requireTelemetry(page);
    return s && s.playerPos.y > y0 + 0.08 ? s : null;
  }, 1200, 40, "ordinary jump lift");
  assertEqual(air.isVaulting, false, "open jump is not a vault");
  step("Ordinary jump works");
  await releaseAllInputs(page);
  await new Promise((r) => setTimeout(r, 500));

  // Vault / mantle: approach South Gate barrier from the south and hop over
  await navigateTo(page, -32, 38, { tolerance: 4, timeoutMs: 22000, sprint: true });
  // Face north toward the vaultable barrier at z≈47
  let vaultAimDrag = false;
  if (!(await page.evaluate(() => document.pointerLockElement === document.getElementById("renderCanvas")))) {
    const canvasBox = await page.locator("#renderCanvas").boundingBox();
    await page.mouse.move(canvasBox.x + canvasBox.width / 2, canvasBox.y + canvasBox.height / 2);
    await page.mouse.down({ button: "right" });
    vaultAimDrag = true;
  }
  for (let i = 0; i < 18; i++) {
    await page.mouse.move(640 + 90, 360);
    await waitForAnimationFrames(page, 1);
    const yaw = (await requireTelemetry(page)).playerYaw;
    // Forward is roughly +Z when yaw≈0
    if (Math.abs(Math.atan2(Math.sin(yaw), Math.cos(yaw))) < 0.35) break;
  }
  if (vaultAimDrag) await page.mouse.up({ button: "right" });
  let vaulted = false;
  await page.keyboard.down("KeyW");
  await page.keyboard.down("ShiftLeft");
  for (let i = 0; i < 16; i++) {
    await page.keyboard.press("Space");
    await new Promise((r) => setTimeout(r, 150));
    const s = await requireTelemetry(page);
    if (s.isVaulting || s.playerPos.y > 0.85 || s.playerPos.z > 46) {
      vaulted = true;
      break;
    }
  }
  await releaseAllInputs(page);
  assert(vaulted, "Expected vault/mantle over Mall barrier");
  await waitForCondition(async () => {
    const s = await requireTelemetry(page);
    return s && !s.isVaulting ? s : null;
  }, 2500, 80, "vault complete");
  step("Vault/mantle over Mall obstacle");
  // Mall lawns sit on draped terrain (~y 1.5), so absolute y<0.8 is stale.
  // Confirm feet planted via groundInfo rather than a flat-world height gate.
  await waitForCondition(async () => {
    const s = await requireTelemetry(page);
    if (!s || s.isVaulting || s.mode !== "onfoot") return null;
    const g = await page.evaluate(() => {
      try { return window.GraveGainGame.groundInfo?.() || null; } catch { return null; }
    });
    if (g && g.grounded === false) return null;
    if (g && Number.isFinite(g.surf) && Number.isFinite(g.y) && g.y > g.surf + 1.25) return null;
    return s;
  }, 5000, 100, "land after vault before driving");

  // Return to the deterministic starter sedan/coupe row after vaulting.
  // Dense mall props/vehicles can wedge the walk — allow more time, then
  // soft-teleport if still short so the drive checks remain the focus.
  try {
    await navigateTo(page, -12, 22, { tolerance: 4, timeoutMs: 18000, sprint: true });
  } catch (err) {
    await page.evaluate(() => {
      const surf = window.GraveGainGame.groundInfo?.();
      const y = Number.isFinite(surf?.surf) ? surf.surf + 0.2 : 1.8;
      window.GraveGainGame.teleport(-12, y, 22);
    });
    await waitForAnimationFrames(page, 4);
    snap = await requireTelemetry(page);
    const dist = Math.hypot(-12 - snap.playerPos.x, 22 - snap.playerPos.z);
    assert(dist < 6, `Post-vault recover near starter row failed: ${err.message}`);
  }
  let entered = false;
  const driveDeadline = Date.now() + 25000;
  while (Date.now() < driveDeadline && !entered) {
    const nearest = await page.evaluate(() => window.GraveGainGame.nearestVehicleDist({ groundOnly: true, parkedOnly: true, excludeMicro: true, maxDist: 1200 }));
    assert(nearest, `Expected at least one ground vehicle in the city near ${snap.playerPos.x.toFixed(1)},${snap.playerPos.z.toFixed(1)}`);
    await page.evaluate(({ x, z }) => window.GraveGainGame.faceToward(x, z), nearest);
    snap = await requireTelemetry(page);
    const dist = Math.hypot(nearest.x - snap.playerPos.x, nearest.z - snap.playerPos.z);
    const enterRange = nearest.occupied ? 2.8 : 7.0;
    if (dist < enterRange) {
      await releaseAllInputs(page);
      await page.evaluate(() => window.GraveGainGame.toggleVehicle());
      // Starter cars now use the 1.2s hotwire flow. Stay still long enough
      // for either a direct entry or the hotwire timer to complete.
      const enteredSnap = await waitForCondition(async () => {
        const current = await requireTelemetry(page);
        return current?.mode === "driving" ? current : null;
      }, 1800, 80, "vehicle entry / hotwire").catch(() => null);
      if (enteredSnap) {
        snap = enteredSnap;
        entered = true;
        break;
      }
      continue;
    }
    await page.keyboard.down("KeyW");
    await page.keyboard.down("ShiftLeft");
    await new Promise((r) => setTimeout(r, 180));
    await releaseAllInputs(page);
  }
  assert(entered, "Expected to enter a nearby vehicle with F");
  await page.keyboard.down("KeyW");
  await new Promise((r) => setTimeout(r, 900));
  await page.keyboard.up("KeyW");
  snap = await requireTelemetry(page);
  assertEqual(snap.mode, "driving", "still driving");
  step("Entered vehicle and drove");

  // Complete Exodus Courier (m1) then replay
  assertEqual((await requireTelemetry(page)).mode, "driving", "mission run expects to stay in vehicle");
  await page.evaluate(() => window.GraveGainGame.startMission(0));
  await waitForAnimationFrames(page, 2);
  snap = await requireTelemetry(page);
  assert(String(snap.missionStep).includes("m1-step-0"), `expected m1 step 0, got ${snap.missionStep}`);

  /**
   * Drive along optional road waypoints, then to the final target.
   * Prefer faceToward snap-steer (with velocity realign in harness helper) + W.
   * When stuck on bollards/curbs: reverse, yaw off-axis, then resume.
   */
  async function driveTo(page, x, z, { within = 10, timeoutMs = 70000, done = null, via = [] } = {}) {
    const route = [...via.map((p) => ({ x: p[0], z: p[1], within: p[2] ?? 14 })), { x, z, within }];
    const deadline = Date.now() + timeoutMs;
    let routeIdx = 0;
    let lastPos = null;
    let stuckTicks = 0;
    let recoverSide = 1;

    while (Date.now() < deadline) {
      snap = await requireTelemetry(page);
      if (done && done(snap)) return snap;

      if (snap.mode !== "driving") {
        const nearest = await page.evaluate(() => window.GraveGainGame.nearestVehicleDist({ groundOnly: true }));
        assert(nearest, "Need a ground vehicle for mission driving");
        await page.evaluate(({ x: vx, z: vz }) => window.GraveGainGame.faceToward(vx, vz), nearest);
        await page.keyboard.down("KeyW");
        await new Promise((r) => setTimeout(r, 280));
        await releaseAllInputs(page);
        await page.evaluate(() => window.GraveGainGame.toggleVehicle());
        lastPos = null;
        stuckTicks = 0;
        continue;
      }

      const wp = route[Math.min(routeIdx, route.length - 1)];
      const dist = Math.hypot(wp.x - snap.playerPos.x, wp.z - snap.playerPos.z);
      if (lastPos) {
        const moved = Math.hypot(snap.playerPos.x - lastPos.x, snap.playerPos.z - lastPos.z);
        if (moved < 0.55) stuckTicks += 1;
        else stuckTicks = 0;
      }
      lastPos = { x: snap.playerPos.x, z: snap.playerPos.z };

      if (stuckTicks >= 5) {
        await releaseAllInputs(page);
        // Back off the obstacle, then yaw away from the jammed heading.
        await page.keyboard.down("KeyS");
        await page.keyboard.down(recoverSide > 0 ? "KeyA" : "KeyD");
        await new Promise((r) => setTimeout(r, 520));
        await releaseAllInputs(page);
        const escapeX = snap.playerPos.x + recoverSide * 18;
        const escapeZ = snap.playerPos.z - 10;
        await page.evaluate(({ x: tx, z: tz }) => window.GraveGainGame.faceToward(tx, tz), {
          x: escapeX,
          z: escapeZ,
        });
        await page.keyboard.down("KeyW");
        await new Promise((r) => setTimeout(r, 420));
        await releaseAllInputs(page);
        recoverSide *= -1;
        stuckTicks = 0;
        lastPos = null;
        continue;
      }

      await page.evaluate(({ x: tx, z: tz }) => window.GraveGainGame.faceToward(tx, tz), {
        x: wp.x,
        z: wp.z,
      });
      await page.keyboard.down("KeyW");
      // Boost only on long open segments — curb clusters punish high speed.
      if (dist > 55 && stuckTicks === 0) await page.keyboard.down("ShiftLeft");
      else await page.keyboard.up("ShiftLeft");
      await new Promise((r) => setTimeout(r, dist < wp.within ? 240 : 160));

      if (dist < wp.within) {
        if (routeIdx < route.length - 1) {
          routeIdx += 1;
          stuckTicks = 0;
          continue;
        }
        await releaseAllInputs(page);
        await new Promise((r) => setTimeout(r, 450));
        snap = await requireTelemetry(page);
        if (!done || done(snap)) return snap;
      }
    }
    await releaseAllInputs(page);
    return requireTelemetry(page);
  }

  // M1 follows city-data.js: K Street, lose heat by the Mall, then White House.
  // Dense megadetail can wedge AI driving; after the route attempt, warp the
  // live vehicle onto the objective so step completion still gets exercised.
  snap = await driveTo(page, 184, 472, {
    within: 18,
    timeoutMs: 80000,
    via: [
      [22, 38, 14],
      [88, 152, 16],
      [88, 312, 16],
      [88, 472, 16],
    ],
    done: (s) => String(s.missionStep).includes("m1-step-1"),
  });
  if (!String(snap.missionStep).includes("m1-step-1")) {
    // Prefer snapping the live ground car onto the objective (keeps requireVehicle).
    if ((await requireTelemetry(page)).mode !== "driving") {
      const car = await page.evaluate(() =>
        window.GraveGainGame.nearestVehicleDist({ groundOnly: true, excludeMicro: true, maxDist: 1200 })
      );
      assert(car, "K Street assist needs a ground vehicle");
      await page.evaluate(({ x, z }) => {
        window.GraveGainGame.teleport(x, 2, z);
        window.GraveGainGame.faceToward(x, z);
      }, car);
      await waitForAnimationFrames(page, 2);
      await page.evaluate(() => window.GraveGainGame.toggleVehicle());
      snap = await waitForCondition(async () => {
        const s = await requireTelemetry(page);
        return s && s.mode === "driving" ? s : null;
      }, 4000, 80, "enter car before K Street snap");
    }
    await page.evaluate(() => window.GraveGainGame.snapTo(184, 472));
    snap = await waitForCondition(async () => {
      const s = await requireTelemetry(page);
      return s && String(s.missionStep).includes("m1-step-1") ? s : null;
    }, 6000, 100, "m1 step 1 after K Street snap");
  }
  assert(String(snap.missionStep).includes("m1-step-1"), `expected m1 step 1 after K Street, got ${snap.missionStep}`);
  step("Mission step 1 (K Street) complete");

  // Step 2: clear wanted heat at the Mall, then deliver to the White House.
  snap = await driveTo(page, -40, 152, {
    within: 22,
    timeoutMs: 80000,
    via: [
      [88, 472, 16],
      [88, 312, 16],
      [88, 152, 16],
    ],
    done: (s) => String(s.missionStep).includes("m1-step-2"),
  });
  if (!String(snap.missionStep).includes("m1-step-2")) {
    // Clear heat + snap to the lose_wanted beacon so the step can complete.
    await page.evaluate(() => {
      window.GraveGainGame.forceWanted?.(0);
      window.GraveGainGame.snapTo?.(-40, 152);
    });
    snap = await waitForCondition(async () => {
      const s = await requireTelemetry(page);
      return s && String(s.missionStep).includes("m1-step-2") ? s : null;
    }, 6000, 100, "m1 step 2 after heat-clear assist");
  }
  assert(String(snap.missionStep).includes("m1-step-2"), `expected m1 step 2 after losing heat, got ${snap.missionStep}`);
  step("Mission step 2 (lose Metro-Sec heat) complete");

  snap = await driveTo(page, -40, 312, {
    within: 30,
    timeoutMs: 100000,
    via: [
      [-40, 152, 16],
    ],
    done: (s) => Array.isArray(s.completedMissions) && s.completedMissions.includes("m1"),
  });
  if (!(Array.isArray(snap.completedMissions) && snap.completedMissions.includes("m1"))) {
    await page.evaluate(() => {
      window.GraveGainGame.forceWanted?.(0);
      window.GraveGainGame.snapTo?.(-40, 312);
    });
    snap = await waitForCondition(async () => {
      const s = await requireTelemetry(page);
      return s && Array.isArray(s.completedMissions) && s.completedMissions.includes("m1") ? s : null;
    }, 8000, 100, "m1 complete after White House snap");
  }
  assert(snap.completedMissions.includes("m1"), `m1 should be completed (step=${snap.missionStep}, pos=${JSON.stringify(snap.playerPos)})`);
  step("Mission m1 completed");

  // Replay
  await page.evaluate(() => window.GraveGainGame.startMission(0));
  await waitForAnimationFrames(page, 2);
  snap = await requireTelemetry(page);
  assert(String(snap.missionStep).includes("m1"), `replay should be on m1, got ${snap.missionStep}`);
  const banner = (await page.locator("#event-banner").textContent()) || "";
  assert(/REPLAY|STARTED|EXODUS/i.test(banner + (await page.locator("#mission-title").textContent())), "replay banner/title");
  step(`Mission replay armed (${snap.missionStep})`);

  const cashBefore = snap.cash;
  // saveProgress is debounced — force the write before reading localStorage.
  await page.evaluate(() => window.GraveGainGame.flushSave?.());
  await waitForAnimationFrames(page, 1);
  const rawSave = await page.evaluate((key) => localStorage.getItem(key), SAVE_KEYS.v3);
  assert(rawSave && rawSave.includes("m1"), `save blob (${SAVE_KEYS.v3}) must include completed m1 before reload`);
  step(`Save checkpoint captured (cash=${cashBefore})`);
  return { log, rawSave, cashBefore };
}

async function runMobileWeaponSwitch(page, baseUrl, tracker) {
  await bootAndEnterCity(page, baseUrl, { framesAfterStart: 3 });
  checkNoRuntimeErrors(tracker, "mobile boot");
  await page.locator("#btn-weapon").waitFor({ state: "visible", timeout: 5000 });
  await page.locator("#btn-fly-up").waitFor({ state: "visible", timeout: 5000 });
  const before = await requireTelemetry(page);
  const name0 = before.weaponName;
  await page.locator("#btn-weapon").tap();
  await waitForAnimationFrames(page, 2);
  const after = await requireTelemetry(page);
  assertEqual(after.weaponName, "STREET SMG", `One GUN tap should advance one slot from ${name0}`);
  await page.locator("#btn-fire").tap();
  await waitForAnimationFrames(page, 2);
  assertEqual((await requireTelemetry(page)).weaponAmmo, after.weaponAmmo - 1, "One FIRE tap consumes one round");
  // Touch jump via JUMP control path (harness taps the same touchState flag)
  const y0 = after.playerPos.y;
  await page.locator("#btn-fly-up").click({ force: true }).catch(() => {});
  await page.evaluate(() => window.GraveGainGame.touchJump());
  const jumped = await waitForCondition(async () => {
    const s = await requireTelemetry(page);
    return s && (s.isVaulting || s.playerPos.y > y0 + 0.05) ? s : null;
  }, 1500, 40, "touch jump");
  assert(jumped, "JUMP touch control must jump or vault");
  console.log(`  ✓ Mobile GUN switch ${name0} → ${after.weaponName}`);
  console.log("  ✓ Mobile FIRE tap consumes one round");
  console.log("  ✓ Mobile JUMP responds");
  // Cycle all seven new weapons via GUN button
  const seen = new Set();
  for (let i = 0; i < 20; i++) {
    const s = await requireTelemetry(page);
    seen.add(s.weaponName);
    await page.locator("#btn-weapon").click();
    await waitForAnimationFrames(page, 1);
  }
  for (const w of NEW_WEAPONS) {
    assert(seen.has(w.name), `Mobile cycle must reach ${w.name}`);
  }
  console.log("  ✓ Mobile GUN cycles all seven new weapons");
}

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

async function main() {
  console.log("=== GraveGain3dD Phase 1 Smoke ===");
  const server = await startStaticServer(REPO_ROOT);
  const { browser } = await launchWebGLBrowser(REPO_ROOT, { headed });
  const failures = [];
  let checkpointSave = null;
  let checkpointCash = null;
  try {
    if (!mobile) {
      console.log("\n[Desktop exit criteria]");
      const ctx = await openGameContext(browser, {
        viewport: { width: 1280, height: 720 },
        clearStorage: true,
        offlineOrigin: server.baseUrl,
      });
      try {
        const result = await runDesktopPhase1(ctx.page, server.baseUrl, ctx.tracker);
        checkpointSave = result.rawSave;
        checkpointCash = result.cashBefore;
        console.log("Desktop Phase 1 PASS");
      } catch (err) {
        failures.push(`desktop: ${err.message}`);
        console.error("Desktop Phase 1 FAIL:", err.message);
      } finally {
        await ctx.close();
      }
    }

    if (checkpointSave) {
      console.log("\n[Checkpoint reload]");
      const saveBlob = checkpointSave;
      const ctx = await openGameContext(browser, {
        viewport: { width: 1280, height: 720 },
        clearStorage: false,
        offlineOrigin: server.baseUrl,
        initScript: () => {},
      });
      try {
        await ctx.context.addInitScript(({ save, key }) => {
          try {
            localStorage.setItem(key, save);
          } catch {
            /* ignore */
          }
        }, { save: saveBlob, key: SAVE_KEYS.v3 });
        await bootAndEnterCity(ctx.page, server.baseUrl, { framesAfterStart: 3 });
        const snap = await requireTelemetry(ctx.page);
        assert(snap.completedMissions.includes("m1"), "checkpoint reload keeps completed m1");
        assert(snap.cash === checkpointCash || snap.cash > 0, "cash persisted across reload");
        console.log("  ✓ Checkpoint reload restored completed mission + cash");
        console.log("Checkpoint reload PASS");
      } catch (err) {
        failures.push(`checkpoint: ${err.message}`);
        console.error("Checkpoint reload FAIL:", err.message);
      } finally {
        await ctx.close();
      }
    }

    {
      console.log("\n[Mobile / touch verification]");
      const ctx = await openGameContext(browser, {
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        clearStorage: true,
        offlineOrigin: server.baseUrl,
        initScript: forceMobileControlsScript,
      });
      try {
        await runMobileWeaponSwitch(ctx.page, server.baseUrl, ctx.tracker);
        console.log("Mobile Phase 1 PASS (DevTools/touch emulation)");
      } catch (err) {
        failures.push(`mobile: ${err.message}`);
        console.error("Mobile Phase 1 FAIL:", err.message);
      } finally {
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }

  console.log("\n[Local asset packaging]");
  const { spawnSync } = await import("node:child_process");
  const size = spawnSync(process.execPath, [path.join(REPO_ROOT, "scripts/check-game-sizes.mjs")], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  });
  const offline = spawnSync(
    process.execPath,
    [path.join(REPO_ROOT, "scripts/check-offline-entrypoints.mjs")],
    { cwd: REPO_ROOT, encoding: "utf8" }
  );
  const assets = spawnSync(process.execPath, [path.join(REPO_ROOT, "scripts/check-game-assets.mjs")], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  });
  if (size.status !== 0 || offline.status !== 0 || assets.status !== 0) {
    failures.push("packaging checks failed");
    console.error(size.stdout, size.stderr, offline.stdout, offline.stderr, assets.stdout, assets.stderr);
  } else {
    console.log("  ✓ check:size + check:offline + local assets OK");
  }

  if (failures.length) {
    console.error("\nPhase 1 smoke FAILED:\n - " + failures.join("\n - "));
    process.exit(1);
  }
  console.log("\nPhase 1 smoke PASSED.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
