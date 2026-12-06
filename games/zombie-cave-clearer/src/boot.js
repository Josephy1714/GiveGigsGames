/** Zombie Cave Clearer — boot shell: engine, input, HUD, menus, main loop. */
import {
  Engine,
  Scene,
  UniversalCamera,
  Vector3,
  Color3,
  Color4,
  HemisphericLight,
  SpotLight,
} from "../../last-days-apocalypse/vendor/babylon-lda.js";
import { createRun } from "./run.js";
import { createView } from "./view.js";
import { generateWorld, raycast } from "./voxels.js";
import { enableHavok } from "./physics.js";
import { createAudio } from "./audio.js";
import {
  MISSIONS,
  CHARACTERS,
  SHOP,
  SAVE_KEY,
  defaultSave,
  loadSave,
  writeSave,
  missionOpen,
  characterOpen,
  dailyMission,
  todayKey,
  DIFFICULTY,
  WEAPONS,
  SYNERGIES,
} from "./content.js";

const canvas = document.getElementById("view");
const $ = (id) => document.getElementById(id);
const hud = $("hud");
const ui = {
  hpBar: $("hp-bar"), hpText: $("hp-text"), xpBar: $("xp-bar"),
  level: $("level-text"), kills: $("kills-text"), clock: $("clock-text"),
  weapon: $("weapon-text"), nade: $("nade-text"), scrap: $("scrap-text"), stamina: $("stamina-text"),
  bossWrap: $("boss-wrap"), bossBar: $("boss-bar"), bossName: $("boss-name"),
  toast: $("toast"), lookHint: $("look-hint"), hitmark: $("hitmark"), hurt: $("hurt"),
  crosshair: $("crosshair"),
  aim: $("aim-name"),
  threat: $("threat"),
  streakPill: $("streak-pill"), streakText: $("streak-text"),
  overdrivePill: $("overdrive-pill"), overdriveText: $("overdrive-text"),
  minimap: $("minimap"),
  menu: $("menu"), help: $("help"), offers: $("offers"), offersTitle: $("offers-title"), offerCards: $("offer-cards"),
  paused: $("paused"), over: $("over"),
  missionGrid: $("mission-grid"), charGrid: $("char-grid"), shopGrid: $("shop-grid"),
  startBtn: $("start-btn"), howBtn: $("how-btn"), helpBack: $("help-back"),
  dailyBtn: $("daily-btn"), dailyLine: $("daily-line"),
  resumeBtn: $("resume-btn"), quitBtn: $("quit-btn"),
  restartBtn: $("restart-btn"), pauseMuteBtn: $("pause-mute-btn"),
  againBtn: $("again-btn"), menuBtn: $("menu-btn"), nextBtn: $("next-btn"),
  sens: $("sens"), muteBtn: $("mute-btn"), wipeBtn: $("wipe-btn"), diffBtn: $("diff-btn"),
  hapticsBtn: $("haptics-btn"),
  touchPauseBtn: $("t-pause"),
  menuStats: $("menu-stats"),
  bootError: $("boot-error"),
  overKicker: $("over-kicker"), overTitle: $("over-title"), overStats: $("over-stats"),
  touch: $("touch"), stick: $("stick"), knob: $("knob"),
};
const mctx = ui.minimap.getContext("2d");
const minimapDpr = Math.min(2, window.devicePixelRatio || 1);
ui.minimap.width = Math.round(132 * minimapDpr);
ui.minimap.height = Math.round(132 * minimapDpr);
mctx.setTransform(minimapDpr, 0, 0, minimapDpr, 0, 0);

let save = loadSave();
let engine = null;
let scene = null;
let camera = null;
let view = null;
let run = null;
let audio = createAudio();
let state = "menu";
let booting = false;
let yaw = 0;
let pitch = 0;
let mission = MISSIONS[0];
let playing = null;
let playingSeed = null;
let character = CHARACTERS[0];
let toastTimer = 0;
let hurtTimer = 0;
let threatT = 0;
let threatAng = 0;
let heartT = 0;
let hitTimer = 0;
let hitCrit = false;
let hitBuzz = 0;
let mapTimer = 0;
let flash = null;
let wash = null;
let hemi = null;
let physApi = null;
let lampLights = [];
let lampTimer = 0;
let resizeBound = false;
let bobPhase = 0;
let bobAmp = 0;
let shownOffers = null;
let offersReadyAt = 0;
const OFFER_INPUT_DELAY_MS = 500;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarsePointer = matchMedia("(pointer: coarse)").matches;
const finePointer = matchMedia("(pointer: fine)").matches;
const hasTouchInput = (navigator.maxTouchPoints || 0) > 0 || "ontouchstart" in window;
const touchAvailable = hasTouchInput || matchMedia("(any-pointer: coarse)").matches;
const isTouch = coarsePointer || (!finePointer && hasTouchInput);

const input = {
  forward: 0, strafe: 0, sprint: false, jump: false,
  fire: false, firePressed: false, mine: false, place: false, bomb: false,
  auto: isTouch,
};
const keys = {};
let mouseLookActive = false;
let mouseLookX = 0;
let mouseLookY = 0;

