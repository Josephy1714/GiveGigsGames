import { Color3, Color4, DirectionalLight, Engine, HemisphericLight, MeshBuilder, Scene, StandardMaterial, UniversalCamera, Vector3 } from '../gravegain3dC/vendor/babylon-arena.js';
import { buildLandscape } from './landscape.js';
import { createModelLibrary } from './models.js';
import { createWorld, distance, encounterIndex, heightAt, maxHealth, races, stepWorld } from './simulation.js';
import { chapters } from './campaign.js';
import { PLACES, regionOf } from './world.js';
import { canFight, equipItem, gearDamage, isSafe, items, sellItem, slots, townAt, transferBank, unequipItem } from './loot.js';
import { createRealmClient } from './realm-client.js';
import { createAtlas } from './atlas.js';
import { createAudio } from './audio.js';
import { enemyAction, enemyGear, enemyKinds, enemyModelId } from './enemies.js';
import { BAR, SKILLS, SPIRIT_MAX } from './skills.js';
import {
  attachChronicle, chronicleAfter, chronicleBefore, chronicleInput, chronicleSave, coachLine, codexEntries,
  destinations, facing, helpLines, heroLines, journalEntries, npcs, promptFor, serviceList, sideGoal,
  takeEvents, travelTo, useItem, useService
} from './chronicle.js';

const byId = id => document.getElementById(id);
const saveKey = 'gravegain3de-moonrock-v1';
const online = document.querySelector('meta[name="moonrock-edition"]')?.content === 'multiplayer';
const client = online ? createRealmClient() : null;
const canvas = byId('world');
if (online) {
  byId('edition').textContent = 'Multiplayer realm';
  byId('controls').append(' · T toggle nearest player target');
  byId('target-button').hidden = false;
}
const title = byId('select');
const hud = byId('hud');
const loading = byId('loading');
const resume = byId('continue');
const choices = [...document.querySelectorAll('[data-race]')];

for (const choice of choices) choice.disabled = true;

function getSave() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    if (saved && Object.hasOwn(races, saved.race)) return saved;
  } catch {
    // The game remains playable when browser storage is unavailable.
  }
  return null;
}

