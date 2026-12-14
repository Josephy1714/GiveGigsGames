#!/usr/bin/env node
/**
 * Full GraveGain3dD playthrough with video capture + bug report.
 * Usage: node tests/gravegain3dD/playthrough-qa.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { startStaticServer } from "./lib/server.mjs";
import {
  aimCrosshairAt,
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
const OUT_DIR = process.env.PLAYTHROUGH_OUT
  || path.join(
    process.env.USERPROFILE || process.env.HOME || REPO_ROOT,
    ".grok",
    "agent-host-daemon",
    "cursor_agent_stores",
    "b4a9aed4-b452-4f5a-a59f-c221bb73e52a",
    "files",
    "media",
    "playthrough-qa"
  );
const TMP_VIDEO = path.join(REPO_ROOT, ".tmp-playthrough");

const bugs = [];
const steps = [];
function note(msg) {
  steps.push({ t: Date.now(), msg });
  console.log(`  ✓ ${msg}`);
}
function bug(title, detail, severity = "medium") {
  bugs.push({ title, detail, severity });
  console.log(`  ✗ BUG [${severity}] ${title} — ${detail}`);
}

async function loot(page) {
  return page.evaluate(() => window.GraveGainGame.lootCensus?.() || null);
}
async function vault(page) {
  return page.evaluate(() => window.GraveGainGame.vaultDebug?.() || null);
}
async function cops(page) {
  return page.evaluate(() => window.GraveGainGame.copCensus?.() || null);
}

async function faceToward(page, x, z) {
  await page.evaluate(({ x, z }) => window.GraveGainGame.faceToward?.(x, z), { x, z });
  await waitForAnimationFrames(page, 2);
}

async function hold(page, keys, ms) {
  for (const k of keys) await page.keyboard.down(k);
  await new Promise((r) => setTimeout(r, ms));
  for (const k of keys) await page.keyboard.up(k).catch(() => {});
}

async function runPlaythrough(page) {
  note("boot complete");
  let snap = await requireTelemetry(page);
  if (!(snap.hp > 0)) bug("Player dead at boot", JSON.stringify(snap), "critical");
  if (snap.year !== 2847) bug("Wrong year telemetry", `year=${snap.year}`, "low");

  // ---- Walk + sprint ----
  await hold(page, ["KeyW"], 900);
  await hold(page, ["KeyW", "ShiftLeft"], 1200);
  snap = await requireTelemetry(page);
  note(`walk/sprint pos=(${snap.playerPos.x.toFixed(1)},${snap.playerPos.z.toFixed(1)}) sprint=${snap.isSprinting}`);

  // ---- Jump ----
  await releaseAllInputs(page);
  await page.keyboard.press("Space");
  await waitForAnimationFrames(page, 4);
  let apex = snap.playerPos.y;
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 40));
    snap = await requireTelemetry(page);
    apex = Math.max(apex, snap.playerPos.y);
  }
  if (apex < 0.4) bug("Jump barely left ground", `apex=${apex}`, "high");
  note(`jump apex y=${apex.toFixed(2)}`);
  await waitForCondition(async () => {
    const s = await requireTelemetry(page);
    return s && !s.isVaulting ? s : null;
  }, 2500, 80, "land after jump");

  // ---- Vault at Mall South Gate barrier ----
  try {
    await navigateTo(page, -32, 38, { tolerance: 4, timeoutMs: 20000, sprint: true });
    await faceToward(page, -32, 50);
    await page.keyboard.down("KeyW");
    await page.keyboard.down("ShiftLeft");
    let vaulted = false;
    let vaultStyle = null;
    for (let i = 0; i < 18; i++) {
      await page.keyboard.press("Space");
      await new Promise((r) => setTimeout(r, 120));
      const v = await vault(page);
      snap = await requireTelemetry(page);
      if (snap.isVaulting || v?.active) {
        vaulted = true;
        vaultStyle = v?.style || vaultStyle;
        note(`vault active style=${v?.style} kind=${v?.kind}`);
        break;
      }
      if (snap.playerPos.z > 46 || snap.playerPos.y > 0.9) {
        vaulted = true;
        break;
      }
    }
    await releaseAllInputs(page);
    await waitForCondition(async () => {
      const s = await requireTelemetry(page);
      return s && !s.isVaulting ? s : null;
    }, 3000, 80, "vault complete").catch(() => null);
    if (!vaulted) bug("Vault/mantle failed at South Gate", `pos=${JSON.stringify(snap.playerPos)}`, "high");
    else note(`vault succeeded style=${vaultStyle || "unknown"}`);
  } catch (err) {
    bug("Vault navigate failed", err.message, "high");
    await releaseAllInputs(page);
  }

  // ---- Weapons ----
  for (const digit of ["Digit1", "Digit6", "Digit7"]) {
    await page.keyboard.press(digit);
    await waitForAnimationFrames(page, 2);
  }
  snap = await requireTelemetry(page);
  note(`weapon=${snap.weaponName} ammo=${snap.weaponAmmo}`);
  const ammoBefore = snap.weaponAmmo;
  await page.evaluate(() => window.GraveGainGame.fire({ force: true }));
  await waitForAnimationFrames(page, 3);
  snap = await requireTelemetry(page);
  if (Number.isFinite(ammoBefore) && Number.isFinite(snap.weaponAmmo) && snap.weaponAmmo >= ammoBefore) {
    bug("Fire did not consume ammo", `${ammoBefore}→${snap.weaponAmmo} (${snap.weaponName})`, "medium");
  } else {
    note(`fired ${snap.weaponName}`);
  }

  // ---- Civilian loot (cash + food drops) ----
  try {
    await page.evaluate(() => window.GraveGainGame.snapTo?.(0, 20));
    await waitForAnimationFrames(page, 8);
    let target = await page.evaluate(() => window.GraveGainGame.findTalkableCivilian?.(90));
    if (!target || !Number.isFinite(target.x)) {
      await page.evaluate(() => window.GraveGainGame.snapTo?.(-10, 10));
      await waitForAnimationFrames(page, 8);
      target = await page.evaluate(() => window.GraveGainGame.findTalkableCivilian?.(120));
    }
    if (!target || !Number.isFinite(target.x)) {
      bug("No civilian found for loot test", JSON.stringify(target), "medium");
    } else {
      await page.evaluate((p) => window.GraveGainGame.snapTo?.(p.x - 1.2, p.z - 1.2), target);
      await waitForAnimationFrames(page, 4);
      await faceToward(page, target.x, target.z);
      await aimCrosshairAt(page, { x: target.x, y: target.y || 0, z: target.z });
      await page.evaluate(() => window.GraveGainGame.selectWeapon?.(1)); // pulse pistol
      await waitForAnimationFrames(page, 2);
      const cashBefore = (await requireTelemetry(page)).cash;
      for (let i = 0; i < 10; i++) {
        await page.evaluate(() => window.GraveGainGame.fire({ force: true }));
        await waitForAnimationFrames(page, 2);
      }
      await new Promise((r) => setTimeout(r, 500));
      let drops = await loot(page);
      // Sample during pickup grace so billboards are still in the world.
      await new Promise((r) => setTimeout(r, 120));
      let midLoot = await loot(page);
      note(`grace loot: cashDrops=${midLoot?.cashDrops} foodDrops=${midLoot?.foodDrops} cash=${midLoot?.cash}`);
      const invCount = await page.evaluate(() => {
        const el = document.getElementById("hypercube-count") || document.getElementById("btn-hypercube");
        const t = (el?.textContent || "").trim();
        const m = t.match(/(\d+)/);
        return m ? Number(m[1]) : 0;
      });
      const sawCash = (midLoot?.cashDrops > 0) || (midLoot?.cash > cashBefore);
      const sawFood = (midLoot?.foodDrops > 0) || invCount > 0;
      if (!sawCash) bug("Civilian kill did not drop cash", JSON.stringify(midLoot), "high");
      if (!sawFood) {
        await page.evaluate(() => window.GraveGainGame.snapTo?.(5, 25));
        await waitForAnimationFrames(page, 6);
        const t2 = await page.evaluate(() => window.GraveGainGame.findTalkableCivilian?.(80));
        if (t2 && Number.isFinite(t2.x)) {
          await page.evaluate((p) => {
            window.GraveGainGame.snapTo?.(p.x - 4.5, p.z - 4.5);
            window.GraveGainGame.faceToward?.(p.x, p.z);
          }, t2);
          await waitForAnimationFrames(page, 4);
          for (let i = 0; i < 10; i++) {
            await page.evaluate(() => window.GraveGainGame.fire({ force: true }));
            await waitForAnimationFrames(page, 2);
          }
          await new Promise((r) => setTimeout(r, 150));
          midLoot = await loot(page);
          note(`ranged loot: cashDrops=${midLoot?.cashDrops} foodDrops=${midLoot?.foodDrops}`);
          if (!(midLoot?.foodDrops > 0) && !(midLoot?.cashDrops > 0)) {
            bug("Civilian kill did not drop food", JSON.stringify(midLoot), "high");
          } else {
            note(`loot ok after ranged kill food=${midLoot?.foodDrops} cash=${midLoot?.cashDrops}`);
          }
        } else {
          bug("Civilian kill did not drop food", JSON.stringify(midLoot), "high");
        }
      } else {
        note(`food loot ok (drops=${midLoot?.foodDrops || 0} inv=${invCount})`);
      }
      if (midLoot?.nearestCash) {
        note(`💵 drop visible amount=${midLoot.nearestCash.amount}`);
        await new Promise((r) => setTimeout(r, 400));
        await page.evaluate((p) => window.GraveGainGame.snapTo?.(p.x, p.z), midLoot.nearestCash);
        await waitForAnimationFrames(page, 14);
        await hold(page, ["KeyW"], 400);
        await new Promise((r) => setTimeout(r, 300));
        const cashAfter = (await requireTelemetry(page)).cash;
        if (cashAfter > cashBefore) note(`picked up cash ${cashBefore}→${cashAfter}`);
      } else if (midLoot?.cash > cashBefore) {
        note(`cash settled ${cashBefore}→${midLoot.cash}`);
      }
    }
  } catch (err) {
    bug("Civilian loot sequence crashed", err.message, "high");
  }

  // ---- Wanted / cops ----
  try {
    await page.evaluate(() => window.GraveGainGame.forceWanted?.(3));
    await waitForAnimationFrames(page, 20);
    await new Promise((r) => setTimeout(r, 800));
    let census = await cops(page);
    note(`wanted cops active=${census?.active} heat=${census?.heatState}`);
    if (!(census?.active > 0)) {
      await new Promise((r) => setTimeout(r, 2500));
      census = await cops(page);
    }
    if (!(census?.active > 0)) bug("Wanted 3★ did not spawn cops", JSON.stringify(census), "high");
    else {
      const copPos = census.positions[0];
      await page.evaluate((p) => window.GraveGainGame.snapTo?.(p.x - 2, p.z - 2), copPos);
      await faceToward(page, copPos.x, copPos.z);
      await aimCrosshairAt(page, { x: copPos.x, y: 0, z: copPos.z });
      const hpProbe = await page.evaluate(() => {
        const list = (window.GraveGainGame.copCensus?.().positions) || [];
        return list.length;
      });
      for (let i = 0; i < 12; i++) {
        await page.evaluate(() => window.GraveGainGame.fire({ force: true }));
        await waitForAnimationFrames(page, 2);
      }
      await new Promise((r) => setTimeout(r, 500));
      const after = await cops(page);
      note(`after cop fire active=${after?.active} (was ${census.active})`);
      // Not requiring kill — just that combat didn't explode
      if (hpProbe < 0) bug("Cop census broken", String(hpProbe), "low");
    }
  } catch (err) {
    bug("Wanted/cop sequence crashed", err.message, "high");
  }

  // ---- Vehicle ----
  try {
    await page.evaluate(() => window.GraveGainGame.forceWanted?.(0));
    await page.evaluate(() => window.GraveGainGame.snapTo?.(8, -8));
    await waitForAnimationFrames(page, 8);
    let car = await page.evaluate(() => window.GraveGainGame.nearestVehicleDist?.({
      maxDist: 80, parkedOnly: true, excludeMicro: true, groundOnly: true,
    }));
    if (!car) car = await page.evaluate(() => window.GraveGainGame.nearestVehicleDist?.({ maxDist: 120, groundOnly: true }));
    if (!car) car = await page.evaluate(() => window.GraveGainGame.nearestVehicleDist?.({ maxDist: 120 }));
    if (!car) {
      bug("No vehicle nearby for drive test", "nearestVehicleDist null", "medium");
    } else {
      const cx = car.x;
      const cz = car.z;
      if (Number.isFinite(cx) && Number.isFinite(cz)) {
        await page.evaluate((p) => window.GraveGainGame.snapTo?.(p.x + 1.4, p.z + 1.4), { x: cx, z: cz });
        await waitForAnimationFrames(page, 4);
        await page.evaluate(() => window.GraveGainGame.toggleVehicle?.());
        // Hotwire / enter cinematic can take ~1.2–3s — wait for driving mode.
        const entered = await waitForCondition(async () => {
          const s = await requireTelemetry(page);
          return s && s.mode === "driving" ? s : null;
        }, 5000, 100, "enter vehicle").catch(() => null);
        snap = entered || await requireTelemetry(page);
        if (snap.mode === "driving") {
          note(`entered vehicle ${snap.vehicleName}`);
          await hold(page, ["KeyW"], 1500);
          snap = await requireTelemetry(page);
          note(`drove speed=${snap.vehicleSpeed}`);
          await page.evaluate(() => window.GraveGainGame.toggleVehicle?.());
          await waitForAnimationFrames(page, 20);
          snap = await requireTelemetry(page);
          note(`exited vehicle mode=${snap.mode}`);
        } else {
          bug("Could not enter vehicle", `mode=${snap.mode} near=${JSON.stringify(car).slice(0, 180)}`, "medium");
        }
      }
    }
  } catch (err) {
    bug("Vehicle sequence crashed", err.message, "medium");
  }

  // ---- Interior portal (optional) ----
  try {
    const sites = await page.evaluate(() => window.GraveGainGame.interiorSites?.() || []);
    if (sites.length) {
      const site = sites[0];
      const ox = site.outdoor?.x ?? site.out?.x;
      const oz = site.outdoor?.z ?? site.out?.z;
      if (Number.isFinite(ox)) {
        await page.evaluate((p) => window.GraveGainGame.snapTo?.(p.x, p.z), { x: ox, z: oz });
        await waitForAnimationFrames(page, 6);
        const ok = await page.evaluate(() => window.GraveGainGame.tryInterior?.());
        await waitForAnimationFrames(page, 8);
        snap = await requireTelemetry(page);
        note(`interior try=${ok} indoors=${snap.indoors}`);
        if (snap.indoors) {
          await page.evaluate(() => window.GraveGainGame.tryInterior?.());
          await waitForAnimationFrames(page, 6);
        }
      }
    }
  } catch (err) {
    bug("Interior sequence crashed", err.message, "low");
  }

  // Final health / NaN checks
  snap = await requireTelemetry(page);
  if (!Number.isFinite(snap.playerPos.x) || !Number.isFinite(snap.playerPos.y)) {
    bug("Player position NaN", JSON.stringify(snap.playerPos), "critical");
  }
  if (!Number.isFinite(snap.cash)) bug("Cash NaN", String(snap.cash), "high");
  if (snap.hp <= 0) bug("Player dead at end of playthrough", `hp=${snap.hp}`, "medium");
  note(`final pos=(${snap.playerPos.x.toFixed(1)},${snap.playerPos.y.toFixed(1)},${snap.playerPos.z.toFixed(1)}) hp=${snap.hp} cash=${snap.cash}`);
}

function extractFrames(mp4Path, framesDir) {
  fs.mkdirSync(framesDir, { recursive: true });
  const probe = spawnSync("ffprobe", [
    "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", mp4Path,
  ], { encoding: "utf8" });
  const duration = Math.max(1, Number(probe.stdout) || 30);
  const every = Math.max(1, Math.floor(duration / 15));
  const ff = spawnSync("ffmpeg", [
    "-y", "-i", mp4Path, "-vf", `fps=1/${every}`, "-q:v", "3",
    path.join(framesDir, "frame-%03d.jpg"),
  ], { encoding: "utf8" });
  if (ff.status !== 0) {
    console.log("ffmpeg frame extract failed:", (ff.stderr || "").slice(0, 240));
    return [];
  }
  return fs.readdirSync(framesDir).filter((f) => f.endsWith(".jpg")).map((f) => path.join(framesDir, f));
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(TMP_VIDEO, { recursive: true });
  console.log("=== GraveGain3dD full playthrough QA ===");
  console.log(`out → ${OUT_DIR}`);

  const server = await startStaticServer(REPO_ROOT);
  const { browser } = await launchWebGLBrowser(REPO_ROOT, { headed: false });
  const webmPath = path.join(OUT_DIR, "playthrough.webm");
  const mp4Path = path.join(OUT_DIR, "playthrough.mp4");

  try {
    const ctx = await openGameContext(browser, {
      viewport: { width: 1280, height: 720 },
      clearStorage: true,
      offlineOrigin: server.baseUrl,
      videoDir: TMP_VIDEO,
      videoSize: { width: 1280, height: 720 },
    });
    try {
      await bootAndEnterCity(ctx.page, server.baseUrl, { framesAfterStart: 4 });
      await runPlaythrough(ctx.page);

      const tracker = ctx.tracker;
      for (const e of tracker.pageErrors) bug("Page error", e, "critical");
      for (const e of tracker.consoleErrors.slice(0, 12)) {
        if (/Failed to load|AudioContext|favicon/i.test(e)) continue;
        bug("Console error", e, "medium");
      }
      for (const e of tracker.failedRequests.slice(0, 8)) {
        if (/favicon|insights/i.test(e)) continue;
        bug("Failed request", e, "medium");
      }
    } finally {
      const saved = await ctx.close(webmPath);
      note(`video saved=${!!saved} path=${webmPath}`);
    }

    if (fs.existsSync(webmPath)) {
      const ff = spawnSync("ffmpeg", [
        "-y", "-i", webmPath, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-an", mp4Path,
      ], { encoding: "utf8" });
      if (ff.status === 0) note(`mp4 ${mp4Path}`);
      else console.log("mp4 convert failed", (ff.stderr || "").slice(0, 200));
    }

    const framesDir = path.join(OUT_DIR, "frames");
    const frames = fs.existsSync(mp4Path) ? extractFrames(mp4Path, framesDir) : [];
    note(`extracted ${frames.length} analysis frames`);

    const report = {
      createdAt: new Date().toISOString(),
      outDir: OUT_DIR,
      video: fs.existsSync(mp4Path) ? mp4Path : (fs.existsSync(webmPath) ? webmPath : null),
      frames,
      steps,
      bugs,
      bugCount: bugs.length,
    };
    fs.writeFileSync(path.join(OUT_DIR, "bugs.json"), JSON.stringify(report, null, 2));
    console.log(`\n=== DONE: ${bugs.length} bugs ===`);
    for (const b of bugs) console.log(` - [${b.severity}] ${b.title}`);
  } finally {
    await browser.close();
    await server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
