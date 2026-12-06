import { Color3, Color4, DirectionalLight, Engine, HemisphericLight, MeshBuilder, Scene, StandardMaterial, UniversalCamera, Vector3 } from '../gravegain3dC/vendor/babylon-arena.js';
import { buildLandscape } from './landscape.js';
import { createModelLibrary } from './models.js';
import { createWorld, distance, encounterIndex, heightAt, maxHealth, races, stepWorld } from './simulation.js';
import { chapters, questPoints } from './campaign.js';
import { PLACES, REGION_AIR, regionOf } from './world.js';
import { canFight, equipItem, gearDamage, isSafe, items, itemWeight, itemWorth, pileBeam, sellItem, slots, townAt, transferBank, unequipItem } from './loot.js';
import { createRealmClient } from './realm-client.js';
import { atlasPlaces, createAtlas, createAtlasPanel, waypointBearing } from './atlas.js';
import { createAudio } from './audio.js';
import { PETS, enemyAction, enemyGear, enemyKinds, enemyModelId, bossOf, enemyLabel } from './enemies.js';
import { BAR, SKILLS, SPIRIT_MAX } from './skills.js';
import {
  MATERIALS, RECIPES, attachProfessions, canCraft, craftRecipe, gatherNode,
  nearestNode, professionsSave, skillSummary, stepProfessions, totalLevel, useElixir
} from './professions.js';
import {
  TALENT_TREES, attachTalents, availableTalentPoints, respecTalents,
  spendTalent, talentMods, talentsSave
} from './talents.js';
import {
  WORLD_BOSSES, assignSlayerTask, attachWilderness, nearestEngagedFoe, setActivePet, skipSlayerTask,
  stepWilderness, triggerWorldEvent, wildernessSave
} from './wilderness.js';
import {
  ACHIEVEMENTS, CONTRACTS, DUNGEONS, TITLES, achievementPoints, activitiesSave,
  atClueSpot, attachActivities, checkAchievements, claimClue, claimDaily, completeContract,
  currentClueTarget, dailyChallenge, dailyProgress, dailyText, digClue, setTitle, startDungeon, stepDungeon, unlockedTitles
} from './activities.js';
import {
  attachChronicle, chronicleAfter, chronicleBefore, chronicleInput, chronicleSave, coachLine, codexEntries,
  describeTarget, destinations, facing, helpLines, heroLines, journalEntries, mounts, npcs, promptFor, serviceList, sideGoal,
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
  const navigation = byId('navigation');
  const navigationArrow = byId('navigation-arrow');
  const navigationName = byId('navigation-name');
  const navigationDistance = byId('navigation-distance');
  let trackedPlace = null;
  let selectedPlace = null;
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
  function castShadow(model) {
    try {
      const fx = updateSites.fx;
      if (!fx || !model?.root?.getChildMeshes) return;
      for (const mesh of model.root.getChildMeshes()) fx.addCaster(mesh);
    } catch {}
  }
  const townsfolk = npcs.map(npc => {
    const model = buildModel('gg-race-' + npc.race);
    model.root.position.set(npc.x, heightAt(npc.x, npc.z), npc.z);
    model.root.rotation.y = facing(npc);
    ensureShadow(model, 1);
    castShadow(model);
    return model;
  });
  const markModel = buildModel('gg-enemy-tomb-spider');
  markModel.root.setEnabled(false);
  castShadow(markModel);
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
  const zoneEl = byId('zone');
  const zoneNameEl = zoneEl?.querySelector('strong');
  const zoneBlurbEl = zoneEl?.querySelector('small');
  let zoneRegion = '';
  let zoneT = 0;
  let highFx = true;
  let packOpen = false;
  let bankOpen = false;
  byId('coins').addEventListener('click', () => { packOpen = !packOpen; });
  byId('bank').addEventListener('click', () => { bankOpen = !bankOpen; });
  function applySky() {
    const phase = phases[skyPhase];
    scene.clearColor = phase.clear;
    scene.fogColor = phase.fog;
    sky.intensity = phase.hemi;
    sun.intensity = phase.sun;
    const hourBtn = byId('hour');
    if (hourBtn) hourBtn.textContent = phase.name;
    if (world?.chronicle) world.chronicle.phase = skyPhase;
  }
  function toggleRain() {
    spores.hidden = !spores.hidden;
    const weatherBtn = byId('weather');
    if (weatherBtn) weatherBtn.textContent = spores.hidden ? 'Clear' : 'Spores';
    if (world?.chronicle) world.chronicle.rain = !spores.hidden;
  }
  function realmError(error) {
    playing = false;
    showTitle();
    loading.hidden = false;
    loading.textContent = error.message;
  }
  const heroes = new Map();
  let mountModel = null;
  let mountKind = null;
  const bodies = new Map();
  const peers = new Map();
  const renderedPositions = new WeakMap();
  let target;
  const warningPaint = new StandardMaterial('Attack warning', scene);
  warningPaint.emissiveColor = new Color3(1, .2, .08);
  const lootPaint = new StandardMaterial('Ground loot', scene);
  lootPaint.emissiveColor = new Color3(1, .66, .18);
  const beamPaint = new StandardMaterial('Loot beam', scene);
  beamPaint.emissiveColor = new Color3(1, .8, .3);
  beamPaint.alpha = .35;
  beamPaint.disableLighting = true;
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
  const objectiveColor = new Color3(1, .84, .35);
  const waypointColor = new Color3(.62, 1, .89);
  guidePaint.emissiveColor = objectiveColor;
  guidePaint.disableLighting = true;
  const waypoint = MeshBuilder.CreateCylinder('Objective waypoint', { diameterTop: 0, diameterBottom: .55, height: .9, tessellation: 4 }, scene);
  waypoint.material = guidePaint;
  const clickPaint = new StandardMaterial('Click marker', scene);
  clickPaint.emissiveColor = new Color3(1, .95, .6);
  clickPaint.disableLighting = true;
  const clickDisc = MeshBuilder.CreateTorus('Click marker', { diameter: 1, thickness: .09, tessellation: 20 }, scene);
  clickDisc.material = clickPaint;
  clickDisc.isPickable = false;
  clickDisc.setEnabled(false);
  let clickFade = 0;

  const enemyHitAreas = [];
  const clickRange = 80;

  function addEnemyHitArea(enemy, view, scale, source, index, encounter) {
    if (enemy.hp <= 0 || distance(world.player, enemy) > clickRange || isSafe(enemy)) return;
    enemyHitAreas.push({ view, scale, target: { kind: 'enemy', source, index, encounter, enemy } });
  }

  function resolveClickTarget(sx, sy, touch) {
    const player = world.player;
    let hostile = null;
    let bestScore = Infinity;
    for (const { view, scale, target } of enemyHitAreas) {
      const ground = heightAt(view.x, view.z);
      const feet = projectToScreen(view.x, ground, view.z);
      const head = projectToScreen(view.x, ground + 2.2 * scale, view.z);
      if (!feet || !head) continue;
      const height = Math.abs(feet.y - head.y);
      const centerX = (feet.x + head.x) / 2;
      const centerY = (feet.y + head.y) / 2;
      const score = Math.hypot((sx - centerX) / Math.max(touch ? 35 : 26, height * .4),
        (sy - centerY) / (height / 2 + (touch ? 24 : 16)));
      if (score <= 1 && score < bestScore) {
        hostile = target;
        bestScore = score;
      }
    }
    if (hostile) return hostile;
    let best = null;
    let bestPx = 46;
    const consider = (point, make) => {
      if (!point) return;
      const d = Math.hypot(point.x - sx, point.y - sy);
      if (d < bestPx) {
        bestPx = d;
        best = make();
      }
    };
    for (const npc of npcs) {
      if (distance(npc, player) > 80) continue;
      consider(projectToScreen(npc.x, heightAt(npc.x, npc.z) + 1.4, npc.z), () => ({ kind: 'npc', id: npc.id }));
    }
    for (const pile of world.piles) {
      if (distance(pile, player) > 80) continue;
      consider(projectToScreen(pile.x, heightAt(pile.x, pile.z) + .5, pile.z), () => ({ kind: 'loot', pile }));
    }
    if (best) return best;
    const pick = scene.pick(sx, sy, mesh => mesh.name === 'MoonRock heath');
    if (pick?.hit && pick.pickedPoint) {
      const x = Math.max(-478, Math.min(478, pick.pickedPoint.x));
      const z = Math.max(-478, Math.min(478, pick.pickedPoint.z));
      return { kind: 'move', x, z };
    }
    return null;
  }

  function liveClickTarget() {
    const t = clickTarget;
    if (!t) return null;
    if (t.kind === 'enemy') {
      const enemy = t.source === 'shrine' ? (encounterIndex(world) === t.encounter && world.enemies[t.index])
        : t.source === 'mark' ? world.chronicle?.mark
        : t.source === 'dungeon' ? world.dungeon?.enemies?.[t.index]
        : t.enemy;
      if (!enemy?.hp || (!online && enemy !== t.enemy) || isSafe(enemy)) return null;
      return { kind: 'enemy', source: t.source, x: enemy.x, z: enemy.z, enemy };
    }
    if (t.kind === 'npc') {
      const npc = npcs.find(n => n.id === t.id);
      if (!npc) return null;
      return { kind: 'npc', x: npc.x, z: npc.z };
    }
    if (t.kind === 'loot') {
      if (!world.piles.includes(t.pile)) return null;
      return { kind: 'loot', x: t.pile.x, z: t.pile.z };
    }
    return t;
  }

  function handleClick(sx, sy, touch) {
    if (!playing || panel) return;
    const rect = canvas.getBoundingClientRect();
    const found = resolveClickTarget(sx - rect.left, sy - rect.top, touch);
    if (!found) return;
    clickTarget = found;
    if (found.kind === 'enemy') target = undefined;
    const live = liveClickTarget();
    if (!live) return;
    clickDisc.position.set(live.x, heightAt(live.x, live.z) + .25, live.z);
    clickDisc.setEnabled(true);
    clickFade = 1;
  }
  function handleExamine(sx, sy) {
    if (!playing || panel) return;
    const rect = canvas.getBoundingClientRect();
    const found = resolveClickTarget(sx - rect.left, sy - rect.top, false);
    if (!found || found.kind === 'move') return;
    let text = '';
    if (found.kind === 'enemy') {
      const t = found;
      const enemy = t.source === 'shrine' ? (encounterIndex(world) === t.encounter && world.enemies[t.index])
        : t.source === 'mark' ? world.chronicle?.mark
        : t.source === 'dungeon' ? world.dungeon?.enemies?.[t.index]
        : t.enemy;
      if (!enemy) return;
      text = describeTarget('enemy', enemy);
    } else if (found.kind === 'npc') {
      const npc = npcs.find(n => n.id === found.id);
      if (!npc) return;
      text = describeTarget('npc', npc);
    } else if (found.kind === 'loot') {
      text = describeTarget('loot', found.pile);
    }
    if (text) world.notice = text;
  }
  waypoint.isPickable = false;
  waypoint.setEnabled(false);
  const floaterLayer = byId('floaters');
  const floaterLife = 1.1;
  let floaterIndex = 0;
  const floaters = floaterLayer ? Array.from({ length: 24 }, () => {
    const el = document.createElement('div');
    el.className = 'floater';
    el.style.display = 'none';
    floaterLayer.append(el);
    return { el, life: 0, x: 0, y: 0, z: 0, drift: 0 };
  }) : [];
  function spawnFloater(x, y, z, text, hurt, crit = false) {
    const slot = floaters.find(entry => entry.life <= 0) || floaters.reduce((oldest, entry) => entry.life < oldest.life ? entry : oldest);
    if (!slot) return;
    slot.life = floaterLife;
    slot.drift = [0, -20, 20, -10, 10][floaterIndex++ % 5];
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.el.textContent = text;
    slot.el.classList.toggle('hurt', Boolean(hurt));
    slot.el.classList.toggle('crit', Boolean(crit));
  }
  function showDamage(actor, amount, crit, hurt) {
    const scale = actor.scale || enemyKinds[actor.id]?.scale || 1;
    const text = (hurt ? '−' : crit ? 'CRIT ' : '') + Math.ceil(amount);
    spawnFloater(actor.x, heightAt(actor.x, actor.z) + (hurt ? 2.1 : 2 * scale), actor.z, text, hurt, crit);
  }
  function projectToScreen(x, y, z) {
    const m = scene.getTransformMatrix().m;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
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
  function atlasMarkers(world) {
    const markers = [];
    const mark = world.chronicle?.mark;
    if (mark?.hp > 0) markers.push({ x: mark.x, z: mark.z, color: '#ff6b4a', boss: true });
    for (const foe of world.wilderness?.foes ?? []) {
      if (foe.boss && foe.hp > 0) markers.push({ x: foe.x, z: foe.z, color: '#ff5277', boss: true });
    }
    const clue = currentClueTarget(world);
    if (clue) markers.push({ x: clue.x, z: clue.z, color: '#52ffd8' });
    return markers;
  }
  const foeHp = new Map();
  const wildModels = new Map();
  const dungeonModels = new Map();
  const petModels = new Map();
  const travelerModels = new Map();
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
  const beams = new Map();
  const warnings = Array.from({ length: Math.max(...chapters.map(site => site.enemies.length)) }, () => {
    const ring = MeshBuilder.CreateTorus('Attack warning', { diameter: 2, thickness: .05, tessellation: 32 }, scene);
    ring.material = warningPaint;
    ring.setEnabled(false);
    return ring;
  });
  const extraWarnings = Array.from({ length: 8 }, () => {
    const ring = MeshBuilder.CreateTorus('Wild warning', { diameter: 2, thickness: .05, tessellation: 24 }, scene);
    ring.material = warningPaint;
    ring.setEnabled(false);
    return ring;
  });

  function pooledModel(pool, key, spawn) {
    if (!pool.has(key)) {
      const model = buildModel(enemyModelId(spawn.id));
      const scale = spawn.scale || enemyKinds[spawn.id]?.scale || 1;
      model.root.scaling.setAll(scale);
      model.root.setEnabled(false);
      if (model.setGear) model.setGear(enemyGear(spawn));
      pool.set(key, model);
    }
    return pool.get(key);
  }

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
      castShadow(model);
    }
    return bodies.get(key);
  }


  if (window.frameElement?.id === "game-frame" && new URLSearchParams(location.search).get("ggTester") === "1") {
    window.parent.GGGTestCheats?.register(window, {
      heal: ["Restore HP", () => {
        if (!(world && playing)) throw new Error("Start a run first.");
        if (client) throw new Error("Start a solo run first.");
        world.player.hp = maxHealth(world);
      }],
    }, () => {
      if (!client && world && playing) world.player.hp = maxHealth(world);
    });
  }

  let world;
  let playing = false;
  let storageAvailable = true;
  let yaw = 0;
  let followHeight = 3.7;
  let camDist = 6.7;
  let camDistCur = 6.7;
  let time = 0;
  let accumulator = 0;
  let drag;
  let clickStart = null;
  let rclickStart = null;
  let clickTarget = null;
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
        piles: world.piles, chronicle: chronicleSave(world),
        professions: professionsSave(world),
        talents: talentsSave(world),
        wilderness: wildernessSave(world),
        activities: activitiesSave(world), waypoint: trackedPlace?.id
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
      if (!heroes.has(race)) {
        heroes.set(race, buildModel('gg-race-' + race));
        castShadow(heroes.get(race));
      }
      for (const index of nextWorld.enemies.keys()) {
        enemyModel(encounterIndex(nextWorld), index);
      }
      world = nextWorld;
      if (!online) world.onDamage = showDamage;
      foeHp.clear();
      trackedPlace = online ? null : atlasPlaces.find(place => place.id === progress?.waypoint) ?? null;
      selectedPlace = trackedPlace;
      if (!online) {
        attachChronicle(world, progress?.chronicle);
        attachProfessions(world, progress?.professions);
        attachTalents(world, progress?.talents);
        attachWilderness(world, progress?.wilderness);
        attachActivities(world, progress?.activities);
      }
      if (world.chronicle) {
        skyPhase = world.chronicle.phase || 0;
        spores.hidden = !world.chronicle.rain;
        const weatherBtn = byId('weather');
        if (weatherBtn) weatherBtn.textContent = spores.hidden ? 'Clear' : 'Spores';
        applySky();
      }
      panel = '';
      panelStamp = '';
      renderedPositions.delete(heroes.get(race));
      target = undefined;
      playing = true;
      yaw = 0;
      followHeight = 3.7;
      camDist = 6.7;
      camDistCur = 6.7;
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
    clickTarget = null;
    clickFade = 0;
    trackedPlace = null;
    selectedPlace = null;
    clickDisc.setEnabled(false);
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
  const panelKeys = {
    KeyJ: 'journal', KeyH: 'help', KeyI: 'hero', KeyN: 'codex', KeyG: 'services',
    KeyP: 'pause', KeyM: 'map', KeyX: 'skills', KeyY: 'talents', KeyU: 'activities'
  };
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
  byId('hour')?.addEventListener('click', () => {
    skyPhase = (skyPhase + 1) % phases.length;
    applySky();
  });
  byId('weather')?.addEventListener('click', toggleRain);
  byId('mute')?.addEventListener('click', () => {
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
    } else if (act.startsWith('travel:')) {
      if (travelTo(world, act.slice(7))) panel = '';
    } else if (act === 'clear-waypoint') trackedPlace = null;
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
    } else if (act.startsWith('craft:')) {
      craftRecipe(world, act.slice(6));
      checkAchievements(world);
    } else if (act.startsWith('elixir:')) {
      useElixir(world, act.slice(7), maxHealth);
    } else if (act.startsWith('talent:')) {
      spendTalent(world, act.slice(7));
    } else if (act === 'respec') {
      respecTalents(world);
    } else if (act === 'slayer') {
      assignSlayerTask(world);
    } else if (act.startsWith('slayer:')) {
      assignSlayerTask(world, act.slice(7));
    } else if (act === 'slayer-skip') {
      skipSlayerTask(world);
    } else if (act === 'pet-dismiss') {
      setActivePet(world, null);
    } else if (act.startsWith('pet-call:')) {
      setActivePet(world, act.slice(9));
    } else if (act.startsWith('dungeon:')) {
      if (startDungeon(world, act.slice(8), true)) panel = '';
    } else if (act === 'clue-claim' || act.startsWith('clue-claim:')) {
      claimClue(world, act.includes(':') ? act.slice('clue-claim:'.length) : 'easy');
    } else if (act === 'clue-dig') {
      digClue(world);
      checkAchievements(world);
    } else if (act.startsWith('contract:')) {
      completeContract(world, act.slice(9));
      checkAchievements(world);
    } else if (act.startsWith('title:')) {
      setTitle(world, act.slice(6));
    } else if (act === 'world-event') {
      triggerWorldEvent(world);
    } else if (act === 'daily-claim') {
      claimDaily(world);
    } else if (act.startsWith('open:')) {
      panel = act.slice(5);
      panelStamp = '';
      return;
    } else if (act === 'toggle-sky') {
      skyPhase = (skyPhase + 1) % phases.length;
      applySky();
    } else if (act === 'toggle-weather') {
      toggleRain();
    } else if (act === 'toggle-sound') {
      const muted = audio.toggle();
      const muteBtn = byId('mute');
      if (muteBtn) muteBtn.textContent = muted ? 'Sound off' : 'Sound';
    }
    else if (!online) useService(world, act);
    if (!online) saveProgress();
    panelStamp = '';
  });
  window.addEventListener('keydown', event => {
    if (!playing || (event.target instanceof HTMLSelectElement && event.code !== 'Escape')) return;
    if (event.code === 'Escape' || panelKeys[event.code]) {
      event.preventDefault();
      if (event.repeat) return;
      const next = event.code === 'Escape' ? (panel ? '' : 'pause') : panelKeys[event.code];
      panel = panel === next ? '' : next;
      panelStamp = '';
      return;
    }
    if (event.code === 'KeyV' && !event.repeat) {
      event.preventDefault();
      highFx = !highFx;
      try {
        updateSites.fx?.setHigh(highFx);
      } catch {}
      if (typeof world !== 'undefined' && world) world.notice = highFx ? 'Cinematic light on.' : 'Performance light on.';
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
    if (event.button === 0 && event.isPrimary) {
      clickStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
    }
    if (event.pointerType === 'mouse' && event.button === 2 && event.isPrimary) {
      rclickStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
    }
  });
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    if (clickStart?.id === event.pointerId) {
      const threshold = event.pointerType === 'mouse' ? 9 : 14;
      if (Math.hypot(event.clientX - clickStart.x, event.clientY - clickStart.y) < threshold) return;
      clickStart = null;
      drag.x = event.clientX;
      drag.y = event.clientY;
      return;
    }
    yaw -= (event.clientX - drag.x) * .009;
    followHeight = Math.max(2.4, Math.min(8, followHeight + (event.clientY - drag.y) * .025));
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener('pointerup', event => {
    if (clickStart && event.pointerId === clickStart.id && event.button === 0) {
      const moved = Math.hypot(event.clientX - clickStart.x, event.clientY - clickStart.y);
      const touch = event.pointerType !== 'mouse';
      if (moved < (touch ? 14 : 9)) handleClick(event.clientX, event.clientY, touch);
    }
    clickStart = null;
    if (rclickStart && event.pointerId === rclickStart.id && event.button === 2) {
      const moved = Math.hypot(event.clientX - rclickStart.x, event.clientY - rclickStart.y);
      if (moved < 9) handleExamine(event.clientX, event.clientY);
    }
    rclickStart = null;
  });
  canvas.addEventListener('pointercancel', () => { clickStart = null; rclickStart = null; });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    if (!playing) return;
    camDist = Math.max(0, Math.min(13, camDist + event.deltaY * .01));
  }, { passive: false });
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
    if (horizontal || vertical) clickTarget = null;
    let clickAttack = false;
    let aimedEnemy;
    let clickInteract = false;
    let moveX = -horizontal * Math.cos(yaw) + vertical * Math.sin(yaw);
    let moveZ = horizontal * Math.sin(yaw) + vertical * Math.cos(yaw);
    if (clickTarget && !horizontal && !vertical && !world.player.dodge) {
      const live = liveClickTarget();
      if (!live) clickTarget = null;
      else {
        const site = live.source === 'shrine' && !world.active ? chapters[encounterIndex(world)] : null;
        const destination = site || live;
        const dx = destination.x - world.player.x;
        const dz = destination.z - world.player.z;
        const dist = Math.hypot(dx, dz);
        if (distance(world.player, live) > clickRange) clickTarget = null;
        else if (live.kind === 'enemy') {
          const stopAt = site ? 3.5 : races[world.race].range - .2;
          if (site && dist <= stopAt) {
            clickInteract = true;
          } else if (!site && dist <= stopAt && !isSafe(world.player)) {
            clickAttack = true;
            aimedEnemy = live.enemy;
          } else if (dist > .05) {
            moveX = dx / dist;
            moveZ = dz / dist;
          }
        } else if (dist <= (live.kind === 'move' ? .8 : 2.1)) {
          if (live.kind === 'move') clickTarget = null;
          else {
            clickInteract = true;
            clickTarget = null;
          }
        } else {
          moveX = dx / dist;
          moveZ = dz / dist;
        }
      }
    }
    const raw = {
      x: moveX,
      z: moveZ,
      attack: keys.has('Space') || pressed.has('Space') || rawStrike || clickAttack,
      special: pressed.has('KeyQ') || rawSpecial,
      skill: skillCast,
      interact: pressed.has('KeyE') || clickInteract, bank: pressed.has('KeyB'), withdraw: pressed.has('KeyR'), craft: pressed.has('KeyC'), dodge: pressed.has('ShiftLeft') || pressed.has('ShiftRight')
    };
    const before = world.chronicle ? chronicleBefore(world) : null;
    let adjustedRaw = raw;
    if (!online && raw.interact) {
      const hasPile = world.piles.some(pile => distance(pile, world.player) <= 3);
      const site = chapters[world.chapter] ?? (world.complete ? chapters.find(shrine => distance(world.player, shrine) <= 4) : null);
      const atShrine = Boolean(site && !isSafe(world.player) && distance(world.player, site) <= 4);
      if (!hasPile && !atShrine) {
        const portal = !world.active && !world.dungeon?.active && DUNGEONS.find(d => distance(world.player, d) <= 8);
        if (portal && startDungeon(world, portal.id, false)) {
          adjustedRaw = { ...raw, interact: false };
        } else if (atClueSpot(world) && digClue(world)) {
          adjustedRaw = { ...raw, interact: false };
        } else {
          const node = nearestNode(world.player.x, world.player.z, 5.5);
          if (node) {
            gatherNode(world, node.id);
            adjustedRaw = { ...raw, interact: false };
          }
        }
      }
    }
    const input = before ? chronicleInput(world, adjustedRaw) : adjustedRaw;
    if (online) {
      if (pressed.has('KeyT')) {
        target = target ? undefined : world.peers
          .filter(peer => canFight(world.player, peer) && distance(world.player, peer) <= 18)
          .sort((a, b) => distance(world.player, a) - distance(world.player, b))[0]?.id;
      }
      client.tick({ ...input, target, enemyIndex: aimedEnemy ? clickTarget?.index : undefined,
        enemyEncounter: aimedEnemy ? clickTarget?.encounter : undefined }, next => {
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
    input.aimedEnemy = aimedEnemy;
    stepProfessions(world, tick);
    stepWorld(world, input, tick, false, Boolean((window.frameElement?.id === "game-frame" && window.parent.GGGTestCheats?.isGodMode(window))));
    stepWilderness(world, tick);
    stepDungeon(world, tick);
    checkAchievements(world);
    if (before) chronicleAfter(world, before, tick, input);
    if (previousPlayer !== world.player) clickTarget = null;
    if (chapter !== world.chapter || hunt !== world.hunt || previousPlayer !== world.player || previousPileCount !== world.piles.length ||
        input.bank || input.withdraw || input.craft || raw.interact || world.chronicle && world.chronicle.revision !== revision) saveProgress();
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
    model.root.position.set(x, heightAt(x, z) + (extras.bob || 0) + (extras.lift || 0), z);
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
      world.gear?.weapon, world.gear?.armor, world.gear?.jewelry,
      world.professions?.gathered, world.professions?.crafted,
      world.talents ? JSON.stringify(world.talents.ranks) : '',
      world.wilderness?.slayer?.done, world.wilderness?.slayerCompleted, world.wilderness?.event?.id,
      world.activities?.achievements?.length, world.activities?.title, world.activities?.cluesSolved, world.activities?.clue?.step, world.activities?.dungeonClears].join('|');
    if (stamp === panelStamp) {
      overlay.hidden = false;
      return;
    }
    panelStamp = stamp;
    overlay.hidden = false;
    overlay.dataset.panel = panel;
    const titles = {
      pause: 'Menu', map: 'MoonRock Atlas', journal: 'Journal', hero: 'Hero',
      codex: 'Codex', help: 'Help', services: 'Town services',
      skills: 'Skills & Crafting', talents: 'Talent Trees', activities: 'World Activities'
    };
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
    const heading = text => {
      const node = document.createElement('h3');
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
      para(online ? 'Leave the realm from inside a town. Outside a ward, the road keeps whatever you carried.' : 'The chronicle is stored in this browser. Panels: Journal (J), Town (G), Waystones (M), Codex (N), Help (H), Sky (L), Weather (K).');
      act('open:journal', 'Journal');
      act('open:services', 'Town');
      act('open:map', 'Atlas');
      act('open:codex', 'Codex');
      act('open:help', 'Help');
      act('toggle-sky', 'Sky: ' + phases[skyPhase].name);
      act('toggle-weather', 'Weather: ' + (spores.hidden ? 'Clear' : 'Spores'));
      act('toggle-sound', 'Sound: ' + (audio.muted ? 'Off' : 'On'));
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
      const titleEntry = TITLES.find(t => t.id === world.activities?.title && t.id !== 'none');
      if (titleEntry) para('Title: ' + titleEntry.name + ' · Talent points available: ' + availableTalentPoints(world));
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
          if (world.carried[id] && id !== 'moonstone' && itemWorth(id) > 0) act('sell:' + id, 'Sell ' + items[id].name + ' +' + itemWorth(id));
        }
      }
    } else if (panel === 'codex') {
      for (const entry of codexEntries(world)) para((entry.unlocked ? '' : 'Sealed · ') + entry.title + ' — ' + entry.detail);
    } else if (panel === 'map') {
      const objective = guideTarget(world);
      body.append(createAtlasPanel({
        player: world.player, chapter: encounterIndex(world), markers: atlasMarkers(world), waypoint: trackedPlace,
        selected: selectedPlace ?? trackedPlace ?? atlasPlaces.find(place => place.x === objective?.x && place.z === objective?.z),
        onSelect: place => { selectedPlace = place; },
        onTrack: place => {
          trackedPlace = place;
          saveProgress();
          panel = '';
          overlay.hidden = true;
          canvas.focus();
        }
      }));
      if (trackedPlace) act('clear-waypoint', 'Clear waypoint');
      if (chronicle) {
        heading('Waystone travel');
        if (world.active || world.dungeon?.active) para('Finish the fight before you take a waystone.');
        else if (!townAt(world.player)) para('Use waystones from inside a warded town.');
        else {
          const places = destinations(world);
          if (!places.length) para('Visit another town, or clear a shrine, and the stones will know the way.');
          for (const place of places) act('travel:' + place.id, place.label);
        }
      }
    } else if (panel === 'services') {
      if (!chronicle) para('Mounts, meals, and Nix’s mark live in the single-player chronicle. The realm shares the fights, the loot, and the bank.');
      else if (!townAt(world.player)) para('Step into a warded town. The services answer there.');
      else for (const service of serviceList(world)) act(service.id, service.label);
    } else if (panel === 'skills') {
      if (!world.professions) para('Artisan skills belong to the single-player chronicle.');
      else {
        para(`Total Skill Level: ${totalLevel(world.professions)} · Gathered: ${world.professions.gathered} · Crafted: ${world.professions.crafted}`);
        heading('8 MoonRock Skills');
        const grid = document.createElement('div');
        grid.className = 'sheet-grid';
        for (const s of skillSummary(world)) {
          const card = document.createElement('div');
          card.className = 'sheet-card';
          card.innerHTML = `<strong>${s.icon} ${s.name} · Lv ${s.level}/99</strong><small>${s.xp} XP${s.level < 99 ? ` (next at ${s.next})` : ' (MAX)'}</small>`;
          grid.append(card);
        }
        body.append(grid);
        heading('Materials Bag');
        const matLines = Object.entries(world.professions.bag)
          .filter(([, count]) => count > 0)
          .map(([id, count]) => `${MATERIALS[id]?.name || id} ×${count}`);
        para(matLines.length ? matLines.join(', ') : 'Empty — gather ore veins, harvest trees, fish ponds, or pick herbs across MoonRock with E.');
        for (const [id, count] of Object.entries(world.professions.bag)) {
          if (count > 0 && MATERIALS[id]?.kind === 'elixir') {
            act('elixir:' + id, 'Use ' + MATERIALS[id].name + ' (' + count + ')');
          }
        }
        heading('Crafting, Smithing, Cooking & Alchemy');
        for (const recipe of RECIPES) {
          const reqs = Object.entries(recipe.inputs).map(([m, q]) => `${q}× ${MATERIALS[m]?.name || m}`).join(' + ');
          const ready = canCraft(world, recipe);
          para(`${ready ? '✓ ' : ''}${recipe.name} (${recipe.skill} Lv ${recipe.reqLevel}${recipe.townOnly ? ', town' : ''}) — Needs: ${reqs}`);
          act('craft:' + recipe.id, (ready ? 'Craft: ' : 'Need: ') + recipe.name);
        }
      }
    } else if (panel === 'talents') {
      if (!world.talents) para('Talent trees belong to the single-player chronicle.');
      else {
        const pts = availableTalentPoints(world);
        para(`Available Talent Points: ${pts} (earn more from Renown, Shrines, and Grandmaster Achievements).`);
        for (const tree of TALENT_TREES) {
          heading(`${tree.name} — ${tree.blurb}`);
          const grid = document.createElement('div');
          grid.className = 'sheet-grid';
          for (const t of tree.talents) {
            const rank = world.talents.ranks[t.id] || 0;
            const card = document.createElement('div');
            card.className = 'sheet-card' + (rank > 0 ? ' done' : '');
            card.innerHTML = `<strong>${t.name} (${rank}/${t.maxRank})</strong><small>${t.desc}</small>`;
            grid.append(card);
            if (rank < t.maxRank) act('talent:' + t.id, `${t.name} +1 (${rank}/${t.maxRank})`);
          }
          body.append(grid);
        }
        if (townAt(world.player)) act('respec', 'Reset all talents (free in town)');
      }
    } else if (panel === 'activities') {
      if (!world.activities || !world.wilderness) para('Activities belong to the single-player chronicle.');
      else {
        const ev = world.wilderness.event;
        heading('Daily Challenge');
        const daily = dailyChallenge(world);
        para(`Today: ${dailyText(daily)} — ${dailyProgress(world)}/${daily.need}${daily.done ? ' (claimed)' : ''}.`);
        if (!daily.done && dailyProgress(world) >= daily.need) act('daily-claim', 'Claim Daily Reward');

        heading('Active World Event');
        para(ev ? `${ev.name}: ${ev.desc}${ev.goalKills ? ` (${ev.progress}/${ev.goalKills})` : ''} — ${Math.ceil(ev.remaining)}s remaining` : 'No event active.');
        act('world-event', 'Rotate World Event');

        heading('Slayer Task');
        const sl = world.wilderness.slayer;
        para(`Streak ${world.wilderness.slayerStreak || 0} · ${world.wilderness.slayerPoints || 0} points (every 10th task pays 150).`);
        para(sl ? `Slay ${sl.label}: ${sl.done}/${sl.count} (+${sl.reward} moonstone, +${sl.xp} Slayer XP)` : `No active task (${world.wilderness.slayerCompleted} completed).`);
        if (sl) {
          act('slayer', 'Check Slayer Task');
        } else {
          para('Pell pays 8 pts per task, Nix 15, Dora 25 (needs Slayer 5).');
          act('slayer:pell', 'Pell: Garden Watch');
          act('slayer:nix', 'Nix: Wild Hunts');
          act('slayer:dora', 'Dora: Elite Marks');
        }
        if (sl && (world.wilderness.slayerPoints || 0) >= 30) act('slayer-skip', 'Skip Task (30 pts)');

        heading('Pets');
        const pets = world.wilderness?.petsUnlocked || [];
        const activePet = world.wilderness?.pet;
        para(activePet ? `${PETS.find(p => p.id === activePet.id)?.name || 'Pet'} follows you.` : pets.length ? 'Your pets are waiting.' : 'No pets yet — rare followers join from wild kills, bosses, and skilling.');
        for (const id of pets) {
          if (id !== activePet?.id) act('pet-call:' + id, 'Call ' + (PETS.find(p => p.id === id)?.name || id));
        }
        if (activePet) act('pet-dismiss', 'Dismiss');

        heading('Wave Dungeons (3 Waves + Boss)');
        for (const dg of DUNGEONS) {
          para(`${dg.name} (${dg.x}, ${dg.z}): ${dg.desc} Reward: +${dg.rewardMoonstone} moonstone & ${items[dg.rewardItem]?.name || 'gear'}.`);
          act('dungeon:' + dg.id, 'Enter ' + dg.name);
        }

        heading('RuneScape Clue Scroll (Treasure Trail)');
        const clue = currentClueTarget(world);
        if (clue) {
          const total = world.activities.clue?.steps?.length ?? 2;
          para(`Step ${clue.step + 1}/${total}: ${clue.riddle} (${Math.ceil(distance(world.player, clue))}m away)`);
          if (atClueSpot(world)) act('clue-dig', 'Dig Treasure Spot!');
        } else {
          const qp = questPoints(world);
          para(`Clues solved: ${world.activities.cluesSolved}. Easy pays 45+ moonstone; Hard needs 3 QP and pays 100+; Master needs 8 QP and pays 175+.`);
          act('clue-claim:easy', 'Claim Easy Clue Scroll');
          if (qp >= 3) act('clue-claim:hard', 'Claim Hard Clue Scroll');
          if (qp >= 8) act('clue-claim:master', 'Claim Master Clue Scroll');
        }

        heading('Town Supply Contracts');
        for (const c of CONTRACTS) {
          const have = world.professions?.bag?.[c.reqMat] || 0;
          para(`${c.name}: Deliver ${c.qty}× ${MATERIALS[c.reqMat]?.name} (have ${have}) -> +${c.reward} moonstone & +${c.xp} ${c.skill} XP`);
          if (townAt(world.player)) act('contract:' + c.id, 'Deliver: ' + c.name);
        }

        heading(`Achievement Diary (${world.activities.achievements.length}/${ACHIEVEMENTS.length} · ${achievementPoints(world)} pts)`);
        const aGrid = document.createElement('div');
        aGrid.className = 'sheet-grid';
        for (const a of ACHIEVEMENTS) {
          const done = world.activities.achievements.includes(a.id);
          const card = document.createElement('div');
          card.className = 'sheet-card' + (done ? ' done' : '');
          card.innerHTML = `<strong>${done ? '✓ ' : ''}${a.name} (${a.tier})</strong><small>${a.desc} · ${a.pts} pts</small>`;
          aGrid.append(card);
        }
        body.append(aGrid);

        heading('Earned Character Titles');
        for (const t of unlockedTitles(world)) {
          act('title:' + t.id, (world.activities.title === t.id ? '★ ' : '') + t.name);
        }
      }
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
    for (const traveler of world?.travelers || []) {
      let model = travelerModels.get(traveler.id);
      if (!model) {
        model = buildModel('gg-race-' + traveler.race);
        model.root.position.set(traveler.x, heightAt(traveler.x, traveler.z), traveler.z);
        ensureShadow(model, 1);
        castShadow(model);
        travelerModels.set(traveler.id, model);
      }
      model.root.setEnabled(playing);
      model.root.position.set(traveler.x, heightAt(traveler.x, traveler.z), traveler.z);
      model.root.rotation.y = traveler.yaw || 0;
      model.animate(time * .9, 'walk');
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
    for (const [race, model] of heroes) model.root.setEnabled(playing && race === world.race && camDistCur > .6);
    for (const [key, model] of bodies) {
      const [chapter, index] = key.split(':').map(Number);
      const enemy = playing && chapter === encounterIndex(world) && world.enemies[index];
      model.root.setEnabled(Boolean(enemy && (enemy.hp > 0 || enemy.deadFor < 2)));
    }
    for (const ring of warnings) ring.setEnabled(false);
    for (const ring of extraWarnings) ring.setEnabled(false);
    for (const model of wildModels.values()) model.root.setEnabled(false);
    for (const model of dungeonModels.values()) model.root.setEnabled(false);
    for (const model of petModels.values()) model.root.setEnabled(false);
    updateSites(time, world?.chapter ?? 0, skyPhase, world);
    const skyMix = 1 - Math.exp(-dt * 2.5);
    const skyTarget = phases[skyPhase];
    const regionAir = (playing && world?.player ? REGION_AIR[regionOf(world.player.x, world.player.z).id] : null) || REGION_AIR.vale;
    const airTint = regionAir.tint;
    const airK = airTint ? .45 : 0;
    const fogT = {
      r: skyTarget.fog.r + ((airTint ? airTint[0] : 0) - skyTarget.fog.r) * airK,
      g: skyTarget.fog.g + ((airTint ? airTint[1] : 0) - skyTarget.fog.g) * airK,
      b: skyTarget.fog.b + ((airTint ? airTint[2] : 0) - skyTarget.fog.b) * airK
    };
    const hemiT = skyTarget.hemi * regionAir.hemi;
    if (scene.fogColor === skyTarget.fog) scene.fogColor = skyTarget.fog.clone();
    scene.clearColor.r += (skyTarget.clear.r - scene.clearColor.r) * skyMix;
    scene.clearColor.g += (skyTarget.clear.g - scene.clearColor.g) * skyMix;
    scene.clearColor.b += (skyTarget.clear.b - scene.clearColor.b) * skyMix;
    scene.clearColor.a += (skyTarget.clear.a - scene.clearColor.a) * skyMix;
    scene.fogColor.r += (fogT.r - scene.fogColor.r) * skyMix;
    scene.fogColor.g += (fogT.g - scene.fogColor.g) * skyMix;
    scene.fogColor.b += (fogT.b - scene.fogColor.b) * skyMix;
    sky.intensity += (hemiT - sky.intensity) * skyMix;
    sun.intensity += (skyTarget.sun - sun.intensity) * skyMix;
    if (flashT > 0) {
      flashT = Math.max(0, flashT - dt * 1.8);
      flashEl.style.opacity = flashT.toFixed(3);
      if (!flashT && flashEl.style.background) flashEl.style.background = '';
    }
    if (zoneEl) {
      if (zoneT > 0) zoneT = Math.max(0, zoneT - dt);
      zoneEl.style.opacity = zoneT > 0 ? Math.min(1, zoneT).toFixed(3) : 0;
    }
    for (const slot of floaters) {
      if (slot.life <= 0 || !playing) {
        slot.life = 0;
        slot.el.style.display = 'none';
        continue;
      }
      slot.life -= dt;
      const age = 1 - slot.life / floaterLife;
      const point = projectToScreen(slot.x, slot.y + age * 1.45, slot.z);
      if (!point) {
        slot.el.style.display = 'none';
        continue;
      }
      slot.el.style.display = 'block';
      slot.el.style.left = point.x + slot.drift * age + 'px';
      slot.el.style.top = point.y + 'px';
      slot.el.style.opacity = Math.min(1, Math.max(0, slot.life / .4)).toFixed(2);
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
      if (pileBeam(pile)) {
        if (!beams.has(key)) {
          const column = MeshBuilder.CreateCylinder('Loot beam', { diameterTop: .5, diameterBottom: .9, height: 26, tessellation: 8 }, scene);
          column.material = beamPaint;
          beams.set(key, column);
        }
        const column = beams.get(key);
        column.position.set(pile.x, heightAt(pile.x, pile.z) + 13, pile.z);
        column.rotation.y = time * .8;
      } else if (beams.has(key)) {
        beams.get(key).dispose();
        beams.delete(key);
      }
    }
    for (const [pile, beam] of beams) {
      if (piles.has(pile)) continue;
      beam.dispose();
      beams.delete(pile);
    }

    enemyHitAreas.length = 0;
    if (playing) {
      const { player } = world;
      drawAtlas(player, encounterIndex(world), atlasMarkers(world), trackedPlace);
      const marked = world.chronicle?.mark;
      markModel.root.setEnabled(Boolean(marked?.hp > 0));
      if (marked?.hp > 0) {
        const markAction = marked.hurt ? 'hurt' : marked.moving ? 'move' : marked.windup > 0 ? 'attack' : 'idle';
        const view = pose(markModel, marked, markAction, marked.windup > 0 ? .85 - marked.windup : time, dt, { shadow: 1.2 });
        if (!world.active) addEnemyHitArea(marked, view, 1, 'mark');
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
        lift: world.mount ? 1 : 0,
        anim: { cls: heroCls, race: world.race, phase: attackPhase }
      });
      const mountId = world.chronicle?.mount;
      const mountDef = mountId ? mounts[mountId] : null;
      if ((mountDef?.model || null) !== mountKind) {
        if (mountModel) mountModel.root.dispose();
        mountModel = mountDef ? buildModel(mountDef.model) : null;
        if (mountModel) {
          ensureShadow(mountModel, 1.6);
          castShadow(mountModel);
        }
        mountKind = mountDef?.model || null;
      }
      if (mountModel) {
        mountModel.root.setEnabled(camDistCur > .6);
        mountModel.root.position.set(view.x, heightAt(view.x, view.z), view.z);
        mountModel.root.rotation.y = player.yaw;
        mountModel.animate(time, player.moving ? 'move' : player.dodge ? 'dodge' : player.hurt ? 'hurt' : 'idle');
      }
      for (const [index, enemy] of world.enemies.entries()) {
        if (!enemy.hp && enemy.deadFor >= 2) continue;
        const action = enemyAction(enemy.id, enemy);
        const phase = !enemy.hp ? enemy.deadFor : enemy.windup > 0 ? .85 - enemy.windup : time + index;
        const model = enemyModel(encounterIndex(world), index);
        model.root.setEnabled(true);
        if (model.setGear) model.setGear(enemyGear(enemy));
        const kindScale = enemyKinds[enemy.id]?.scale || 1;
        const enemyView = pose(model, enemy, action, phase, dt, { scale: kindScale, shadow: kindScale });
        addEnemyHitArea(enemy, enemyView, kindScale, 'shrine', index, encounterIndex(world));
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
        if (online) {
          const foeKey = encounterIndex(world) + ':' + index;
          const was = foeHp.get(foeKey);
          if (was !== undefined && enemy.hp < was) showDamage(enemy, was - enemy.hp, false, false);
          foeHp.set(foeKey, enemy.hp);
        }
      }

      // Render nearby roaming wild creatures, World Bosses, and active Dungeon enemies
      let warnIdx = 0;
      const renderExtra = (pool, keyPrefix, list, source) => {
        for (let i = 0; i < list.length; i++) {
          const enemy = list[i];
          if (!enemy.hp && enemy.deadFor >= 2) continue;
          const action = enemyAction(enemy.id, enemy);
          const phase = !enemy.hp ? enemy.deadFor : enemy.windup > 0 ? .85 - enemy.windup : time + i;
          const key = keyPrefix + (enemy.uid || i);
          const model = pooledModel(pool, key, enemy);
          model.root.setEnabled(true);
          if (model.setGear) model.setGear(enemyGear(enemy));
          const kindScale = enemy.scale || enemyKinds[enemy.id]?.scale || 1;
          const enemyView = pose(model, enemy, action, phase, dt, { scale: kindScale, shadow: kindScale });
          addEnemyHitArea(enemy, enemyView, kindScale, source, i);
          if (!enemy.hp && enemy.deadFor > .45) {
            const sink = Math.min(1.1, (enemy.deadFor - .45) * 1.15);
            model.root.position.y -= sink;
            model.root.scaling.setAll(Math.max(.28, kindScale * (1 - sink * .45)));
          }
          if (enemy.hp > 0 && enemy.windup > 0 && warnIdx < extraWarnings.length) {
            const ring = extraWarnings[warnIdx++];
            ring.position.set(enemyView.x, heightAt(enemyView.x, enemyView.z) + .15, enemyView.z);
            const pulse = 1 + Math.sin(time * 18) * .08;
            ring.scaling.set((enemy.reach + .25) * pulse, 1, (enemy.reach + .25) * pulse);
            ring.setEnabled(true);
          }
        }
      };
      if (world.wilderness?.foes) {
        const nearWild = world.wilderness.foes
          .filter(f => (f.hp > 0 || f.deadFor < 2) && distance(player, f) <= 95)
          .sort((a, b) => distance(player, a) - distance(player, b))
          .slice(0, 12);
        renderExtra(wildModels, 'w:', nearWild, 'wild');
      }
      if (world.dungeon?.active && world.dungeon.enemies?.length) {
        renderExtra(dungeonModels, 'd:' + world.dungeon.id + ':' + world.dungeon.wave + ':', world.dungeon.enemies, 'dungeon');
      }
      const pet = world.wilderness?.pet;
      if (playing && pet && pet.x !== undefined) {
        const model = pooledModel(petModels, 'pet:' + pet.id, { id: pet.id, scale: .55 });
        model.root.setEnabled(true);
        pose(model, { id: pet.id, x: pet.x, z: pet.z, yaw: pet.yaw || 0, hurt: 0 }, pet.moving ? 'move' : 'idle', time, dt, { scale: .55, shadow: .8 });
      }
      camBob += ((player.moving ? .12 : 0) - camBob) * Math.min(1, dt * 6);
      shakeT = Math.max(0, shakeT - dt * 2.4);
      const shake = shakeT * shakeT * .9;
      const shakeX = shake > 0 ? (Math.random() - .5) * shake : 0;
      const shakeY = shake > 0 ? (Math.random() - .5) * shake : 0;
      const altitude = heightAt(view.x, view.z);
      const camHeight = followHeight + camBob * Math.sin(time * 9) + mountBob;
      camDistCur += (camDist - camDistCur) * Math.min(1, dt * 10);
      if (camDistCur <= .6) {
        const eyeLift = mountBob + (world.mount ? 1 : 0);
        camera.position.set(view.x + Math.sin(yaw) * .4, altitude + 1.62 + eyeLift + shakeY, view.z + Math.cos(yaw) * .4);
        camera.setTarget(new Vector3(view.x + Math.sin(yaw) * 8, altitude + 1.5 + mountBob * .5, view.z + Math.cos(yaw) * 8));
      } else {
        camera.position.set(view.x - Math.sin(yaw) * camDistCur + shakeX, altitude + camHeight + shakeY, view.z - Math.cos(yaw) * camDistCur);
        camera.setTarget(new Vector3(view.x + Math.sin(yaw) * 2.8, altitude + 1.1 + mountBob * .5, view.z + Math.cos(yaw) * 2.8));
      }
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
      if (playing && region.id !== zoneRegion) {
        zoneRegion = region.id;
        if (zoneNameEl) zoneNameEl.textContent = region.name;
        if (zoneBlurbEl) zoneBlurbEl.textContent = region.blurb;
        zoneT = 4;
      }
      label(quest, site?.name ?? 'Guardian of MoonRock');
      label(hint, !site ? 'Campaign complete. Interact at any shrine to start another hunt.' :
        world.active ? 'Defeat the attackers · ' + remaining + ' remaining' :
        distance(player, site) <= 4 ? site.interaction : site.hint + ' (' + Math.ceil(distance(player, site)) + ' m)');
      const guide = trackedPlace ?? guideTarget(world);
      const bearing = guide ? waypointBearing(player, guide) : null;
      const guideDist = bearing?.distance ?? Infinity;
      navigation.hidden = !bearing || (guideDist <= 5 && !trackedPlace);
      if (bearing) {
        label(navigationName, guide.name ?? enemyLabel(guide.id));
        label(navigationDistance, guideDist <= 5 ? 'Arrived' : `${Math.ceil(guideDist)} m ${bearing.cardinal}`);
        navigationArrow.style.transform = `rotate(${yaw - bearing.angle}rad)`;
      }
      const clickLive = liveClickTarget();
      const clickFoe = clickLive?.enemy;
      if (clickFoe) {
        clickDisc.position.set(clickFoe.x, heightAt(clickFoe.x, clickFoe.z) + .2, clickFoe.z);
        clickDisc.scaling.set(1.45, 1, 1.45);
        clickDisc.setEnabled(true);
        clickFade = .01;
      } else if (clickFade > 0) {
        clickFade = Math.max(0, clickFade - dt * 1.4);
        const s = .6 + (1 - clickFade) * 1.6;
        clickDisc.scaling.set(s, 1, s);
        clickDisc.rotation.y = time * 3;
        clickDisc.setEnabled(clickFade > 0);
      }
      waypoint.setEnabled(Boolean(guide) && !panel && guideDist > 3.5);
      if (guide) {
        guidePaint.emissiveColor = trackedPlace ? waypointColor : objectiveColor;
        waypoint.position.set(guide.x, heightAt(guide.x, guide.z) + 2.6 + Math.sin(time * 3) * .25, guide.z);
        waypoint.rotation.y = time * 2;
      }
      const maximum = maxHealth(world);
      const bar = byId('hp-bar');
      bar.max = maximum;
      bar.value = Math.max(0, Math.ceil(player.hp));
      bar.classList.toggle('low', player.hp > 0 && player.hp / maximum < .35);
      label(health, 'HP ' + Math.ceil(player.hp) + '/' + maximum);
      const spiritMax = SPIRIT_MAX + talentMods(world).spiritMaxBonus;
      const spiritBar = byId('spirit-bar');
      spiritBar.max = spiritMax;
      spiritBar.value = Math.max(0, Math.floor(world.spirit ?? spiritMax));
      label(byId('spirit'), 'SP ' + Math.max(0, Math.ceil(world.spirit ?? spiritMax)) + '/' + spiritMax);
      for (const slot of skillSlots) {
        let cd = 0;
        if (slot.entry.id === 'special') cd = player.special;
        else if (slot.skill) cd = world.skillCd?.[slot.entry.id] ?? 0;
        const afford = !slot.skill || (world.spirit ?? spiritMax) >= slot.skill.cost;
        slot.el.classList.toggle('off', cd > 0 || !afford);
        if (cd > 0) {
          slot.cool.hidden = false;
          slot.cool.textContent = Math.ceil(cd);
        } else slot.cool.hidden = true;
      }
      const buffsEl = byId('buffs');
      if (buffsEl) {
        const list = [];
        if (player.ward?.hp > 0) list.push('🛡️ Ward ' + Math.ceil(player.ward.hp) + ' (' + Math.ceil(player.ward.t) + 's)');
        if (player.rally > 0) list.push('📯 Rally ' + Math.ceil(player.rally) + 's');
        if (player.riposte > 0) list.push('⚔️ Riposte ' + Math.ceil(player.riposte) + 's');
        if (world.chronicle?.meal > 0) list.push('🍲 Meal ' + Math.ceil(world.chronicle.meal) + 's');
        if (world.professions?.buffs?.spirit > 0) list.push('💧 Spirit ' + Math.ceil(world.professions.buffs.spirit) + 's');
        if (world.professions?.buffs?.fury > 0) list.push('🔥 Fury ' + Math.ceil(world.professions.buffs.fury) + 's');
        if (world.professions?.buffs?.feast > 0) list.push('🐟 Feast ' + Math.ceil(world.professions.buffs.feast) + 's');
        buffsEl.replaceChildren(...list.map(text => {
          const span = document.createElement('span');
          span.className = 'buff';
          span.textContent = text;
          return span;
        }));
      }
      const focusFoe = clickFoe ||
        (world.active && bossOf(world.enemies)) ||
        (world.dungeon?.active && bossOf(world.dungeon.enemies)) ||
        nearestEngagedFoe(world) ||
        (world.active ? world.enemies : world.dungeon?.active ? world.dungeon.enemies : [])
          .reduce((nearest, foe) => foe.hp > 0 && (!nearest || distance(player, foe) < distance(player, nearest)) ? foe : nearest, null);
      const tf = byId('target-frame');
      if (tf) {
        tf.hidden = !focusFoe;
        if (focusFoe) {
          label(byId('target-name'), focusFoe.name || enemyLabel(focusFoe.id));
          label(byId('target-tag'), clickFoe ? 'Auto-attack' : focusFoe.boss ? 'Boss' : focusFoe._dungeon ? 'Dungeon' : world.active ? 'Shrine' : 'Wild');
          const thp = byId('target-hp');
          thp.max = focusFoe.maxHp || focusFoe.hp || 100;
          thp.value = Math.max(0, Math.ceil(focusFoe.hp));
          const tcast = byId('target-cast');
          tcast.hidden = !(focusFoe.windup > 0);
          const warning = byId('target-warning');
          warning.hidden = tcast.hidden;
          if (focusFoe.windup > 0) {
            tcast.max = focusFoe.reach >= 3 ? .85 : .48;
            tcast.value = Math.max(0, tcast.max - focusFoe.windup);
            label(warning, distance(player, focusFoe) <= focusFoe.reach + .25 ? 'Incoming strike · Dodge' : 'Attack winding up');
          }
        }
      }
      const titleTag = TITLES.find(t => t.id === world.activities?.title && t.id !== 'none');
      label(byId('renown'), world.chronicle ? 'R' + world.chronicle.level + (titleTag ? ' · ' + titleTag.name : '') : (online ? 'Realm' : ''));
      const activeDg = world.dungeon?.active ? world.dungeon.name + ' Wave ' + (world.dungeon.wave + 1) + '/3' : '';
      label(byId('side'), activeDg || sideGoal(world));
      const nearPortal = !world.active && !world.dungeon?.active && DUNGEONS.find(d => distance(player, d) <= 8);
      const clueSpot = atClueSpot(world);
      const nearRes = nearestNode(player.x, player.z, 5.5);
      const basePrompt = promptFor(world);
      const extraPrompt = nearPortal ? 'E  Enter ' + nearPortal.name :
        clueSpot ? 'E  Dig Treasure Clue' :
        nearRes && !(world.professions?.cooldowns?.[nearRes.id] > 0) ? 'E  Gather ' + nearRes.name : '';
      label(byId('prompt'), basePrompt && !basePrompt.startsWith('G ') ? basePrompt : (extraPrompt || basePrompt));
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
        if (online) showDamage(player, lastHp - player.hp, false, true);
      }
      if (world.chapter > lastChapter) {
        audio.play('clear');
        victoryT = 1.8;
      }
      lastAttack = player.attack;
      lastHp = player.hp;
      lastChapter = world.chapter;
      for (const cue of takeEvents(world)) {
        audio.play(cue);
        if (cue === 'level' || cue === 'quest') {
          flashT = Math.max(flashT, 1.1);
          flashEl.style.background = 'radial-gradient(ellipse at center, #ffd76a2e 0%, #ffb02ab8 100%)';
        }
      }
      label(byId('ability'), kit.ability + (player.special ? ' · ' + Math.ceil(player.special) + 's' : ' · ready'));
      const town = townAt(player);
      const bonus = gearDamage(world.carried, world.gear);
      const summarize = container => {
        let n = 0;
        let wt = 0;
        let gold = 0;
        let coin = 0;
        for (const id of Object.keys(items)) {
          const count = container[id] || 0;
          if (!count) continue;
          if (id === 'moonstone') {
            coin += count;
            continue;
          }
          n += count;
          wt += count * itemWeight(id);
          gold += count * itemWorth(id);
        }
        const detail = Object.keys(items).filter(id => container[id]).map(id => items[id].name + ' ×' + container[id]).join(', ');
        return { n, line: n + ' goods · ' + wt.toFixed(1) + ' kg · worth ' + gold + ' gold', coin, detail: detail || 'empty' };
      };
      const pack = summarize(world.carried);
      label(coins, pack.coin + ' ms' + (pack.n ? ' · ' + pack.n + ' items' : '') + (bonus ? ' · +' + bonus + ' dmg' : '') + (packOpen ? ' — ' + pack.detail : ''));
      label(byId('risk'), town ? town.name : 'Wilderness');
      byId('risk').dataset.danger = String(!town);
      if (town) {
        const vault = summarize(world.bank);
        label(byId('bank'), 'Bank: ' + vault.coin + ' ms' + (vault.n ? ' · ' + vault.n + ' items' : '') + (bankOpen ? ' — ' + vault.detail : ''));
      } else label(byId('bank'), '');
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
      if (mountModel) mountModel.root.setEnabled(false);
      if (byId('target-frame')) byId('target-frame').hidden = true;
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
