/**
 * Last Days: Apocalypse — New Haven Valley
 * Babylon.js WebGPU primary / WebGL2 fallback + Infinite Creation crafting.
 */

import {
  Color3, Color4, MeshBuilder, Scene, StandardMaterial, Vector3,
} from './vendor/babylon-lda.js';
import {
  setupAtmosphere,
  updateAtmosphere,
  tintAtmosphereForElevation,
  applyWeatherSurfaceGloss,
  applyBiomeMaterialAccents,
  applySceneColorGrade,
  spawnBarricadeImpactSpark,
  createSurvivorVisual,
  createFxSystem,
  castShadow,
  createWeatherVfx,
  triggerSurvivorSwing,
  updateSurvivorAnim,
  triggerZombieHitReact,
  spawnBloodDecal,
  spawnSporeCloudMesh,
  spawnScavengeSparkle,
  spawnMeleeTrail,
  createWarmWindowLights,
} from './src/visuals.js';

import { createPhysiology } from './src/schemas.js';
import { createIsoCamera } from './src/camera.js';
import { createWorld } from './src/world.js';
import {
  createPlayerLoadout, encumbranceTier, placeItem, removeItem, findFirstFitAcross,
  makeContainer, moveItemTo, findFirstCell,
} from './src/inventory.js';
import { tickPhysiology, applyWound } from './src/physiology.js';
import { updateZombies, propagateSound, SOUND_REF, ARCHETYPES, onZombieKilled } from './src/zombies.js';
import { attemptCreation, createCreationMemory } from './src/creation.js';
import {
  createCharacter,
  gainSkillXp,
  hasTrait,
  traitMods,
  traitPointsRemaining,
  TRAITS,
  OCCUPATIONS,
  formatOccupationSkills,
  traitCostLabel,
} from './src/character.js';
import { defOf, itemDims } from './src/materials.js';
import { saveWorldState, loadWorldState, loadMeta, downloadSave, importSaveFile } from './src/persist.js';
import { bindUi, refreshHud, refreshInventory, refreshMedical, setPanel, hideTitle } from './src/ui.js';
import { createGridItem } from './src/schemas.js';
import { createMetaDirector, ACTIVE_RADIUS } from './src/meta-director.js';
import { zoneLabel, zoneAt } from './src/zones.js';
import { standYAt, sampleElevation, feetYAt } from './src/env-terrain.js';
import { createUtilityState, createNode, PRESET_NODES, tickElectrical, tickPlumbing, advanceInfrastructure } from './src/utilities.js';
import { seasonForDay, weatherFor } from './src/weather.js';
import { useMedicalItem, applyTourniquet, removeTourniquet, tickAshStrain } from './src/medical.js';
import { createGameEngine } from './src/engine-boot.js';
import { createLandmarkSystem } from './src/landmarks.js';
import { createRoadNetwork } from './src/roads.js';
import { createVehicle, updateVehicle, applyVehicleSave, vehicleDrivable } from './src/vehicles.js';
import { buildChunkDelta, applyLootDelta } from './src/chunk-delta.js';
import { obstaclesFromWorld } from './src/navigation.js';
import { enableHavok, addDynamicBox } from './src/physics.js';
import { initRecast, createCrowdController } from './src/navmesh.js';
import { createAudio } from './src/audio.js';
import { createTelemetry } from './src/telemetry.js';
import {
  updateInteriorCutaway, resolveBuildingFloor, playerInsideAnyInterior,
} from './src/interiors.js';
import { APOCALYPSE_ASSET_COUNT } from './src/apocalypse/index.js';
import { spawnApocalypseShowcase, SHOWCASE_ORIGIN } from './src/apocalypse/spawn.js';

const canvas = document.getElementById('world');
const uiRoot = document.getElementById('ui-root');
const els = bindUi(uiRoot);

function selectedTraitIds() {
  return [...document.querySelectorAll('input[name="trait"]:checked')].map((el) => el.value);
}

function readCharacterCreate() {
  const occupationId = document.getElementById('sel-occupation')?.value || 'unemployed';
  const traitIds = selectedTraitIds();
  if (!traitIds.length) traitIds.push('curiousHands');
  return createCharacter(occupationId, traitIds);
}

function refreshCharCreate() {
  const occupationId = document.getElementById('sel-occupation')?.value || 'unemployed';
  const occ = OCCUPATIONS[occupationId];
  const traitIds = selectedTraitIds();
  const remaining = traitPointsRemaining(occupationId, traitIds);
  const ptsEl = document.getElementById('trait-points');
  const hint = document.getElementById('points-hint');
  const startBtn = document.getElementById('btn-start');
  const occDetail = document.getElementById('occ-detail');
  const summary = document.getElementById('build-summary');
  if (ptsEl) {
    ptsEl.textContent = String(remaining);
    ptsEl.classList.toggle('over', remaining < 0);
  }
  if (hint) {
    hint.textContent = remaining < 0
      ? 'Over budget — drop a beneficial trait or take a disadvantage.'
      : remaining === 0
        ? 'Budget spent. Ready to enter Oakridge.'
        : `${remaining} unspent — take more benefits or save the slack.`;
  }
  if (startBtn) startBtn.disabled = remaining < 0;
  if (occDetail && occ) {
    occDetail.innerHTML = `<div>${occ.blurb}</div><div class="skills">${formatOccupationSkills(occupationId)} · ${occ.points} trait pts</div>`;
  }
  if (summary) {
    const names = traitIds.map((id) => TRAITS[id]?.name || id);
    summary.textContent = names.length
      ? `Build: ${occ?.name || occupationId} with ${names.join(', ')}.`
      : `Build: ${occ?.name || occupationId} with no traits selected.`;
  }
}

function buildCharCreateUi() {
  const sel = document.getElementById('sel-occupation');
  const pos = document.getElementById('traits-positive');
  const neg = document.getElementById('traits-negative');
  if (!sel || !pos || !neg) return;

  sel.innerHTML = '';
  for (const [id, occ] of Object.entries(OCCUPATIONS)) {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = `${occ.name} (${occ.points} pts)`;
    if (id === 'unemployed') opt.selected = true;
    sel.appendChild(opt);
  }

  const makeRow = (id, t) => {
    const label = document.createElement('label');
    label.className = 'trait-row';
    label.innerHTML = `
      <input type="checkbox" name="trait" value="${id}" ${id === 'curiousHands' ? 'checked' : ''}>
      <span><span class="t-name">${t.name}</span><span class="t-desc">${t.desc}</span></span>
      <span class="t-cost">${traitCostLabel(t.cost)}</span>`;
    return label;
  };

  const entries = Object.entries(TRAITS).sort((a, b) => a[1].name.localeCompare(b[1].name));
  for (const [id, t] of entries) {
    (t.cost < 0 ? pos : neg).appendChild(makeRow(id, t));
  }

  sel.addEventListener('change', refreshCharCreate);
  for (const input of document.querySelectorAll('input[name="trait"]')) {
    input.addEventListener('change', () => {
      refreshCharCreate();
    });
  }
  refreshCharCreate();
}

buildCharCreateUi();

