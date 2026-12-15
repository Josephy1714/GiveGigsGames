#!/usr/bin/env node
// Probe vrA boot: console errors + body box.
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const { startStaticServer } = await import("../tests/gravegain3dD/lib/server.mjs");
const server = await startStaticServer(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
const browser = await chromium.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
const logs = [];
page.on("pageerror", (e) => logs.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") logs.push(m.type() + ": " + m.text().slice(0, 200)); });
page.on("response", (r) => { if (r.status() >= 400) logs.push("http" + r.status() + ": " + r.url().slice(-80)); });
await page.goto(`${server.baseUrl}/games/gravegainvrA/index.html`, { waitUntil: "networkidle", timeout: 30000 }).catch((e) => logs.push("goto: " + e.message));
await page.waitForTimeout(4000);
const info = await page.evaluate(() => {
  const b = document.body.getBoundingClientRect();
  return { bodyBox: [b.width, b.height], bodyDisplay: getComputedStyle(document.body).display, scripts: [...document.scripts].map((s) => s.src.slice(-40) + "|" + s.type) };
});
console.log(JSON.stringify(info));
console.log("logs: " + JSON.stringify(logs.slice(0, 12), null, 1));
await browser.close();
await server.close();