function fmtClock(s) {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function toast(text, ms = 3200) {
  ui.toast.textContent = text;
  ui.toast.classList.remove("hidden");
  toastTimer = ms / 1000;
}
function vibrate(ms) {
  if (!save.settings.haptics || typeof navigator.vibrate !== "function") return;
  try { navigator.vibrate(ms); } catch { /* haptics are optional */ }
}

function tookOffer(offer) {
  if (!offer) return;
  toast(offer.kind === "weapon" ? `${offer.title} equipped.` : `${offer.title}.`);
}

function showOnly(name) {
  for (const el of [ui.menu, ui.help, ui.offers, ui.paused, ui.over]) el.classList.add("hidden");
  if (name) {
    const target = $(name);
    target?.classList.remove("hidden");
    target?.querySelector("button:not([disabled]):not(.hidden), input:not([disabled]):not(.hidden)")?.focus();
  } else if (state === "playing") canvas.focus();
}
function setHudVisible(v) {
  hud.classList.toggle("hidden", !v);
  ui.touch.classList.toggle("hidden", !(v && touchAvailable));
}
function requestLookControl() {
  if (isTouch || document.pointerLockElement === canvas) return;
  try {
    const request = canvas.requestPointerLock?.();
    request?.catch?.(() => { /* browser denied pointer lock */ });
  } catch { /* unsupported or denied */ }
}

/* ---------- menu ---------- */
function refreshMenu() {
  const focusKey = document.activeElement?.dataset?.focusKey;
  ui.missionGrid.innerHTML = "";
  for (const m of MISSIONS) {
    const open = missionOpen(save, m);
    const b = document.createElement("button");
    b.className = "card" + (mission.id === m.id ? " on" : "");
    b.dataset.focusKey = `mission-${m.id}`;
    b.setAttribute("aria-pressed", String(mission.id === m.id));
    b.disabled = !open;
    const cleared = save.cleared.includes(m.id);
    const best = save.best[m.id];
    const bestLine = best ? ` · HIGHEST ${best.kills} kills · TOP Lv ${best.level}` : "";
    const clearTag = cleared ? `<span class="badge-clear">✓ CLEAR</span>` : "";
    b.innerHTML = `<strong>${m.name}${clearTag}</strong><em>${m.biome.toUpperCase()} · ${m.boss ? "Boss · endless until it dies" : `Survive ${fmtClock(m.time)}`} · +${m.reward} tokens${bestLine}</em><small>${m.blurb}</small>${open ? "" : "<small>🔒 Clear the previous shift first.</small>"}`;
    b.addEventListener("click", () => { if (booting) return; mission = m; if (!characterOpen(save, character)) character = CHARACTERS.find((c) => characterOpen(save, c)) || CHARACTERS[0]; refreshMenu(); });
    ui.missionGrid.appendChild(b);
  }
  ui.charGrid.innerHTML = "";
  for (const c of CHARACTERS) {
    const open = characterOpen(save, c);
    const b = document.createElement("button");
    b.className = "card" + (character.id === c.id ? " on" : "");
    b.dataset.focusKey = `character-${c.id}`;
    b.setAttribute("aria-pressed", String(character.id === c.id));
    b.disabled = !open;
    const wName = WEAPONS[c.weapon]?.name || c.weapon;
    b.innerHTML = `<strong>${c.name}</strong><em>${wName}</em><span class="stat-row">${c.hp} HP · SPD ${c.speed.toFixed(1)} · DIG ${c.mine}×</span><small>${c.text}</small>${open ? "" : "<small>🔒 " + (c.need === "tokens" ? "Survive 60 seconds total across shifts." : "Clear the required shift first.") + "</small>"}`;
    b.addEventListener("click", () => { if (booting) return; character = c; refreshMenu(); });
    ui.charGrid.appendChild(b);
  }
  ui.shopGrid.innerHTML = "";
  for (const item of SHOP) {
    const rank = save.shop[item.id] || 0;
    const maxed = rank >= item.max;
    const cost = maxed ? null : item.costs[rank];
    const b = document.createElement("button");
    b.className = "card";
    b.dataset.focusKey = `shop-${item.id}`;
    b.disabled = maxed || save.tokens < cost;
    b.innerHTML = `<strong>${item.name} <em>${rank}/${item.max}</em></strong><small>${item.text}</small><small>${maxed ? "MAXED" : `Cost: ${cost} tokens (you have ${save.tokens})`}</small>`;
    b.addEventListener("click", () => {
      if (booting) return;
      if (maxed || save.tokens < cost) return;
      save.tokens -= cost;
      save.shop[item.id] = rank + 1;
      writeSave(save);
      audio.pickup();
      refreshMenu();
    });
    ui.shopGrid.appendChild(b);
  }
  ui.sens.value = save.settings.sens;
  ui.muteBtn.textContent = save.settings.mute ? "🔇 Muted" : "🔊 Sound on";
  ui.hapticsBtn.textContent = save.settings.haptics ? "📳 Haptics on" : "📳 Haptics off";
  ui.howBtn.textContent = save.seenHelp ? "Cleaner handbook" : "How to play";
  const diffNames = { recruit: "Recruit", regular: "Regular", nightmare: "Nightmare" };
  ui.diffBtn.textContent = `Difficulty: ${diffNames[save.settings.difficulty] || "Regular"}`;
  ui.menuStats.textContent = `${Math.floor(save.lifetime / 60)}m ${Math.floor(save.lifetime % 60)}s survived · ${save.kills} kills · ${save.tokens} tokens to spend · shifts cleared: ${save.cleared.length}/${MISSIONS.length}`;
  const today = dailyMission(todayKey());
  const best = save.daily && save.daily.date === todayKey() ? ` · today's highs: ${save.daily.kills} kills · Lv ${save.daily.level}` : "";
  ui.dailyLine.textContent = `Today: ${today.name} in the ${today.biome} — survive 5:00${best}. Same hole for everyone.`;
  if (focusKey) {
    const cards = [...ui.missionGrid.children, ...ui.charGrid.children, ...ui.shopGrid.children];
    const target = cards.find((el) => el.dataset.focusKey === focusKey);
    target?.focus({ preventScroll: true });
  }
}

function chooseOffer(index) {
  if (state !== "playing" || !shownOffers || run?.offers !== shownOffers || performance.now() < offersReadyAt) return false;
  if (!run.choose(index)) return false;
  tookOffer(shownOffers[index]);
  syncOfferUI();
  if (!isTouch) requestLookControl();
  return true;
}

function renderOffers(run) {
  ui.offersTitle.textContent = run.pendingPicks > 1 ? `LEVEL UP — pick one (${run.pendingPicks} left)` : "LEVEL UP — pick one";
  ui.offerCards.innerHTML = "";
  run.offers.forEach((offer, i) => {
    const b = document.createElement("button");
    const kindClass = offer.kind === "heal" || offer.kind === "scrap" || offer.kind === "cash" ? "cache" : offer.kind;
    b.className = `card offer offer-${kindClass}${offer.synergy ? " offer-synergy" : ""}`;
    b.disabled = true;
    const kind = offer.kind === "weapon" ? "🔫 NEW GUN" : offer.kind === "spell" ? "✨ RITE" : offer.kind === "passive" ? "🎖️ BOON" : "📦 CACHE";
    const how = isTouch ? "Tap to take" : `Press ${i + 1}`;
    const synLine = offer.synergy ? `<span class="syn-badge">⚡ SYNERGY: ${offer.synergy.name}</span>` : "";
    b.innerHTML = `<b>${kind}</b><strong>${offer.title}</strong><small>${offer.text}</small>${synLine}<small>${how}</small>`;
    b.addEventListener("click", () => chooseOffer(i));
    ui.offerCards.appendChild(b);
  });
}

function syncOfferUI() {
  const showing = !!(run && run.offers && !run.over && state === "playing");
  if (showing) {
    const wasHidden = ui.offers.classList.contains("hidden");
    if (wasHidden || run.offers !== shownOffers) {
      shownOffers = run.offers;
      offersReadyAt = performance.now() + OFFER_INPUT_DELAY_MS;
      renderOffers(run);
    }
    ui.offers.classList.remove("hidden");
    if (isTouch) ui.touch.classList.add("hidden");
    if (wasHidden) {
      clearHeldInput();
      document.exitPointerLock?.();
      ui.offers.focus();
    }
    const first = ui.offerCards.querySelector("button");
    if (first?.disabled && performance.now() >= offersReadyAt) {
      for (const card of ui.offerCards.querySelectorAll("button")) card.disabled = false;
      if (document.activeElement === ui.offers) first.focus();
    }
  } else {
    shownOffers = null;
    ui.offers.classList.add("hidden");
    if (ui.offers.contains(document.activeElement) && state === "playing") canvas.focus();
    if (isTouch && state === "playing" && run && !run.over) ui.touch.classList.remove("hidden");
  }
}

/* ---------- engine boot ---------- */
async function initEngine() {
  if (engine) return;
  try {
  const coarse = isTouch;
  engine = new Engine(canvas, !coarse, {
    stencil: false,
    antialias: !coarse,
    alpha: false,
    powerPreference: "high-performance",
  }, false);
  const dpr = window.devicePixelRatio || 1;
  engine.setHardwareScalingLevel(Math.max(1, dpr / (coarse ? 1.2 : 1.7)));
  if (!resizeBound) {
    window.addEventListener("resize", () => engine?.resize());
    resizeBound = true;
  }
  scene = new Scene(engine);
  scene.clearColor = new Color4(0.04, 0.035, 0.03, 1);
  scene.fogMode = 2;
  scene.fogDensity = 0.016;
  scene.fogColor = new Color3(0.05, 0.045, 0.04);
  camera = new UniversalCamera("fps", new Vector3(8.5, 9, 8.5), scene);
  camera.minZ = 0.06;
  camera.maxZ = 80;
  camera.fov = 0.98;
  camera.inertia = 0;
  camera.inputs.clear();
  hemi = new HemisphericLight("hemi", new Vector3(0, 1, 0), scene);
  hemi.diffuse = new Color3(0.82, 0.76, 0.66);
  hemi.groundColor = new Color3(0.08, 0.07, 0.06);
  hemi.intensity = 0.72;
  flash = new SpotLight("flash", new Vector3(0, 0, 0), new Vector3(0, 0, 1), 1.15, 4, scene);
  flash.parent = camera;
  flash.position.set(0, 0, 0);
  flash.direction.set(0, -0.55, 1);
  flash.diffuse = new Color3(1, 0.93, 0.78);
  flash.intensity = 26;
  flash.range = 28;
  wash = new SpotLight("wash", new Vector3(0, -0.2, 0.2), new Vector3(0, -1, 0.35), 1.35, 2, scene);
  wash.parent = camera;
  wash.diffuse = new Color3(1, 0.88, 0.7);
  wash.intensity = 14;
  wash.range = 12;
  physApi = await enableHavok(scene);
  scene.physicsEnabled = false;
  } catch (error) {
    try { scene?.dispose(); } catch { /* partial boot */ }
    try { engine?.dispose(); } catch { /* partial boot */ }
    engine = scene = camera = flash = wash = hemi = physApi = null;
    throw error;
  }
}

async function bootRun(override, seed) {
  if (booting) return;
  booting = true;
  ui.menu.setAttribute("aria-busy", "true");
  ui.menu.classList.add("loading");
  ui.startBtn.disabled = true;
  ui.dailyBtn.disabled = true;
  ui.startBtn.textContent = "Cutting the tunnel…";
  try {
    playing = override || mission;
    if (!missionOpen(save, playing) || !characterOpen(save, character)) {
      throw new Error("That shift or cleaner is locked. Choose an available card in the locker room.");
    }
    await initEngine();
    teardownRun();
    const m = playing;
    scene.fogDensity = m.density || 0.016;
    if (hemi) hemi.intensity = m.biome === "cave" ? 0.95 : 0.72;
    scene.fogColor = new Color3(...m.fog);
    scene.clearColor = new Color4(m.fog[0], m.fog[1], m.fog[2], 1);
    playingSeed = seed ?? ((Date.now() ^ (Math.random() * 1e9)) >>> 0);
    audio.setBiome?.(m.biome);
    const world = generateWorld(m.biome, playingSeed);
    view = createView(scene);
    view.rebuildAll(world, physApi);
    try { view.attachShadows?.(flash); } catch { /* shadows optional */ }
    run = createRun({
      scene, camera, view, world, phys: physApi,
      mission: m, character, save, audio,
      mobile: isTouch, reduce: reduceMotion,
      onHurt: (bite) => {
        hurtTimer = bite ? 0.55 : 0.28;
        if (bite) vibrate(42);
      },
      onThreat: (from) => {
        const p = run.player.mesh.position;
        threatAng = Math.atan2(from.x - p.x, from.z - p.z) - yaw;
        threatT = 0.5;
      },
      onHit: (crit) => {
        hitCrit = !!crit;
        hitTimer = crit ? 0.15 : 0.09;
        const now = performance.now();
        if (now - hitBuzz > 90) {
          hitBuzz = now;
          vibrate(crit ? 22 : 12);
        }
      },
      onToast: (t) => toast(t),
    });
    yaw = world.lookYaw != null ? world.lookYaw : (m.biome === "subway" ? 1.45 : 0.4);
    pitch = m.biome === "sewer" ? 0.05 : m.biome === "cave" ? 0.08 : 0.12;
    lampLights = [];
    for (let i = 0; i < 6; i++) {
      const lamp = new SpotLight(`lamp-${i}`, new Vector3(8.5, 10, 8.5), new Vector3(0, -1, 0), 1.05, 2, scene);
      lamp.diffuse = new Color3(1, 0.72, 0.35);
      lamp.range = 16;
      lamp.intensity = 0;
      lampLights.push({ light: lamp, tx: 8.5, ty: 10, tz: 8.5, seed: Math.random() * 10 });
    }
    lampTimer = 0;
    perfEMA = 16.7;
    perfTier = 0;
    perfCooldown = 8;
    shownOffers = null;
    ui.overShown = false;
    // A fresh shift starts with a clean HUD: no leftover hurt flash,
    // hitmarker, threat arrow, or toast text from the last run.
    toastTimer = 0;
    hurtTimer = 0;
    hitTimer = 0;
    hitCrit = false;
    threatT = 0;
    ui.toast.classList.add("hidden");
    ui.hurt.classList.remove("on");
    ui.hitmark.classList.remove("on");
    ui.hitmark.classList.remove("crit");
    ui.overdrivePill.classList.add("hidden");
    ui.threat.classList.remove("on");
    syncHud._kills = undefined;
    syncHud._streak = 0;
    syncHud._streakT = 0;
    syncHud._hp = undefined;
    syncHud._hpT = 0;
    syncHud._xp = undefined;
    syncHud._xpT = 0;
    syncHud._scrap = undefined;
    syncHud._scrapT = 0;
    heartT = 0;
    ui.hpBar.classList.remove("ping");
    ui.xpBar.classList.remove("ping");
    ui.scrap.parentElement.classList.remove("ping");
    showOnly(null);
    setHudVisible(true);
    const diff = DIFFICULTY[save.settings.difficulty] || DIFFICULTY.regular;
    if (save.settings.difficulty && save.settings.difficulty !== "regular") toast(`${diff.name}. ${diff.desc}`);
    ui.lookHint.classList.toggle("hidden", isTouch || document.pointerLockElement === canvas);
    state = "playing";
    scene.physicsEnabled = true;
    canvas.focus();
    engine.resize();
  } catch (error) {
    teardownRun();
    state = "menu";
    document.exitPointerLock?.();
    showOnly("menu");
    throw error;
  } finally {
    booting = false;
    ui.menu.removeAttribute("aria-busy");
    ui.menu.classList.remove("loading");
    ui.startBtn.disabled = false;
    ui.dailyBtn.disabled = false;
    ui.startBtn.textContent = "Clock in";
  }
}

function reportBootError(error) {
  const message = error instanceof Error ? error.message : String(error || "Unknown startup error");
  ui.bootError.textContent = `Couldn't start the shift: ${message}`;
  ui.bootError.classList.remove("hidden");
}

function teardownRun() {
  clearHeldInput();
  try { run?.dispose(); } catch { /* gone */ }
  run = null;
  try { view?.dispose(); } catch { /* gone */ }
  view = null;
  for (const lamp of lampLights) { try { lamp.light.dispose(); } catch { /* gone */ } }
  lampLights = [];
  if (scene) scene.physicsEnabled = false;
  setHudVisible(false);
}

/* ---------- input ---------- */
const touch = { active: false, pointerId: null, floating: false, ox: 0, oy: 0, rad: 64, mx: 0, mz: 0 };
const releaseHolds = [];
function resetStick() {
  touch.pointerId = null;
  touch.active = false;
  touch.floating = false;
  touch.mx = 0;
  touch.mz = 0;
  ui.knob.style.left = "42px";
  ui.knob.style.top = "42px";
  ui.stick.style.left = "";
  ui.stick.style.top = "";
  ui.stick.classList.remove("floating", "sprinting");
}
function clearHeldInput() {
  for (const code of Object.keys(keys)) keys[code] = false;
  keys.AutoFire = save.settings.auto === true;
  for (const release of releaseHolds) release();
  touchFire = touchDig = touchNade = touchPlace = false;
  resetStick();
  lookId = null;
  fireLookId = null;
  mouseLookActive = false;
  input.firePressed = false;
  applyKeys();
}
function applyKeys() {
  let f = 0, s = 0;
  if (keys.KeyW || keys.ArrowUp) f += 1;
  if (keys.KeyS || keys.ArrowDown) f -= 1;
  if (keys.KeyD || keys.ArrowRight) s += 1;
  if (keys.KeyA || keys.ArrowLeft) s -= 1;
  if (touch.active) { f += -touch.mz; s += touch.mx; }
  const magnitude = Math.hypot(f, s);
  if (magnitude > 1) { f /= magnitude; s /= magnitude; }
  input.forward = Math.max(-1, Math.min(1, f));
  input.strafe = Math.max(-1, Math.min(1, s));
  input.sprint = !!(keys.ShiftLeft || keys.ShiftRight) || Math.hypot(touch.mx, touch.mz) > 0.9;
  input.jump = !!keys.Space;
  input.fire = !!(keys.Mouse0 || touchFire);
  input.auto = touchAvailable ? touchAuto : !!keys.AutoFire;
  input.mine = !!keys.Mouse2 || !!keys.KeyE || !!keys.KeyF || !!touchDig;
  input.place = !!keys.KeyR || !!touchPlace;
  input.bomb = !!keys.KeyQ || !!keys.KeyG || !!touchNade;
}
let touchFire = false, touchDig = false, touchNade = false, touchPlace = false;
let touchAuto = save.settings.auto !== false;
keys.AutoFire = save.settings.auto === true;

document.addEventListener("keydown", (e) => {
  if (e.code === "Tab") {
    const dialog = [ui.help, ui.offers, ui.paused, ui.over].find((el) => !el.classList.contains("hidden"));
    const focusable = dialog ? [...dialog.querySelectorAll("button:not([disabled]):not(.hidden), input:not([disabled]):not(.hidden)")] : [];
    if (focusable.length) {
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        e.preventDefault(); first.focus();
      }
    }
    return;
  }
  const targetTag = e.target?.tagName;
  const focusedControl = ["BUTTON", "INPUT", "TEXTAREA", "SELECT"].includes(targetTag) || !!e.target?.isContentEditable;
  const globalHotkey = ["Escape", "KeyP", "KeyM", "KeyV", "Digit1", "Digit2", "Digit3"].includes(e.code);
  // Let focused controls keep their native keyboard behavior (Space activates
  // buttons; arrows adjust the sensitivity range) without leaking movement.
  if (e.repeat && run?.offers && (e.code === "Enter" || e.code === "Space")) {
    e.preventDefault();
    return;
  }
  if (focusedControl && !globalHotkey) return;
  if (state === "playing" && !focusedControl && (e.code === "Space" || e.code.startsWith("Arrow"))) e.preventDefault();
  if (e.repeat) { keys[e.code] = true; applyKeys(); return; }
  keys[e.code] = true;
  audio.unlock();
  if (state === "menu" && e.code === "Escape" && !ui.help.classList.contains("hidden")) {
    showOnly("menu");
    ui.howBtn.focus();
  } else if (state === "playing" && !run?.over) {
    if (e.code === "Digit1" || e.code === "Digit2" || e.code === "Digit3") {
      const idx = Number(e.code.slice(-1)) - 1;
      chooseOffer(idx);
    }
    else if (e.code === "KeyP" || e.code === "Escape") pauseGame();
    else if (e.code === "KeyM") toggleMute();
    else if (e.code === "KeyV") setAutoFire(!keys.AutoFire);
  } else if (state === "paused" && (e.code === "KeyP" || e.code === "Escape")) resumeGame();
  applyKeys();
});
document.addEventListener("keyup", (e) => { keys[e.code] = false; applyKeys(); });
document.addEventListener("mousemove", (e) => {
  if (state !== "playing") return;
  const locked = document.pointerLockElement === canvas;
  if (!locked && !mouseLookActive) return;
  const s = save.settings.sens;
  // Babylon's forward vector uses +sin(yaw) for +X, so positive mouse
  // movement must increase yaw to keep the view moving with the pointer.
  const dx = locked ? e.movementX : e.clientX - mouseLookX;
  const dy = locked ? e.movementY : e.clientY - mouseLookY;
  yaw += dx * s;
  // Babylon's positive camera pitch points downward, matching a downward drag.
  pitch += dy * s;
  pitch = Math.max(-1.45, Math.min(1.45, pitch));
  mouseLookX = e.clientX;
  mouseLookY = e.clientY;
});
canvas.addEventListener("mousedown", (e) => {
  audio.unlock();
  if (state !== "playing" || run?.offers || run?.over) return;
  if (document.pointerLockElement !== canvas && !isTouch) {
    // Keep the first click useful when pointer lock was denied by the browser:
    // it both requests look control and performs the selected action.
    requestLookControl();
    mouseLookActive = true;
    mouseLookX = e.clientX;
    mouseLookY = e.clientY;
    ui.lookHint.textContent = "Drag to look around";
  }
  if (e.button === 0) {
    if (!keys.Mouse0) input.firePressed = true;
    keys.Mouse0 = true;
  }
  if (e.button === 2) keys.Mouse2 = true;
  applyKeys();
});
document.addEventListener("mouseup", (e) => {
  if (e.button === 0) keys.Mouse0 = false;
  if (e.button === 2) keys.Mouse2 = false;
  mouseLookActive = false;
  applyKeys();
});
document.addEventListener("contextmenu", (e) => { if (state === "playing") e.preventDefault(); });
document.addEventListener("pointerlockchange", () => {
  if (document.pointerLockElement === canvas) mouseLookActive = false;
  ui.lookHint.classList.toggle("hidden", isTouch || document.pointerLockElement === canvas || state !== "playing");
  if (document.pointerLockElement !== canvas) ui.lookHint.textContent = "Click to look around";
});
document.addEventListener("visibilitychange", () => { if (document.hidden && state === "playing") pauseGame(); });
window.addEventListener("blur", () => {
  clearHeldInput();
  if (state === "playing") pauseGame();
});

