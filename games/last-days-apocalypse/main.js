/**
 * Last Days: Apocalypse — New Haven Valley
 * Babylon.js WebGPU primary / WebGL2 fallback + Infinite Creation crafting.
 */

import {
  Color3, Color4, DirectionalLight, HemisphericLight,
  MeshBuilder, Scene, StandardMaterial, Vector3,
} from './vendor/babylon-lda.js';

import { createPhysiology } from './src/schemas.js';
import { createIsoCamera } from './src/camera.js';
import { createWorld } from './src/world.js';
import { createPlayerLoadout, encumbranceTier, placeItem, removeItem, findFirstFitAcross, makeContainer } from './src/inventory.js';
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
import { zoneLabel } from './src/zones.js';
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
import { updateInteriorCutaway, resolveBuildingFloor } from './src/interiors.js';

const canvas = document.getElementById('world');
const uiRoot = document.getElementById('ui-root');
const els = bindUi(uiRoot);

const keys = new Set();
window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (['Tab', 'Space'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

const { engine, backend: gfxBackend } = await createGameEngine(canvas);
const scene = new Scene(engine);
scene.clearColor = new Color4(0.35, 0.42, 0.48, 1);
scene.fogMode = Scene.FOGMODE_LINEAR;
scene.fogColor = new Color3(0.45, 0.5, 0.52);
scene.fogStart = 40;
scene.fogEnd = 120;

const hemi = new HemisphericLight('sky', new Vector3(0, 1, 0), scene);
hemi.intensity = 0.85;
hemi.groundColor = new Color3(0.25, 0.22, 0.18);
const sun = new DirectionalLight('sun', new Vector3(-0.4, -1, -0.3), scene);
sun.intensity = 0.9;
sun.diffuse = new Color3(1, 0.92, 0.78);

const iso = createIsoCamera(scene, canvas, new Vector3(0, 1, 6));
const world = createWorld(scene);
const landmarks = createLandmarkSystem(scene);
const roads = createRoadNetwork(scene);
const vehicles = [
  createVehicle(scene, { id: 'sedan_oak', x: 8, z: 12, yaw: -0.4, label: 'Oakridge Sedan' }),
  createVehicle(scene, { id: 'sedan_strip', x: 42, z: 28, yaw: 1.2, label: 'Strip-Mall Hatchback' }),
];
let activeVehicle = null;
const audio = createAudio();
const telemetry = createTelemetry();
const crowd = createCrowdController();
let physicsApi = { ok: false };

const havokPromise = enableHavok(scene).then((api) => {
  physicsApi = api;
  telemetry.track('physics_boot', { ok: api.ok });
  return api;
});
initRecast().then((r) => {
  telemetry.track('recast_boot', { ok: r.ok, backend: crowd.backend });
});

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

const playerMat = new StandardMaterial('player', scene);
playerMat.diffuseColor = new Color3(0.2, 0.45, 0.65);
playerMat.specularColor = new Color3(0.1, 0.1, 0.1);
const playerMesh = MeshBuilder.CreateCapsule('survivor', { height: 1.7, radius: 0.28 }, scene);
playerMesh.material = playerMat;
playerMesh.position = new Vector3(0, 0.9, 6);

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
  notice: 'Find scrap. Open Inventory (I). Experiment on the Creation bench.',
  noticeT: 6,
  player: { x: 0, y: 0.9, z: 6, yaw: 0, crouched: false },
  phys: createPhysiology(),
  character: createCharacter('unemployed', ['curiousHands']),
  loadout: createPlayerLoadout(),
  creationMemory: createCreationMemory(),
  openLoot: null,
  openLootPile: null,
  selected: null,
  selectedFrom: null,
  meleeCd: 0,
  simAcc: 0,
  ambientC: 16,
  wind: { x: 1, z: 0.2 },
  weather: weatherFor(1, 8 * 60, 'spring'),
  sporeClouds: [],
  migrateAcc: 0,
  hourAcc: 0,
};

// Starter scraps so Infinite Creation is immediately learnable
placeItem(state.loadout.pantsL, 'nails');
placeItem(state.loadout.pantsR, 'rag');
placeItem(state.loadout.backpack, 'scrap_wood');
placeItem(state.loadout.backpack, 'stick');
placeItem(state.loadout.chestRig, 'hammer');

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
      const remaining = traitPointsRemaining(sel.value, selectedTraitIds());
      if (remaining < 0 && input.checked && TRAITS[input.value]?.cost < 0) {
        // allow overage but disable start — refresh shows hint
      }
      refreshCharCreate();
    });
  }
  refreshCharCreate();
}

