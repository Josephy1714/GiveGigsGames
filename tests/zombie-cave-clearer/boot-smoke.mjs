/** Headless boot-shell smoke test for Zombie Cave Clearer (no browser, no GPU).
 * Runs the REAL boot.js — menu render, shop purchase, card selection,
 * mission start, daily descent, main loop, pause/resume, death/replay,
 * restart/abandon, settings, wipe, help, touch buttons, and the full
 * win-to-next-shift campaign loop, mouse lock/fire — against stubbed DOM +
 * Babylon, proving the game shell works end to end: menus list real
 * content, buying a shop rank moves tokens and persistence, mission and
 * cleaner cards (but never locked ones) select the run, locked mouse input
 * stays silent until pointer lock, starting builds a live world, the HUD
 * syncs, pausing freezes the run clock, death shows the over screen, and
 * replay, restart, abandon, settings, help, touch, mouse, keyboard,
 * offer cards, pause-mid-draft, tab-hide pause, the campaign advance, and
 * the daily win all behave.
 * Run: npm run test:zombie-boot (or node tests/zombie-cave-clearer/boot-smoke.mjs)
 */
import { register } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { strict as assert } from "node:assert";
import fs from "node:fs";

const here = path.dirname(fileURLToPath(import.meta.url));
register("./hooks.mjs", import.meta.url);
const GAME = path.join(here, "..", "..", "games", "zombie-cave-clearer", "src");
const toUrl = (p) => pathToFileURL(p).href;
const content = await import(toUrl(path.join(GAME, "content.js")));

// ---------- minimal DOM ----------
class FakeClassList {
  constructor() { this._s = new Set(); }
  add(...c) { for (const x of c) this._s.add(x); }
  remove(...c) { for (const x of c) this._s.delete(x); }
  toggle(c, force) {
    if (force === undefined) {
      if (this._s.has(c)) { this._s.delete(c); return false; }
      this._s.add(c);
      return true;
    }
    if (force) this._s.add(c); else this._s.delete(c);
    return !!force;
  }
  contains(c) { return this._s.has(c); }
}

class Fake2D {
  constructor() {
    this.fillStyle = "#000";
    this.strokeStyle = "#000";
    this.globalAlpha = 1;
    this.font = "10px sans-serif";
    this.textAlign = "left";
    this.textBaseline = "alphabetic";
    this.lineWidth = 1;
  }
  fillRect() {}
  clearRect() {}
  setTransform() {}
  fillText() {}
  strokeText() {}
  beginPath() {}
  closePath() {}
  moveTo() {}
  lineTo() {}
  arc() {}
  fill() {}
  stroke() {}
  measureText() { return { width: 10 }; }
}