const keys = new Set();
window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (['Tab', 'Space'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

const { engine, backend: gfxBackend } = await createGameEngine(canvas);
const scene = new Scene(engine);
scene.fogMode = Scene.FOGMODE_LINEAR ?? 1;
const atmo = setupAtmosphere(scene);
const windowLights = createWarmWindowLights(scene);
const sun = atmo.sun;
const hemi = atmo.hemi;
atmo.sceneFog = scene;

const iso = createIsoCamera(scene, canvas, new Vector3(0, 1, 6));
const world = createWorld(scene, atmo);
const fx = createFxSystem(scene, uiRoot);
const weatherVfx = createWeatherVfx(scene);
const bloodDecals = [];
const meleeTrails = [];
let camShake = 0;
let worldTime = 0;
const landmarks = createLandmarkSystem(scene, world.mats, atmo);
const roads = createRoadNetwork(scene, world.mats.asphalt);

function interiorBuildings() {
  const list = [...landmarks.buildings];
  if (world.starterInterior) list.push(world.starterInterior);
  return list;
}
const vehicles = [
  createVehicle(scene, { id: 'sedan_oak', x: 8, z: 12, yaw: -0.4, label: 'Oakridge Sedan' }),
  createVehicle(scene, { id: 'sedan_strip', x: 42, z: 28, yaw: 1.2, label: 'Strip-Mall Hatchback' }),
];
let activeVehicle = null;
const audio = createAudio();
const telemetry = createTelemetry();
let apocalypsePack = { count: 0 };
void spawnApocalypseShowcase(scene).then((pack) => {
  apocalypsePack = pack;
  telemetry.track('apocalypse_assets', {
    catalog: APOCALYPSE_ASSET_COUNT,
    spawned: pack.count,
    yard: SHOWCASE_ORIGIN,
  });
  if (!state.running && state.notice.startsWith('Preparing the showcase')) {
    state.notice = `Showcase ready: ${pack.count} models. Yard at east (${SHOWCASE_ORIGIN.x}, ${SHOWCASE_ORIGIN.z}).`;
  }
}).catch((err) => console.error('[apocalypse] showcase startup failed:', err));
const crowd = createCrowdController();
let physicsApi = { ok: false };
let bootToastShown = false;

window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
window.addEventListener('keydown', () => audio.unlock(), { once: true });
const meta = createMetaDirector(42);
const utilities = createUtilityState();
// Starter off-grid kit staged at the house (activates after municipal fail)
utilities.nodes.push(
  createNode({ ...PRESET_NODES.generator, x: 4, z: -5, fuelL: 12, on: false }),
  createNode({ ...PRESET_NODES.battery, x: 4.5, z: -5 }),
  createNode({ ...PRESET_NODES.solar, x: 3, z: -3 }),
  createNode({ ...PRESET_NODES.rainBarrel, x: -3, z: -5 }),
  createNode({ ...PRESET_NODES.filter, x: -3.2, z: -4.5 }),
  createNode({ ...PRESET_NODES.cistern, x: -3.5, z: -4 }),
  createNode({ ...PRESET_NODES.freezer, x: 1, z: -3, on: false }),
);

const survivor = createSurvivorVisual(scene, world.mats);
const playerMesh = survivor.root;
castShadow(atmo, survivor.meshes[0]);
for (const m of survivor.meshes) castShadow(atmo, m);

const utilMats = {
  gen: new StandardMaterial('utilGen', scene),
  solar: new StandardMaterial('utilSolar', scene),
  tank: new StandardMaterial('utilTank', scene),
  batt: new StandardMaterial('utilBatt', scene),
};
utilMats.gen.diffuseColor = new Color3(0.35, 0.35, 0.4);
utilMats.solar.diffuseColor = new Color3(0.15, 0.25, 0.45);
utilMats.tank.diffuseColor = new Color3(0.3, 0.45, 0.5);
utilMats.batt.diffuseColor = new Color3(0.25, 0.5, 0.3);
for (const n of utilities.nodes) {
  let mesh;
  if (n.kind === 'solar') {
    mesh = MeshBuilder.CreateBox(`util_${n.id}`, { width: 1.4, height: 0.1, depth: 0.9 }, scene);
    mesh.position = new Vector3(n.x, 3.5, n.z);
    mesh.material = utilMats.solar;
  } else if (n.kind === 'rainBarrel' || n.kind === 'cistern') {
    mesh = MeshBuilder.CreateCylinder(`util_${n.id}`, { height: 1.2, diameter: 0.9 }, scene);
    mesh.position = new Vector3(n.x, 0.6, n.z);
    mesh.material = utilMats.tank;
  } else if (n.kind === 'battery') {
    mesh = MeshBuilder.CreateBox(`util_${n.id}`, { width: 0.6, height: 0.5, depth: 0.4 }, scene);
    mesh.position = new Vector3(n.x, 0.3, n.z);
    mesh.material = utilMats.batt;
  } else if (n.kind === 'generator') {
    mesh = MeshBuilder.CreateBox(`util_${n.id}`, { width: 1.0, height: 0.7, depth: 0.6 }, scene);
    mesh.position = new Vector3(n.x, 0.4, n.z);
    mesh.material = utilMats.gen;
  } else {
    mesh = MeshBuilder.CreateBox(`util_${n.id}`, { width: 0.5, height: 0.5, depth: 0.5 }, scene);
    mesh.position = new Vector3(n.x, 0.3, n.z);
    mesh.material = utilMats.gen;
  }
  n.mesh = mesh;
}

const state = {
  running: false,
  paused: false,
  panel: null,
  notice: 'Preparing the showcase in the east yard. Find scrap; invent at the workbench.',
  noticeT: 7,
  bootLine: 'booting…',
  player: { x: 0, y: 0.9, z: 6, yaw: 0, crouched: false },
  phys: createPhysiology(),
  character: createCharacter('unemployed', ['curiousHands']),
  loadout: createPlayerLoadout(),
  creationMemory: createCreationMemory(),
  openLoot: null,
  openLootPile: null,
  selected: null,
  selectedFrom: null,
  atCraftStation: false,
  craftStationLabel: null,
  meleeCd: 0,
  meleeHitPulse: 0,
  hitStopT: 0,
  heartCd: 0,
  breathCd: 0,
  zombieAudioCd: 0,
  grabWarnCd: 0,
  simAcc: 0,
  ambientC: 16,
  wind: { x: 1, z: 0.2 },
  weather: weatherFor(1, 8 * 60, 'spring'),
  sporeClouds: [],
  migrateAcc: 0,
  hourAcc: 0,
  renderFogBase: null,
};

// Starter scraps so Infinite Creation is immediately learnable
placeItem(state.loadout.pantsL, 'nails');
placeItem(state.loadout.pantsR, 'rag');
placeItem(state.loadout.backpack, 'scrap_wood');
placeItem(state.loadout.backpack, 'stick');
placeItem(state.loadout.chestRig, 'hammer');

function systemsBootLine() {
  const h = physicsApi.ok ? 'Havok ON' : 'Havok off';
  const n = crowd.backend === 'recast-wasm' ? 'Recast ON' : 'steer nav';
  return `${h} · ${n}`;
}

function onSystemsBoot() {
  state.bootLine = systemsBootLine();
  crowd.resyncHeights(world.zombies, feetYAt);
  if (state.running && !bootToastShown) {
    bootToastShown = true;
    toast(`Systems: ${state.bootLine}`, 5);
  }
}

void enableHavok(scene).then((api) => {
  physicsApi = api;
  world.setPhysicsApi?.(api);
  telemetry.track('physics_boot', { ok: api.ok, ground: 'height-sampled' });
  onSystemsBoot();
  return api;
});
void initRecast().then((r) => {
  telemetry.track('recast_boot', { ok: r.ok, backend: crowd.backend });
  onSystemsBoot();
  return r;
});

function toast(msg, seconds = 4) {
  state.notice = msg;
  state.noticeT = seconds;
}

function snapshot() {
  return buildChunkDelta({
    worldSeed: 42,
    phys: state.phys,
    character: state.character,
    creationMemory: state.creationMemory,
    loadout: state.loadout,
    player: state.player,
    lootPiles: world.lootPiles,
    placedBuilds: world.placedBuilds,
    vehicles,
    utilities,
    meta: meta.serialize(),
  });
}

async function tryLoad() {
  const saved = await loadWorldState('slot1');
  if (!saved) return false;
  Object.assign(state.phys, saved.phys || {});
  Object.assign(state.character, saved.character || {});
  state.creationMemory = saved.creationMemory || createCreationMemory();
  if (saved.loadout) state.loadout = saved.loadout;
  if (saved.player) Object.assign(state.player, saved.player);
  if (saved.utilities) {
    utilities.municipalPower = saved.utilities.municipalPower;
    utilities.municipalWater = saved.utilities.municipalWater;
    utilities.powerFailDay = saved.utilities.powerFailDay;
    utilities.waterFailDay = saved.utilities.waterFailDay;
    if (saved.utilities.nodes) {
      for (const nd of saved.utilities.nodes) {
        const live = utilities.nodes.find((n) => n.id === nd.id || (n.kind === nd.kind && n.x === nd.x));
        if (live) Object.assign(live, nd, { mesh: live.mesh });
      }
    }
  }
  if (saved.meta) meta.deserialize(saved.meta);
  if (saved.takenLoot) applyLootDelta(world.lootPiles, saved.takenLoot);
  if (saved.vehicles) {
    for (const vd of saved.vehicles) {
      const live = vehicles.find((v) => v.id === vd.id);
      if (live) applyVehicleSave(live, vd);
    }
  }
  if (saved.builds?.length) {
    for (const b of saved.builds) {
      const mesh = MeshBuilder.CreateBox(`build_load_${world.placedBuilds.length}`, {
        width: 1.6, height: 1.4, depth: 0.25,
      }, scene);
      mesh.position = new Vector3(b.x, 0.7, b.z);
      mesh.rotation.y = b.yaw || 0;
      mesh.material = world.mats.woodMat;
      world.placedBuilds.push({
        mesh, hp: b.hp, maxHp: b.maxHp, defId: b.defId, x: b.x, z: b.z,
      });
    }
  }
  return true;
}

function nearbyToolDefs() {
  const tools = [];
  for (const c of [state.loadout.pantsL, state.loadout.pantsR, state.loadout.chestRig, state.loadout.backpack]) {
    for (const item of c.items) {
      const tags = defOf(item.defId)?.tags || [];
      if (tags.includes('tool') || tags.includes('fastener_tool') || tags.includes('blade')) tools.push(item.defId);
    }
  }
  return tools;
}

function doCraft() {
  if (!refreshAtCraftFlag()) {
    toast('Stand at a Creation Bench to invent.');
    return;
  }
  const bench = state.loadout.craftBench;
  if (!bench.items.length) return;
  const result = attemptCreation(bench.items, state.creationMemory, {
    nearbyTools: nearbyToolDefs(),
    day: state.character.daySurvived,
  });
  {
    const craftMods = traitMods(state.character);
    const noise = Math.max(5, (result.noiseDb || 8) + (craftMods.craftNoiseDb || 0));
    propagateSound(world.zombies, state.player, noise);
    meta.addNoise(state.player.x, state.player.z, noise);
  }
  if (!result.ok) {
    toast(result.message);
    refreshInv();
    return;
  }
  // Consume
  for (const id of result.consumeIds) {
    if (id === '__tool__') continue;
    removeItem(bench, id);
  }
  const dims = itemDims(result.product);
  const product = createGridItem({
    defId: result.product,
    width: dims.w,
    height: dims.h,
    baseWeightKg: defOf(result.product)?.weightKg ?? 0.5,
    durabilityPct: Math.min(100, 100 * (result.qualityMod || 1)),
  });
  // Try place product on bench, else backpack
  let placed = placeItem(bench, result.product, { durabilityPct: product.durabilityPct });
  if (!placed) placed = findFirstFitAcross(state.loadout, result.product)?.item;
  if (!placed) {
    bench.items.push(product);
  }
  let xp = result.xpAmount;
  const mods = traitMods(state.character);
  if (result.newlyLearned) xp += mods.discoveryXpBonus || (hasTrait(state.character, 'curiousHands') ? 20 : 0);
  if (result.xpSkill) gainSkillXp(state.character, result.xpSkill, xp);
  audio.craft(state.player);
  telemetry.track('craft', {
    recipeId: result.recipeId,
    product: result.product,
    newlyLearned: result.newlyLearned,
  });
  toast(result.message + (result.hint ? ` — ${result.hint}` : ''));
  refreshInv();
}

function containerByKey(key) {
  if (key === 'backpack') return state.loadout.backpack;
  if (key === 'bench') return state.loadout.craftBench;
  if (key === 'loot') return state.openLoot;
  if (key === 'pantsL') return state.loadout.pantsL;
  if (key === 'pantsR') return state.loadout.pantsR;
  if (key === 'chestRig') return state.loadout.chestRig;
  return null;
}

function findItemById(instanceId) {
  for (const key of ['backpack', 'bench', 'loot', 'pantsL', 'pantsR', 'chestRig']) {
    const c = containerByKey(key);
    const item = c?.items.find((i) => i.instanceId === instanceId);
    if (item) return { key, container: c, item };
  }
  return null;
}

function clearEmptyLoot() {
  if (state.openLoot && state.openLoot.items.length === 0 && state.openLootPile) {
    state.openLootPile.taken = true;
    if (state.openLootPile.mesh) state.openLootPile.mesh.isVisible = false;
    if (state.openLootPile.flag) state.openLootPile.flag.isVisible = false;
    state.openLoot = null;
    state.openLootPile = null;
  }
}

function handleInvMove(instanceId, fromKey, toKey, gridX, gridY) {
  if (toKey === 'bench' && !state.atCraftStation) {
    toast('Need a Creation Bench nearby to use that surface.');
    return;
  }
  const found = findItemById(instanceId);
  if (!found) return;
  const from = found.container;
  const to = containerByKey(toKey);
  if (!from || !to) return;
  const placed = moveItemTo(from, found.item, to, gridX, gridY, found.item.rotated);
  if (!placed) {
    toast('Cannot place there.');
    refreshInv();
    return;
  }
  state.selected = placed;
  state.selectedFrom = toKey;
  clearEmptyLoot();
  audio.ui();
  refreshInv();
}

function nearestCraftStation(maxDist = 2.2) {
  const stations = world.craftStations || [];
  let best = null;
  let bestD = maxDist;
  for (const s of stations) {
    const d = Math.hypot(s.x - state.player.x, s.z - state.player.z);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function refreshAtCraftFlag() {
  const station = nearestCraftStation();
  state.atCraftStation = !!station;
  state.craftStationLabel = station?.label || null;
  return station;
}

function refreshInv() {
  refreshAtCraftFlag();
  refreshInventory(els, {
    loadout: state.loadout,
    openLoot: state.openLoot,
    selected: state.selected,
    creationMemory: state.creationMemory,
    nearbyTools: nearbyToolDefs(),
    atCraftStation: state.atCraftStation,
    onSelect: (item, fromKey, cellX, cellY) => {
      // Empty cell click with a selection → free place
      if (!item && state.selected && cellX != null && cellY != null) {
        handleInvMove(
          state.selected.instanceId,
          state.selectedFrom,
          fromKey,
          cellX,
          cellY,
        );
        return;
      }
      if (!item) {
        state.selected = null;
        state.selectedFrom = null;
        refreshInv();
        return;
      }
      state.selected = item;
      state.selectedFrom = fromKey;
      refreshInv();
    },
    onMove: handleInvMove,
    onCraft: doCraft,
  });
}

function interact() {
  // Interior building loot / sleep
  for (const b of interiorBuildings()) {
    for (const it of b.interactives || []) {
      if (it.taken) continue;
      const d = Math.hypot(it.x - state.player.x, it.z - state.player.z);
      if (d > 1.8) continue;
      if (Math.abs((it.y || 0.9) - state.player.y) > 1.6) continue;
      if (it.interact === 'sleep') {
        toast('You rest indoors…');
        tickPhysiology(state.phys, {
          minutes: 60,
          sleeping: true,
          activity: 'sleep',
          surfaceMod: it.surfaceMod || 1,
          ambientC: state.ambientC,
          trait: traitMods(state.character),
        });
        state.character.minutes += 60;
        audio.ui();
        return;
      }
      if (it.defId) {
        const placed = findFirstFitAcross(state.loadout, it.defId);
        if (!placed) {
          toast('No pack space for interior loot.');
          return;
        }
        it.taken = true;
        if (it.mesh) it.mesh.isVisible = false;
        toast(`Looted ${defOf(it.defId)?.name || it.defId} from inside.`);
        audio.ui();
        telemetry.track('interior_loot', { defId: it.defId, building: b.id });
        return;
      }
    }
  }

  // Enter / exit vehicle
  if (activeVehicle) {
    activeVehicle.occupied = false;
    activeVehicle = null;
    state.player.y = standYAt(state.player.x, state.player.z);
    playerMesh.setEnabled(true);
    toast('Exited vehicle.');
    return;
  }
  let nearestCar = null;
  let carDist = 2.8;
  for (const v of vehicles) {
    const d = Math.hypot(v.x - state.player.x, v.z - state.player.z);
    if (d < carDist) {
      carDist = d;
      nearestCar = v;
    }
  }
  if (nearestCar) {
    const check = vehicleDrivable(nearestCar);
    nearestCar.occupied = true;
    activeVehicle = nearestCar;
    toast(check.ok
      ? `${nearestCar.label} — ${nearestCar.fuelL.toFixed(0)}L · WASD drive · Space brake · E exit`
      : `${nearestCar.label} sputters: ${check.reason} (still enter to check parts)`);
    return;
  }

  // Utility nodes (generator toggle, cistern status)
  let nearestUtil = null;
  let utilDist = 2.4;
  for (const n of utilities.nodes) {
    const d = Math.hypot(n.x - state.player.x, n.z - state.player.z);
    if (d < utilDist) {
      utilDist = d;
      nearestUtil = n;
    }
  }
  if (nearestUtil && (nearestUtil.kind === 'generator' || nearestUtil.kind === 'solar' || nearestUtil.kind === 'freezer' || nearestUtil.kind === 'cistern' || nearestUtil.kind === 'rainBarrel')) {
    if (nearestUtil.kind === 'generator') {
      if (!utilities.municipalPower && nearestUtil.fuelL <= 0) {
        toast('Generator is out of fuel.');
        return;
      }
      nearestUtil.on = !nearestUtil.on;
      if (nearestUtil.on && utilities.municipalPower) {
        toast('Grid still up — generator on standby (will matter after Day ' + utilities.powerFailDay + ').');
      } else if (nearestUtil.on) {
        toast(`Generator ON — ${nearestUtil.fuelL.toFixed(1)}L fuel · ~${nearestUtil.noiseDb} dB (baffle it or draw a horde).`);
        meta.addNoise(nearestUtil.x, nearestUtil.z, nearestUtil.noiseDb);
        propagateSound(world.zombies, { x: nearestUtil.x, z: nearestUtil.z }, nearestUtil.noiseDb);
      } else {
        toast('Generator OFF.');
      }
      return;
    }
    if (nearestUtil.kind === 'freezer' || nearestUtil.kind === 'solar') {
      nearestUtil.on = !nearestUtil.on;
      toast(`${nearestUtil.label} ${nearestUtil.on ? 'ON' : 'OFF'}. ${utilities.lastLog || ''}`);
      return;
    }
    if (nearestUtil.kind === 'cistern' || nearestUtil.kind === 'rainBarrel') {
      toast(`${nearestUtil.label}: ${(nearestUtil.ml / 1000).toFixed(0)}L / ${(nearestUtil.mlCap / 1000).toFixed(0)}L${nearestUtil.filtered ? ' (filtered)' : ' (boil before drinking)'}`);
      return;
    }
  }

  // Loot
  let best = null;
  let bestD = 2.2;
  for (const pile of world.lootPiles) {
    if (pile.taken) continue;
    const d = Math.hypot(pile.x - state.player.x, pile.z - state.player.z);
    if (d < bestD) {
      bestD = d;
      best = pile;
    }
  }
  if (best) {
    state.openLoot = makeContainer('groundLoot', 'loot');
    placeItem(state.openLoot, best.defId);
    const lootMods = traitMods(state.character);
    const lootName = defOf(best.defId)?.name || best.defId;
    if (lootMods.extraLootChance > 0 && Math.random() < lootMods.extraLootChance) {
      const extras = ['nails', 'scrap_wood', 'rag', 'scrap_metal', 'wire', 'stick'];
      const extra = extras[Math.floor(Math.random() * extras.length)];
      placeItem(state.openLoot, extra);
      toast(`Scavenger find: ${lootName} + ${defOf(extra)?.name || extra}.`);
    } else {
      toast(`Found ${lootName}. Drag into your pack.`);
    }
    fx.floatText(engine, iso.camera, best.x, 1.1, best.z, lootName, 'loot');
    world.pushScavengeFx?.(spawnScavengeSparkle(scene, best.x, best.z, world.mats));
    audio.lootOpen(state.player);
    state.openLootPile = best;
    state.panel = 'inv';
    setPanel(els, 'inv');
    refreshInv();
    return;
  }

  // Creation bench — must seek the physical workbench
  const station = nearestCraftStation();
  if (station) {
    state.atCraftStation = true;
    state.craftStationLabel = station.label;
    state.panel = 'inv';
    setPanel(els, 'inv');
    refreshInv();
    toast(`${station.label} — drag scrap onto the bench, then Combine / Experiment.`);
    return;
  }

}

function findPlaceableInPack() {
  for (const key of ['pantsL', 'pantsR', 'chestRig', 'backpack', 'craftBench']) {
    const c = state.loadout[key];
    for (const item of c.items) {
      const tags = defOf(item.defId)?.tags || [];
      if (tags.includes('fortify') || tags.includes('placeable')) {
        return { key, item, def: defOf(item.defId) };
      }
    }
  }
  return null;
}

function placeCreation() {
  const found = findPlaceableInPack();
  if (!found) {
    toast('No placeable creation in pack — invent a nailed plank or barricade first.');
    return;
  }
  const hp = found.def.traits?.barricadeHp || 80;
  const mesh = MeshBuilder.CreateBox(`build_${world.placedBuilds.length}`, {
    width: 1.6,
    height: 1.4,
    depth: 0.25,
  }, scene);
  const forwardX = Math.sin(state.player.yaw);
  const forwardZ = Math.cos(state.player.yaw);
  mesh.position = new Vector3(
    state.player.x + forwardX * 1.4,
    0.7,
    state.player.z + forwardZ * 1.4,
  );
  mesh.rotation.y = state.player.yaw;
  mesh.material = world.mats.woodMat;
  const build = {
    mesh,
    hp,
    maxHp: hp,
    defId: found.item.defId,
    x: mesh.position.x,
    z: mesh.position.z,
  };
  world.placedBuilds.push(build);
  if (physicsApi.ok) {
    havokPromise.then((api) => {
      if (api.ok) build.aggregate = addDynamicBox(scene, api.PhysicsAggregate, api.PhysicsShapeType, mesh, 55);
    });
  }
  removeItem(state.loadout[found.key], found.item.instanceId);
  propagateSound(world.zombies, state.player, SOUND_REF.craftHammer);
  audio.craft(state.player);
  gainSkillXp(state.character, 'carpentry', 6);
  telemetry.track('place_build', { defId: found.item.defId, hp });
  toast(`Placed ${found.def.name} (${hp} HP). Brutes will love chewing on this.`);
  if (state.panel === 'inv') refreshInv();
}

function heldWeapon() {
  for (const key of ['chestRig', 'pantsL', 'pantsR', 'backpack']) {
    for (const item of state.loadout[key].items) {
      const def = defOf(item.defId);
      if (def?.tags?.includes('melee') || def?.tags?.includes('weapon')) {
        return { item, def };
      }
    }
  }
  return { item: null, def: { traits: { damage: 12, reach: 1.2, noiseDb: 30 } } };
}

function meleeAttack() {
  if (state.meleeCd > 0 || state.phys.staminaPct < 8) return;
  const { def } = heldWeapon();
  const traits = def.traits || {};
  const mods = traitMods(state.character);
  state.meleeCd = 0.55;
  state.phys.staminaPct -= 8 * (mods.staminaDrainMult || 1);
  const reach = traits.reach || 1.6;
  const dmg = (traits.damage || 22) * (mods.meleeDamageMult || 1);
  propagateSound(world.zombies, state.player, traits.noiseDb || SOUND_REF.meleeSwing);
  meta.addNoise(state.player.x, state.player.z, traits.noiseDb || SOUND_REF.meleeSwing);
  audio.swing(state.player);
  audio.swingWhoosh(state.player);
  triggerSurvivorSwing(survivor);
  meleeTrails.push(spawnMeleeTrail(
    scene,
    state.player.x,
    state.player.y,
    state.player.z,
    state.player.yaw,
  ));
  // Brief forward lunge for weight
  state.player.x += Math.sin(state.player.yaw) * 0.18;
  state.player.z += Math.cos(state.player.yaw) * 0.18;
  let hit = false;
  for (const z of world.zombies) {
    if (z.hp <= 0) continue;
    const d = Math.hypot(z.x - state.player.x, z.z - state.player.z);
    if (d > reach) continue;
    const toZ = Math.atan2(z.x - state.player.x, z.z - state.player.z);
    let diff = toZ - state.player.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 0.9) continue;
    z.hp -= dmg;
    hit = true;
    state.meleeHitPulse = 0.32;
    state.hitStopT = 0.085;
    state.meleeCd = 0.46;
    fx.hitStopFlash();
    state.phys.staminaPct = Math.min(100, state.phys.staminaPct + 6);
    audio.hit(z.x, z.z, state.player);
    fx.flashMesh(z.bodyMat, 100);
    triggerZombieHitReact(z, dmg > 30 ? 1.3 : 1);
    spawnBloodDecal(scene, world.mats, z.x, z.z, bloodDecals);
    fx.floatText(engine, iso.camera, z.x, (z.visualHeight || 1.5), z.z, `-${Math.round(dmg)}`, 'dmg');
    camShake = Math.max(camShake, 0.22);
    if (z.hp <= 0) {
      z.corpseT = 0.95;
      onZombieKilled(z);
      spawnBloodDecal(scene, world.mats, z.x, z.z, bloodDecals);
      fx.floatText(engine, iso.camera, z.x, (z.visualHeight || 1.5) + 0.4, z.z, 'DOWN', 'kill');
      toast(`${ARCHETYPES[z.archetypeId].name} down.`);
      gainSkillXp(state.character, def.tags?.includes('blade') ? 'shortBlade' : 'shortBlunt', 8);
      telemetry.track('kill', { archetype: z.archetypeId, day: state.character.daySurvived });
    }
  }
  if (!hit) {
    toast('Swing and miss.');
    fx.floatText(engine, iso.camera, state.player.x, 1.2, state.player.z, 'miss', 'dmg');
  }
}

function updatePlayer(dt) {
  const mods = traitMods(state.character);
  const strength = (state.character.skills.strength.level || 0) + (mods.strengthBonus || 0);
  const enc = encumbranceTier(state.loadout, strength, mods.packWeightMult || 1);

  // Driving mode
  if (activeVehicle) {
    const drive = updateVehicle(activeVehicle, dt, {
      forward: keys.has('KeyW') || keys.has('ArrowUp'),
      back: keys.has('KeyS') || keys.has('ArrowDown'),
      left: keys.has('KeyA') || keys.has('ArrowLeft'),
      right: keys.has('KeyD') || keys.has('ArrowRight'),
      brake: keys.has('Space'),
    });
    state.player.x = activeVehicle.x;
    state.player.z = activeVehicle.z;
    state.player.y = standYAt(state.player.x, state.player.z) + 0.28;
    state.player.yaw = activeVehicle.yaw;
    playerMesh.setEnabled(false);
    if (drive.noiseDb > 50) {
      propagateSound(world.zombies, state.player, drive.noiseDb);
      meta.addNoise(state.player.x, state.player.z, drive.noiseDb);
      audio.engine(state.player, Math.min(1, Math.abs(activeVehicle.speed) / 12));
    }
    if (drive.stall) toast(drive.stall);
    iso.setTarget(state.player.x, state.player.y, state.player.z);
    world.ensureRing(state.player.x, state.player.z);
    landmarks.ensureNear(state.player.x, state.player.z);
    roads.ensureNear(state.player.x, state.player.z);
    return { enc, sprinting: false, moving: Math.abs(activeVehicle.speed) > 0.5 };
  }

  playerMesh.setEnabled(true);
  let mx = 0;
  let mz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
  state.player.crouched = keys.has('KeyC');

  const len = Math.hypot(mx, mz);
  let sprinting = false;
  if (len > 0) {
    mx /= len;
    mz /= len;
    // Camera-relative: W walks away from the camera (into the scene), D walks screen-right.
    // ArcRotateCamera sits at (sin α, cos α) on XZ — forward is the opposite of that.
    const yaw = iso.yaw;
    const rx = mx * Math.cos(yaw) - mz * Math.sin(yaw);
    const rz = -mx * Math.sin(yaw) - mz * Math.cos(yaw);
    sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
    if (sprinting && (!enc.canSprint || state.phys.staminaPct < 5)) sprinting = false;
    const sprintMul = (enc.sprintMult || 1) * (mods.sprintSpeedMult || 1);
    const speed = (sprinting ? 5.2 * sprintMul : state.player.crouched ? 1.4 : 2.8) * enc.walkMult;
    if (sprinting) {
      state.phys.staminaPct = Math.max(
        0,
        state.phys.staminaPct - dt * 18 * enc.staminaMult * (mods.staminaDrainMult || 1),
      );
    }
    state.player.x += rx * speed * dt;
    state.player.z += rz * speed * dt;
    state.player.yaw = Math.atan2(rx, rz);
    const footDb = sprinting ? SOUND_REF.sprint : state.player.crouched ? SOUND_REF.crouchCarpet : SOUND_REF.walkAsphalt;
    if (Math.random() < dt * 1.2) {
      propagateSound(world.zombies, state.player, footDb + enc.noiseDb + (mods.footNoiseDb || 0));
      audio.footstep(state.player, sprinting);
    }
  }

  state.player.y = resolveBuildingFloor(
    interiorBuildings(),
    state.player.x,
    state.player.z,
    state.player.y,
  );

  playerMesh.position.set(state.player.x, state.player.y - 0.9, state.player.z);
  playerMesh.rotation.y = state.player.yaw;
  // Walk bob
  if (len > 0) {
    const bob = Math.sin(worldTime * (sprinting ? 14 : 9)) * (sprinting ? 0.04 : 0.025);
    playerMesh.position.y += bob;
  }
  iso.setTarget(state.player.x, state.player.y, state.player.z);
  world.ensureRing(state.player.x, state.player.z);
  landmarks.ensureNear(state.player.x, state.player.z);
  roads.ensureNear(state.player.x, state.player.z);
  world.updateCutaway(state.player.y);
  updateInteriorCutaway(interiorBuildings(), state.player.y);

  return { enc, sprinting, moving: len > 0 };
}

function applySceneFog(fogState, elevM = 0) {
  state.renderFogBase = fogState;
  const tinted = tintAtmosphereForElevation(atmo, fogState, elevM);
  scene.fogColor = tinted.fogColor;
  scene.fogStart = tinted.fogStart;
  scene.fogEnd = Math.max(tinted.fogEnd, tinted.fogStart + 40);
  const mul = tinted.clearMul || [0.85, 0.88, 0.9];
  scene.clearColor = new Color4(
    tinted.fogColor.r * mul[0],
    tinted.fogColor.g * mul[1],
    tinted.fogColor.b * mul[2],
    1,
  );
}

function simMinute() {
  state.character.minutes += 1;
  if (state.character.minutes >= 24 * 60) {
    state.character.minutes = 0;
    state.character.daySurvived += 1;
    toast(`Dawn of day ${state.character.daySurvived}.`);
    const infra = advanceInfrastructure(utilities, state.character.daySurvived);
    if (infra) toast(infra);
  }

  const season = seasonForDay(state.character.daySurvived);
  state.weather = weatherFor(state.character.daySurvived, state.character.minutes, season);
  if (forcedWeather) {
    state.weather.condition = forcedWeather;
    state.weather.raining = forcedWeather === 'rain' || forcedWeather === 'storm';
  }
  state.ambientC = state.weather.ambientC;

  const hour = Math.floor(state.character.minutes / 60);
  const night = hour < 6 || hour >= 20;
  const bloodLoss = 1 - state.phys.bloodVolumeMl / 5000;
  const twilight = (hour >= 5 && hour < 8) || (hour >= 17 && hour < 20);
  windowLights.update({ night, twilight });
  landmarks.canyonLights?.update({ night, twilight });
  const fogState = updateAtmosphere(atmo, {
    night,
    condition: state.weather.condition,
    bloodLoss,
    panic: state.phys.panicPct,
    season: state.weather.season || season,
    minutes: state.character.minutes,
  });
  // Keep render fog independent of zombie vision range (fogVisionM) — never clamp
  // draw distance down below fogStart or the whole frame washes out.
  applySceneFog(fogState, sampleElevation(state.player.x, state.player.z));
  applySceneColorGrade(scene, atmo, {
    night,
    condition: state.weather.condition,
    bloodLoss,
    panic: state.phys.panicPct,
  });
  fx.setVignette(bloodLoss, state.phys.panicPct, 0);
  weatherVfx.setMode(state.weather.condition || 'clear');
  applyWeatherSurfaceGloss(world.mats, state.weather.condition);
  const zone = zoneAt(state.player.x, state.player.z);
  applyBiomeMaterialAccents(world.mats, {
    zoneId: zone?.id,
    elev: sampleElevation(state.player.x, state.player.z),
    night,
    season: state.weather.season || season,
  });

  // Meta-Director migration every 15 in-game minutes
  state.migrateAcc = (state.migrateAcc || 0) + 1;
  if (state.migrateAcc >= 15) {
    state.migrateAcc = 0;
    meta.migrateStep();
  }

  // Utility ticks once per in-game hour
  if (state.character.minutes % 60 === 0) {
    const elec = tickElectrical(utilities, { daylight: !night, minutes: 60 });
    tickPlumbing(utilities, { raining: state.weather.raining, minutes: 60 });
    if (elec.noiseDb > 50) {
      meta.addNoise(state.player.x, state.player.z, elec.noiseDb);
      propagateSound(world.zombies, state.player, elec.noiseDb);
    }
    const ashMsg = tickAshStrain(state.phys, state.character.daySurvived * 24 * 60 + state.character.minutes);
    if (ashMsg) toast(ashMsg);
  }
}

let last = performance.now();
function nearestLootDistance() {
  let best = Infinity;
  for (const pile of world.lootPiles) {
    if (pile.taken) continue;
    const d = Math.hypot(pile.x - state.player.x, pile.z - state.player.z);
    if (d < best) best = d;
  }
  return best;
}

function nearestPrompt() {
  if (!state.running || state.panel) return '';
  if (activeVehicle) return 'E — Exit vehicle';
  for (const v of vehicles) {
    if (Math.hypot(v.x - state.player.x, v.z - state.player.z) < 2.4) return `E — Enter ${v.label}`;
  }
  for (const pile of world.lootPiles) {
    if (pile.taken) continue;
    if (Math.hypot(pile.x - state.player.x, pile.z - state.player.z) < 2.2) {
      return `E — Loot ${defOf(pile.defId)?.name || 'scrap'}`;
    }
  }
  for (const b of interiorBuildings()) {
    for (const it of b.interactives || []) {
      if (it.taken) continue;
      if (Math.hypot(it.x - state.player.x, it.z - state.player.z) > 1.8) continue;
      if (Math.abs((it.y || 0.9) - state.player.y) > 1.6) continue;
      if (it.interact === 'sleep') return 'E — Sleep';
      if (it.defId) return `E — Take ${defOf(it.defId)?.name || 'item'}`;
    }
  }
  if (nearestCraftStation()) return 'E — Use Creation Bench';
  return '';
}

function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.hitStopT > 0) {
    state.hitStopT = Math.max(0, state.hitStopT - dt);
    dt *= 0.2;
  }
  worldTime += dt;

  world.updateLootVisuals?.(worldTime);
  world.updateScavengeFx?.(dt);
  world.updateBarricadeFx?.(dt);
  for (let i = meleeTrails.length - 1; i >= 0; i--) {
    if (!meleeTrails[i].update(dt)) meleeTrails.splice(i, 1);
  }
  fx.update(dt, engine, iso.camera);
  const promptText = nearestPrompt();
  fx.setPrompt(promptText);
  const lootD = nearestLootDistance();
  const lootNear = lootD < 4.8 && promptText.startsWith('E — Loot');
  fx.prompt?.classList.toggle('loot-near', lootNear);
  if (fx.prompt) {
    fx.prompt.style.opacity = lootNear
      ? String(0.88 + Math.sin(worldTime * 5.5) * 0.12)
      : '';
  }
  weatherVfx.update(dt, state.player, fx);

  if (camShake > 0) {
    camShake = Math.max(0, camShake - dt);
    const s = camShake * camShake;
    iso.camera.target.x += (Math.random() - 0.5) * s * 0.35;
    iso.camera.target.z += (Math.random() - 0.5) * s * 0.35;
  }

  if (state.running && !state.paused && !state.panel) {
    state.meleeCd = Math.max(0, state.meleeCd - dt);
    if (state.meleeHitPulse > 0) state.meleeHitPulse = Math.max(0, state.meleeHitPulse - dt * 2.8);
    const { enc, sprinting, moving } = updatePlayer(dt);
    updateSurvivorAnim(survivor, dt, { moving, sprinting });

    // Activate virtualized horde near player
    const requests = meta.activateNear(
      state.player.x,
      state.player.z,
      world.zombies.filter((z) => z.hp > 0),
      3,
    );
    for (const req of requests) {
      world.spawnActiveZombie(req.archetypeId, req.x, req.z);
    }
    // Virtualize far agents
    for (const z of world.zombies) {
      if (z.hp <= 0 || !z.mesh) continue;
      const dist = Math.hypot(z.x - state.player.x, z.z - state.player.z);
      if (dist > ACTIVE_RADIUS + 40) {
        meta.virtualize(z);
        z.hp = 0;
        z.mesh.setEnabled?.(false);
        z.mesh.isVisible = false;
      }
    }

    const bleeding = Object.values(state.phys.zones).some((z) => z.bleedRateMlPerMin > 5);
    const senseMods = traitMods(state.character);
    const result = updateZombies(world.zombies, state.player, dt, {
      daylight: sun.intensity > 0.4,
      fog: state.weather?.condition === 'fog' || scene.fogEnd < 70,
      playerCrouched: state.player.crouched,
      wind: state.wind,
      bleeding,
      barricades: world.placedBuilds.filter((b) => b.hp > 0),
      obstacles: obstaclesFromWorld(world.placedBuilds, vehicles),
      steer: (agent, tx, tz, speed, dti, obs) => crowd.stepAgent(agent, tx, tz, speed, dti, obs),
      enemyVisionBonus: senseMods.enemyVisionBonus,
      nightVision: senseMods.nightVision,
    });
    world.syncZombieMeshes(dt);

    for (const ev of result.events || []) {
      if (ev.type === 'barricadeHit') {
        const by = ev.y ?? feetYAt(ev.x, ev.z);
        world.pushBarricadeFx?.(spawnBarricadeImpactSpark(scene, ev.x, by, ev.z));
      }
      if (ev.type === 'barricadeDown') {
        ev.barricade.mesh.isVisible = false;
        toast('Barricade shattered!');
      }
      if (ev.type === 'spore') {
        const vis = spawnSporeCloudMesh(scene, ev.x, ev.z, ev.radius || 4);
        state.sporeClouds.push({ ...ev, t: ev.duration, mesh: vis.mesh, mat: vis.mat });
        if (atmo.glow) {
          try { atmo.glow.addIncludedOnlyMesh(vis.mesh); } catch { /* ignore */ }
        }
        toast('Bloater ruptured — spore cloud!');
      }
      if (ev.type === 'scream') {
        meta.addNoise(ev.x, ev.z, 125);
        audio.scream(ev.x, ev.z, state.player);
      }
      if (ev.type === 'alphaDown') toast('Alpha down — the pack staggers confused.');
    }
    for (const cloud of state.sporeClouds) {
      cloud.t -= dt;
      if (cloud.mesh && cloud.mat) {
        cloud.mat.alpha = Math.max(0.08, 0.4 * (cloud.t / (cloud.duration || 8)));
        cloud.mesh.scaling.x = 1 + (1 - cloud.t / (cloud.duration || 8)) * 0.35;
        cloud.mesh.scaling.z = cloud.mesh.scaling.x;
      }
      if (cloud.t > 0 && Math.hypot(cloud.x - state.player.x, cloud.z - state.player.z) < cloud.radius) {
        if (Math.random() < dt * 0.08) {
          state.phys.ashStrainInfection.infected = true;
          toast('You inhaled Ash-Strain spores.');
        }
      }
    }
    for (const cloud of state.sporeClouds) {
      if (cloud.t <= 0 && cloud.mesh) cloud.mesh.dispose?.();
    }
    state.sporeClouds = state.sporeClouds.filter((c) => c.t > 0);

    let grabProx = 0;
    let closestChase = Infinity;
    let closestChaser = null;
    for (const z of world.zombies) {
      if (z.hp <= 0 || z.state !== 'chase') continue;
      const d = Math.hypot(z.x - state.player.x, z.z - state.player.z);
      if (d < closestChase) {
        closestChase = d;
        closestChaser = z;
      }
      if (d < 2.65 && d > 1.05) {
        grabProx = Math.max(grabProx, 1 - (d - 1.05) / 1.6);
      }
      if (d < 1.35) grabProx = Math.max(grabProx, 0.88);
    }
    fx.setGrabWarn(grabProx);
    if (grabProx > 0.62) {
      state.grabWarnCd -= dt;
      if (state.grabWarnCd <= 0) {
        state.grabWarnCd = 0.75;
        audio.grabWarn(state.player);
      }
    } else {
      state.grabWarnCd = Math.min(state.grabWarnCd, 0.2);
    }
    if (closestChase < 24 && closestChaser) {
      const intensity = Math.max(0, 1 - closestChase / 24);
      state.zombieAudioCd -= dt;
      const interval = 0.42 - intensity * 0.28;
      if (state.zombieAudioCd <= 0 && intensity > 0.08) {
        state.zombieAudioCd = interval;
        audio.zombieDrone(closestChaser.x, closestChaser.z, state.player, intensity);
      }
    }

    if (result.grabbers.length) {
      const z = result.grabbers[0];
      fx.setGrabWarn(1);
      if (!(window.frameElement?.id === "game-frame" && window.parent.GGGTestCheats?.isGodMode(window)) && Math.random() < dt * 1.5) {
        const zones = ['lForearm', 'rForearm', 'lThigh', 'abdomen'];
        const zone = zones[Math.floor(Math.random() * zones.length)];
        const kind = z.archetypeId === 'stalker' ? 'laceration' : 'scratch';
        const ash = kind === 'laceration' ? 0.25 : 0.05;
        const woundMods = traitMods(state.character);
        applyWound(state.phys, zone, {
          kind,
          ashRisk: z.archetypeId === 'stalker' ? 0.15 : ash,
          trait: woundMods,
        });
        audio.hurt(state.player);
        fx.flashMesh(survivor.bodyMat, 160);
        fx.floatText(engine, iso.camera, state.player.x, state.player.y + 0.8, state.player.z, zone.toUpperCase(), 'hurt');
        camShake = Math.max(camShake, 0.35);
        telemetry.track('wound', { zone, kind, archetype: z.archetypeId });
        toast(`${ARCHETYPES[z.archetypeId].name} wounds your ${zone}!`);
        state.phys.panicPct = Math.min(100, state.phys.panicPct + 20 * (woundMods.woundPanicMult || 1));
      }
      if (result.shamblerSurround) {
        state.phys.staminaPct = Math.max(0, state.phys.staminaPct - dt * 25);
        toast('Surrounded — shoving free costs stamina!');
      }
    }

    // Real-time → game-time: ~60 real seconds = 1 in-game hour default → 1 min game per 1 sec real
    state.simAcc += dt;
    if (state.simAcc >= 1) {
      state.simAcc -= 1;
      const activity = sprinting ? 'sprint' : moving ? 'walk' : 'sit';
      const physMods = traitMods(state.character);
      tickPhysiology(state.phys, {
        minutes: 1,
        activity,
        ambientC: state.ambientC,
        encumbranceMult: enc.staminaMult,
        trait: physMods,
      });
      if (physMods.indoorStress && state.player.y > 0.5
        && playerInsideAnyInterior(interiorBuildings(), state.player.x, state.player.z)) {
        state.phys.stressPct = Math.min(100, state.phys.stressPct + 0.35);
      }
      if (physMods.outdoorStress) {
        const indoors = playerInsideAnyInterior(interiorBuildings(), state.player.x, state.player.z);
        if (!indoors) state.phys.stressPct = Math.min(100, state.phys.stressPct + 0.35);
      }
      simMinute();
    }

    if (state.noticeT > 0) {
      state.noticeT -= dt;
      if (state.noticeT <= 0) state.notice = '';
    }

    const near = world.zombies.filter((z) => z.hp > 0 && Math.hypot(z.x - state.player.x, z.z - state.player.z) < 18).length;
    const elevM = sampleElevation(state.player.x, state.player.z);
    if (state.renderFogBase) applySceneFog(state.renderFogBase, elevM);
    refreshHud(els, {
      phys: state.phys,
      character: state.character,
      enc,
      zombiesNear: near,
      notice: state.notice,
      zoneName: zoneLabel(state.player.x, state.player.z),
      elevM,
      weather: state.weather,
      utilities,
      metaSummary: meta.populationSummary(),
      bootLine: state.bootLine,
    });

    const bloodLoss = 1 - state.phys.bloodVolumeMl / 5000;
    const hitPulse = state.meleeHitPulse || 0;
    fx.setVignette(
      bloodLoss + hitPulse * 0.28,
      state.phys.panicPct + hitPulse * 14,
      dt,
    );
    const urgency = Math.min(1, bloodLoss * 1.25 + state.phys.panicPct / 95);
    if (bloodLoss > 0.1 || state.phys.panicPct > 48) {
      state.heartCd -= dt;
      const beatInterval = 1.05 - urgency * 0.62;
      if (state.heartCd <= 0) {
        state.heartCd = beatInterval;
        audio.heartbeat(state.player, urgency);
      }
    }
    const exhausted = state.phys.staminaPct < 22;
    fx.setStaminaEdge(exhausted);
    if (exhausted && (sprinting || moving)) {
      state.breathCd -= dt;
      if (state.breathCd <= 0) {
        state.breathCd = 0.38 + state.phys.staminaPct / 90;
        audio.pant(state.player);
      }
    }
  }

  scene.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

engine.runRenderLoop(() => {}); // scene rendered in rAF above; keep engine alive for resize
window.addEventListener('resize', () => engine.resize());

// Input actions
window.addEventListener('keydown', (e) => {
  if (!state.running) return;
  if (e.code === 'Escape') {
    if (state.panel) {
      state.panel = null;
      setPanel(els, null);
      els.invPanel.hidden = true;
      els.medPanel.hidden = true;
      els.pausePanel.hidden = true;
    } else {
      state.paused = true;
      state.panel = 'pause';
      setPanel(els, 'pause');
    }
    return;
  }
  if (e.code === 'KeyI' || e.code === 'Tab') {
    state.panel = state.panel === 'inv' ? null : 'inv';
    if (state.panel === 'inv') {
      setPanel(els, 'inv');
      refreshInv();
    } else {
      els.invPanel.hidden = true;
    }
    return;
  }
  if (e.code === 'KeyM') {
    state.panel = state.panel === 'med' ? null : 'med';
    if (state.panel === 'med') {
      setPanel(els, 'med');
      refreshMedical(els, state.phys);
    } else els.medPanel.hidden = true;
    return;
  }
  if (state.panel) return;
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyF') meleeAttack();
  if (e.code === 'KeyB') placeCreation();
  if (e.code === 'KeyU') {
    const muted = audio.toggle();
    toast(muted ? 'Audio muted' : 'Audio on');
  }
  if (e.code === 'KeyR' && state.selected) {
    const c = containerByKey(state.selectedFrom);
    if (c) {
      rotateItemInPlace(c, state.selected);
      refreshInv();
    }
  }
});

function rotateItemInPlace(container, item) {
  const idx = container.items.findIndex((i) => i.instanceId === item.instanceId);
  if (idx < 0) return;
  const copy = { ...item, rotated: !item.rotated };
  const dims = itemDims(copy.defId, copy.rotated);
  copy.width = dims.w;
  copy.height = dims.h;
  container.items.splice(idx, 1);
  if (canPlaceSafe(container, copy, copy.gridX, copy.gridY)) {
    container.items.push(copy);
    state.selected = copy;
  } else {
    container.items.push(item);
    toast('Cannot rotate here.');
  }
}

function canPlaceSafe(container, item, x, y) {
  const dims = itemDims(item.defId, item.rotated);
  if (x + dims.w > container.cols || y + dims.h > container.rows) return false;
  const used = new Set();
  for (const other of container.items) {
    for (let oy = 0; oy < (other.height || 1); oy++) {
      for (let ox = 0; ox < (other.width || 1); ox++) used.add(`${other.gridX + ox},${other.gridY + oy}`);
    }
  }
  for (let oy = 0; oy < dims.h; oy++) {
    for (let ox = 0; ox < dims.w; ox++) {
      if (used.has(`${x + ox},${y + oy}`)) return false;
    }
  }
  return true;
}

// Title / menu
const saveMeta = loadMeta();
if (saveMeta?.discoveries != null) {
  document.getElementById('continue-meta').textContent = `Last save: Day ${saveMeta.day || '?'} · ${saveMeta.discoveries} discoveries`;
}

document.getElementById('btn-start').addEventListener('click', async () => {
  const occupationId = document.getElementById('sel-occupation')?.value || 'unemployed';
  if (traitPointsRemaining(occupationId, selectedTraitIds()) < 0) {
    toast('Trait points over budget.');
    return;
  }
  state.character = readCharacterCreate();
  state.weather = weatherFor(1, state.character.minutes, seasonForDay(1));
  hideTitle(els);
  state.running = true;
  state.bootLine = systemsBootLine();
  // Apply clear opening atmosphere immediately (don't wait for first sim tick).
  {
    const fogState = updateAtmosphere(atmo, {
      night: false,
      condition: state.weather.condition,
      bloodLoss: 0,
      panic: 0,
      season: state.weather.season || 'autumn',
    });
    applySceneFog(fogState, sampleElevation(state.player.x, state.player.z));
    fx.setVignette(0, 0);
    weatherVfx.setMode(state.weather.condition || 'clear');
  }
  telemetry.track('run_start', {
    occupation: state.character.occupationId,
    traits: state.character.traits,
    gfx: gfxBackend,
  });
  toast(`${state.character.occupationId} · gfx ${gfxBackend.toUpperCase()} · ${state.bootLine}`);
  refreshHud(els, {
    phys: state.phys,
    character: state.character,
    enc: encumbranceTier(state.loadout),
    zombiesNear: 0,
    notice: state.notice,
    zoneName: zoneLabel(state.player.x, state.player.z),
    weather: state.weather,
    utilities,
    metaSummary: meta.populationSummary(),
    bootLine: state.bootLine,
  });
});

document.getElementById('btn-continue').addEventListener('click', async () => {
  const ok = await tryLoad();
  hideTitle(els);
  state.running = true;
  toast(ok ? 'Save loaded.' : 'No save found — starting fresh.');
  playerMesh.position.set(state.player.x, state.player.y, state.player.z);
  refreshHud(els, {
    phys: state.phys,
    character: state.character,
    enc: encumbranceTier(state.loadout),
    zombiesNear: 0,
    notice: state.notice,
  });
});

document.getElementById('btn-resume')?.addEventListener('click', () => {
  state.paused = false;
  state.panel = null;
  els.pausePanel.hidden = true;
});

document.getElementById('btn-save')?.addEventListener('click', async () => {
  await saveWorldState('slot1', snapshot());
  telemetry.track('save', telemetry.summary());
  telemetry.flush().catch(() => {});
  toast('Saved to browser storage.');
});

document.getElementById('btn-export')?.addEventListener('click', () => {
  downloadSave(snapshot());
  toast('Exported .lda-save');
});

document.getElementById('btn-import')?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const data = await importSaveFile(file);
    Object.assign(state.phys, data.phys || {});
    Object.assign(state.character, data.character || {});
    state.creationMemory = data.creationMemory || createCreationMemory();
    if (data.loadout) state.loadout = data.loadout;
    toast('Save imported.');
  } catch {
    toast('Import failed.');
  }
});