function bindHold(el, down, up) {
  const pointers = new Set();
  releaseHolds.push(() => {
    el.classList.remove("pressed");
    if (!pointers.size) return;
    pointers.clear();
    up();
  });
  const on = (e) => {
    e.preventDefault();
    if (pointers.has(e.pointerId)) return;
    el.setPointerCapture?.(e.pointerId);
    audio.unlock();
    if (pointers.size === 0) {
      el.classList.add("pressed");
      vibrate(8);
      down();
    }
    pointers.add(e.pointerId);
  };
  const off = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    e.preventDefault();
    if (pointers.size === 0) {
      el.classList.remove("pressed");
      up();
    }
  };
  el.addEventListener("pointerdown", on);
  el.addEventListener("pointerup", off);
  el.addEventListener("pointercancel", off);
  el.addEventListener("lostpointercapture", off);
}
const fireBtnEl = document.getElementById("t-fire");
let fireLookId = null, fireLookX = 0, fireLookY = 0;
bindHold(fireBtnEl, () => {
  touchFire = true;
  input.firePressed = true;
  applyKeys();
}, () => { touchFire = false; applyKeys(); });
fireBtnEl.addEventListener("pointerdown", (e) => {
  if (fireLookId === null && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
    fireLookId = e.pointerId;
    fireLookX = e.clientX;
    fireLookY = e.clientY;
  }
});
fireBtnEl.addEventListener("pointermove", (e) => {
  if (e.pointerId !== fireLookId || state !== "playing") return;
  if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
  applyTouchLook(e.clientX - fireLookX, e.clientY - fireLookY);
  fireLookX = e.clientX;
  fireLookY = e.clientY;
});
for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) {
  fireBtnEl.addEventListener(ev, (e) => { if (e.pointerId === fireLookId) fireLookId = null; });
}
bindHold(document.getElementById("t-jump"), () => { keys.Space = true; applyKeys(); }, () => { keys.Space = false; applyKeys(); });
bindHold(document.getElementById("t-shovel"), () => { touchDig = true; applyKeys(); }, () => { touchDig = false; applyKeys(); });
bindHold(document.getElementById("t-nade"), () => { touchNade = true; applyKeys(); }, () => { touchNade = false; applyKeys(); });
bindHold(document.getElementById("t-place"), () => { touchPlace = true; applyKeys(); }, () => { touchPlace = false; applyKeys(); });
document.getElementById("t-auto").addEventListener("click", (e) => {
  e.preventDefault();
  audio.unlock();
  setAutoFire(!touchAuto);
});
function setAutoFire(enabled) {
  touchAuto = !!enabled;
  keys.AutoFire = touchAuto;
  save.settings.auto = touchAuto;
  writeSave(save);
  const btn = $("t-auto");
  btn?.classList.toggle("hot", touchAuto);
  if (btn) {
    btn.textContent = touchAuto ? "AUTO ON" : "AUTO";
    btn.setAttribute("aria-pressed", String(touchAuto));
  }
  applyKeys();
  toast(touchAuto ? "Auto-fire on" : "Auto-fire off");
}

