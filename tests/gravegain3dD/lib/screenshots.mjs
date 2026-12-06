import fs from "node:fs";
import path from "node:path";
import {
  launchWebGLBrowser,
  openGameContext,
  bootAndEnterCity,
  readTelemetry,
  waitForAnimationFrames,
  releaseAllInputs,
} from "./browser.mjs";
import { startStaticServer } from "./server.mjs";

export const SCREENSHOT_SPECS = [
  { file: "01-title-2847.png", width: 1280, height: 720, desc: "Title screen with 2847 Neo-DC branding & live skyline" },
  { file: "02-biome-eco-mall.png", width: 1280, height: 720, desc: "National Mall Eco-Mall biome + Washington Spire" },
  { file: "03-landmark-capitol.png", width: 1280, height: 720, desc: "Neo-Capitol Dome & Capitol Hill" },
  { file: "04-landmark-lincoln.png", width: 1280, height: 720, desc: "Lincoln Cyber-Memorial & Reflecting Pool" },
  { file: "05-landmark-whitehouse.png", width: 1280, height: 720, desc: "White House Citadel (Executive Quarter)" },
  { file: "06-biome-tidal-basin.png", width: 1280, height: 720, desc: "Cherry-Blossom Tidal Basin & Jefferson Rotunda" },
  { file: "07-biome-kstreet.png", width: 1280, height: 720, desc: "Neon K-Street Arcology biome" },
  { file: "08-biome-georgetown.png", width: 1280, height: 720, desc: "Canal Georgetown Quarter biome" },
  { file: "09-biome-pentagon.png", width: 1280, height: 720, desc: "Fortified Neo-Pentagon + 3-star Lockdown HUD" },
  { file: "10-biome-pad420.png", width: 1280, height: 720, desc: "Pad 420 Industrial Spaceport & LuckyStarShip420 Pad" },
  { file: "11-smithsonian-holo.png", width: 1280, height: 720, desc: "Smithsonian Holo-Complex" },
  { file: "12-moving-ramp-truck.png", width: 1280, height: 720, desc: "Moving ramp truck patrolling D.C. avenue" },
  { file: "13-ramp-truck-launch.png", width: 1280, height: 720, desc: "Vehicle launching mid-air off moving ramp truck" },
  { file: "14-fortnite-sprint.png", width: 1280, height: 720, desc: "Fortnite sprint: speed-lines, FOV shift, stamina gauge" },
  { file: "15-fortnite-vault.png", width: 1280, height: 720, desc: "Fortnite vaulting/mantling over car or Mall barrier" },
  { file: "16-npc-dialogue.png", width: 1280, height: 720, desc: "[E] NPC dialogue modal with 2847 D.C. conversation" },
  { file: "17-combat-gore-ragdoll.png", width: 1280, height: 720, desc: "Combat gore: crimson blood spray, decals & ragdoll corpse" },
  { file: "18-player-flatline-ragdoll.png", width: 1280, height: 720, desc: "Player FLATLINED ragdoll death cam before evac" },
  { file: "19-campaign-indicators-3d.png", width: 1280, height: 720, desc: "Campaign HUD, 3D arrival ring, beacon, compass & distance" },
  { file: "20-tactical-fullmap.png", width: 1280, height: 720, desc: "Full D.C. Tactical Map (M)" },
  { file: "21-minimap-hud-closeup.png", width: 1280, height: 720, desc: "Minimap radar + toast stack + weapon/bars HUD" },
  { file: "22-mobile-portrait.png", width: 360, height: 640, desc: "Mobile viewport: touch rig + compact objective pill" },
];

async function capturePng(page, filePath) {
  await waitForAnimationFrames(page, 2);
  await page.screenshot({ path: filePath, type: "png", fullPage: false });
  const stat = fs.statSync(filePath);
  if (!stat.isFile() || stat.size <= 5000) {
    throw new Error(`Screenshot ${filePath} invalid or too small (${stat.size} bytes <= 5000)`);
  }
  return stat.size;
}