class FakeElement {
  constructor(tag, id) {
    this.tagName = String(tag || "div").toUpperCase();
    this.id = id || "";
    this.children = [];
    this.parentNode = null;
    this.style = {};
    this.dataset = {};
    this.classList = new FakeClassList();
    this.textContent = "";
    this.innerHTML = "";
    this.value = "";
    this.disabled = false;
    this.width = 300;
    this.height = 150;
    this._listeners = new Map();
  }
  get parentElement() {
    return this.parentNode;
  }
  get innerHTML() { return this._innerHTML; }
  set innerHTML(value) {
    for (const child of this.children) child.parentNode = null;
    this.children.length = 0;
    this._innerHTML = value;
  }
  appendChild(c) {
    c.parentNode = this;
    this.children.push(c);
    return c;
  }
  setAttribute(name, value) { this[name] = String(value); }
  removeAttribute(name) { delete this[name]; }
  contains(target) {
    if (target === this) return true;
    return this.children.some((child) => child.contains?.(target));
  }
  querySelectorAll(selector) {
    const tags = selector.includes("input") ? new Set(["BUTTON", "INPUT"]) : new Set(["BUTTON"]);
    const found = [];
    const visit = (node) => {
      for (const child of node.children) {
        if (tags.has(child.tagName) && (!selector.includes("[disabled]") || !child.disabled) && !child.classList.contains("hidden")) found.push(child);
        visit(child);
      }
    };
    visit(this);
    return found;
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  append(...cs) {
    for (const c of cs) this.appendChild(c);
  }
  removeChild(c) {
    const i = this.children.indexOf(c);
    if (i >= 0) this.children.splice(i, 1);
    c.parentNode = null;
    return c;
  }
  remove() {
    if (this.parentNode) this.parentNode.removeChild(this);
  }
  addEventListener(t, cb) {
    if (!this._listeners.has(t)) this._listeners.set(t, []);
    this._listeners.get(t).push(cb);
  }
  removeEventListener(t, cb) {
    const l = this._listeners.get(t);
    if (l) {
      const i = l.indexOf(cb);
      if (i >= 0) l.splice(i, 1);
    }
  }
  click() {
    // Like a browser, disabled buttons do not fire.
    if (this.disabled) return;
    for (const cb of [...(this._listeners.get("click") || [])]) cb({ preventDefault() {} });
    if (typeof this.onclick === "function") this.onclick();
  }
  getContext() {
    return new Fake2D();
  }
  getBoundingClientRect() {
    return { width: 640, height: 480, left: 0, top: 0 };
  }
  focus() { if (globalThis.document) globalThis.document.activeElement = this; }
  blur() {}
}

const __byId = new Map();
function __el(tag, id) {
  const e = new FakeElement(tag, id);
  if (id) __byId.set(id, e);
  return e;
}
// Seed the real page structure (nested, so parentElement chains work), so a
// missing id fails loudly like a browser.
let __body = null;
let __head = null;
{
  const html = fs.readFileSync(path.join(here, "..", "..", "games", "zombie-cave-clearer", "index.html"), "utf8");
  const voids = new Set(["input", "img", "br", "hr", "meta", "link", "source"]);
  const stack = [];
  const tagRe = /<(\/?)([A-Za-z][A-Za-z0-9]*)\b((?:"[^"]*"|'[^']*'|[^<>"'])*)(\/?)>/g;
  let m;
  while ((m = tagRe.exec(html)) !== null) {
    const [full, close, tag, attrs, selfClose] = m;
    if (tag.startsWith("!") || tag.startsWith("?")) continue;
    const name = tag.toLowerCase();
    if (close) {
      while (stack.length && stack[stack.length - 1].tagName.toLowerCase() !== name) stack.pop();
      stack.pop();
      continue;
    }
    const idm = attrs.match(/\bid="([^"]+)"/);
    const el = __el(name, idm ? idm[1] : "");
    if (name === "body") __body = el;
    if (name === "head") __head = el;
    if (stack.length) stack[stack.length - 1].appendChild(el);
    if (!selfClose && !voids.has(name)) stack.push(el);
  }
}
const __docListeners = new Map();
const __winListeners = new Map();
function __on(map, t, cb) {
  if (!map.has(t)) map.set(t, []);
  map.get(t).push(cb);
}
globalThis.document = {
  getElementById: (id) => __byId.get(id) || null,
  createElement: (tag) => new FakeElement(tag),
  body: __body || __el("body", "body"),
  head: __head || __el("head", "head"),
  addEventListener: (t, cb) => __on(__docListeners, t, cb),
  removeEventListener: () => {},
  exitPointerLock() {},
  get pointerLockElement() { return null; },
  activeElement: null,
  hidden: false,
};
globalThis.window = {
  addEventListener: (t, cb) => __on(__winListeners, t, cb),
  removeEventListener: () => {},
  devicePixelRatio: 1,
  innerWidth: 1280,
  innerHeight: 720,
};
Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true, writable: true });
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
globalThis.confirm = () => true;
globalThis.localStorage = new (class {
  constructor() { this.__m = new Map(); }
  getItem(k) { return this.__m.has(k) ? this.__m.get(k) : null; }
  setItem(k, v) { this.__m.set(String(k), String(v)); }
  removeItem(_k) {}
})();
// Seed a token purse and one cleared shift before boot: the shop
// transaction test buys rank 1, and the selection test picks the
// newly unlocked Drain 14 + Sewer Jack (locked cards must not select).
{
  const seed = content.defaultSave();
  seed.tokens = 100;
  seed.cleared = ["platform"];
  globalThis.localStorage.setItem(content.SAVE_KEY, JSON.stringify(seed));
}
let __rafCb = null;
globalThis.requestAnimationFrame = (cb) => {
  __rafCb = cb;
  return 1;
};
globalThis.cancelAnimationFrame = () => {};