function findConsumable() {
  if (state.selected && state.selectedFrom && state.selectedFrom !== 'loot') {
    return { key: state.selectedFrom === 'bench' ? 'craftBench' : state.selectedFrom, item: state.selected };
  }
  for (const key of ['pantsL', 'pantsR', 'chestRig', 'backpack']) {
    for (const item of state.loadout[key].items) {
      const tags = defOf(item.defId)?.tags || [];
      if (tags.some((t) => ['bandage', 'medical', 'food', 'water', 'antiseptic', 'analgesic'].includes(t))
        || ['rag', 'clean_cloth', 'rag_bandage', 'alcohol', 'canned_beans', 'berries', 'water_bottle_dirty', 'painkillers', 'bandage_sterile'].includes(item.defId)) {
        return { key, item };
      }
    }
  }
  return null;
}

document.getElementById('btn-med-use')?.addEventListener('click', () => {
  const found = findConsumable();
  if (!found) {
    toast('Select a medical/food item in inventory first (or keep one in pockets).');
    return;
  }
  const zoneId = els.medZone?.value || 'lForearm';
  const result = useMedicalItem(state.phys, state.character, found.item, zoneId);
  toast(result.message);
  if (result.ok && result.consume !== false) {
    const tags = defOf(found.item.defId)?.tags || [];
    if (!tags.includes('antiseptic') || found.item.defId === 'alcohol') {
      removeItem(state.loadout[found.key], found.item.instanceId);
      state.selected = null;
    }
  }
  refreshMedical(els, state.phys);
  if (state.panel === 'inv') refreshInv();
});

