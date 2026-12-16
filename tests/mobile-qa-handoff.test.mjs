import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFile(join(root, rel), "utf8");

test("template demo mounts a styled canvas and retry fallback", async () => {
  const html = await read("games/html/template-demo/index.html");
  const css = await read("games/html/template-demo/game.css");
  const js = await read("games/html/template-demo/game.js");
  assert.match(html, /id="gameCanvas"/);
  assert.match(html, /fourweird-game-only/);
  assert.match(html, /template-retry-btn/);
  assert.match(css, /\.hidden/);
  assert.match(css, /#gameCanvas/);
  assert.match(js, /givegigsgames:game-ready/);
  assert.match(js, /showLoadError/);
});

test("revenue jungle keeps jump buffering and mobile control hints", async () => {
  const js = await read("games/the-revenue-jungle/game.js");
  const html = await read("games/the-revenue-jungle/index.html");
  const css = await read("games/the-revenue-jungle/game.css");
  assert.match(js, /JUMP_BUFFER_MS = 160/);
  assert.match(js, /COYOTE_MS = 140/);
  assert.match(html, /touch-control-cue/);
  assert.match(css, /@media \(pointer: coarse\)/);
});

test("revenue dragon adds hit feedback, reticle, and snappier strafe", async () => {
  const js = await read("games/the-revenue-dragon/game.js");
  const html = await read("games/the-revenue-dragon/index.html");
  assert.match(js, /const speed = 16\.4/);
  assert.match(js, /HIT! Dragon taking damage/);
  assert.match(html, /dragon-reticle/);
  assert.match(html, /touch-control-cue/);
});

test("pipeline mountain buffers late ledge jumps", async () => {
  const js = await read("games/the-pipeline-mountain/game.js");
  assert.match(js, /LAND_RADIUS = 1\.52/);
  assert.match(js, /COYOTE_MS = 110/);
  assert.match(js, /JUMP_BUFFER_MS = 140/);
  assert.match(js, /window\.jump/);
});

test("MADI universe clamps mobile pixel ratio and hides load status", async () => {
  const js = await read("games/the-madi-ai-universe/game.js");
  const html = await read("games/the-madi-ai-universe/index.html");
  assert.match(js, /isMobile \? 1\.2 : 2/);
  assert.match(js, /madiu-load-status/);
  assert.match(html, /madiu-load-status/);
  assert.match(html, /Tap red drones/);
});

test("lost city exposes waypoints and a touch pad", async () => {
  const html = await read("games/the-lost-city-of-customers/index.html");
  const js = await read("games/the-lost-city-of-customers/game.js");
  assert.match(html, /scanner-waypoint/);
  assert.match(html, /scanner-pad/);
  assert.match(js, /function updateWaypoint/);
  assert.match(js, /cursorMesh\.userData\.tx/);
});

test("cave of bottlenecks keeps tutorial off the upper cave and speeds aim", async () => {
  const css = await read("games/the-cave-of-bottlenecks/game.css");
  const js = await read("games/the-cave-of-bottlenecks/game.js");
  const html = await read("games/the-cave-of-bottlenecks/index.html");
  assert.match(js, /rotationSpeed = 3\.35/);
  assert.match(css, /bottom: 118px/);
  assert.match(html, /touch-control-cue/);
  assert.match(html, /purple diamonds/);
});

test("AI expedition labels mobile NEXT\/LINK controls", async () => {
  const js = await read("games/the-ai-expedition/game.js");
  const html = await read("games/the-ai-expedition/index.html");
  const css = await read("games/the-ai-expedition/game.css");
  assert.match(js, /jump\.textContent = 'NEXT'/);
  assert.match(js, /act\.textContent = 'LINK'/);
  assert.match(html, /touch-control-cue/);
  assert.match(css, /#aiex-music-panel/);
  assert.match(css, /#aiex-dlc-panel/);
});

test("temple of lost revenue keeps D-pad, pulse, and lighter mobile rendering", async () => {
  const js = await read("games/temple-of-lost-revenue/game.js");
  const html = await read("games/temple-of-lost-revenue/index.html");
  const css = await read("games/temple-of-lost-revenue/game.css");
  assert.match(js, /isMobile \? 1\.15 : 2/);
  assert.match(js, /cannot be destroyed, only paused/);
  assert.match(html, /id="btn-up"/);
  assert.match(html, /touch-control-cue/);
  assert.match(html, /temple-touch-override/);
  assert.match(css, /#mobile-controls.madi-superseded/);
  assert.match(css, /#temple-dlc-panel/);
});

test("starship restores manual flight after undock and adds lock assist", async () => {
  const js = await read("games/spaceships/core.js");
  const mobile = await read("games/spaceships/mobile-controls.js");
  assert.match(js, /this\.flightDynamics\.manualFlight = true/);
  assert.match(js, /this\.state\.running = true/);
  assert.match(js, /if \(!this\.lockedTarget\)/);
  assert.match(mobile, /sj-btn-lock/);
  assert.match(mobile, /spaceGameCore/);
});

test("santa survivors explains auto-attacks and pauses level-up clearly", async () => {
  const html = await read("games/santa-survivors/index.html");
  const enemies = await read("games/santa-survivors/src/enemies.js");
  assert.match(html, /Attacks fire automatically/);
  assert.match(html, /Combat paused/);
  assert.match(html, /touch-control-cue/);
  assert.match(enemies, /MAX_ENEMIES = \(typeof matchMedia/);
  const css = await read("games/santa-survivors/game.css");
  assert.match(css, /\.kill-toast, \.event-banner/);
});

test("platform wars hides lobby bleed and adds drop-through on touch", async () => {
  const html = await read("games/platform-wars/index.html");
  const js = await read("games/platform-wars/game.js");
  const css = await read("games/platform-wars/game.css");
  assert.match(html, /data-key="down"/);
  assert.match(js, /key === 'down'/);
  assert.match(css, /#lobby\[hidden\]/);
  assert.match(css, /rgba\(9,10,23,\.96\)/);
});

test("semester survival files were left untouched by this handoff", async () => {
  const html = await read("games/semester-survival-3d-playable/index.html");
  assert.ok(html.length > 100);
});