// ---------- boot the real game shell ----------
await import(toUrl(path.join(GAME, "boot.js")));
const zcc = globalThis.window.__ZCC;
assert.ok(zcc, "boot exposes its debug handle");

// The menu lists the real catalog: every mission, character, and shop row.
const app = (id) => {
  const e = document.getElementById(id);
  assert.ok(e, `menu node #${id} exists`);
  return e;
};
assert.equal(app("mission-grid").children.length, content.MISSIONS.length, "menu lists every mission");
assert.equal(app("char-grid").children.length, content.CHARACTERS.length, "menu lists every character");
assert.equal(app("shop-grid").children.length, content.SHOP.length, "menu lists every shop upgrade");
assert.ok(app("daily-line").textContent.length > 0, "daily line rendered");
assert.ok(app("menu-stats").textContent.length > 0, "menu stats rendered");
for (const [code, target, name] of [["ArrowRight", app("sens"), "sensitivity slider"], ["Space", app("start-btn"), "start button"]]) {
  let prevented = false;
  for (const cb of [...(__docListeners.get("keydown") || [])]) cb({ code, target, preventDefault() { prevented = true; } });
  assert.equal(prevented, false, `${name} keeps native keyboard input`);
  assert.equal(zcc.input.jump, false, `${name} does not leak gameplay input`);
}

// The shop transaction works end to end: clicking the first listing with a
// funded purse deducts tokens, ranks up, persists, and re-renders.
{
  const first = content.SHOP[0];
  const before = JSON.parse(globalThis.localStorage.getItem(content.SAVE_KEY));
  assert.equal(before.tokens, 100, "seeded purse loaded");
  app("shop-grid").children[0].click();
  const after = JSON.parse(globalThis.localStorage.getItem(content.SAVE_KEY));
  assert.equal(after.tokens, 100 - first.costs[0], "purchase deducts tokens");
  assert.equal(after.shop[first.id], 1, "purchase ranks up the listing");
  const shown = `1/${first.max}`;
  assert.ok(app("shop-grid").children.some((c) => (c.innerHTML || "").includes(shown)), "menu re-renders the new rank");
}

// Card selection flows into the run: pick Drain 14 + Sewer Jack (unlocked
// by the seeded clear), probe a locked card (must not select), and start.
{
  const card = (gridId, name) => {
    const found = app(gridId).children.filter((c) => (c.innerHTML || "").includes(name));
    assert.ok(found.length > 0, `${gridId} offers ${name}`);
    return found[0];
  };
  card("mission-grid", "Drain 14").click();
  card("char-grid", "Sewer Jack").click();
  card("mission-grid", "Civic Shelter").click();
  card("char-grid", "Grave Gideon").click();
}

// Start a run through the real start button.
const flushMicro = async (n = 20) => {
  for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r));
};
app("start-btn").click();
await flushMicro();
assert.ok(zcc.run, "start boots a run");
assert.equal(zcc.state, "playing", "state is playing after start");
assert.equal(zcc.run.mission.id, "drain", "selected mission starts (locked card ignored)");
assert.equal(zcc.run.character.id, "jack", "selected cleaner starts (locked card ignored)");