buildCharCreateUi();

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

function moveSelectedTo(targetKey) {
  if (!state.selected || !state.selectedFrom) return;
  const fromMap = {
    backpack: state.loadout.backpack,
    bench: state.loadout.craftBench,
    loot: state.openLoot,
    pantsL: state.loadout.pantsL,
    pantsR: state.loadout.pantsR,
    chestRig: state.loadout.chestRig,
  };
  const toMap = {
    backpack: state.loadout.backpack,
    bench: state.loadout.craftBench,
    loot: state.openLoot,
  };
  const from = fromMap[state.selectedFrom];
  const to = toMap[targetKey];
  if (!from || !to || from === to) return;
  const item = removeItem(from, state.selected.instanceId);
  if (!item) return;
  const placed = placeItem(to, item.defId, { ...item, instanceId: item.instanceId });
  if (!placed) {
    from.items.push(item);
    toast('No space.');
  } else {
    state.selected = placed;
    state.selectedFrom = targetKey;
  }
  refreshInv();
}

function refreshInv() {
  refreshInventory(els, {
    loadout: state.loadout,
    openLoot: state.openLoot,
    selected: state.selected,
    creationMemory: state.creationMemory,
    nearbyTools: nearbyToolDefs(),
    onSelect: (item, from) => {
      if (!item) return;
      if (state.selected?.instanceId === item.instanceId) {
        // Toggle move: backpack <-> bench
        if (from === 'backpack') moveSelectedTo('bench');
        else if (from === 'bench') moveSelectedTo('backpack');
        else if (from === 'loot') {
          state.selected = item;
          state.selectedFrom = 'loot';
          moveSelectedTo('backpack');
          if (state.openLoot && state.openLoot.items.length === 0 && state.openLootPile) {
            state.openLootPile.taken = true;
            state.openLootPile.mesh.isVisible = false;
            state.openLoot = null;
            state.openLootPile = null;
          }
        }
        return;
      }
      state.selected = item;
      state.selectedFrom = from;
      refreshInv();
    },
    onCraft: doCraft,
  });
}