function boot() {
  const engine = new Engine(canvas, true, { stencil: false, powerPreference: 'high-performance' }, false);
  const scene = new Scene(engine);
  scene.useRightHandedSystem = true;
  scene.clearColor = new Color4(.24, .17, .32, 1);
  scene.fogMode = Scene.FOGMODE_LINEAR;
  scene.fogColor = new Color3(.24, .17, .32);
  scene.fogStart = 110;
  scene.fogEnd = 440;
  const sky = new HemisphericLight('MoonRock sky', new Vector3(0, 1, 0), scene);
  sky.intensity = .95;
  sky.diffuse = new Color3(.78, .86, 1);
  sky.groundColor = new Color3(.32, .23, .42);
  const sun = new DirectionalLight('FarStar', new Vector3(-.5, -1, -.5), scene);
  sun.diffuse = new Color3(1, .78, .6);
  sun.intensity = .72;
  const camera = new UniversalCamera('Third-person view', new Vector3(0, 4, -8), scene);
  camera.minZ = .1;
  camera.maxZ = 1600;
  camera.fov = .91;
  const updateSites = buildLandscape(scene);
  const buildModel = createModelLibrary(scene);
  const drawAtlas = createAtlas(byId('atlas'));
  const audio = createAudio();
  const shadowPaint = new StandardMaterial('Blob shadow', scene);
  shadowPaint.diffuseColor = new Color3(0, 0, 0);
  shadowPaint.alpha = .35;
  shadowPaint.disableLighting = true;
  const shadowed = new WeakSet();
  function ensureShadow(model, scale = 1) {
    if (shadowed.has(model)) return;
    shadowed.add(model);
    const disc = MeshBuilder.CreateCylinder('Blob shadow', { diameter: 1.1 * scale, height: .02, tessellation: 20 }, scene);
    disc.material = shadowPaint;
    disc.isPickable = false;
    disc.parent = model.root;
    disc.position.set(0, .07, 0);
  }
  const townsfolk = npcs.map(npc => {
    const model = buildModel('gg-race-' + npc.race);
    model.root.position.set(npc.x, heightAt(npc.x, npc.z), npc.z);
    model.root.rotation.y = facing(npc);
    ensureShadow(model, 1);
    return model;
  });
  const markModel = buildModel('gg-enemy-tomb-spider');
  markModel.root.setEnabled(false);
  const phases = [
    { name: 'Dusk', clear: new Color4(.24, .17, .32, 1), fog: new Color3(.24, .17, .32), hemi: .95, sun: .72 },
    { name: 'Night', clear: new Color4(.07, .06, .14, 1), fog: new Color3(.07, .06, .14), hemi: .4, sun: .16 },
    { name: 'Morning', clear: new Color4(.46, .36, .5, 1), fog: new Color3(.52, .4, .55), hemi: 1.08, sun: .88 }
  ];
  let skyPhase = 0;
  let panel = '';
  let panelStamp = '';
  let lastAttack = 0;
  let lastHp = -1;
  let lastChapter = 0;
  let victoryT = 0;
  let camBob = 0;
  const spores = byId('spores');
  const flashEl = byId('flash');
  let flashT = 0;
  let shakeT = 0;
  function applySky() {
    const phase = phases[skyPhase];
    scene.clearColor = phase.clear;
    scene.fogColor = phase.fog;
    sky.intensity = phase.hemi;
    sun.intensity = phase.sun;
    byId('hour').textContent = phase.name;
    if (world?.chronicle) world.chronicle.phase = skyPhase;
  }
  function toggleRain() {
    spores.hidden = !spores.hidden;
    byId('weather').textContent = spores.hidden ? 'Clear' : 'Spores';
    if (world?.chronicle) world.chronicle.rain = !spores.hidden;
  }
  function realmError(error) {
    playing = false;
    showTitle();
    loading.hidden = false;
    loading.textContent = error.message;
  }
  const heroes = new Map();
  const bodies = new Map();
  const peers = new Map();
  const renderedPositions = new WeakMap();
  let target;
  const warningPaint = new StandardMaterial('Attack warning', scene);
  warningPaint.emissiveColor = new Color3(1, .2, .08);
  const lootPaint = new StandardMaterial('Ground loot', scene);
  lootPaint.emissiveColor = new Color3(1, .66, .18);
  const trailPaint = new StandardMaterial('Swing trail', scene);
  trailPaint.emissiveColor = new Color3(1, .72, .28);
  trailPaint.alpha = .55;
  trailPaint.disableLighting = true;
  const dustPaint = new StandardMaterial('Stride dust', scene);
  dustPaint.emissiveColor = new Color3(.55, .48, .38);
  dustPaint.alpha = .4;
  dustPaint.disableLighting = true;
  const swingTrail = MeshBuilder.CreateSphere('Swing trail', { diameter: .55 }, scene);
  swingTrail.material = trailPaint;
  swingTrail.setEnabled(false);
  const dustPuffs = Array.from({ length: 6 }, (_, i) => {
    const puff = MeshBuilder.CreateSphere('Stride dust', { diameter: .28 }, scene);
    puff.material = dustPaint;
    puff.setEnabled(false);
    return { mesh: puff, life: 0, x: 0, z: 0 };
  });
  let dustClock = 0;
  const guidePaint = new StandardMaterial('Objective guide', scene);
  guidePaint.emissiveColor = new Color3(1, .84, .35);
  guidePaint.disableLighting = true;
  const waypoint = MeshBuilder.CreateCylinder('Objective waypoint', { diameterTop: 0, diameterBottom: .55, height: .9, tessellation: 4 }, scene);
  waypoint.material = guidePaint;
  waypoint.isPickable = false;
  waypoint.setEnabled(false);
  const floaterLayer = byId('floaters');
  const floaters = floaterLayer ? Array.from({ length: 14 }, () => {
    const el = document.createElement('div');
    el.className = 'floater';
    el.style.display = 'none';
    floaterLayer.append(el);
    return { el, life: 0, x: 0, y: 0, z: 0 };
  }) : [];
  function spawnFloater(x, y, z, text, hurt) {
    const slot = floaters.find(entry => entry.life <= 0) || floaters[0];
    if (!slot) return;
    slot.life = .9;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.el.textContent = text;
    slot.el.classList.toggle('hurt', Boolean(hurt));
  }
  function projectToScreen(x, y, z) {
    const m = scene.getTransformMatrix().m;
    const w = engine.getRenderWidth();
    const h = engine.getRenderHeight();
    const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw <= 0) return null;
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
    const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
    return { x: (cx / cw * .5 + .5) * w, y: (1 - (cy / cw * .5 + .5)) * h };
  }
  function guideTarget(world) {
    const site = chapters[encounterIndex(world)];
    if (site && (world.active || world.hunt !== null || !world.complete)) return site;
    const marked = world.chronicle?.mark;
    if (marked?.hp > 0) return marked;
    if (world.complete && world.chronicle) {
      let best = null;
      let bestD = Infinity;
      for (const place of PLACES) {
        if (place.kind !== 'landmark' || world.chronicle.sights.includes(place.id)) continue;
        const d = (place.x - world.player.x) ** 2 + (place.z - world.player.z) ** 2;
        if (d < bestD) {
          bestD = d;
          best = place;
        }
      }
      if (best) return best;
    }
    return null;
  }
  const foeHp = new Map();
  const skillbar = byId('skillbar');
  const skillSlots = BAR.map(entry => {
    const skill = SKILLS.find(s => s.id === entry.id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'slot';
    button.title = entry.name + (skill ? ' — ' + skill.desc + ' (' + skill.cost + ' spirit, ' + skill.cooldown + 's cooldown)' : ' — ' + entry.desc);
    button.setAttribute('aria-label', entry.name + ' (key ' + entry.key + ')');
    button.innerHTML = '<span class="icon">' + entry.icon + '</span><span class="key">' + entry.key + '</span>' +
      (skill ? '<span class="cost">' + skill.cost + '</span>' : '') + '<span class="cool" hidden></span>';
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      pressed.add('Digit' + entry.key);
    });
    skillbar.append(button);
    return { entry, skill, el: button, cool: button.querySelector('.cool') };
  });
  const markers = new Map();
  const warnings = Array.from({ length: Math.max(...chapters.map(site => site.enemies.length)) }, () => {
    const ring = MeshBuilder.CreateTorus('Attack warning', { diameter: 2, thickness: .05, tessellation: 32 }, scene);
    ring.material = warningPaint;
    ring.setEnabled(false);
    return ring;
  });

  function enemyModel(chapter, index) {
    const key = chapter + ':' + index;
    if (!bodies.has(key)) {
      const spawn = chapters[chapter].enemies[index];
      const model = buildModel(enemyModelId(spawn.id));
      const scale = enemyKinds[spawn.id]?.scale || 1;
      model.root.scaling.setAll(scale);
      model.root.setEnabled(false);
      if (model.setGear) model.setGear(enemyGear(spawn));
      bodies.set(key, model);
    }
    return bodies.get(key);
  }

  let world;
  let playing = false;
  let storageAvailable = true;
  let yaw = 0;
  let followHeight = 3.7;
  let time = 0;
  let accumulator = 0;
  let drag;
  const tick = 1 / 60;
  const keys = new Set();
  const pressed = new Set();
  const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  const actionKeys = new Set(['Space', 'KeyQ', 'KeyE', 'KeyB', 'KeyR', 'KeyT', 'KeyC', 'ShiftLeft', 'ShiftRight',
    'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8']);
  const controls = new Set([...movementKeys, ...actionKeys]);
  const quest = byId('quest');
  const hint = byId('hint');
  const notice = byId('notice');
  const health = byId('health');
  const coins = byId('coins');

  function saveProgress() {
    if (online) return;
    try {
      localStorage.setItem(saveKey, JSON.stringify({
        race: world.race, chapter: world.chapter, carried: world.carried, bank: world.bank, gear: world.gear,
        piles: world.piles, chronicle: chronicleSave(world)
      }));
    } catch {
      storageAvailable = false;
    }
  }

  function updateResume() {
    if (online) return;
    const save = getSave();
    resume.hidden = !save;
    if (save) resume.textContent = 'Continue as ' + save.race[0].toUpperCase() + save.race.slice(1);
  }

  async function start(race, progress, continuing = false) {
    const existing = online ? null : getSave();
    if (!continuing && existing && !window.confirm('Start a new journey and replace your saved character?')) return;
    for (const choice of choices) choice.disabled = true;
    loading.hidden = false;
    loading.textContent = 'Preparing your character…';
    try {
      const nextWorld = online ? await client.join(race) : createWorld(race, progress);
      race = nextWorld.race;
      if (!heroes.has(race)) heroes.set(race, buildModel('gg-race-' + race));
      for (const index of nextWorld.enemies.keys()) {
        enemyModel(encounterIndex(nextWorld), index);
      }
      world = nextWorld;
      if (!online) attachChronicle(world, progress?.chronicle);
      if (world.chronicle) {
        skyPhase = world.chronicle.phase || 0;
        spores.hidden = !world.chronicle.rain;
        byId('weather').textContent = spores.hidden ? 'Clear' : 'Spores';
        applySky();
      }
      panel = '';
      panelStamp = '';
      renderedPositions.delete(heroes.get(race));
      target = undefined;
      playing = true;
      yaw = 0;
      followHeight = 3.7;
      title.hidden = true;
      hud.hidden = false;
      saveProgress();
    } catch (error) {
      console.error(error);
      loading.textContent = online ? 'Could not enter MoonRock. ' + error.message : 'The character models could not load. Reload the page to try again.';
    } finally {
      for (const choice of choices) choice.disabled = false;
    }
  }

  function showTitle() {
    if (online && playing && !isSafe(world.player)) {
      world.notice = 'Return to the city to leave the realm safely.';
      return;
    }
    playing = false;
    panel = '';
    panelStamp = '';
    byId('overlay').hidden = true;
    keys.clear();
    pressed.clear();
    hud.hidden = true;
    title.hidden = false;
    loading.hidden = true;
    updateResume();
  }

  function press(key) {
    if (!keys.has(key)) pressed.add(key);
    keys.add(key);
  }

  for (const choice of choices) {
    choice.addEventListener('click', () => start(choice.dataset.race));
    choice.disabled = false;
  }
  resume.addEventListener('click', () => {
    const save = getSave();
    if (save) start(save.race, save, true);
  });
  const panelKeys = { KeyJ: 'journal', KeyH: 'help', KeyI: 'hero', KeyN: 'codex', KeyG: 'services', KeyP: 'pause', KeyM: 'map' };
  byId('menu').addEventListener('click', () => {
    panel = panel === 'pause' ? '' : 'pause';
    panelStamp = '';
  });
  for (const control of document.querySelectorAll('[data-panel]')) {
    control.addEventListener('click', () => {
      panel = panel === control.dataset.panel ? '' : control.dataset.panel;
      panelStamp = '';
    });
  }
  byId('hour').addEventListener('click', () => {
    skyPhase = (skyPhase + 1) % phases.length;
    applySky();
  });
  byId('weather').addEventListener('click', toggleRain);
  byId('mute').addEventListener('click', () => {
    byId('mute').textContent = audio.toggle() ? 'Sound off' : 'Sound';
  });
  byId('overlay-actions').addEventListener('click', event => {
    const act = event.target.closest('[data-act]')?.dataset.act;
    if (!act || !world) return;
    if (act === 'wipe') {
      if (online || !window.confirm('Erase this character from this browser?')) return;
      localStorage.removeItem(saveKey);
      panel = '';
      showTitle();
      return;
    }
    if (act === 'title') {
      panel = '';
      showTitle();
      return;
    }
    if (act === 'close') panel = '';
    else if (act === 'save') {
      saveProgress();
      world.notice = storageAvailable ? 'Chronicle saved in this browser.' : 'This browser could not store the chronicle.';
    } else if (act.startsWith('travel:')) travelTo(world, act.slice(7));
    else if (act.startsWith('deposit:')) {
      const id = act.slice(8);
      const count = transferBank(world.carried, world.bank, id);
      world.notice = count ? 'Deposited ' + items[id].name + ' in the town bank.' : 'Nothing to deposit.';
    } else if (act.startsWith('withdraw:')) {
      const id = act.slice(9);
      const count = transferBank(world.bank, world.carried, id);
      world.notice = count ? 'Withdrew ' + items[id].name + '.' : 'Nothing to withdraw.';
    } else if (act.startsWith('equip:')) equipItem(world, act.slice(6));
    else if (act.startsWith('unequip:')) unequipItem(world, act.slice(8));
    else if (act.startsWith('use:')) useItem(world, act.slice(4));
    else if (act.startsWith('sell:')) {
      const id = act.slice(5);
      const price = sellItem(world.carried, id);
      world.notice = price ? 'Sold ' + items[id].name + ' for +' + price + ' moonstone.' : 'Nothing to sell.';
    }
    else if (!online) useService(world, act);
    if (!online) saveProgress();
    panelStamp = '';
  });
  window.addEventListener('keydown', event => {
    if (!playing) return;
    if (event.code === 'Escape' || panelKeys[event.code]) {
      event.preventDefault();
      const next = event.code === 'Escape' ? (panel ? '' : 'pause') : panelKeys[event.code];
      panel = panel === next ? '' : next;
      panelStamp = '';
      return;
    }
    if (event.code === 'KeyL' || event.code === 'KeyK') {
      event.preventDefault();
      if (event.repeat || panel) return;
      if (event.code === 'KeyL') {
        skyPhase = (skyPhase + 1) % phases.length;
        applySky();
      } else toggleRain();
      return;
    }
    if (panel) return;
    if (!controls.has(event.code) || event.target instanceof HTMLButtonElement && event.code === 'Space') return;
    event.preventDefault();
    press(event.code);
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => {
    keys.clear();
    pressed.clear();
  });

  for (const button of document.querySelectorAll('[data-key]')) {
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      press(button.dataset.key);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(type, () => keys.delete(button.dataset.key));
    }
    button.addEventListener('click', event => {
      if (event.detail === 0 && actionKeys.has(button.dataset.key)) pressed.add(button.dataset.key);
    });
  }

  canvas.addEventListener('pointerdown', event => {
    if (!playing || drag) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    yaw -= (event.clientX - drag.x) * .009;
    followHeight = Math.max(2.4, Math.min(8, followHeight + (event.clientY - drag.y) * .025));
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  window.addEventListener('resize', () => engine.resize());

  function tickWorld() {
    const horizontal = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    const vertical = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
    const chapter = world.chapter;
    const hunt = world.hunt;
    const previousPlayer = world.player;
    const previousPileCount = world.piles.length;
    const revision = world.chronicle?.revision;
    let rawStrike = false;
    let rawSpecial = false;
    let skillCast = null;
    for (const entry of BAR) {
      if (!pressed.has('Digit' + entry.key)) continue;
      if (entry.id === 'strike') rawStrike = true;
      else if (entry.id === 'special') rawSpecial = true;
      else if (!skillCast) skillCast = entry.id;
    }
    const raw = {
      x: -horizontal * Math.cos(yaw) + vertical * Math.sin(yaw),
      z: horizontal * Math.sin(yaw) + vertical * Math.cos(yaw),
      attack: keys.has('Space') || pressed.has('Space') || rawStrike,
      special: pressed.has('KeyQ') || rawSpecial,
      skill: skillCast,
      interact: pressed.has('KeyE'), bank: pressed.has('KeyB'), withdraw: pressed.has('KeyR'), craft: pressed.has('KeyC'), dodge: pressed.has('ShiftLeft') || pressed.has('ShiftRight')
    };
    const before = world.chronicle ? chronicleBefore(world) : null;
    const input = before ? chronicleInput(world, raw) : raw;
    if (online) {
      if (pressed.has('KeyT')) {
        target = target ? undefined : world.peers
          .filter(peer => canFight(world.player, peer) && distance(world.player, peer) <= 18)
          .sort((a, b) => distance(world.player, a) - distance(world.player, b))[0]?.id;
      }
      client.tick({ ...input, target }, next => {
        if (!playing) return;
        world = next;
        if (target && !world.peers.some(peer => peer.id === target && canFight(world.player, peer))) target = undefined;
      }, error => {
        playing = false;
        showTitle();
        loading.hidden = false;
        loading.textContent = error.message;
      });
      pressed.clear();
      return;
    }
    stepWorld(world, input, tick);
    if (before) chronicleAfter(world, before, tick, input);
    if (chapter !== world.chapter || hunt !== world.hunt || previousPlayer !== world.player || previousPileCount !== world.piles.length ||
        input.bank || input.withdraw || input.craft || world.chronicle && world.chronicle.revision !== revision) saveProgress();
    pressed.clear();
  }

  const animState = new WeakMap();
  function pose(model, actor, animation, elapsed, dt = 0, extras = {}) {
    let x = actor.x;
    let z = actor.z;
    const previous = renderedPositions.get(model);
    if (previous && distance(previous, actor) < 6) {
      const blend = 1 - Math.exp(-dt * (online ? 24 : 18));
      x = previous.x + (x - previous.x) * blend;
      z = previous.z + (z - previous.z) * blend;
    }
    const rendered = { x, z };
    renderedPositions.set(model, rendered);
    ensureShadow(model, extras.shadow || 1);
    const baseScale = extras.scale || 1;
    const hurtPulse = actor.hurt > 0 ? 1 + Math.min(.1, actor.hurt * .3) : 1;
    model.root.position.set(x, heightAt(x, z) + (extras.bob || 0), z);
    model.root.rotation.y = actor.yaw;
    model.root.scaling.setAll(baseScale * hurtPulse);
    let state = animState.get(model);
    if (!state) {
      state = { name: animation, time: elapsed, weight: 0 };
      animState.set(model, state);
    }
    const crossing = state.name !== animation;
    if (crossing) {
      state.blend = { name: state.name, time: state.time, weight: 1 };
      state.name = animation;
      state.time = elapsed;
    } else {
      state.time = elapsed;
    }
    if (state.blend) {
      state.blend.weight = Math.max(0, state.blend.weight - dt * 7);
      if (state.blend.weight <= 0) state.blend = null;
    }
    model.animate(elapsed, animation, state.blend ? { blend: state.blend, ...extras.anim } : extras.anim);
    return rendered;
  }

  function label(element, content) {
    if (element && element.textContent !== content) element.textContent = content;
  }

  function renderPanel() {
    const overlay = byId('overlay');
    if (!playing || !panel) {
      overlay.hidden = true;
      panelStamp = '';
      return;
    }
    const chronicle = world.chronicle;
    const stamp = [panel, world.chapter, world.hunt, chronicle?.revision, chronicle?.xp, chronicle?.line,
      world.carried.moonstone, world.carried.fang, world.carried.blade, world.carried.crown, world.carried.relic,
      world.carried.hide, world.carried.plate, world.carried.mail, world.carried.ring, world.carried.amulet, world.carried.charm,
      world.bank.moonstone, world.bank.fang, world.bank.blade, world.bank.crown, world.bank.relic,
      world.gear?.weapon, world.gear?.armor, world.gear?.jewelry].join('|');
    if (stamp === panelStamp) {
      overlay.hidden = false;
      return;
    }
    panelStamp = stamp;
    overlay.hidden = false;
    const titles = { pause: 'Menu', map: 'Waystones', journal: 'Journal', hero: 'Hero', codex: 'Codex', help: 'Help', services: 'Town services' };
    byId('overlay-title').textContent = titles[panel] || 'MoonRock';
    const body = byId('overlay-body');
    const actions = byId('overlay-actions');
    body.replaceChildren();
    actions.replaceChildren();
    const para = text => {
      const node = document.createElement('p');
      node.textContent = text;
      body.append(node);
    };
    const act = (id, text) => {
      const node = document.createElement('button');
      node.type = 'button';
      node.dataset.act = id;
      node.textContent = text;
      actions.append(node);
    };
    act('close', 'Close');
    if (panel === 'pause') {
      para(online ? 'Leave the realm from inside a town. Outside a ward, the road keeps whatever you carried.' : 'The chronicle is stored in this browser.');
      if (!online) act('save', 'Save now');
      act('title', online ? 'Leave realm' : 'Title menu');
      if (!online) act('wipe', 'Erase character');
    } else if (panel === 'help') {
      for (const line of helpLines) para(line);
      const link = document.createElement('a');
      link.href = 'guide.html';
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = 'Open the field guide';
      body.append(link);
    } else if (panel === 'journal') {
      for (const row of journalEntries(world)) para(row.title + ' — ' + row.detail);
    } else if (panel === 'hero') {
      for (const line of heroLines(world)) para(line);
      para('Equip gear from the pack. Equipped pieces show on your body and stay through death.');
      for (const slot of slots) {
        const worn = world.gear?.[slot];
        if (worn) act('unequip:' + slot, 'Unequip ' + items[worn].name);
      }
      for (const id of Object.keys(items)) {
        if (!items[id].slot || !world.carried[id]) continue;
        act('equip:' + id, 'Equip ' + items[id].name);
      }
      for (const id of Object.keys(items)) {
        if (!items[id].heal || !world.carried[id]) continue;
        act('use:' + id, 'Eat ' + items[id].name + ' (+' + items[id].heal + ')');
      }
      if (townAt(world.player)) {
        para('Move one stack between the pack and the bank. Sell trophies for moonstone.');
        for (const id of Object.keys(items)) {
          if (world.carried[id]) act('deposit:' + id, 'Deposit ' + items[id].name);
          if (world.bank[id]) act('withdraw:' + id, 'Withdraw ' + items[id].name);
          if (world.carried[id] && items[id].value) act('sell:' + id, 'Sell ' + items[id].name + ' +' + items[id].value);
        }
      }
    } else if (panel === 'codex') {
      for (const entry of codexEntries(world)) para((entry.unlocked ? '' : 'Sealed · ') + entry.title + ' — ' + entry.detail);
    } else if (panel === 'map') {
      para('Cyan rings are town wards. Gold is the shrine in front of you. Amber dots are wild landmarks. A red dot is Nix’s mark.');
      if (!chronicle) para('Waystone travel belongs to the single-player chronicle.');
      else if (!townAt(world.player)) para('Step into a town. The waystones answer there.');
      else {
        const places = destinations(world);
        if (!places.length) para('Visit another town, or clear a shrine, and the stones will know the way.');
        for (const place of places) act('travel:' + place.id, place.label);
      }
    } else if (panel === 'services') {
      if (!chronicle) para('Mounts, meals, and Nix’s mark live in the single-player chronicle. The realm shares the fights, the loot, and the bank.');
      else if (!townAt(world.player)) para('Step into a warded town. The services answer there.');
      else for (const service of serviceList(world)) act(service.id, service.label);
    }
  }

  updateResume();
  loading.hidden = true;
  window.__engine = engine;
  window.__scene = scene;
  engine.runRenderLoop(() => {
    const dt = Math.min(.08, engine.getDeltaTime() / 1000);
    time += dt;
    for (const [index, model] of townsfolk.entries()) {
      const mood = index % 4 === 0 ? 'crouch' : index % 4 === 1 ? 'walk' : index % 4 === 2 ? 'idle' : 'block';
      model.animate(time * (.85 + index * .03) + index, mood);
    }
    victoryT = Math.max(0, victoryT - dt);
    if (playing && !panel) {
      accumulator += dt;
      while (accumulator >= tick) {
        tickWorld();
        accumulator -= tick;
      }
    } else if (playing && panel && online) {
      client.tick({ x: 0, z: 0 }, next => { if (playing) world = next; }, realmError);
      accumulator = 0;
    } else {
      accumulator = 0;
    }
    for (const [race, model] of heroes) model.root.setEnabled(playing && race === world.race);
    for (const [key, model] of bodies) {
      const [chapter, index] = key.split(':').map(Number);
      const enemy = playing && chapter === encounterIndex(world) && world.enemies[index];
      model.root.setEnabled(Boolean(enemy && (enemy.hp > 0 || enemy.deadFor < 2)));
    }
    for (const ring of warnings) ring.setEnabled(false);
    updateSites(time, world?.chapter ?? 0, skyPhase);
    const skyMix = 1 - Math.exp(-dt * 2.5);
    const skyTarget = phases[skyPhase];
    scene.clearColor.r += (skyTarget.clear.r - scene.clearColor.r) * skyMix;
    scene.clearColor.g += (skyTarget.clear.g - scene.clearColor.g) * skyMix;
    scene.clearColor.b += (skyTarget.clear.b - scene.clearColor.b) * skyMix;
    scene.clearColor.a += (skyTarget.clear.a - scene.clearColor.a) * skyMix;
    scene.fogColor.r += (skyTarget.fog.r - scene.fogColor.r) * skyMix;
    scene.fogColor.g += (skyTarget.fog.g - scene.fogColor.g) * skyMix;
    scene.fogColor.b += (skyTarget.fog.b - scene.fogColor.b) * skyMix;
    sky.intensity += (skyTarget.hemi - sky.intensity) * skyMix;
    sun.intensity += (skyTarget.sun - sun.intensity) * skyMix;
    if (flashT > 0) {
      flashT = Math.max(0, flashT - dt * 1.8);
      flashEl.style.opacity = flashT.toFixed(3);
    }
    for (const slot of floaters) {
      if (slot.life <= 0 || !playing) {
        slot.life = 0;
        slot.el.style.display = 'none';
        continue;
      }
      slot.life -= dt;
      const point = projectToScreen(slot.x, slot.y + (.9 - slot.life) * 1.4, slot.z);
      if (!point) {
        slot.el.style.display = 'none';
        continue;
      }
      slot.el.style.display = 'block';
      slot.el.style.left = point.x + 'px';
      slot.el.style.top = point.y + 'px';
      slot.el.style.opacity = Math.max(0, slot.life / .9).toFixed(2);
    }
    const currentPeers = new Map(playing ? world.peers?.map(peer => [peer.id, peer]) : []);
    for (const [id, model] of peers) {
      if (currentPeers.has(id)) continue;
      model.root.dispose();
      peers.delete(id);
    }
    for (const [id, peer] of currentPeers) {
      if (!peers.has(id)) peers.set(id, buildModel('gg-race-' + peer.race));
      const action = peer.dodge ? 'dodge' : peer.attack ? (peer.casting ? 'attack_heavy' : 'attack_melee') : peer.hurt ? 'hurt' : peer.moving ? 'run' : 'idle';
      pose(peers.get(id), peer, action, peer.dodge ? .24 - peer.dodge : peer.attack ? .48 - peer.attack : time, dt, { anim: { cls: peer.race === 'dwarf' ? 'tank' : peer.race === 'elf' ? 'mage' : 'warrior' } });
    }
    const piles = new Map(playing ? world.piles.map((pile, index) => [pile.id ?? index + ':' + pile.x + ':' + pile.z, pile]) : []);
    for (const [pile, marker] of markers) {
      if (piles.has(pile)) continue;
      marker.dispose();
      markers.delete(pile);
    }
    for (const [key, pile] of piles) {
      if (!markers.has(key)) {
        const marker = MeshBuilder.CreateBox('Loot bundle', { size: .45 }, scene);
        marker.material = lootPaint;
        marker.position.set(pile.x, heightAt(pile.x, pile.z) + .35, pile.z);
        markers.set(key, marker);
      }
      const bundle = markers.get(key);
      bundle.rotation.y = time * 1.4;
      bundle.position.y = heightAt(pile.x, pile.z) + .38 + Math.sin(time * 3 + pile.x) * .07;
    }

    if (playing) {
      const { player } = world;
      const marks = world.chronicle?.mark?.hp > 0 ? [{ x: world.chronicle.mark.x, z: world.chronicle.mark.z, color: '#ff6b4a', boss: true }] : [];
      drawAtlas(player, encounterIndex(world), marks);
      const marked = world.chronicle?.mark;
      markModel.root.setEnabled(Boolean(marked?.hp > 0));
      if (marked?.hp > 0) {
        const markAction = marked.hurt ? 'hurt' : marked.moving ? 'move' : marked.windup > 0 ? 'attack' : 'idle';
        pose(markModel, marked, markAction, marked.windup > 0 ? .85 - marked.windup : time, dt, { shadow: 1.2 });
      }
      const kit = races[world.race];
      const specialAnimation = world.race === 'elf' ? 'cast_spell' : world.race === 'dwarf' ? 'attack_heavy' : 'attack_up';
      const hero = heroes.get(world.race);
      if (hero.setGear) hero.setGear(world.gear);
      const mountBob = world.mount ? Math.sin(time * 10) * .06 : 0;
      const stride = player.moving ? (world.mount || Number(world.haste) > 1.05 ? 'run' : 'walk') : 'idle';
      const action = player.dodge ? 'dodge' : player.attack ? (player.casting ? specialAnimation : 'attack_melee') :
        player.hurt ? 'hurt' : victoryT > 0 ? 'victory' : stride;
      const heroCls = world.race === 'dwarf' ? 'tank' : world.race === 'elf' ? 'mage' : 'warrior';
      const attackPhase = player.attack > 0 ? 1 - player.attack / .48 : player.dodge > 0 ? 1 - player.dodge / .24 : undefined;
      const view = pose(hero, player, action, player.dodge ? .24 - player.dodge : player.attack ? .48 - player.attack : time, dt, {
        bob: mountBob,
        anim: { cls: heroCls, race: world.race, phase: attackPhase }
      });
      for (const [index, enemy] of world.enemies.entries()) {
        if (!enemy.hp && enemy.deadFor >= 2) continue;
        const action = enemyAction(enemy.id, enemy);
        const phase = !enemy.hp ? enemy.deadFor : enemy.windup > 0 ? .85 - enemy.windup : time + index;
        const model = enemyModel(encounterIndex(world), index);
        model.root.setEnabled(true);
        if (model.setGear) model.setGear(enemyGear(enemy));
        const kindScale = enemyKinds[enemy.id]?.scale || 1;
        const enemyView = pose(model, enemy, action, phase, dt, { scale: kindScale, shadow: kindScale });
        if (!enemy.hp && enemy.deadFor > .45) {
          const sink = Math.min(1.1, (enemy.deadFor - .45) * 1.15);
          model.root.position.y -= sink;
          model.root.scaling.setAll(Math.max(.28, kindScale * (1 - sink * .45)));
        }
        if (enemy.hp > 0 && enemy.windup > 0) {
          const ring = warnings[index];
          ring.position.set(enemyView.x, heightAt(enemyView.x, enemyView.z) + .15, enemyView.z);
          const pulse = 1 + Math.sin(time * 18) * .08;
          ring.scaling.set((enemy.reach + .25) * pulse, 1, (enemy.reach + .25) * pulse);
          ring.setEnabled(true);
        }
        const foeKey = encounterIndex(world) + ':' + index;
        const was = foeHp.get(foeKey);
        if (was !== undefined && enemy.hp < was && enemy.hp > 0) {
          spawnFloater(enemyView.x, heightAt(enemyView.x, enemyView.z) + 1.7, enemyView.z, '' + Math.max(1, Math.ceil(was - enemy.hp)), false);
        }
        foeHp.set(foeKey, enemy.hp);
      }
      camBob += ((player.moving ? .12 : 0) - camBob) * Math.min(1, dt * 6);
      shakeT = Math.max(0, shakeT - dt * 2.4);
      const shake = shakeT * shakeT * .9;
      const shakeX = shake > 0 ? (Math.random() - .5) * shake : 0;
      const shakeY = shake > 0 ? (Math.random() - .5) * shake : 0;
      const altitude = heightAt(view.x, view.z);
      const camHeight = followHeight + camBob * Math.sin(time * 9) + mountBob;
      camera.position.set(view.x - Math.sin(yaw) * 6.7 + shakeX, altitude + camHeight + shakeY, view.z - Math.cos(yaw) * 6.7);
      camera.setTarget(new Vector3(view.x + Math.sin(yaw) * 2.8, altitude + 1.1 + mountBob * .5, view.z + Math.cos(yaw) * 2.8));
      if (player.attack > 0) {
        const swing = 1 - player.attack / .48;
        const reach = 1.1 + swing * 1.4;
        swingTrail.setEnabled(true);
        swingTrail.position.set(
          view.x + Math.sin(player.yaw + swing * 1.4 - .4) * reach,
          altitude + 1.1 + Math.sin(swing * Math.PI) * .35,
          view.z + Math.cos(player.yaw + swing * 1.4 - .4) * reach
        );
        swingTrail.scaling.setAll(.45 + swing * .9);
        trailPaint.alpha = .65 * (1 - swing);
      } else swingTrail.setEnabled(false);
      dustClock += dt;
      if (player.moving && dustClock > .09) {
        dustClock = 0;
        const puff = dustPuffs.find(entry => entry.life <= 0) || dustPuffs[0];
        puff.life = .45;
        puff.x = view.x - Math.sin(player.yaw) * .2;
        puff.z = view.z - Math.cos(player.yaw) * .2;
        puff.mesh.setEnabled(true);
      }
      for (const puff of dustPuffs) {
        if (puff.life <= 0) {
          puff.mesh.setEnabled(false);
          continue;
        }
        puff.life -= dt;
        const grow = 1 - puff.life / .45;
        puff.mesh.position.set(puff.x, altitude + .12 + grow * .25, puff.z);
        puff.mesh.scaling.setAll(.6 + grow * 1.4);
        dustPaint.alpha = .35 * (puff.life / .45);
      }
      const remaining = world.enemies.filter(enemy => enemy.hp > 0).length;
      const site = chapters[encounterIndex(world)];
      const region = regionOf(player.x, player.z);
      label(byId('location'), region.name + ' · ' + (site ? (world.complete ? 'Hunt' : (world.chapter + 1) + '/' + chapters.length) : '4/4'));
      label(quest, site?.name ?? 'Guardian of MoonRock');
      label(hint, !site ? 'Campaign complete. Interact at any shrine to start another hunt.' :
        world.active ? 'Defeat the attackers · ' + remaining + ' remaining' :
        distance(player, site) <= 4 ? site.interaction : site.hint + ' (' + Math.ceil(distance(player, site)) + ' m)');
      const guide = guideTarget(world);
      const guideDist = guide ? Math.hypot(guide.x - player.x, guide.z - player.z) : Infinity;
      waypoint.setEnabled(Boolean(guide) && !panel && guideDist > 3.5);
      if (guide) {
        waypoint.position.set(guide.x, heightAt(guide.x, guide.z) + 2.6 + Math.sin(time * 3) * .25, guide.z);
        waypoint.rotation.y = time * 2;
      }
      const maximum = maxHealth(world);
      const bar = byId('hp-bar');
      bar.max = maximum;
      bar.value = Math.max(0, Math.ceil(player.hp));
      bar.classList.toggle('low', player.hp > 0 && player.hp / maximum < .35);
      label(health, 'Health ' + Math.ceil(player.hp) + ' / ' + maximum);
      const spiritBar = byId('spirit-bar');
      spiritBar.max = SPIRIT_MAX;
      spiritBar.value = Math.max(0, Math.floor(world.spirit ?? SPIRIT_MAX));
      label(byId('spirit'), 'Spirit ' + Math.max(0, Math.ceil(world.spirit ?? SPIRIT_MAX)) + ' / ' + SPIRIT_MAX);
      for (const slot of skillSlots) {
        let cd = 0;
        if (slot.entry.id === 'special') cd = player.special;
        else if (slot.skill) cd = world.skillCd?.[slot.entry.id] ?? 0;
        const afford = !slot.skill || (world.spirit ?? SPIRIT_MAX) >= slot.skill.cost;
        slot.el.classList.toggle('off', cd > 0 || !afford);
        if (cd > 0) {
          slot.cool.hidden = false;
          slot.cool.textContent = Math.ceil(cd);
        } else slot.cool.hidden = true;
      }
      label(byId('renown'), world.chronicle ? 'Renown ' + world.chronicle.level : (online ? 'Shared realm' : ''));
      label(byId('side'), sideGoal(world));
      label(byId('prompt'), promptFor(world));
      label(byId('coach'), coachLine(world));
      const talking = world.chronicle?.speaker;
      byId('talk').hidden = !talking;
      if (talking) {
        label(byId('talk-name'), npcs.find(npc => npc.id === talking)?.name || '');
        label(byId('talk-line'), world.chronicle.line);
      }
      if (player.attack > lastAttack) audio.play(player.casting ? 'special' : 'swing');
      if (lastHp >= 0 && player.hp < lastHp - .4) {
        audio.play('hurt');
        flashT = .6;
        shakeT = .45;
        spawnFloater(view.x, altitude + 2.1, view.z, '-' + Math.max(1, Math.ceil(lastHp - player.hp)), true);
      }
      if (world.chapter > lastChapter) {
        audio.play('clear');
        victoryT = 1.8;
      }
      lastAttack = player.attack;
      lastHp = player.hp;
      lastChapter = world.chapter;
      for (const cue of takeEvents(world)) audio.play(cue);
      label(byId('ability'), kit.ability + (player.special ? ' · ' + Math.ceil(player.special) + 's' : ' · ready'));
      const town = townAt(player);
      const describe = container => Object.keys(items).filter(id => container[id]).map(id => items[id].name + ' ×' + container[id]).join(', ') || 'empty';
      const bonus = gearDamage(world.carried, world.gear);
      const worn = slots.map(slot => world.gear?.[slot] && items[world.gear[slot]].name).filter(Boolean).join(' · ');
      label(coins, 'Pack: ' + describe(world.carried) + (bonus ? ' · +' + bonus + ' dmg' : '') + (worn ? ' · ' + worn : ''));
      label(byId('risk'), town ? 'Protected · ' + town.name : 'Wilderness · full loot');
      byId('risk').dataset.danger = String(!town);
      label(byId('bank'), town ? 'Bank: ' + describe(world.bank) : '');
      const nearLoot = world.piles.find(pile => distance(pile, player) <= 3);
      label(byId('loot-prompt'), nearLoot ? 'Interact to loot ' + nearLoot.label : '');
      if (online) {
        const selected = currentPeers.get(target);
        label(byId('opponent'), selected ? 'Target: ' + selected.race + ' · ' + Math.ceil(selected.hp) + ' HP' :
          currentPeers.size + ' nearby · T to target in the wilderness');
      }
      label(notice, storageAvailable ? world.notice : [world.notice, 'Browser storage is unavailable.'].filter(Boolean).join(' '));
    } else {
      markModel.root.setEnabled(false);
      swingTrail.setEnabled(false);
      waypoint.setEnabled(false);
      for (const puff of dustPuffs) puff.mesh.setEnabled(false);
      camera.position.set(-14 + Math.sin(time * .13) * 2.5, 11, -18);
      camera.setTarget(new Vector3(4, 6, 48));
    }
    renderPanel();
    scene.render();
  });
}

try {
  boot();
} catch (error) {
  console.error(error);
  loading.textContent = 'MoonRock could not start. This game needs a browser with WebGL enabled.';
}






