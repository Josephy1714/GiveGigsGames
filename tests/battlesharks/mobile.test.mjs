import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {existsSync} from "node:fs";
import {mkdtemp, readFile, rm, writeFile} from "node:fs/promises";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {setTimeout as delay} from "node:timers/promises";
import test from "node:test";

const path = "/games/battlesharks/index.html";
const chrome = process.env.CHROME_PATH || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/chromium", "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
].find(existsSync);

test("BattleSharks mobile portrait", {timeout: 60000}, async t => {
  assert.ok(chrome, "Install Chromium or set CHROME_PATH");
  const profile = await mkdtemp(join(tmpdir(), "battlesharks-"));
  const root = new URL("../../", import.meta.url);
  const server = createServer(async ({url}, res) => {
    try {
      const file = new URL("." + url, root);
      if (!file.href.startsWith(root.href)) throw new Error("outside root");
      let data = await readFile(file);
      const ext = file.pathname.split(".").pop();
      if (file.pathname.endsWith("/battlesharks/game.js")) {
        data = data.toString().replace("    // Debug / QA", `    window.qa = {
          player, state, tutorial, touchState, damagePlayer, update, updateHUD,
          dock: () => { player.pos.copy(AQUARIUM_POS); player.speed = 0; },
          prey: () => { preys[0].pos.copy(player.pos); return preys[0].type; },
          enemy: () => enemies[0].type,
          defeat: () => destroyEnemy(0),
          audio: {}
        };
        for (const sound of ['laser', 'dash', 'chomp', 'hit', 'upgrade', 'explosion']) {
          const play = sfx[sound].bind(sfx);
          sfx[sound] = (...args) => {
            qa.audio[sound] = (qa.audio[sound] || 0) + 1;
            return play(...args);
          };
        }
        // Debug / QA`);
      }
      res.setHeader("Content-Type", {html:"text/html",js:"text/javascript",css:"text/css",jpg:"image/jpeg"}[ext] || "application/octet-stream");
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  const browser = spawn(chrome, [
    "--headless=new", "--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
    "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank"
  ], {stdio:"ignore"});
  let socket;
  t.after(async () => {
    socket?.close();
    server.close();
    if (browser.exitCode === null && browser.signalCode === null) {
      browser.kill();
      await once(browser, "exit");
    }
    await rm(profile, {recursive:true, force:true, maxRetries:10, retryDelay:150});
  });
  let port;
  for (let i=0; i<100 && !port; i++) {
    port = await readFile(join(profile, "DevToolsActivePort"), "utf8").then(s=>s.split("\n")[0], ()=>null);
    if (!port) await delay(100);
  }
  assert.ok(port, "Chromium DevTools started");
  const [target] = await fetch("http://127.0.0.1:" + port + "/json/list").then(r=>r.json());
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await once(socket, "open");
  const pending = new Map();
  let id = 0;
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    const callbacks = pending.get(message.id);
    if (!callbacks) return;
    pending.delete(message.id);
    if (message.error) callbacks.reject(new Error(message.error.message));
    else callbacks.resolve(message.result);
  });
  const send = (method, params={}) => new Promise((resolve,reject) => {
    pending.set(++id, {resolve,reject});
    socket.send(JSON.stringify({id,method,params}));
  });
  async function evaluate(expression) {
    const result = await send("Runtime.evaluate", {expression, awaitPromise:true, returnByValue:true, userGesture:true});
    assert.ok(!result.exceptionDetails, result.exceptionDetails?.exception?.description);
    return result.result.value;
  }
  const viewport = (width, height) => send("Emulation.setDeviceMetricsOverride", {width,height,deviceScaleFactor:3,mobile:true});
  await viewport(390, 667);
  await send("Emulation.setTouchEmulationEnabled", {enabled:true});
  await send("Page.navigate", {url:"http://127.0.0.1:" + server.address().port + path});
  for (let i=0; i<100 && !(await evaluate("!!window.qa")); i++) await delay(100);
  assert.ok(await evaluate("!!window.qa"), "BattleSharks should initialize");
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".start-controls-grid")).display'), "none");
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".start-touch-hint")).display'), "block");
  await evaluate('document.getElementById("btnStart").click()');

  await t.test("simultaneous touch controls respond on contact and release on cancel", async () => {
    const point = (id, x, y, identifier) => evaluate(`(() => {
      const r = document.getElementById(${JSON.stringify(id)}).getBoundingClientRect();
      return {x:r.left + r.width * ${x}, y:r.top + r.height * ${y}, id:${identifier}};
    })()`);
    const points = await Promise.all([
      point("joystickZone", .78, .2, 1),
      point("touchUp", .5, .5, 2),
      point("touchLaser", .5, .5, 3),
      point("touchDash", .5, .5, 4)
    ]);
    await send("Input.dispatchTouchEvent", {type:"touchStart", touchPoints:points});
    const pressed = await evaluate("({...qa.touchState})");
    assert.ok(pressed.x > .5 && pressed.y < -.5);
    assert.ok(pressed.up && pressed.laser && pressed.dash);
    for (let i=0; i<20 && !(await evaluate("qa.player.jetFuel < qa.player.jetMax")); i++) await delay(50);
    assert.ok(await evaluate("qa.player.yaw < 0 && qa.player.pitch > 0 && qa.player.speed > 0 && qa.player.jetFuel < qa.player.jetMax"));
    assert.ok(await evaluate("qa.audio.laser > 0 && qa.audio.dash > 0"));
    await send("Input.dispatchTouchEvent", {type:"touchCancel", touchPoints:[]});
    assert.deepEqual(await evaluate("({...qa.touchState})"), {x:0,y:0,up:false,down:false,laser:false,dash:false});
    const pitch = await evaluate("qa.player.pitch");
    await send("Input.dispatchTouchEvent", {type:"touchStart", touchPoints:[await point("touchDown", .5, .5, 5)]});
    for (let i=0; i<20 && await evaluate("qa.player.pitch") >= pitch; i++) await delay(50);
    assert.ok(await evaluate("qa.player.pitch") < pitch);
    await send("Input.dispatchTouchEvent", {type:"touchEnd", touchPoints:[]});
    assert.equal(await evaluate("qa.touchState.down"), false);
  });

  await t.test("combat and resource feedback matches actual changes", async () => {
    const report = await evaluate(`(() => {
      const {player, state, damagePlayer, update, updateHUD} = qa;
      const text = id => document.getElementById(id).textContent;
      const snapshot = () => ({score:state.score, biomass:state.biomass, coins:state.coins, debris:state.debris,
        hp:player.health, max:player.maxHealth});
      qa.dock();
      player.health = player.maxHealth;
      player.xp = 0;
      state.combo = 1;
      const before = snapshot();
      const prey = qa.prey();
      update(0);
      const fed = {...snapshot(), text:text("event-food")};
      player.invulnTimer = 0;
      damagePlayer(12, {source:"Naval Mine"});
      const hit = {hp:player.health, text:text("event-damage")};
      damagePlayer(12, {source:"Naval Mine"});
      const protectedHp = player.health;
      player.xp = player.nextLevelXp - 1;
      qa.prey();
      update(0);
      const growth = {...snapshot(), text:text("event-growth"), food:text("event-food"),
        hudHp:text("healthText"), hudScore:Number(text("hudScore"))};
      const enemy = qa.enemy();
      qa.tutorial.active = true;
      qa.tutorial.step = 2;
      qa.defeat();
      updateHUD();
      const killed = {...snapshot(), text:text("event-reward"), tutorial:text("tutText")};
      qa.dock();
      player.health -= 5;
      update(0);
      state.paused = true;
      return {before, prey, fed, hit, protectedHp, growth, enemy, killed, audio:qa.audio};
    })()`);
    const {before, prey, fed, hit, protectedHp, growth, enemy, killed} = report;
    assert.equal(fed.biomass - before.biomass, prey.biomass);
    assert.equal(fed.score - before.score, prey.score * 2);
    assert.equal(fed.coins - before.coins, prey.biomass * 4);
    assert.ok(fed.text.includes(`Devoured ${prey.name} · +${prey.biomass} Biomass · +${prey.score * 2} score`));
    assert.doesNotMatch(fed.text, /HP/);
    assert.equal(hit.hp, fed.hp - 12);
    assert.equal(protectedHp, hit.hp);
    assert.equal(hit.text, "Naval Mine · \u221212 HP");
    assert.equal(growth.max, fed.max + 25);
    assert.equal(growth.hp, growth.max);
    assert.match(growth.text, /\+25 max HP · HP restored/);
    assert.match(growth.food, /\+12 HP/);
    assert.equal(growth.hudHp, `${growth.hp} / ${growth.max} HP`);
    assert.equal(growth.hudScore, growth.score);
    assert.equal(killed.score - growth.score, enemy.debris * 15 + 150);
    assert.equal(killed.coins - growth.coins, enemy.debris * 3);
    assert.equal(killed.debris - growth.debris, enemy.debris + 5);
    assert.equal(killed.biomass - growth.biomass, 10);
    assert.match(killed.tutorial, /Tutorial Complete/);
    for (const sound of ["chomp", "hit", "upgrade", "explosion"]) assert.ok(report.audio[sound] > 0, sound);
    assert.ok(killed.text.includes(`${enemy.name} defeated · +${enemy.debris * 15} score`));
  });

  await t.test("portrait HUD panels stay in bounds and clear of each other", async () => {
    for (const [width, height] of [[390,667], [320,568], [430,932]]) {
      await viewport(width, height);
      const layout = await evaluate(`(() => {
        const selectors = [".hud-top-left", ".resource-panel", ".score-panel", ".hud-actions", "#dockBanner",
          ".event-feed", "#tutorialBanner", ".radar-wrap", "#joystickZone", ".touch-buttons"];
        return {selectors, rects:selectors.map(s => document.querySelector(s).getBoundingClientRect().toJSON()),
          dock:document.getElementById("dockBanner").textContent, tutorial:document.getElementById("tutText").textContent,
          crosshair:document.getElementById("crosshair").getBoundingClientRect().toJSON()};
      })()`);
      assert.match(layout.dock, /Repairing HP · Tap Lab/);
      assert.doesNotMatch(layout.tutorial, /\(W\)|Click\/F/);
      layout.rects.forEach((a, i) => {
        const label = `${width}: ${layout.selectors[i]}`;
        assert.ok(a.width > 0 && a.height > 0, `${label} visible`);
        assert.ok(a.left >= 0 && a.top >= 0 && a.right <= width && a.bottom <= height, `${label} in bounds`);
        for (let j=i+1; j<layout.rects.length; j++) {
          const b = layout.rects[j];
          assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
            `${label} overlaps ${layout.selectors[j]}`);
        }
      });
      assert.ok(layout.rects[5].bottom < layout.crosshair.top,
        `${width}: feedback bottom ${layout.rects[5].bottom}, crosshair top ${layout.crosshair.top} ${JSON.stringify(layout.rects.map(r => [r.top,r.bottom,r.width]))}`);
    }
  });

  await t.test("desktop keeps keyboard controls", async () => {
    await send("Emulation.setDeviceMetricsOverride", {width:1280,height:800,deviceScaleFactor:1,mobile:false});
    await send("Emulation.setTouchEmulationEnabled", {enabled:false});
    await send("Page.reload", {ignoreCache:true});
    for (let i=0; i<100 && !(await evaluate("!!window.qa && innerWidth === 1280")); i++) await delay(100);
    assert.ok(await evaluate("!!window.qa && innerWidth === 1280"));
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".start-controls-grid")).display'), "grid");
    await evaluate('document.getElementById("btnStart").click()');
    assert.equal(await evaluate('getComputedStyle(document.getElementById("touchControls")).display'), "none");
  });
});