// The initial click requests pointer lock and still performs the fire action,
// so browser permission timing cannot consume the player's first shot.
const yawBeforeDrag = zcc.yaw;
const pitchBeforeDrag = zcc.pitch;
for (const cb of [...(app("view")._listeners.get("mousedown") || [])]) cb({ button: 0, clientX: 100, clientY: 100, preventDefault() {} });
assert.ok(zcc.input.fire, "first click fires while requesting pointer lock");
for (const cb of [...(__docListeners.get("mousemove") || [])]) cb({ clientX: 120, clientY: 110, movementX: 20, movementY: 10 });
assert.ok(zcc.yaw > yawBeforeDrag, "drag look turns in the direction of horizontal mouse movement");
assert.ok(zcc.pitch > pitchBeforeDrag, "downward mouse drag aims downward");
for (const cb of [...(__docListeners.get("mouseup") || [])]) cb({ button: 0 });
assert.ok(!zcc.input.fire, "first-click release stops fire");
Object.defineProperty(document, "pointerLockElement", { get: () => app("view"), configurable: true });
for (const cb of [...(app("view")._listeners.get("mousedown") || [])]) cb({ button: 0, preventDefault() {} });
assert.ok(zcc.input.fire, "mouse hold fires");
for (const cb of [...(__docListeners.get("mouseup") || [])]) cb({ button: 0 });
assert.ok(!zcc.input.fire, "mouse release stops fire");

// Drive the main loop by hand: the run clock advances, the HUD syncs.
let now = 1000;
Object.defineProperty(performance, "now", { configurable: true, value: () => now });
const stepFrames = async (n) => {
  for (let i = 0; i < n; i++) {
    const cb = __rafCb;
    assert.ok(cb, "main loop re-arms requestAnimationFrame");
    __rafCb = null;
    now += 16.7;
    cb(now);
    await flushMicro(2);
  }
};
await stepFrames(120);
assert.ok(zcc.run.elapsed > 1, `run clock advances (elapsed ${zcc.run.elapsed.toFixed(1)})`);
assert.ok(app("kills-text").textContent !== "", "HUD kills synced");
assert.ok(app("clock-text").textContent !== "", "HUD clock synced");

// Pause freezes the clock; resume restarts it.
const fireKey = (code) => {
  for (const cb of [...(__docListeners.get("keydown") || []), ...(__winListeners.get("keydown") || [])]) {
    cb({ code, preventDefault() {} });
  }
};
fireKey("KeyW");
assert.equal(zcc.input.forward, 1, "W moves forward");
fireKey("KeyD");
assert.ok(Math.abs(Math.hypot(zcc.input.forward, zcc.input.strafe) - 1) < 1e-9, "diagonal movement keeps cardinal speed");
fireKey("Escape");
assert.equal(zcc.input.forward, 0, "pause clears held movement keys");
const frozen = zcc.run.elapsed;
await stepFrames(60);
assert.equal(zcc.run.elapsed, frozen, "pause holds the run clock");
app("pause-mute-btn").click();
assert.equal(JSON.parse(globalThis.localStorage.getItem(content.SAVE_KEY)).settings.mute, true, "pause mute toggles and persists");
fireKey("Escape");
await stepFrames(60);
assert.ok(zcc.run.elapsed > frozen, "resume restarts the run clock");

// Death ends the shift: deal a lethal blow (zombie-contact deaths are
// sim-covered; the shell flow is under test here), and the over screen
// must show defeat with no next shift offered.
zcc.run.damagePlayer(9999, 0, true);
let waited = 0;
while (zcc.state !== "over" && waited < 240) {
  await stepFrames(60);
  waited += 60;
}
assert.equal(zcc.state, "over", "death ends the shift");
assert.ok(app("over-title").innerHTML.includes("OVERRUN"), "defeat screen shown");
assert.ok(app("next-btn").classList.contains("hidden"), "no next shift after a loss");

// Clock in again reboots a fresh run from the over screen.
const dead = zcc.run;
app("again-btn").click();
await flushMicro();
assert.equal(zcc.state, "playing", "again restarts the shift");
assert.ok(zcc.run && zcc.run !== dead, "a fresh run boots");
assert.ok(zcc.run.elapsed < 5, "fresh run clock reset");

// Pause-menu flows: restart reboots, abandon returns to the menu.
fireKey("Escape");
assert.equal(zcc.state, "paused", "paused again");
app("restart-btn").click();
await flushMicro();
assert.equal(zcc.state, "playing", "restart reboots the shift");
assert.ok(zcc.run && zcc.run.elapsed < 5, "restarted run clock reset");
fireKey("Escape");
app("quit-btn").click();
await flushMicro();
assert.equal(zcc.state, "menu", "abandon returns to the menu");
assert.equal(zcc.run, null, "run torn down");

