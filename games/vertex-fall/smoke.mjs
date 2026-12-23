import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";

const root = resolve(new URL(".", import.meta.url).pathname);
const mime = { ".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".svg":"image/svg+xml", ".webmanifest":"application/manifest+json", ".json":"application/json" };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
    const file = resolve(root, "." + (pathname === "/" ? "/index.html" : pathname));
    if (file !== root && !file.startsWith(root + sep)) throw new Error("Invalid path");
    const body = await readFile(file);
    res.writeHead(200, { "content-type": mime[extname(file)] || "application/octet-stream", "cache-control":"no-store" });
    res.end(body);
  } catch { res.writeHead(404); res.end("Not found"); }
});
await new Promise((resolveListen) => server.listen(4173, "127.0.0.1", resolveListen));
const browser = await chromium.launch({ headless:true, args:["--no-sandbox","--enable-webgl","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport:{width:393,height:873}, deviceScaleFactor:1, isMobile:true, hasTouch:true });
const errors = [];
page.on("pageerror", e => errors.push(e.message));
page.on("console", msg => { if (msg.type()==="error") errors.push(msg.text()); });
try {
  await page.goto("http://127.0.0.1:4173/", { waitUntil:"networkidle" });
  await page.locator("#home-screen").waitFor({state:"visible"});
  await page.locator("#tutorial-dialog").waitFor({state:"visible"});
  await page.locator("#tutorial-start").click();
  await page.locator("#hud").waitFor({state:"visible"});
  await page.locator("#sector-progress").waitFor({state:"visible"});
  await page.waitForTimeout(3400);
  await page.locator("#sector-briefing").waitFor({state:"visible"});
  if (!(await page.locator("#sector-briefing").innerText()).includes("DRAG TO STEER")) throw new Error("Sector 01 tutorial briefing did not appear");
  await page.locator("#pause-button").click();
  await page.locator("#pause-screen").waitFor({state:"visible"});
  await page.locator("#resume-button").click();
  await page.locator("#pause-screen").waitFor({state:"hidden"});
  await page.screenshot({ path:"sector-01-mobile-smoke.png", fullPage:false });
  await page.locator("#pause-button").click();
  await page.locator("#exit-button").click();
  await page.locator("#home-screen").waitFor({state:"visible"});
  await page.locator("#play-sector").click();
  await page.locator("#hud").waitFor({state:"visible"});
  await page.waitForTimeout(3400);
  await page.locator("#pause-button").click();
  await page.locator("#exit-button").click();
  await page.locator("#home-screen").waitFor({state:"visible"});
  await page.locator("#settings-open").click();
  await page.locator("#settings-dialog").waitFor({state:"visible"});
  await page.locator("#settings-haptics").click();
  await page.locator("#steering-sensitivity").evaluate(el=>{el.value="1.25";el.dispatchEvent(new Event("input",{bubbles:true}));});
  if (!(await page.locator("#sensitivity-value").innerText()).includes("1.25")) throw new Error("Steering sensitivity setting did not update");
  await page.locator("#settings-dialog button[value=close]").click();
  await page.reload({waitUntil:"networkidle"});
  await page.locator("#home-screen").waitFor({state:"visible"});
  await page.locator("#settings-open").click();
  await page.locator("#settings-dialog").waitFor({state:"visible"});
  if (await page.locator("#settings-haptics").innerText() !== "OFF") throw new Error("Haptic preference did not persist across reload");
  if (!(await page.locator("#sensitivity-value").innerText()).includes("1.25")) throw new Error("Steering sensitivity did not persist across reload");
  await page.locator("#settings-dialog button[value=close]").click();
  await page.locator("#play-endless").click();
  await page.locator("#hud").waitFor({state:"visible"});
  await page.waitForTimeout(3400);
  if (!(await page.locator("#sector-progress").isHidden())) throw new Error("Endless Descent must not show the finite Sector 01 progress bar");
  await page.locator("#pause-button").click();
  await page.locator("#exit-button").click();
  await page.locator("#home-screen").waitFor({state:"visible"});

  await page.locator("#pause-button").click();
  await page.locator("#exit-button").click();
  await page.locator("#home-screen").waitFor({state:"visible"});
  await page.locator("#play-daily").click();
  await page.locator("#hud").waitFor({state:"visible"});
  await page.waitForTimeout(3400);
  await page.locator("#pause-button").click();
  await page.locator("#exit-button").click();
  await page.locator("#play-overdrive").click();
  await page.locator("#hud").waitFor({state:"visible"});
  await page.waitForTimeout(500);
  await page.locator("#pause-button").click();
  await page.locator("#exit-button").click();
  if (errors.length) throw new Error("Browser errors: " + errors.join(" | "));
  console.log("PASS: mobile boot, WebGL render loop, Endless Descent, Sector 01 training and briefing, Daily Breach, Overdrive, pause and resume.");
} finally {
  await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