ui.stick.addEventListener("pointerdown", (e) => {
  if (touch.pointerId !== null) return;
  e.preventDefault();
  touch.pointerId = e.pointerId;
  touch.active = true;
  touch.floating = false;
  ui.stick.setPointerCapture?.(e.pointerId);
  moveStick(e);
});
ui.stick.addEventListener("pointermove", (e) => { if (touch.active && !touch.floating && e.pointerId === touch.pointerId) moveStick(e); });
for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) {
  ui.stick.addEventListener(ev, (e) => {
    if (touch.floating || e.pointerId !== touch.pointerId) return;
    e.preventDefault();
    resetStick();
    applyKeys();
  });
}
function moveStick(e) {
  let cx, cy, rad;
  if (touch.floating) {
    cx = touch.ox;
    cy = touch.oy;
    rad = touch.rad;
  } else {
    const r = ui.stick.getBoundingClientRect();
    cx = r.left + r.width / 2;
    cy = r.top + r.height / 2;
    rad = Math.max(24, r.width / 2);
  }
  const dx = (e.clientX - cx) / rad;
  const dy = (e.clientY - cy) / rad;
  const len = Math.hypot(dx, dy) || 1;
  const cl = Math.min(1, len);
  touch.mx = len < 0.08 ? 0 : (dx / len) * cl;
  touch.mz = len < 0.08 ? 0 : (dy / len) * cl;
  ui.knob.style.left = `${42 + touch.mx * 40}px`;
  ui.knob.style.top = `${42 + touch.mz * 40}px`;
  ui.stick.classList.toggle("sprinting", Math.hypot(touch.mx, touch.mz) > 0.9);
  applyKeys();
}
function applyTouchLook(dx, dy) {
  const s = save.settings.sens * 2.1;
  const mag = Math.hypot(dx, dy);
  const accel = 1 + Math.min(1.35, mag / 28);
  const friction = run?.aimed ? 0.62 : 1;
  yaw += dx * s * accel * friction;
  pitch = Math.max(-1.45, Math.min(1.45, pitch + dy * s * accel * friction));
}
let lookId = null, lookX = 0, lookY = 0;
document.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "touch" || state !== "playing" || e.target !== canvas) return;
  if (e.clientX <= window.innerWidth * 0.45 && touch.pointerId === null) {
    touch.pointerId = e.pointerId;
    touch.active = true;
    touch.floating = true;
    touch.ox = e.clientX;
    touch.oy = e.clientY;
    touch.rad = 64;
    ui.stick.style.left = `${e.clientX}px`;
    ui.stick.style.top = `${e.clientY}px`;
    ui.stick.classList.add("floating");
    try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer capture is optional */ }
    moveStick(e);
  } else if (e.clientX > window.innerWidth * 0.45 && lookId === null) {
    lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer capture is optional */ }
  }
});
document.addEventListener("pointermove", (e) => {
  if (state !== "playing") return;
  if (touch.floating && e.pointerId === touch.pointerId) {
    moveStick(e);
  } else if (e.pointerId === lookId && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
    applyTouchLook(e.clientX - lookX, e.clientY - lookY);
    lookX = e.clientX; lookY = e.clientY;
  }
});
for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) {
  document.addEventListener(ev, (e) => {
    if (e.pointerId === lookId) lookId = null;
    if (touch.floating && e.pointerId === touch.pointerId) {
      resetStick();
      applyKeys();
    }
  });
}