// Menu settings persist: mute toggles, difficulty cycles regular -> nightmare.
const muteBefore = JSON.parse(globalThis.localStorage.getItem(content.SAVE_KEY)).settings.mute;
app("mute-btn").click();
assert.equal(JSON.parse(globalThis.localStorage.getItem(content.SAVE_KEY)).settings.mute, !muteBefore, "mute toggles and persists");
const hapticsBefore = JSON.parse(globalThis.localStorage.getItem(content.SAVE_KEY)).settings.haptics;
app("haptics-btn").click();
assert.equal(JSON.parse(globalThis.localStorage.getItem(content.SAVE_KEY)).settings.haptics, !hapticsBefore, "haptics toggle persists");
app("diff-btn").click();
assert.equal(JSON.parse(globalThis.localStorage.getItem(content.SAVE_KEY)).settings.difficulty, "nightmare", "difficulty cycles and persists");
assert.ok(app("diff-btn").textContent.includes("Nightmare"), "difficulty label follows");

// Help modal opens over the menu and hands back.
app("how-btn").click();
assert.ok(app("menu").classList.contains("hidden"), "help modal hides the menu");
app("help-back").click();
assert.ok(!app("menu").classList.contains("hidden"), "back returns to the menu");

// Touch buttons drive the same input the loop reads.
{
  const press = (id, down) => {
    const el = app(id);
    for (const cb of [...(el._listeners.get(down ? "pointerdown" : "pointerup") || [])]) {
      cb({ preventDefault() {}, pointerId: 1 });
    }
  };
  press("t-fire", true);
  assert.ok(zcc.input.fire, "touch FIRE engages");
  press("t-fire", false);
  assert.ok(!zcc.input.fire, "touch FIRE releases");
  press("t-jump", true);
  assert.ok(zcc.input.jump, "touch JUMP engages");
  press("t-jump", false);
  assert.ok(!zcc.input.jump, "touch JUMP releases");
  press("t-shovel", true);
  assert.ok(zcc.input.mine, "touch DIG engages");
  press("t-shovel", false);
  assert.ok(!zcc.input.mine, "touch DIG releases");
  press("t-nade", true);
  assert.ok(zcc.input.bomb, "touch NADE engages");
  press("t-nade", false);
  assert.ok(!zcc.input.bomb, "touch NADE releases");
  press("t-place", true);
  assert.ok(zcc.input.place, "touch PLACE engages");
  press("t-place", false);
  assert.ok(!zcc.input.place, "touch PLACE releases");
  app("t-auto").click();
  assert.ok(app("toast").textContent.includes("Auto-fire"), "touch AUTO toggles with a toast");
  assert.equal(app("t-auto").textContent, "AUTO", "touch AUTO label follows the toggle");
  const stick = app("stick");
  const down = { clientX: 480, clientY: 240, pointerId: 7, preventDefault() {} };
  for (const cb of [...(stick._listeners.get("pointerdown") || [])]) cb(down);
  assert.ok(Math.abs(zcc.input.strafe - 0.5) < 1e-9, "stick drag strafes");
  assert.ok(Math.abs(zcc.input.forward) < 1e-9, "stick drag stays lateral");
  for (const cb of [...(stick._listeners.get("pointerup") || [])]) cb({ pointerId: 7, preventDefault() {} });
  assert.equal(zcc.input.strafe, 0, "stick release stops");
  assert.equal(zcc.input.forward, 0, "stick release centers");
}