document.getElementById('btn-tourniquet')?.addEventListener('click', () => {
  const zoneId = els.medZone?.value || 'lThigh';
  const result = applyTourniquet(state.phys, zoneId);
  toast(result.message);
  refreshMedical(els, state.phys);
});

document.getElementById('btn-tourniquet-off')?.addEventListener('click', () => {
  const zoneId = els.medZone?.value || 'lThigh';
  const result = removeTourniquet(state.phys, zoneId);
  toast(result.message);
  refreshMedical(els, state.phys);
});

// Touch
document.querySelectorAll('[data-touch]').forEach((btn) => {
  const code = btn.getAttribute('data-touch');
  const down = (e) => {
    e.preventDefault();
    e.stopPropagation();
    keys.add(code);
  };
  const up = (e) => {
    e?.preventDefault?.();
    keys.delete(code);
  };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointerleave', up);
  btn.addEventListener('pointercancel', up);
  btn.addEventListener('lostpointercapture', up);
});

function holdRotate(btn, dir) {
  if (!btn) return;
  let holding = false;
  let raf = 0;
  const tick = () => {
    if (!holding) return;
    iso.rotate(dir * 0.045);
    raf = requestAnimationFrame(tick);
  };
  const start = (e) => {
    e.preventDefault();
    e.stopPropagation();
    holding = true;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    holding = false;
    cancelAnimationFrame(raf);
  };
  btn.addEventListener('pointerdown', start);
  btn.addEventListener('pointerup', stop);
  btn.addEventListener('pointerleave', stop);
  btn.addEventListener('pointercancel', stop);
}
holdRotate(document.getElementById('touch-rot-l'), 1);
holdRotate(document.getElementById('touch-rot-r'), -1);