/* ---------- HUD + minimap ---------- */
function drawMinimap(world) {
  const w = 132, h = 132;
  mctx.fillStyle = "#0c0a08";
  mctx.fillRect(0, 0, w, h);
  const p = run.player.mesh.position;
  const scale = 3.1;
  const cx = w / 2, cy = h / 2;
  const y0 = Math.floor(p.y);
  for (let dz = -22; dz <= 22; dz += 1) {
    for (let dx = -22; dx <= 22; dx += 1) {
      const bx = Math.floor(p.x) + dx, bz = Math.floor(p.z) + dz;
      const id = world.get(bx, y0, bz);
      if (id === 0 && world.get(bx, y0 - 1, bz) === 0) continue;
      mctx.fillStyle = id === 0 ? "#241d16" : id === 17 ? "#4c7a3a" : id === 13 ? "#7ac74f" : id === 12 ? "#c9a227" : id === 14 ? "#ffd98c" : id === 15 ? "#d89b48" : "#4a4238";
      mctx.fillRect(cx + dx * scale, cy + dz * scale, scale, scale);
    }
  }
  mctx.fillStyle = "rgba(255, 244, 210, 0.14)";
  mctx.beginPath();
  mctx.moveTo(cx, cy);
  mctx.lineTo(cx + Math.sin(yaw - 0.45) * 22, cy + Math.cos(yaw - 0.45) * 22);
  mctx.lineTo(cx + Math.sin(yaw + 0.45) * 22, cy + Math.cos(yaw + 0.45) * 22);
  mctx.closePath();
  mctx.fill();
  for (const g of run.gems) {
    mctx.fillStyle = "#ffe08a";
    mctx.fillRect(cx + (g.x - p.x) * scale - 1.5, cy + (g.z - p.z) * scale - 1.5, 3, 3);
  }
  for (const item of run.pickups || []) {
    mctx.fillStyle = item.kind === "med" ? "#4cf278" : item.kind === "overdrive" ? "#ff5ae0" : item.kind === "magnet" ? "#38e8ff" : "#ff9b42";
    mctx.fillRect(cx + (item.x - p.x) * scale - 2, cy + (item.z - p.z) * scale - 2, 4, 4);
  }
  for (const secret of run.secrets || []) {
    if (secret.taken) continue;
    if (Math.hypot(secret.x - p.x, secret.z - p.z) > 18) continue;
    mctx.fillStyle = "#5af2ff";
    mctx.beginPath();
    mctx.arc(cx + (secret.x - p.x) * scale, cy + (secret.z - p.z) * scale, 2.8, 0, 7);
    mctx.fill();
  }
  for (const z of run.zombies) {
    if (z.dead) continue;
    const q = z.mesh.position;
    const big = isTouch ? 1.45 : 1;
    const threat = z.def.boss ? "#ffd98c" : z.elite ? "#ffb703" : z.def.explode ? "#ff8a2a" : z.def.spit ? "#c6f25a" : z.def.charge ? "#ff4d6a" : "#e23d3d";
    const rad = (z.def.boss ? 4.5 : z.def.explode ? 3.4 : z.elite ? 3.1 : 2.6) * big;
    mctx.fillStyle = threat;
    mctx.beginPath();
    mctx.arc(cx + (q.x - p.x) * scale, cy + (q.z - p.z) * scale, rad, 0, 7);
    mctx.fill();
  }
  const fx = Math.sin(yaw) * 12;
  const fz = Math.cos(yaw) * 12;
  mctx.strokeStyle = "#fff4d2";
  mctx.lineWidth = 2;
  mctx.beginPath();
  mctx.moveTo(cx, cy);
  mctx.lineTo(cx + fx, cy + fz);
  mctx.stroke();
  mctx.fillStyle = "#fff4d2";
  mctx.beginPath();
  mctx.arc(cx, cy, 3.2, 0, 7);
  mctx.fill();
}