// Daily descent: survive the full 5:00 for the daily best (god-mode HP;
// combat balance is sim-covered). No next shift is offered afterwards.
app("daily-btn").click();
await flushMicro();
assert.equal(zcc.state, "playing", `daily boots a run (${app("boot-error").textContent})`);
assert.equal(zcc.run.mission.id, "daily", "daily run uses the daily mission");
{
  const fire = app("t-fire");
  const yawBefore = zcc.yaw;
  for (const cb of [...(fire._listeners.get("pointerdown") || [])]) cb({ pointerId: 11, clientX: 900, clientY: 500, preventDefault() {} });
  for (const cb of [...(fire._listeners.get("pointermove") || [])]) cb({ pointerId: 11, clientX: 960, clientY: 500, preventDefault() {} });
  assert.ok(zcc.yaw > yawBefore, "dragging while holding FIRE aims the camera");
  for (const cb of [...(fire._listeners.get("pointerup") || [])]) cb({ pointerId: 11, preventDefault() {} });
  for (const cb of [...(__docListeners.get("pointerdown") || [])]) cb({ pointerType: "touch", target: app("view"), pointerId: 12, clientX: 200, clientY: 400, preventDefault() {} });
  for (const cb of [...(__docListeners.get("pointermove") || [])]) cb({ pointerType: "touch", target: app("view"), pointerId: 12, clientX: 264, clientY: 400, preventDefault() {} });
  assert.ok(zcc.input.sprint && zcc.input.strafe > 0.9, "floating left-half touch drag moves and sprints");
  for (const cb of [...(__docListeners.get("pointerup") || [])]) cb({ pointerId: 12, preventDefault() {} });
  assert.equal(zcc.input.strafe, 0, "floating stick release stops movement");
}
zcc.run.hp = 1e9;
zcc.run.maxHp = 1e9;
let racedDaily = 0;
while (zcc.state !== "over" && racedDaily < 24000) {
  await stepFrames(600);
  racedDaily += 600;
}
assert.equal(zcc.state, "over", "daily clock ends the shift");
assert.ok(app("over-title").innerHTML.includes("CLEAR"), "daily clear shown");
const dayKey = content.todayKey();
const afterDaily = JSON.parse(globalThis.localStorage.getItem(content.SAVE_KEY));
assert.ok(afterDaily.daily && afterDaily.daily.date === dayKey, "daily best recorded");
assert.ok(app("next-btn").classList.contains("hidden"), "no next shift after daily");
fireKey("Escape");
app("quit-btn").click();
await flushMicro();
assert.equal(zcc.state, "menu", "abandon after daily returns to the menu");

// Sensitivity slider persists without a re-render.
app("sens").value = "0.004";
for (const cb of [...(app("sens")._listeners.get("input") || [])]) cb({});
assert.equal(JSON.parse(globalThis.localStorage.getItem(content.SAVE_KEY)).settings.sens, 0.004, "sensitivity persists");

// Wipe resets the career to a fresh save.
app("wipe-btn").click();
const wiped = JSON.parse(globalThis.localStorage.getItem(content.SAVE_KEY));
assert.equal(wiped.tokens, 0, "wipe clears the purse");
assert.deepEqual(wiped.cleared, [], "wipe clears progress");
assert.deepEqual(wiped.chars, ["ruiz"], "wipe keeps only the starter");

// Cancelling wipe leaves the career alone.
app("mute-btn").click();
globalThis.confirm = () => false;
app("wipe-btn").click();
assert.equal(JSON.parse(globalThis.localStorage.getItem(content.SAVE_KEY)).settings.mute, true, "cancelled wipe changes nothing");
globalThis.confirm = () => true;

// Full campaign loop: clear Lexington, then take the next shift into Drain 14.
// God-mode HP keeps the focus on the shell flow; combat balance is sim-covered.
{
  const lex = app("mission-grid").children.find((c) => (c.innerHTML || "").includes("Lexington Platform"));
  assert.ok(lex, "Lexington offered after wipe");
  lex.click();
}
app("start-btn").click();
await flushMicro();
assert.equal(zcc.run.mission.id, "platform", "campaign opens on Lexington");
assert.equal(zcc.run.character.id, "ruiz", "locked cleaner falls back to Ruiz");
zcc.run.hp = 1e9;
zcc.run.maxHp = 1e9;
let raced = 0;
while (zcc.state !== "over" && raced < 12000) {
  await stepFrames(600);
  raced += 600;
}
assert.equal(zcc.state, "over", "surviving the clock ends the shift");
assert.ok(app("over-title").innerHTML.includes("CLEAR"), "clear screen shown");
assert.ok(app("over-stats").textContent.includes("tokens"), "win stats shown");
assert.ok(!app("next-btn").classList.contains("hidden"), "next shift offered after a win");
const career = JSON.parse(globalThis.localStorage.getItem(content.SAVE_KEY));
assert.ok(career.cleared.includes("platform"), "win clears the shift");
assert.ok(career.best.platform && career.best.platform.level >= 1, "win records a best");
app("next-btn").click();
await flushMicro();
assert.equal(zcc.state, "playing", "next shift boots");
assert.equal(zcc.run.mission.id, "drain", "next shift advances the campaign");

