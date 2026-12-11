import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const js = readFileSync(resolve(root, "game-ui-aaa.js"), "utf8");
const css = readFileSync(resolve(root, "game-ui-aaa.css"), "utf8");

test("every campus menu destination has a screen route", () => {
  const routes = [...new Set([...html.matchAll(/data-ss-menu-page=["']([^"']+)["']/g)].map(m => m[1]))];
  const mapBody = js.match(/const map=\{([^}]+)\}/)?.[1] || "";
  const mapKeys = new Set([...mapBody.matchAll(/([a-z-]+):/g)].map(m => m[1]));
  assert.ok(routes.length >= 7, "expected the full campus menu destination set");
  for (const route of routes) assert.ok(mapKeys.has(route), `missing screen route: ${route}`);
});

test("screen titles and renderers cover every mapped destination", () => {
  const mapBody = js.match(/const map=\{([^}]+)\}/)?.[1] || "";
  const destinations = [...new Set([...mapBody.matchAll(/:["']([^"']+)["']/g)].map(m => m[1]))];
  const titleBody = js.match(/const titles=\{([^}]+)\}/)?.[1] || "";
  for (const id of destinations) assert.match(titleBody, new RegExp(`(?:^|,)\\s*${id}:`), `missing title for ${id}`);
  for (const fn of ["renderMissions","renderShop","renderUpgrades","renderRecords","renderNotices","renderRewards","renderSettings","renderJourney","renderLocker"]) {
    assert.ok(js.includes(`function ${fn}(`), `missing renderer ${fn}`);
  }
});

test("opening a page cancels a pending close transition", () => {
  const open = js.slice(js.indexOf("function open(key)"), js.indexOf("function close()"));
  assert.match(open, /clearTimeout\(closeTimer\)/);
  assert.match(js, /closeTimer=setTimeout/);
});

test("store category filters use the real shop item types", () => {
  assert.match(js, /type\.includes\("character"\)/);
  assert.match(js, /type==="bag"\|\|type==="shoes"/);
  assert.match(js, /data-filter/);
  assert.match(js, /data-store-index/);
});

test("store, missions and upgrades proxy actions to the original game controls", () => {
  assert.match(js, /proxy\(items\[Number\(b\.dataset\.storeIndex\)\].*data-shop-item/);
  assert.match(js, /proxy\(items\[Number\(b\.dataset\.actionIndex\)\].*data-claim-mission/);
  assert.match(js, /proxy\(items\[Number\(b\.dataset\.upgradeIndex\)\].*data-buy/);
});

test("daily reward claim remains connected to the real reward control", () => {
  assert.match(js, /original\("#ss-claim-daily"\)/);
  assert.match(js, /proxy\(claim\)/);
});

test("settings inputs synchronize with original controls", () => {
  const settings = js.slice(js.indexOf("function renderSettings"), js.indexOf("function renderJourney"));
  assert.match(settings, /\$\$\("input,select",dest\)\.forEach/);
  assert.match(settings, /orig\.dispatchEvent/);
});

test("character screen focuses the actual 3D Jay scene", () => {
  assert.match(js, /SemesterCampusMenu\?\.focusJay\?\.\(\)/);
  assert.match(js, /classic-character-stage/);
  assert.doesNotMatch(js, /jay-portrait\.webp/);
});

test("legacy shell is hidden while the dedicated game screen is open", () => {
  assert.match(css, /\.ss-screen-open \.shell\{display:none!important\}/);
});

test("classic mobile game styling is present and responsive", () => {
  for (const selector of [".classic-shop-card",".classic-mission-card",".classic-upgrade-card",".classic-score-milestone",".classic-character-stage"]) {
    assert.ok(css.includes(selector), `missing classic screen style: ${selector}`);
  }
  assert.match(css, /@media\(max-width:380px\)/);
});

test("screen assets use the refreshed cache version", () => {
  assert.ok(html.includes("game-ui-aaa.css?v=11"));
  assert.ok(html.includes("game-ui-aaa.js?v=10"));
});

test("daily lottery is integrated with the saved game profile and once-per-day reservation", () => {
  assert.ok(html.includes("window.SemesterDailySpin={status:dailySpinStatus,begin:beginDailySpin,claim:claimDailySpin}"));
  assert.ok(html.includes("save.dailySpinDate=status.date;save.dailySpinReward=prize.coins;save.dailySpinClaimed=false"));
  assert.ok(html.includes("save.dailySpinClaimed=true"));
  const leftStart = html.indexOf('<aside class="ss-menu-shortcuts ss-menu-left"');
  const leftEnd = html.indexOf("</aside>", leftStart);
  const left = html.slice(leftStart, leftEnd);
  assert.ok(left.includes('data-ss-menu-page="lottery"'));
  assert.ok(left.indexOf('data-ss-menu-page="missions"') < left.indexOf('data-ss-menu-page="achievements"'));
  assert.ok(left.indexOf('data-ss-menu-page="achievements"') < left.indexOf('data-ss-menu-page="lottery"'));
});
test("lottery screen uses a 3D prize wheel with a fixed pointer and cinematic sequence", () => {
  assert.ok(js.includes("function startLotterySpin("));
  assert.ok(js.includes("function claimLotteryPrize("));
  assert.ok(js.includes("function lotteryWheel("));
  assert.ok(js.includes("ss-wheel-rotor"));
  assert.ok(js.includes("ss-prize-wheel"));
  assert.ok(js.includes("data-wheel-rotor"));
  assert.ok(js.includes("rotation=360*6-prizeIndex*45"));
  assert.ok(js.includes("ss-lottery-reveal"));
  assert.ok(js.includes("ss-campus-opening-complete"));
  assert.ok(css.includes(".ss-wheel-housing"));
  assert.ok(css.includes(".ss-wheel-bezel"));
  assert.ok(css.includes(".ss-wheel-pointer"));
  assert.ok(css.includes(".ss-wheel-rotor.is-spinning"));
  assert.match(css, /@keyframes ssLotteryRays/);
  assert.doesNotMatch(js, /ss-lottery-grid/);
});
test("permanent floating screen dock is removed from player-facing pages", () => {
  assert.doesNotMatch(js, /<footer class="ss-screen-dock">/);
});

test("lottery screen heading safely handles screens without a legacy page", () => {
  assert.ok(js.includes('const text=(el,sel)=>el?($(sel,el)?.textContent?.trim()||""):"";'));
});

test("daily spin is not left in the header wallet", () => {
  const walletStart = html.indexOf('<div class="ss-menu-wallet"');
  const walletEnd = html.indexOf("</div>", walletStart);
  assert.doesNotMatch(html.slice(walletStart, walletEnd), /DAILY SPIN/);
});

test("daily lottery opening survives script-load ordering around the campus cinematic", () => {
  assert.ok(html.includes('window.__ssCampusOpeningComplete=true;window.dispatchEvent(new Event("ss-campus-opening-complete"))'));
  assert.ok(js.includes("if(window.__ssCampusOpeningComplete)openDailyLotteryIfReady()"));
});
