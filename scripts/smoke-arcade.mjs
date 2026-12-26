import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { buildDiscovery } from "./build-discovery.mjs";

const require = createRequire(import.meta.url);
const { chromium, firefox, webkit } = require(process.env.ARCADE_PLAYWRIGHT_PATH || "playwright");
const engines = { chromium, firefox, webkit };
const engine = process.env.ARCADE_BROWSER || "chromium";
const channel = process.env.ARCADE_CHROMIUM_CHANNEL;
assert.ok(engines[engine], "ARCADE_BROWSER must be chromium, firefox, or webkit");
const rootDir = fileURLToPath(new URL("../", import.meta.url));
const { games, collections } = JSON.parse(await readFile(path.join(rootDir, "games/catalog.json"), "utf8"));
const vertexMetadata = JSON.parse(await readFile(path.join(rootDir, "games/vertex-fall/game.json"), "utf8"));
assert.equal(vertexMetadata.visible, true, "VERTEX: FALL must be published in its game metadata");
assert.equal(vertexMetadata.stage, "preview", "VERTEX: FALL must use the published preview stage");
const dailySource = await readFile(path.join(rootDir, "games/_shared/daily-game.js"), "utf8");
const dailyWindow = {};
runInNewContext(dailySource, { window: dailyWindow });
const daily = dailyWindow.GGGDaily;
const today = daily.today();
const previousDay = daily.dateAt(daily.dayNumber(today) - 1);
const storedDailies = [today, previousDay].map(daily.challenge);
await buildDiscovery(games, collections);
const browser = await engines[engine].launch(engine === "chromium" && channel ? { channel } : {});
try {
  const page = await browser.newPage();
  await page.addInitScript((entries) => {
    // Static smoke rewrites /ggg/* itself; a registered service worker would
    // intercept those navigations and return 404s outside Vercel.
    navigator.serviceWorker?.getRegistrations?.().then((regs) => regs.forEach((r) => r.unregister()));
    try { Object.defineProperty(navigator, "serviceWorker", { get: () => undefined }); } catch {}
    for (const { date, slug } of entries) {
      localStorage.setItem("gg:daily:" + date, JSON.stringify({ slug, score: 100 }));
    }
    localStorage.setItem("gg:played:temple-of-lost-revenue", JSON.stringify({ count: 1 }));
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
  }, storedDailies);
  const baseUrl = process.env.ARCADE_SMOKE_URL || "http://127.0.0.1:4173";
  // Mirror the production Vercel rewrites when running the static smoke server locally.
  await page.route("**/ggg/**", async route => {
    const requested = new URL(route.request().url());
    const parts = requested.pathname.split("/").filter(Boolean);
    if (parts.length === 1 || parts[1] === "index.html") {
      await route.fulfill({ path: path.join(rootDir, "index.html"), contentType: "text/html; charset=utf-8" });
      return;
    }
    if (parts[1] === "play" && parts[2]) {
      // Keep the /ggg/play/<slug> URL (game-route.js reads the path) while serving play.html.
      await route.fulfill({ path: path.join(rootDir, "play.html"), contentType: "text/html; charset=utf-8" });
      return;
    }
    let destination = "/" + parts.slice(1).join("/");
    if (["info", "guide"].includes(parts[1]) && parts[2]) destination = `/_discovery/${parts[1]}/${encodeURIComponent(parts[2])}.html`;
    else if (parts[1] === "test" && parts[2]) destination = `/tester/index.html?game=${encodeURIComponent(parts[2])}`;
    else if (parts[1] === "roadmap") destination = "/roadmap.html" + requested.search;
    await route.fallback({ url: requested.origin + destination });
  });
  await page.route("**/collections/*", async (route) => {
    const id = new URL(route.request().url()).pathname.split("/").at(-1);
    await route.fulfill({ path: path.join(rootDir, "_discovery", "collections", id + ".html") });
  });
  await page.goto(`${baseUrl}/index.html#all-games`);
  const expectedCanonicalGames = games.filter((game) => !game.hiddenFromCatalog && game.shelf !== "hidden" && game.shelf !== "lab").length;
  await page.waitForFunction((expected) => document.querySelectorAll("#game-grid .game-card").length === expected, expectedCanonicalGames);
  const expectedPreviewBuilds = games.filter((game) => !game.hiddenFromCatalog && game.shelf === "canonical" && game.status === "preview").length;
  await page.waitForFunction((expected) => document.querySelectorAll("#row-new .game-card").length === expected, expectedPreviewBuilds);
  assert.equal(await page.locator("#row-new .game-card").first().getAttribute("data-slug"), "vertex-fall", "VERTEX: FALL must lead New and in progress");
  assert.equal(await page.locator("#row-new .game-card[data-slug=\"vertex-fall\"]").count(), 1);
  assert.match(await page.locator("#daily-game-status").textContent(), /2-day streak/);
  assert.equal(await page.locator("#daily-game-play").getAttribute("href"), daily.href(daily.challenge(today)));
  await page.getByRole("button", { name: "View passport" }).click();
  await page.locator("#passport-badges").getByText("First Play", { exact: true }).waitFor();
  const passportDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Share passport" }).click();
  assert.equal((await passportDownload).suggestedFilename(), "givegigs-passport.png");
  await page.locator("#passport-dialog").getByRole("button", { name: "Close", exact: true }).click();
  assert.equal(await page.locator('#game-grid [data-slug="gravegain3dD"]').count(), 0);
  await page.locator("#catalog-shelf").selectOption("lab");
  await page.locator('#game-grid [data-slug="gravegain3dD"]').waitFor();
  await page.locator("#catalog-shelf").selectOption("canonical");
  const search = page.getByRole("searchbox", { name: "Search games, genres, and tags" });
  await search.fill("Platform Wars");
  // Wait for debounced search to update state + filter the grid (card exists before search too).
  await page.waitForFunction(() => document.querySelectorAll("#game-grid .game-card").length === 1);
  const card = page.locator("#game-grid .game-card[data-slug='platform-wars']");
  await card.waitFor();
  const play = card.locator(".gcard-play");
  await play.click();
  await page.frameLocator("#game-frame").locator("#arena").waitFor({ state: "attached" });
  await page.getByRole("link", { name: "Back to game select" }).click();
  await page.waitForFunction(() => document.getElementById("catalog-search")?.value === "Platform Wars");
  assert.equal(await search.inputValue(), "Platform Wars");
  await card.waitFor();

  await card.locator(".gcard-cover-link").click();
  await page.frameLocator("#game-frame").locator("#arena").waitFor({ state: "attached" });
  await page.getByRole("link", { name: "Back to game select" }).click();
  await card.waitFor();

  await card.getByRole("button", { name: /Add to favorites: Platform Wars/ }).click();
  await page.getByRole("button", { name: /^Filters/ }).click();
  await page.locator("#filter-collection").getByRole("button", { name: "Favorites", exact: true }).click();
  await page.getByRole("button", { name: /Show \d+ results?/ }).click();
  assert.equal(await page.locator("#game-grid .game-card").count(), 1);
  await card.locator(".gcard-title a").click();
  await page.getByRole("heading", { name: "Platform Wars: Phone vs Desktop" }).waitFor();
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"),
    "https://games.givegigs.com/ggg/info/platform-wars");
  await page.goto(`${baseUrl}/ggg/guide/gravegain2dF`);
  await page.frameLocator("#authored-guide iframe").getByRole("heading", { name: "Fight of Farms field guide" }).waitFor();
  await page.goto(`${baseUrl}/collections/business-brain`);
  await page.getByRole("heading", { name: "Business Brain", exact: true }).waitFor();
  assert.equal(await page.locator("#collection-progress").textContent(), "1 of 6 games played");
  await page.locator("#collection-next").click();
  await page.locator("#playlist-next").waitFor();
  assert.equal(await page.locator("#playlist-next").getAttribute("href"),
    "/ggg/play/the-pipeline-mountain?collection=business-brain");

  await page.goto(`${baseUrl}/index.html#settings`);
  await page.locator("#settings details.fold").evaluate((details) => { details.open = true; });
  await page.locator("#save-file-input").setInputFiles({
    name: "backup.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(JSON.stringify({
      format: "givegigsgames-backup",
      version: 1,
      saves: [{ type: "localStorage", key: "platform-wars-smoke", value: "progress" }]
    }))
  });
  await page.getByRole("button", { name: "Restore selected" }).click();
  await page.waitForFunction(() => localStorage.getItem("platform-wars-smoke") === "progress");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download all saves" }).click();
  assert.equal((await download).suggestedFilename(), "givegigsgames-backup.txt");
} finally {
  await browser.close();
}