function setProgressAccessibility(el, ratio, valueText, label) {
  const value = Math.round(Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0)) * 100);
  const now = String(value);
  if (el.getAttribute?.("aria-valuenow") !== now) el.setAttribute("aria-valuenow", now);
  if (el.getAttribute?.("aria-valuetext") !== valueText) el.setAttribute("aria-valuetext", valueText);
  if (label && el.getAttribute?.("aria-label") !== label) el.setAttribute("aria-label", label);
}

function syncHud(dt) {
  const h = run.hud();
  const hpRatio = h.maxHp > 0 ? Math.max(0, h.hp / h.maxHp) : 0;
  ui.hpBar.style.width = `${Math.max(0, hpRatio * 100)}%`;
  setProgressAccessibility(ui.hpBar, hpRatio, `${Math.ceil(h.hp)} of ${h.maxHp} health`);
  ui.hpText.textContent = `${Math.ceil(h.hp)}/${h.maxHp}`;
  if (typeof syncHud._hp === "number" && h.hp < syncHud._hp - 0.2) syncHud._hpT = 0.22;
  if ((syncHud._hpT || 0) > 0) {
    syncHud._hpT -= dt;
    ui.hpBar.classList.toggle("ping", syncHud._hpT > 0);
  }
  syncHud._hp = h.hp;
  const xpRatio = h.nextXp > 0 ? Math.min(1, h.xp / h.nextXp) : 0;
  ui.xpBar.style.width = `${xpRatio * 100}%`;
  setProgressAccessibility(ui.xpBar, xpRatio, `${Math.floor(h.xp)} of ${h.nextXp} experience to the next level`);
  const xpKey = h.level * 10000 + h.xp;
  if (typeof syncHud._xp === "number" && xpKey > syncHud._xp) syncHud._xpT = 0.24;
  if ((syncHud._xpT || 0) > 0) {
    syncHud._xpT -= dt;
    ui.xpBar.classList.toggle("ping", syncHud._xpT > 0);
  }
  syncHud._xp = xpKey;
  ui.level.textContent = h.level;
  ui.kills.textContent = h.kills;
  ui.clock.textContent = typeof h.clock === "string" ? h.clock : fmtClock(h.clock);
  ui.clock.parentElement.classList.toggle("urgent", !h.bossClock && h.left > 0 && h.left <= 20);
  if (threatT > 0) {
    threatT -= dt;
    ui.threat.classList.add("on");
    ui.threat.style.transform = `rotate(${threatAng}rad)`;
  } else ui.threat.classList.remove("on");
  const loadout = h.weapons.slice(-3).join(" + ");
  ui.weapon.textContent = h.weapons.length > 3 ? `${loadout} +${h.weapons.length - 3}` : loadout;
  ui.weapon.parentElement.classList.toggle("ready", run.fireCd <= 0.05);
  const nadeCd = run.bombCd || 0;
  const nadeCool = nadeCd > 0.15;
  ui.nade.textContent = nadeCool ? String(Math.ceil(nadeCd)) : (isTouch ? "RDY" : "Q");
  ui.nade.parentElement.classList.toggle("ready", !nadeCool);
  ui.nade.parentElement.classList.toggle("urgent", nadeCool);
  const nadeBtn = document.getElementById("t-nade");
  if (nadeBtn) {
    nadeBtn.textContent = nadeCool ? String(Math.ceil(nadeCd)) : "NADE";
    nadeBtn.classList.toggle("ready", !nadeCool);
    nadeBtn.classList.toggle("dim", nadeCool);
  }
  const fireTouchBtn = document.getElementById("t-fire");
  if (fireTouchBtn) fireTouchBtn.classList.toggle("hot", !!run.aimed);
  const digBtn = document.getElementById("t-shovel");
  if (digBtn) digBtn.classList.toggle("hot", !!run.lookingAtBlock);
  const placeBtn = document.getElementById("t-place");
  if (placeBtn) {
    placeBtn.textContent = run.scrap > 0 ? `WALL ${run.scrap}` : "WALL";
    placeBtn.classList.toggle("dim", run.scrap < 1);
  }
  ui.scrap.textContent = run.scrap;
  if (typeof syncHud._scrap === "number" && syncHud._scrap !== run.scrap) syncHud._scrapT = 0.24;
  if ((syncHud._scrapT || 0) > 0) {
    syncHud._scrapT -= dt;
    ui.scrap.parentElement.classList.toggle("ping", syncHud._scrapT > 0);
  }
  syncHud._scrap = run.scrap;
  ui.stamina.textContent = Math.round(run.stamina);
  ui.stamina.parentElement.classList.toggle("urgent", run.stamina < 22);
  const hasBoss = !!h.boss;
  ui.bossWrap.classList.toggle("hidden", !hasBoss);
  if (hasBoss) {
    ui.bossBar.style.width = `${Math.max(0, h.boss * 100)}%`;
    ui.bossName.textContent = `💀 ${h.bossName}`;
    setProgressAccessibility(ui.bossBar, h.boss, `${Math.round(Math.max(0, h.boss) * 100)} percent health`, `${h.bossName} health`);
  }
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) ui.toast.classList.add("hidden");
  }
  if (hurtTimer > 0) {
    hurtTimer -= dt;
    ui.hurt.style.opacity = "";
    ui.hurt.classList.toggle("on", hurtTimer > 0);
  } else if (h.hp < h.maxHp * 0.3 && !h.over) {
    ui.hurt.style.opacity = String(0.35 + 0.3 * Math.sin(performance.now() / 280));
    ui.hurt.classList.add("on");
    heartT -= dt;
    if (heartT <= 0) {
      heartT = 0.9;
      run.audio.heart();
    }
  } else {
    ui.hurt.style.opacity = "";
    heartT = 0;
  }
  if (typeof syncHud._kills !== "number") syncHud._kills = h.kills;
  if (typeof syncHud._streak === "undefined") { syncHud._streak = 0; syncHud._streakT = 0; }
  if (h.kills > syncHud._kills) {
    hitTimer = Math.max(hitTimer, 0.22);
  }
  syncHud._kills = h.kills;
  const streakCount = h.killStreak || 0;
  const streakOn = streakCount >= 5 && !h.over;
  ui.streakPill.classList.toggle("hidden", !streakOn);
  ui.streakPill.classList.toggle("tier2", (h.streakTier || 0) === 2);
  ui.streakPill.classList.toggle("tier3", (h.streakTier || 0) >= 3);
  if (streakOn) ui.streakText.textContent = `x${streakCount}`;
  const overOn = (h.overdrive || 0) > 0 && !h.over;
  ui.overdrivePill.classList.toggle("hidden", !overOn);
  if (overOn) ui.overdriveText.textContent = `${Math.ceil(h.overdrive)}s`;
  ui.crosshair.classList.toggle("hot", !!run.aimed);
  ui.aim.textContent = run.aimName || "";
  ui.aim.classList.toggle("hidden", !run.aimName);
  if (hitTimer > 0) {
    hitTimer -= dt;
    ui.hitmark.classList.toggle("on", hitTimer > 0);
    ui.hitmark.classList.toggle("crit", hitCrit && hitTimer > 0);
  } else {
    ui.hitmark.classList.remove("crit");
  }
  if (h.over && !ui.overShown) {
    ui.overShown = true;
    endRun(h, run.elapsed);
  }
  syncOfferUI();
  mapTimer -= dt;
  if (mapTimer <= 0) { mapTimer = 0.15; drawMinimap(run.world); }
}