export async function captureVisualRubric(repoRoot, outDir, options = {}) {
  const absDir = path.resolve(repoRoot, outDir);
  fs.mkdirSync(absDir, { recursive: true });

  const serverHandle = await startStaticServer(repoRoot);
  const { browser } = await launchWebGLBrowser(repoRoot, { headed: options.headed });
  const results = [];
  const warnings = [];

  try {
    // 1. Desktop session for shots 01..21
    const desktop = await openGameContext(browser, {
      viewport: { width: 1280, height: 720 },
      clearStorage: true,
      offlineOrigin: serverHandle.baseUrl,
    });

    try {
      const page = desktop.page;
      await page.goto(`${serverHandle.baseUrl}/games/gravegain3dD/index.html`, {
        waitUntil: "domcontentloaded",
        timeout: 20000,
      });
      await page.waitForSelector("#start-btn", { state: "visible", timeout: 15000 });
      await new Promise((r) => setTimeout(r, 700));

      // 01-title-2847.png
      results.push({
        file: "01-title-2847.png",
        bytes: await capturePng(page, path.join(absDir, "01-title-2847.png")),
      });

      // Enter city
      await page.click("#start-btn");
      await page.waitForSelector("#hud:not(.hidden)", { timeout: 15000 });
      const snap = await readTelemetry(page);
      const hasTelemetry = snap !== null;
      if (!hasTelemetry) {
        warnings.push("window.GraveGainGame telemetry absent (baseline): landmarks/actions captured via best-effort live inputs");
      }

      // 02-biome-eco-mall.png
      results.push({
        file: "02-biome-eco-mall.png",
        bytes: await capturePng(page, path.join(absDir, "02-biome-eco-mall.png")),
      });

      // Teleport to 4x LANDMARKS/DISTRICTS viewpoints (nav timeouts can't cross the scaled city).
      const shootLandmark = async (filename, x, z, lookX = null, lookZ = null) => {
        if (hasTelemetry) {
          await page.evaluate(({ x: tx, z: tz }) => window.GraveGainGame.teleport(tx, 2, tz), { x, z });
          if (lookX != null && lookZ != null) {
            await page.evaluate(({ lx, lz }) => window.GraveGainGame.faceToward?.(lx, lz), {
              lx: lookX, lz: lookZ,
            });
          }
          await waitForAnimationFrames(page, 6);
          await new Promise((r) => setTimeout(r, 250));
        }
        results.push({
          file: filename,
          bytes: await capturePng(page, path.join(absDir, filename)),
        });
      };

      // 03..11 — stand slightly offset from landmark centers, look toward them
      await shootLandmark("03-landmark-capitol.png", 560, 24, 632, 0);
      await shootLandmark("04-landmark-lincoln.png", -520, 24, -584, 0);
      await shootLandmark("05-landmark-whitehouse.png", -40, 260, -68, 312);
      await shootLandmark("06-biome-tidal-basin.png", -160, -320, -184, -388);
      await shootLandmark("07-biome-kstreet.png", 184, 560, 220, 620);
      await shootLandmark("08-biome-georgetown.png", -620, 500, -648, 536);
      await shootLandmark("09-biome-pentagon.png", -240, -620, -304, -672);
      await shootLandmark("10-biome-pad420.png", 580, -620, 632, -668);
      await shootLandmark("11-smithsonian-holo.png", 180, -60, 208, -80);

      // Return to Mall for action shots
      if (hasTelemetry) {
        await page.evaluate(() => window.GraveGainGame.teleport(-12, 2, 28));
        await waitForAnimationFrames(page, 4);
      }

      // 12-moving-ramp-truck.png & 13-ramp-truck-launch.png
      await page.keyboard.press("KeyF").catch(() => {});
      await new Promise((r) => setTimeout(r, 1400)); // allow hotwire to finish
      results.push({
        file: "12-moving-ramp-truck.png",
        bytes: await capturePng(page, path.join(absDir, "12-moving-ramp-truck.png")),
      });

      await page.keyboard.down("KeyW");
      await page.keyboard.down("ShiftLeft");
      await new Promise((r) => setTimeout(r, 700));
      results.push({
        file: "13-ramp-truck-launch.png",
        bytes: await capturePng(page, path.join(absDir, "13-ramp-truck-launch.png")),
      });
      await releaseAllInputs(page);
      await page.keyboard.press("KeyF").catch(() => {});
      await new Promise((r) => setTimeout(r, 200));

      // 14-fortnite-sprint.png
      if (hasTelemetry) await page.evaluate(() => window.GraveGainGame.teleport(0, 2, 40));
      await page.keyboard.down("ShiftLeft");
      await page.keyboard.down("KeyW");
      await new Promise((r) => setTimeout(r, 700));
      results.push({
        file: "14-fortnite-sprint.png",
        bytes: await capturePng(page, path.join(absDir, "14-fortnite-sprint.png")),
      });

      // 15-fortnite-vault.png — approach Mall bench/car row
      await releaseAllInputs(page);
      if (hasTelemetry) {
        await page.evaluate(() => {
          window.GraveGainGame.teleport(40, 2, 90);
          const car = window.GraveGainGame.nearestVehicleDist?.({
            groundOnly: true, parkedOnly: true, excludeMicro: true, maxDist: 40,
          });
          if (car) window.GraveGainGame.faceToward?.(car.x, car.z);
        });
      }
      await page.keyboard.down("KeyW");
      await page.keyboard.press("Space");
      await new Promise((r) => setTimeout(r, 220));
      results.push({
        file: "15-fortnite-vault.png",
        bytes: await capturePng(page, path.join(absDir, "15-fortnite-vault.png")),
      });
      await releaseAllInputs(page);

      // 16-npc-dialogue.png
      if (hasTelemetry) {
        await page.evaluate(() => {
          window.GraveGainGame.cancelHotwire?.();
          const civ = window.GraveGainGame.findTalkableCivilian?.(48);
          if (civ) {
            window.GraveGainGame.teleport(civ.x + 1.5, 2, civ.z + 1.5);
            window.GraveGainGame.faceToward?.(civ.x, civ.z);
          }
          window.GraveGainGame.tryTalkPedestrian?.();
        });
        await waitForAnimationFrames(page, 4);
      } else {
        await page.keyboard.press("KeyE").catch(() => {});
      }
      await new Promise((r) => setTimeout(r, 250));
      results.push({
        file: "16-npc-dialogue.png",
        bytes: await capturePng(page, path.join(absDir, "16-npc-dialogue.png")),
      });
      await page.keyboard.press("Escape").catch(() => {});

      // 17-combat-gore-ragdoll.png — aim + force fire at nearest combat target
      if (hasTelemetry) {
        await page.evaluate(() => {
          window.GraveGainGame.selectWeapon?.(3);
          const snap = window.GraveGainGame();
          const targets = window.GraveGainGame.getCombatTargets?.() || [];
          const t = targets[0];
          if (t && snap?.playerPos) {
            const yaw = Math.atan2(t.x - snap.playerPos.x, t.z - snap.playerPos.z);
            window.GraveGainGame.setAim?.(yaw, 0);
          }
          for (let i = 0; i < 4; i++) window.GraveGainGame.fire?.({ force: true });
        });
      } else {
        await page.keyboard.press("Digit4");
        const box = await page.locator("#renderCanvas").boundingBox();
        if (box) {
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        }
      }
      await waitForAnimationFrames(page, 10);
      results.push({
        file: "17-combat-gore-ragdoll.png",
        bytes: await capturePng(page, path.join(absDir, "17-combat-gore-ragdoll.png")),
      });
      await page.evaluate(() => document.exitPointerLock?.()).catch(() => {});

      // 18-player-flatline-ragdoll.png — lethal damage for death cam window
      if (hasTelemetry) {
        await page.evaluate(() => {
          window.GraveGainGame.forceWanted?.(3);
          window.GraveGainGame.damagePlayer?.(9999);
        });
        await waitForAnimationFrames(page, 6);
        await new Promise((r) => setTimeout(r, 400));
      } else {
        await new Promise((r) => setTimeout(r, 400));
      }
      results.push({
        file: "18-player-flatline-ragdoll.png",
        bytes: await capturePng(page, path.join(absDir, "18-player-flatline-ragdoll.png")),
      });

      // Wait out flatline evac so later HUD shots aren't death-cam
      if (hasTelemetry) {
        await new Promise((r) => setTimeout(r, 2800));
        await waitForAnimationFrames(page, 4);
      }

      // 19-campaign-indicators-3d.png — ensure mission rings near first story step (not KeyL / TOD)
      if (hasTelemetry) {
        await page.evaluate(() => {
          window.GraveGainGame.startMission?.(0);
          // M1 step 0 sits on K Street approach — stand just short so rings/beacon/compass read clearly.
          window.GraveGainGame.teleport(40, 2, 420);
          window.GraveGainGame.faceToward?.(88, 520);
        });
        await waitForAnimationFrames(page, 6);
      }
      results.push({
        file: "19-campaign-indicators-3d.png",
        bytes: await capturePng(page, path.join(absDir, "19-campaign-indicators-3d.png")),
      });

      // 20-tactical-fullmap.png
      await page.keyboard.press("KeyM");
      await page.waitForSelector("#map-modal:not(.hidden)", { timeout: 5000 }).catch(() => {
        warnings.push("20-tactical-fullmap.png: #map-modal did not open");
      });
      results.push({
        file: "20-tactical-fullmap.png",
        bytes: await capturePng(page, path.join(absDir, "20-tactical-fullmap.png")),
      });
      await page.keyboard.press("Escape").catch(() => {});
      await new Promise((r) => setTimeout(r, 120));

      // 21-minimap-hud-closeup.png
      await page.keyboard.press("KeyK").catch(() => {});
      await page.keyboard.press("KeyR").catch(() => {});
      await new Promise((r) => setTimeout(r, 150));
      results.push({
        file: "21-minimap-hud-closeup.png",
        bytes: await capturePng(page, path.join(absDir, "21-minimap-hud-closeup.png")),
      });
    } finally {
      await desktop.close();
    }

    // 2. Mobile portrait session for shot 22
    const mobile = await openGameContext(browser, {
      viewport: { width: 360, height: 640 },
      hasTouch: true,
      clearStorage: true,
      offlineOrigin: serverHandle.baseUrl,
    });
    try {
      await bootAndEnterCity(mobile.page, serverHandle.baseUrl);
      results.push({
        file: "22-mobile-portrait.png",
        bytes: await capturePng(mobile.page, path.join(absDir, "22-mobile-portrait.png")),
      });
    } finally {
      await mobile.close();
    }
  } finally {
    await browser.close().catch(() => {});
    await serverHandle.close();
  }

  return { outDir: absDir, count: results.length, results, warnings };
}