function interact() {
  // Interior building loot / sleep
  for (const b of landmarks.buildings) {
    for (const it of b.interactives || []) {
      if (it.taken) continue;
      const d = Math.hypot(it.x - state.player.x, it.z - state.player.z);
      if (d > 1.8) continue;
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
    state.player.y = 0.9;
    playerMesh.isVisible = true;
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
    if (lootMods.extraLootChance > 0 && Math.random() < lootMods.extraLootChance) {
      const extras = ['nails', 'scrap_wood', 'rag', 'scrap_metal', 'wire', 'stick'];
      const extra = extras[Math.floor(Math.random() * extras.length)];
      placeItem(state.openLoot, extra);
      toast(`Scavenger find: ${defOf(best.defId)?.name || best.defId} + ${defOf(extra)?.name || extra}.`);
    } else {
      toast(`Found ${defOf(best.defId)?.name || best.defId}. Click twice to take → backpack.`);
    }
    state.openLootPile = best;
    state.panel = 'inv';
    setPanel(els, 'inv');
    refreshInv();
    return;
  }

  // House interactions
  const nearCraft = Math.hypot(state.player.x - 2.5, state.player.z - (-2 - 2.5)) < 2.5;
  if (nearCraft || Math.hypot(state.player.x, state.player.z + 2) < 8) {
    // Sleep bed upstairs
    if (state.player.y > 2.5 && Math.hypot(state.player.x + 2.5, state.player.z + 4) < 2.5) {
      toast('You rest on the mattress…');
      tickPhysiology(state.phys, {
        minutes: 60,
        sleeping: true,
        activity: 'sleep',
        surfaceMod: 1.15,
        ambientC: state.ambientC,
        trait: traitMods(state.character),
      });
      state.character.minutes += 60;
      return;
    }
    state.panel = 'inv';
    setPanel(els, 'inv');
    refreshInv();
    toast('Creation bench ready — move wood & nails onto the bench, then Combine.');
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
    audio.hit(z.x, z.z, state.player);
    if (z.hp <= 0) {
      onZombieKilled(z);
      toast(`${ARCHETYPES[z.archetypeId].name} down.`);
      gainSkillXp(state.character, def.tags?.includes('blade') ? 'shortBlade' : 'shortBlunt', 8);
      telemetry.track('kill', { archetype: z.archetypeId, day: state.character.daySurvived });
    }
  }
  if (!hit) toast('Swing and miss.');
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
    state.player.y = 1.2;
    state.player.yaw = activeVehicle.yaw;
    playerMesh.isVisible = false;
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

  playerMesh.isVisible = true;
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
    const yaw = iso.yaw;
    const rx = mx * Math.cos(yaw) + mz * Math.sin(yaw);
    const rz = -mx * Math.sin(yaw) + mz * Math.cos(yaw);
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
    if (Math.hypot(state.player.x - 3.5, state.player.z + 2) < 4 && state.player.x > 2) {
      const stairT = Math.max(0, Math.min(1, (state.player.z + 2 + 2) / 3));
      if (state.player.x > 2.5 && state.player.x < 5 && state.player.z > -3 && state.player.z < 1) {
        state.player.y = 0.9 + stairT * 2.2;
      }
    }
    if (state.player.y > 2 && Math.hypot(state.player.x, state.player.z + 2) < 5.2 && state.player.z < 2) {
      if (!(state.player.x > 2.5 && state.player.x < 5 && state.player.z > -3 && state.player.z < 1)) {
        state.player.y = 3.9;
      }
    } else if (state.player.y > 2 && Math.hypot(state.player.x, state.player.z + 2) >= 5.2) {
      state.player.y = 0.9;
    }
    state.player.y = resolveBuildingFloor(
      landmarks.buildings,
      state.player.x,
      state.player.z,
      state.player.y,
    );
    const footDb = sprinting ? SOUND_REF.sprint : state.player.crouched ? SOUND_REF.crouchCarpet : SOUND_REF.walkAsphalt;
    if (Math.random() < dt * 1.2) {
      propagateSound(world.zombies, state.player, footDb + enc.noiseDb + (mods.footNoiseDb || 0));
      audio.footstep(state.player, sprinting);
    }
  }

  playerMesh.position.set(state.player.x, state.player.y, state.player.z);
  playerMesh.rotation.y = state.player.yaw;
  iso.setTarget(state.player.x, state.player.y, state.player.z);
  world.ensureRing(state.player.x, state.player.z);
  landmarks.ensureNear(state.player.x, state.player.z);
  roads.ensureNear(state.player.x, state.player.z);
  world.updateCutaway(state.player.y);
  updateInteriorCutaway(landmarks.buildings, state.player.y);

  return { enc, sprinting, moving: len > 0 };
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
  state.ambientC = state.weather.ambientC;

  const hour = Math.floor(state.character.minutes / 60);
  const night = hour < 6 || hour >= 20;
  scene.fogEnd = Math.min(state.weather.fogVisionM * 4, night ? 55 : 120);
  scene.clearColor = night
    ? new Color4(0.08, 0.1, 0.14, 1)
    : state.weather.condition === 'fog'
      ? new Color4(0.55, 0.58, 0.6, 1)
      : new Color4(0.35, 0.42, 0.48, 1);
  sun.intensity = night ? 0.15 : state.weather.condition === 'storm' ? 0.45 : 0.9;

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
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (state.running && !state.paused && !state.panel) {
    state.meleeCd = Math.max(0, state.meleeCd - dt);
    const { enc, sprinting, moving } = updatePlayer(dt);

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
    world.syncZombieMeshes();

    for (const ev of result.events || []) {
      if (ev.type === 'barricadeDown') {
        ev.barricade.mesh.isVisible = false;
        toast('Barricade shattered!');
      }
      if (ev.type === 'spore') {
        state.sporeClouds.push({ ...ev, t: ev.duration });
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
      if (cloud.t > 0 && Math.hypot(cloud.x - state.player.x, cloud.z - state.player.z) < cloud.radius) {
        if (Math.random() < dt * 0.08) {
          state.phys.ashStrainInfection.infected = true;
          toast('You inhaled Ash-Strain spores.');
        }
      }
    }
    state.sporeClouds = state.sporeClouds.filter((c) => c.t > 0);

    if (result.grabbers.length) {
      const z = result.grabbers[0];
      if (Math.random() < dt * 1.5) {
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
      if (physMods.indoorStress && state.player.y > 0.5 && landmarks.buildings.some((b) => {
        const { minX, maxX, minZ, maxZ } = b.bounds || {};
        return state.player.x >= minX && state.player.x <= maxX && state.player.z >= minZ && state.player.z <= maxZ;
      })) {
        state.phys.stressPct = Math.min(100, state.phys.stressPct + 0.35);
      }
      if (physMods.outdoorStress) {
        const indoors = landmarks.buildings.some((b) => {
          const { minX, maxX, minZ, maxZ } = b.bounds || {};
          return state.player.x >= minX && state.player.x <= maxX && state.player.z >= minZ && state.player.z <= maxZ;
        }) || Math.hypot(state.player.x, state.player.z + 2) < 5.2;
        if (!indoors) state.phys.stressPct = Math.min(100, state.phys.stressPct + 0.35);
      }
      simMinute();
    }

    if (state.noticeT > 0) {
      state.noticeT -= dt;
      if (state.noticeT <= 0) state.notice = '';
    }

    const near = world.zombies.filter((z) => z.hp > 0 && Math.hypot(z.x - state.player.x, z.z - state.player.z) < 18).length;
    refreshHud(els, {
      phys: state.phys,
      character: state.character,
      enc,
      zombiesNear: near,
      notice: state.notice,
      zoneName: zoneLabel(state.player.x, state.player.z),
      weather: state.weather,
      utilities,
      metaSummary: meta.populationSummary(),
    });

    // Vignette via fog when blood loss / panic
    if (state.phys.bloodVolumeMl < 4000 || state.phys.panicPct > 50) {
      scene.fogStart = 15;
    } else {
      scene.fogStart = 40;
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
    // rotate selected in its container
    const containers = {
      backpack: state.loadout.backpack,
      bench: state.loadout.craftBench,
      loot: state.openLoot,
    };
    const c = containers[state.selectedFrom];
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
  hideTitle(els);
  state.running = true;
  telemetry.track('run_start', {
    occupation: state.character.occupationId,
    traits: state.character.traits,
    gfx: gfxBackend,
  });
  toast(`${state.character.occupationId} · gfx ${gfxBackend.toUpperCase()} · Havok/Recast loading — scavenge interiors, invent, drive.`);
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

document.getElementById('btn-to-bench')?.addEventListener('click', () => moveSelectedTo('bench'));
document.getElementById('btn-to-pack')?.addEventListener('click', () => moveSelectedTo('backpack'));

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
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    keys.add(code);
  });
  btn.addEventListener('pointerup', () => keys.delete(code));
  btn.addEventListener('pointerleave', () => keys.delete(code));
});
document.getElementById('touch-e')?.addEventListener('click', () => interact());
document.getElementById('touch-f')?.addEventListener('click', () => meleeAttack());
document.getElementById('touch-i')?.addEventListener('click', () => {
  state.panel = state.panel === 'inv' ? null : 'inv';
  if (state.panel === 'inv') {
    setPanel(els, 'inv');
    refreshInv();
  } else els.invPanel.hidden = true;
});

console.info('Last Days: Apocalypse — Infinite Creation online');