/* ---------- flow ---------- */
function pauseGame() {
  if (state !== "playing") return;
  state = "paused";
  setHudVisible(false);
  clearHeldInput();
  document.exitPointerLock?.();
  ui.pauseMuteBtn.textContent = save.settings.mute ? "🔇 Muted" : "🔊 Sound";
  try {
    const h = run.hud();
    const spells = Object.entries(run.spells || {}).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${v}`).join(", ") || "none yet";
    const passives = Object.entries(run.passives || {}).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${v}`).join(", ") || "none yet";
    const syns = (h.synergies || []).map((id) => SYNERGIES.find((s) => s.id === id)?.name || id).join(", ");
    const synLine = syns ? ` · synergies: ${syns}` : "";
    document.getElementById("pause-build").textContent = `${(playing || mission).name} · Lv ${h.level} · ${h.kills} kills · ${h.weapons.join(" + ")} · rites: ${spells} · boons: ${passives}${synLine}`;
  } catch { /* menu stays dumb */ }
  showOnly("paused");
}
ui.help.addEventListener("keydown", (e) => {
  if (e.code === "Escape") { e.preventDefault(); markHelpSeen(); showOnly("menu"); ui.howBtn.focus(); }
});
function resumeGame() {
  if (state !== "paused") return;
  audio.unlock();
  state = "playing";
  setHudVisible(true);
  if (run?.offers) ui.touch.classList.add("hidden");
  showOnly(null);
  requestLookControl();
}
function endRun(h, elapsed) {
  state = "over";
  setHudVisible(false);
  document.exitPointerLock?.();
  const r = h.result;
  save.kills += h.kills;
  save.tokens += r?.tokens || 0;
  save.lifetime += Math.round(elapsed || 0);
  const played = playing || mission;
  if (r?.won && played.id !== "daily" && !save.cleared.includes(played.id)) save.cleared.push(played.id);
  writeSave(save);
  ui.overKicker.textContent = r?.won ? (played.winText || "Shift clear") : "Shift over";
  ui.overTitle.innerHTML = r?.won ? "CLEAR<span>!</span>" : "OVERRUN";
  const synCount = (r?.synergies || []).length;
  const extras = [
    r?.headshots ? `${r.headshots} headshots` : "",
    (r?.bestStreak || 0) >= 5 ? `best streak x${r.bestStreak}` : "",
    synCount ? `${synCount} ${synCount === 1 ? "synergy" : "synergies"}` : "",
  ].filter(Boolean).join(" · ");
  ui.overStats.textContent = `${h.kills} kills · level ${h.level} · ${fmtClock(elapsed)} · +${r?.tokens || 0} tokens · ${r?.secrets || 0} secrets${extras ? ` · ${extras}` : ""}`;
  if (played.id === "daily") {
    const day = played.dateKey || todayKey();
    // A late run from yesterday must not roll back today's saved challenge.
    if (!save.daily || save.daily.date <= day) {
      const db = save.daily?.date === day ? save.daily : { date: day, kills: 0, level: 0 };
      if (h.kills > (db.kills || 0) || h.level > (db.level || 0)) {
        save.daily = { date: day, kills: Math.max(h.kills, db.kills || 0), level: Math.max(h.level, db.level || 0) };
        writeSave(save);
      }
    }
  } else {
    const prev = save.best[played.id] || { kills: 0, level: 0 };
    if (h.kills > (prev.kills || 0) || h.level > (prev.level || 0)) {
      save.best[played.id] = { kills: Math.max(h.kills, prev.kills || 0), level: Math.max(h.level, prev.level || 0) };
      writeSave(save);
    }
  }
  const nextMission = played.id === "daily" ? null : MISSIONS.filter((m) => m.index === played.index + 1 && (!m.need || save.cleared.includes(m.need)))[0];
  ui.nextBtn.classList.toggle("hidden", !(r?.won && nextMission));
  ui.nextBtn.onclick = nextMission ? () => { requestLookControl(); audio.unlock(); mission = nextMission; ui.overShown = false; showOnly(null); state = "playing"; bootRun().catch(reportBootError); } : null;
  if (r?.won && nextMission) ui.nextBtn.textContent = `Next shift → ${nextMission.name}`;
  showOnly("over");
}
function quitToMenu() {
  teardownRun();
  state = "menu";
  playing = null;
  playingSeed = null;
  ui.overShown = false;
  refreshMenu();
  showOnly("menu");
}
function markHelpSeen() {
  if (!save.seenHelp) { save.seenHelp = true; writeSave(save); }
}
function dailySeed(key) {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (Math.imul(hash, 31) + key.charCodeAt(i)) | 0;
  return hash >>> 0;
}