document.getElementById('touch-e')?.addEventListener('click', () => interact());
document.getElementById('touch-f')?.addEventListener('click', () => meleeAttack());
document.getElementById('touch-i')?.addEventListener('click', () => {
  state.panel = state.panel === 'inv' ? null : 'inv';
  if (state.panel === 'inv') {
    setPanel(els, 'inv');
    refreshInv();
  } else els.invPanel.hidden = true;
});

// Lightweight QA hooks (no UI) — force weather / peek runtime state in DevTools.
let forcedWeather = null;
globalThis.__LDA = {
  forceWeather(condition = 'storm') {
    forcedWeather = condition === 'clear' ? null : condition;
    if (!state.weather) state.weather = weatherFor(1, 0, seasonForDay(1));
    if (forcedWeather) {
      state.weather.condition = forcedWeather;
      state.weather.raining = forcedWeather === 'rain' || forcedWeather === 'storm';
    }
    weatherVfx.setMode(state.weather.condition || 'clear');
    const season = state.weather.season || seasonForDay(state.character?.daySurvived || 1);
    const fogState = updateAtmosphere(atmo, {
      night: false,
      condition: state.weather.condition,
      bloodLoss: 0,
      panic: state.phys?.panicPct || 0,
      season,
    });
    applySceneFog(fogState, sampleElevation(state.player.x, state.player.z));
    return state.weather.condition;
  },
  getState: () => state,
  peekRender() {
    if (!state.running) return null;
    return {
      elev: sampleElevation(state.player.x, state.player.z),
      fogEnd: scene.fogEnd,
      fogStart: scene.fogStart,
      fog: [scene.fogColor.r, scene.fogColor.g, scene.fogColor.b],
      clear: [scene.clearColor.r, scene.clearColor.g, scene.clearColor.b],
      playerY: state.player.y,
      roadsBuilt: roads?.built?.size ?? 0,
    };
  },
  warp(x, z) {
    state.player.x = x;
    state.player.z = z;
    state.player.y = resolveBuildingFloor(interiorBuildings(), x, z, standYAt(x, z));
    iso.setTarget(state.player.x, state.player.y, state.player.z);
    playerMesh?.position?.set?.(state.player.x, state.player.y - 0.9, state.player.z);
    survivor?.root?.position?.set?.(state.player.x, state.player.y - 0.9, state.player.z);
    world.ensureRing(x, z);
    landmarks.ensureNear(x, z, 900);
    roads?.ensureNear?.(x, z, 900);
    return { x, z, zone: zoneLabel(x, z) };
  },
};

console.info('Last Days: Apocalypse — Infinite Creation online');

if (window.frameElement?.id === "game-frame" && new URLSearchParams(location.search).get("ggTester") === "1") {
  window.parent.GGGTestCheats?.register(window, {
    stamina: ["Restore stamina", () => {
      state.phys.staminaPct = 100;
    }],
    blood: ["Restore blood volume", () => {
      state.phys.bloodVolumeMl = 5000;
    }],
  }, () => {
    state.phys.staminaPct = 100;
    state.phys.bloodVolumeMl = 5000;
  });
}