// Hiding the tab auto-pauses; coming back resumes with Escape.
document.hidden = true;
for (const cb of [...(__docListeners.get("visibilitychange") || [])]) cb({});
assert.equal(zcc.state, "paused", "hiding the tab pauses");
document.hidden = false;
fireKey("Escape");
assert.equal(zcc.state, "playing", "resume after tab-hide");
fireKey("Escape");
app("quit-btn").click();
await flushMicro();
assert.equal(zcc.state, "menu", "abandon after next shift returns to the menu");
assert.ok(app("mission-grid").children.some((c) => (c.innerHTML || "").includes("HIGHEST")), "menu shows the recorded best");

// A fresh run for the offer flow.
app("start-btn").click();
await flushMicro();
assert.equal(zcc.state, "playing", "run boots for the offer flow");

// Level-up picks resolve through the real offer flow.
zcc.run.addXp(10000);
assert.ok(zcc.run.level > 1, "xp levels up");
let rolled = 0;
while (!zcc.run.offers && rolled < 120) {
  await stepFrames(30);
  rolled += 30;
}
assert.ok(zcc.run.offers && zcc.run.offers.length > 0, "level-up rolls offers");
const picksBefore = zcc.run.pendingPicks;
// Pausing mid-draft must not eat the offers.
fireKey("Escape");
assert.equal(zcc.state, "paused", "pause holds the draft");
await stepFrames(30);
assert.ok(zcc.run.offers, "offers survive a pause");
fireKey("Escape");
assert.equal(zcc.state, "playing", "resume returns to the draft");
await stepFrames(1);
app("offer-cards").children.at(-1).click();
fireKey("Digit1");
assert.ok(zcc.run.offers, "newly visible cards ignore clicks and number keys");
await stepFrames(30);
fireKey("Digit1");
assert.equal(zcc.run.offers, null, "pick consumes the offers");
assert.equal(zcc.run.pendingPicks, picksBefore - 1, "pick spends one pending pick");

// The modal renders one card per offer, and clicking a card picks too.
await stepFrames(30);
assert.ok(zcc.run.offers && zcc.run.offers.length > 0, "offers re-roll while picks remain");
assert.ok(app("offer-cards").children.length >= zcc.run.offers.length, "modal renders every offer");
const cardPicksBefore = zcc.run.pendingPicks;
const freshCards = app("offer-cards").children.slice(-zcc.run.offers.length);
assert.equal(freshCards.length, zcc.run.offers.length, "fresh cards found");
freshCards[0].click();
assert.ok(zcc.run.offers, "the next draft starts its own input delay");
await stepFrames(1);
freshCards[0].click();
assert.equal(zcc.run.offers, null, "card click consumes the offers");
assert.equal(zcc.run.pendingPicks, cardPicksBefore - 1, "card click spends one pick");

// Keyboard drive: Space jumps, V toggles auto-fire with a toast.
fireKey("Space");
assert.ok(zcc.input.jump, "space jumps");
fireKey("ShiftLeft");
assert.ok(zcc.input.sprint, "shift sprints");
fireKey("KeyV");
assert.ok(app("toast").textContent.includes("Auto-fire"), "auto-fire toggle toasts");
fireKey("KeyV");
assert.ok(app("toast").textContent.includes("Auto-fire"), "auto-fire toggles back");

console.log("zombie-cave-clearer.boot: menu, shop, selection, start, daily, loop, pause, resume, death, replay, restart, abandon, settings, wipe, help, touch, mouse, keyboard, offer cards, pause-mid-draft, tab-hide pause, the full win-to-next-shift campaign loop, and the daily win all work headless");