ui.startBtn.addEventListener("click", () => {
  audio.unlock();
  // Pointer lock must be requested during the trusted click, before engine
  // initialization awaits and consumes the browser's user activation.
  requestLookControl();
  ui.bootError.classList.add("hidden");
  ui.overShown = false;
  bootRun().catch(reportBootError);
});
ui.dailyBtn.addEventListener("click", () => {
  audio.unlock();
  requestLookControl();
  ui.bootError.classList.add("hidden");
  ui.overShown = false;
  const key = todayKey();
  bootRun(dailyMission(key), dailySeed(key)).catch(reportBootError);
});
ui.howBtn.addEventListener("click", () => { if (!booting) showOnly("help"); });
ui.helpBack.addEventListener("click", () => { markHelpSeen(); showOnly("menu"); ui.howBtn.focus(); });
ui.resumeBtn.addEventListener("click", resumeGame);
ui.touchPauseBtn.addEventListener("click", pauseGame);
ui.quitBtn.addEventListener("click", quitToMenu);
ui.restartBtn.addEventListener("click", () => { requestLookControl(); audio.unlock(); ui.bootError.classList.add("hidden"); ui.overShown = false; showOnly(null); state = "playing"; bootRun(playing || mission, playingSeed).catch(reportBootError); });
ui.pauseMuteBtn.addEventListener("click", () => { toggleMute(); ui.pauseMuteBtn.textContent = save.settings.mute ? "🔇 Muted" : "🔊 Sound"; });
ui.againBtn.addEventListener("click", () => {
  requestLookControl();
  audio.unlock();
  ui.bootError.classList.add("hidden");
  ui.overShown = false;
  const replaySeed = playing?.id === "daily" ? playingSeed : null;
  bootRun(playing || mission, replaySeed).catch(reportBootError);
});
ui.menuBtn.addEventListener("click", quitToMenu);
ui.muteBtn.addEventListener("click", toggleMute);
ui.hapticsBtn.addEventListener("click", () => {
  if (booting) return;
  save.settings.haptics = !save.settings.haptics;
  writeSave(save);
  refreshMenu();
});
ui.diffBtn.addEventListener("click", () => {
  if (booting) return;
  audio.unlock();
  const order = ["recruit", "regular", "nightmare"];
  const cur = order.indexOf(save.settings.difficulty);
  save.settings.difficulty = order[(cur + 1 + order.length) % order.length] || "regular";
  writeSave(save);
  refreshMenu();
  const diff = DIFFICULTY[save.settings.difficulty] || DIFFICULTY.regular;
  toast(`Difficulty: ${diff.name} — ${diff.desc}`);
});
ui.wipeBtn.addEventListener("click", () => {
  if (booting) return;
  if (!confirm("Reset all progress, tokens, and unlocks?")) return;
  save = defaultSave();
  mission = MISSIONS[0];
  character = CHARACTERS[0];
  touchAuto = save.settings.auto !== false;
  keys.AutoFire = save.settings.auto === true;
  const autoButton = $("t-auto");
  autoButton?.classList.toggle("hot", touchAuto);
  if (autoButton) {
    autoButton.textContent = touchAuto ? "AUTO ON" : "AUTO";
    autoButton.setAttribute("aria-pressed", String(touchAuto));
  }
  writeSave(save);
  audio.setMuted(save.settings.mute);
  refreshMenu();
});
ui.sens.addEventListener("input", () => {
  if (booting) return;
  save.settings.sens = parseFloat(ui.sens.value);
  writeSave(save);
});
function toggleMute() {
  if (booting) return;
  save.settings.mute = !save.settings.mute;
  audio.setMuted(save.settings.mute);
  writeSave(save);
  refreshMenu();
}
audio.setMuted(!!save.settings.mute);

/* ---------- main loop ---------- */
let last = performance.now();
let perfEMA = 16.7;
let perfTier = 0; // 0 full, 1 shadows off
let perfCooldown = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const rawDt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  const dt = Math.min(0.05, rawDt);
  last = now;
  if (!scene) return;
  if (state === "playing") {
    perfEMA += (rawDt * 1000 - perfEMA) * 0.04;
    if (perfCooldown > 0) {
      perfCooldown -= rawDt;
    } else if (perfTier === 0 && perfEMA > 27) {
      perfTier = 1;
      perfCooldown = 20;
      try { view.attachShadows(null); } catch { /* cosmetic */ }
      toast("Performance mode: shadows off for smoothness.");
    } else if (perfTier === 1 && perfEMA < 18) {
      perfTier = 0;
      perfCooldown = 20;
      try { view.attachShadows(flash); } catch { /* cosmetic */ }
      toast("Performance recovered: shadows restored.");
    }
  }
  const simulating = state === "playing" && !!run && !run.offers && !run.over;
  scene.physicsEnabled = simulating;
  if (!run || state !== "playing") {
    if (state === "paused" || state === "over") {
      try { scene.render(); } catch { /* frozen picture */ }
    }
    return;
  }
  camera.rotation.set(pitch, yaw, 0);
  applyKeys();
  run.update(dt, input, simulating);
  input.firePressed = false;
  try { view.pulse(performance.now() / 1000); } catch { /* cosmetic */ }
  if (flash) {
    let dim = 1;
    const c = camera.position;
    const near = raycast(run.world, c.x, c.y, c.z, Math.sin(yaw), -Math.sin(pitch), Math.cos(yaw), 0.9);
    if (near && near.dist > 0 && near.dist < 0.85) dim = 0.25;
    flash.intensity = (16 + (reduceMotion ? 0 : run.kick * 26)) * dim;
    if (wash) wash.intensity = 14 * dim;
  }
  // Head-bob + fire kick: stride sway while grounded and moving, FOV punch on shots.
  bobPhase += dt * (4.6 + Math.hypot(input.forward, input.strafe) * 4.2);
  const movingBob = run.coyote > 0 && (Math.abs(input.forward) + Math.abs(input.strafe) > 0.15) ? 1 : 0;
  bobAmp += ((movingBob ? 1 : 0) - bobAmp) * Math.min(1, dt * 7);
  const bobY = reduceMotion ? 0 : Math.sin(bobPhase * 2) * 0.028 * bobAmp;
  const bobX = reduceMotion ? 0 : Math.cos(bobPhase) * 0.02 * bobAmp;
  camera.position.x += Math.cos(yaw) * bobX;
  camera.position.y += bobY;
  if (!reduceMotion && run.stepDip > 0) {
    camera.position.y -= run.stepDip * 0.032;
    run.stepDip = Math.max(0, run.stepDip - dt * 7);
  }
  camera.position.z -= Math.sin(yaw) * bobX;
  const baseFov = isTouch && window.innerHeight > window.innerWidth ? 1.08 : 0.98;
  camera.fov = baseFov + (reduceMotion ? 0 : run.kick * 0.035 + (input.sprint && movingBob ? 0.02 : 0));
  if (lampLights.length && run.world) {
    const p = run.player.mesh.position;
    lampTimer -= dt;
    if (lampTimer <= 0) {
      lampTimer = 0.4;
      const scored = [];
      const lamps = run.world.lamps;
      for (let i = 0; i < lamps.length; i++) {
        const L = lamps[i];
        const d = Math.hypot(L.x + 0.5 - p.x, L.z + 0.5 - p.z) + Math.abs(L.y + 0.5 - p.y) * 0.4;
        if (d < 46) scored.push({ L, d });
      }
      scored.sort((a, b) => a.d - b.d);
      for (let i = 0; i < lampLights.length; i++) {
        const pick = scored.length ? scored[Math.floor((i * scored.length) / lampLights.length) % scored.length] : null;
        if (pick) {
          lampLights[i].tx = pick.L.x + 0.5;
          lampLights[i].ty = pick.L.y + 0.5;
          lampLights[i].tz = pick.L.z + 0.5;
        }
      }
    }
    const t = performance.now() / 1000;
    for (const lamp of lampLights) {
      const lp = lamp.light.position;
      lp.x += (lamp.tx - lp.x) * Math.min(1, dt * 3);
      lp.y += (lamp.ty - lp.y) * Math.min(1, dt * 3);
      lp.z += (lamp.tz - lp.z) * Math.min(1, dt * 3);
      lamp.light.intensity = reduceMotion ? 1.5 : 1.5 + Math.sin(t * 9 + lamp.seed) * 0.35 + Math.sin(t * 23 + lamp.seed * 2) * 0.15;
    }
  }
  syncHud(dt);
  camera.rotation.x = pitch - (reduceMotion ? 0 : Math.min(1.4, run.kick || 0) * 0.04);
  try { scene.render(); } catch (err) { console.error(err); }
}
refreshMenu();
showOnly("menu");
requestAnimationFrame(frame);
window.__ZCC = {
  get run() { return run; },
  get state() { return state; },
  get input() { return input; },
  get yaw() { return yaw; },
  get pitch() { return pitch; },
  start() { return bootRun(); },
};
