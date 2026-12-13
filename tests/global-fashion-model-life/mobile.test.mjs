import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {existsSync} from "node:fs";
import {mkdtemp, readFile, rm} from "node:fs/promises";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {setTimeout as delay} from "node:timers/promises";
import test from "node:test";

const path = "/games/global-fashion-model-life/index.html";
const chrome = process.env.CHROME_PATH || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/chromium", "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
].find(existsSync);

test("mobile Studio layout, tab framing, swatches and orbit scheduling", {timeout: 90000}, async t => {
  assert.ok(chrome, "Install Chromium or set CHROME_PATH");
  const profile = await mkdtemp(join(tmpdir(), "fashion-studio-"));
  const instrument = "(" + function () {
    window.framesDrawn = 0;
    const WebGLRenderer = THREE.WebGLRenderer;
    THREE.WebGLRenderer = function (...args) {
      const renderer = new WebGLRenderer(...args);
      const render = renderer.render;
      renderer.render = function (scene, camera) {
        render.call(this, scene, camera);
        if (camera.isPerspectiveCamera) {
          framesDrawn++;
          window.renderStats = {...this.info.render};
          const model=scene.children.filter(child=>child.isGroup).at(-1);
          window.modelId=model.id;
          window.orbitAngle=model.rotation.y;
        }
      };
      return renderer;
    };
  } + ")();";
  const server = createServer(async (req, res) => {
    try {
      const root = new URL("../../", import.meta.url);
      const file = new URL("." + req.url, root);
      if (!file.href.startsWith(root.href)) {
        res.writeHead(404).end();
        return;
      }
      let data = await readFile(file);
      const ext = file.pathname.split(".").pop();
      if (req.url === path) {
        data = data.toString().replace('<script defer src="./game.js">', '<script defer src="/instrument.js"></script><script defer src="./game.js">');
      }
      res.setHeader("Content-Type", {html:"text/html", js:"text/javascript", css:"text/css", jpg:"image/jpeg"}[ext] || "application/octet-stream");
      res.end(data);
    } catch {
      if (req.url === "/instrument.js") {
        res.setHeader("Content-Type", "text/javascript");
        res.end(instrument);
      } else res.writeHead(404).end();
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
    const result = await send("Runtime.evaluate", {expression, awaitPromise:true, returnByValue:true});
    assert.ok(!result.exceptionDetails, result.exceptionDetails?.exception?.description);
    return result.result.value;
  }
  await send("Emulation.setDeviceMetricsOverride", {width:390,height:667,deviceScaleFactor:3,mobile:true});
  await send("Emulation.setTouchEmulationEnabled", {enabled:true});
  await send("Page.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", {source:
    "if(location.pathname===" + JSON.stringify(path) + ")localStorage.setItem('global-fashion-model-life-v1','{\"version\":1,\"home\":\"nyc\",\"city\":\"nyc\",\"avatar\":{\"garment\":\"column\"}}');"
  });
  await send("Page.navigate", {url:"http://127.0.0.1:" + server.address().port + path});
  for (let i=0; i<100 && !(await evaluate('!!document.querySelector("[data-action=tab]")')); i++) await delay(100);
  const result = await evaluate("(" + async function () {
    const button = (action,value) => document.querySelector('[data-action="'+action+'"][data-value="'+value+'"]');
    const pressed = (action,value) => button(action,value).getAttribute("aria-pressed")==="true";
    const frame = () => new Promise(requestAnimationFrame);
    const settle = async () => { await frame(); await frame(); };
    await settle();
    const tutorialPosition=getComputedStyle(document.querySelector("#dlc-tutorial")).position;
    const makeupBottom=document.querySelector(".palette:last-of-type .swatches").getBoundingClientRect().bottom;
    button("tab","Face").click();
    await settle();
    const bounds = selector => {
      const {top,bottom,left,right}=document.querySelector(selector).getBoundingClientRect();
      return {top,bottom,left,right};
    };
    const layout=Object.fromEntries(["#stats","#navigation",".stage",".palette:last-of-type .swatches","[data-value=Passport]"].map(s=>[s,bounds(s)]));
    const faceFrame=pressed("frame","beauty");
    const beforeTab=framesDrawn;
    button("tab","Makeup").click();
    await settle();
    const tabDraws=framesDrawn-beforeTab;
    button("tab","Wardrobe").click();
    await settle();
    const wardrobeFrame=pressed("frame","full");
    const wardrobeBottom=document.querySelector(".palette .swatches").getBoundingClientRect().bottom;
    button("tab","Face").click();
    await settle();
    const beforeSwatch=framesDrawn;
    const previousModel=modelId;
    button("swatch","iris:4").click();
    await settle();
    const changedDraws=framesDrawn-beforeSwatch;
    const reusedMesh=modelId===previousModel;
    const beforeRepeat=framesDrawn;
    button("swatch","iris:4").click();
    await settle();
    const repeatDraws=framesDrawn-beforeRepeat;
    const canvas=document.querySelector("canvas");
    canvas.setPointerCapture=()=>{};
    const pointer=(type,x)=>canvas.dispatchEvent(new PointerEvent(type,{pointerId:7,clientX:x,pointerType:"touch"}));
    const before=framesDrawn;
    pointer("pointerdown",100);
    for(let i=1;i<=12;i++) pointer("pointermove",100+i);
    const sync=framesDrawn-before;
    await settle();
    pointer("lostpointercapture",112);
    const burst=framesDrawn-before;
    const samples=16;
    const gaps=[];
    let previous=await frame();
    pointer("pointerdown",100);
    for(let i=0;i<samples;i++){
      for(let j=1;j<=4;j++) pointer("pointermove",101+i*4+j);
      const next=await frame();
      gaps.push(next-previous);
      previous=next;
    }
    pointer("lostpointercapture",170);
    delete canvas.setPointerCapture;
    gaps.sort((a,b)=>a-b);
    return {layout,tutorialPosition,makeupBottom,wardrobeBottom,faceFrame,wardrobeFrame,tabDraws,changedDraws,repeatDraws,sync,burst,reusedMesh,
      medianMs:gaps[Math.floor(samples/2)],p95Ms:gaps[Math.ceil(samples*.95)-1],selected:pressed("swatch","iris:4"),previous:pressed("swatch","iris:1"),
      saved:JSON.parse(localStorage.getItem("global-fashion-model-life-v1")).avatar.iris,
      width:canvas.width,stats:window.renderStats};
  } + ")()");
  t.diagnostic(JSON.stringify(result));
  assert.ok(result.stats, "WebGL Studio rendered");
  for (const [selector, box] of Object.entries(result.layout)) {
    assert.ok(box.top>=0 && box.bottom<=667 && box.left>=0 && box.right<=390, selector+" fits the portrait viewport");
  }
  assert.equal(result.tutorialPosition, "static");
  assert.ok(result.makeupBottom<=667 && result.wardrobeBottom<=667);
  assert.ok(result.faceFrame && result.wardrobeFrame);
  assert.ok(result.selected && !result.previous);
  assert.equal(result.saved, 4);
  assert.equal(result.tabDraws, 0);
  assert.equal(result.changedDraws, 1);
  assert.ok(result.reusedMesh);
  assert.equal(result.repeatDraws, 0);
  assert.equal(result.sync, 0);
  assert.equal(result.burst, 1);
  assert.ok(result.width<=390*1.5);

  const stage = result.layout[".stage"];
  const angle = await evaluate("orbitAngle");
  const y=(stage.top+stage.bottom)/2;
  await send("Input.dispatchTouchEvent", {type:"touchStart", touchPoints:[{x:80,y}]});
  await send("Input.dispatchTouchEvent", {type:"touchMove", touchPoints:[{x:200,y}]});
  await send("Input.dispatchTouchEvent", {type:"touchEnd", touchPoints:[]});
  assert.notEqual(await evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(orbitAngle))))"), angle);

  await send("Emulation.setDeviceMetricsOverride", {width:320,height:568,deviceScaleFactor:3,mobile:true});
  const compact = await evaluate("(" + async function () {
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return {
      statsTop:document.querySelector("#stats").getBoundingClientRect().top,
      passportRight:document.querySelector("[data-value=Passport]").getBoundingClientRect().right,
      swatchesBottom:document.querySelector(".palette:last-of-type .swatches").getBoundingClientRect().bottom
    };
  } + ")()");
  t.diagnostic(JSON.stringify(compact));
  assert.ok(compact.statsTop>=0 && compact.passportRight<=320 && compact.swatchesBottom<=568);

  const actions = await evaluate("(" + async function () {
    const button=(action,value)=>document.querySelector('[data-action="'+action+'"][data-value="'+value+'"]');
    const saved=()=>JSON.parse(localStorage.getItem("global-fashion-model-life-v1"));
    button("tab","Makeup").click();
    const custom=document.querySelector("[data-custom=customLip]");
    custom.value="#113355";
    custom.dispatchEvent(new Event("input",{bubbles:true}));
    const selected=document.querySelector('[data-value^="lip:"][aria-pressed=true]');
    selected.click();
    const clearedCustom=saved().avatar.customLip==="" && custom.value!=="#113355";
    button("nav","Camera").click();
    button("photo","").click();
    const photoSaved=saved().photos[0]?.url.startsWith("data:image/jpeg");
    window.scrollTo(0,document.body.scrollHeight);
    button("nav","Studio").click();
    return {clearedCustom,photoSaved,scrollY};
  } + ")()");
  assert.deepEqual(actions,{clearedCustom:true,photoSaved:true,scrollY:0});
});
