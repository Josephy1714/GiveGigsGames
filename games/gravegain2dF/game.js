"use strict";

const $ = (id) => document.getElementById(id);
const races = {
  dwarf: {
    label: "Dwarves", description: "In the Central Highlands, mine rock to open underground beds. Tend mushrooms in damp caves; glowcaps shine in the dark.",
    crops: { mushroom: { name: "Mushroom", icon: "🍄", nights: 1, price: 5 }, glowcap: { name: "Glowcap", icon: "✨", nights: 2, price: 9 } },
    seeds: { mushroom: 4, glowcap: 2 }, blocked: 8, care: "Tend", supplies: "spores"
  },
  orc: {
    label: "Orcs", description: "In the plains of the Southern Wastes, grow wheat and raise alien pigs. Harvest wheat or slaughter mature pigs for meat.",
    crops: { wheat: { name: "Wheat", icon: "🌾", nights: 1, price: 5 }, pig: { name: "Alien pig", icon: "🐖", nights: 2, price: 9 } },
    seeds: { wheat: 4, pig: 2 }, blocked: 0, care: "Water / feed", supplies: "seeds and piglets"
  },
  elf: {
    label: "Elves", description: "In the Northern Groves, plant apple and pear trees. Pick fruit without harming the trees; tended trees bear fruit again.",
    crops: { apple: { name: "Apple tree", icon: "🍎", nights: 1, price: 5 }, pear: { name: "Pear tree", icon: "🍐", nights: 2, price: 9 } },
    seeds: { apple: 4, pear: 2 }, blocked: 0, care: "Water", supplies: "saplings"
  }
};
const raceSelect = $("race");
const raceHash = "#race=";
const raceFromUrl = location.hash.startsWith(raceHash) ? location.hash.slice(raceHash.length) : "";
let selectedRace = raceFromUrl;
try {
  selectedRace ||= localStorage.getItem("gravegain2dF-race") || "";
} catch {
  // A race can still be chosen without access to persistent storage.
}
if (!Object.hasOwn(races, selectedRace)) selectedRace = "";
const race = races[selectedRace] || races.orc;
const crops = race.crops;
const cropKeys = Object.keys(crops);
raceSelect.value = selectedRace;
raceSelect.onchange = () => {
  if (!Object.hasOwn(races, raceSelect.value)) return;
  const url = new URL(location.href);
  try {
    localStorage.setItem("gravegain2dF-race", raceSelect.value);
    if (url.hash.startsWith(raceHash)) url.hash = "";
  } catch {
    url.hash = raceHash + raceSelect.value;
  }
  history.replaceState(null, "", url);
  location.reload();
};
const units = {
  scout: { name: "Scout", cost: 5, counters: "Patrol" },
  breaker: { name: "Breaker", cost: 7, counters: "Barricade" }
};
const rivals = [
  { name: "Willow Acre", reward: 28, defenses: [["Patrol", 2], ["Barricade", 2], ["Watchtower", 3]] },
  { name: "Briar Ridge", reward: 48, defenses: [["Barricade", 4], ["Watchtower", 3], ["Patrol", 4]] },
  { name: "Stonebrook Farm", reward: 75, defenses: [["Watchtower", 5], ["Patrol", 6], ["Barricade", 6]] }
];
const storageKey = "gravegain2dF-v1-" + selectedRace;
const maxRaidEnergy = 6;
const freeRaids = 3;
let state = {
  day: 1, energy: 12, coins: 6, seeds: { ...race.seeds },
  stock: Object.fromEntries(cropKeys.map((key) => [key, 0])), crew: { scout: 0, breaker: 0 },
  plots: Array.from({ length: 12 }, (_, index) => index >= 12 - race.blocked ? { rock: true } : null),
  raidEnergy: maxRaidEnergy, lifetimeRaids: 0, marketRefillDay: 0, pityDay: 0,
  tutorialStep: "plant", wins: []
};
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved?.plots?.length === state.plots.length) {
    const { lastRaid, ...progress } = saved;
    state = {
      ...state,
      ...progress,
      // Old saves tracked only the last raid day, so wins provide a lower bound.
      lifetimeRaids: progress.lifetimeRaids ?? Math.max(saved.wins.length, lastRaid ? 1 : 0),
      tutorialStep: progress.tutorialStep ?? "done"
    };
  }
} catch {
  $("save-status").textContent = "Progress could not be loaded from this browser.";
}

let view = "farm";
let tool = cropKeys[0];
let rivalIndex = 0;
let deployment = emptyDeployment();
let results = [];
let raidRecap = null;
let raidCard = null;
let raidImage = null;
const rain = (day) => day % 4 === 3;

function emptyDeployment() {
  return Array.from({ length: 3 }, () => ({ scout: 0, breaker: 0 }));
}

function commit() {
  advanceTutorial();
  const hasRipeCrop = state.plots.some((plot) => crops[plot?.crop]?.nights <= plot?.age);
  if (state.raidEnergy < 2 && !hasRipeCrop && state.coins < 8 && state.pityDay !== state.day) {
    refillRaidEnergy(3);
    state.pityDay = state.day;
    $("raid-status").textContent += " Giantess granted 3 raid energy.";
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    $("save-status").textContent = "Progress saves in this browser.";
  } catch {
    $("save-status").textContent = "Browser storage is unavailable. Progress could not be saved.";
  }
  render();
}

function advanceTutorial() {
  const basicCrop = cropKeys[0];
  const planted = state.plots.filter((plot) => plot?.crop === basicCrop);
  if (state.tutorialStep === "plant" && planted.length >= 2) state.tutorialStep = "tend";
  if (state.tutorialStep === "tend" && planted.filter((plot) => plot.wet).length >= 2) {
    state.tutorialStep = "sleep";
  }
  if (["plant", "tend", "sleep"].includes(state.tutorialStep) &&
      planted.filter((plot) => plot.age >= crops[basicCrop].nights).length >= 2) {
    state.tutorialStep = "harvest";
  }
  if (["plant", "tend", "sleep", "harvest"].includes(state.tutorialStep) && harvestValue() >= 10) {
    state.tutorialStep = "sell";
  }
  const recruits = Object.entries(units).filter(([unit]) => !state.crew[unit]);
  const trainingCost = recruits.reduce((cost, [, unit]) => cost + unit.cost, 0);
  if (state.tutorialStep !== "done" && trainingCost > 0 && state.coins >= trainingCost) {
    state.tutorialStep = "train";
  }
  if (state.tutorialStep !== "done" && state.crew.scout && state.crew.breaker) {
    state.tutorialStep = "deploy";
  }
  if (state.lifetimeRaids > 0) state.tutorialStep = "done";
}

$("skip-tutorial").onclick = () => {
  state.tutorialStep = "done";
  commit();
};

function renderTutorial() {
  const instructions = {
    plant: "Choose your basic crop, then plant it in two empty plots.",
    tend: "Select " + race.care + " and tend both planted plots.",
    sleep: "Select Sleep to grow your tended crops overnight.",
    harvest: "Select your harvest tool, then collect two ripe crops.",
    sell: "Sell your harvest at the farm store to fund your crew.",
    train: "Open Rival farms. Train one Scout and one Breaker. If you need more coins, grow and sell another crop.",
    deploy: "Select Willow Acre. Send your Scout to the Patrol lane and your Breaker to the Barricade lane, then launch."
  };
  $("tutorial").hidden = !selectedRace || state.tutorialStep === "done";
  $("tutorial-instruction").textContent = instructions[state.tutorialStep] || "";
}

function refillRaidEnergy(amount) {
  state.raidEnergy = Math.min(maxRaidEnergy, state.raidEnergy + amount);
}

const tabs = document.querySelectorAll("[data-view]");
tabs.forEach((tab) => tab.onclick = () => {
  view = tab.dataset.view;
  render();
});

function button(label, action, container) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.onclick = action;
  container.append(element);
  return element;
}

const tools = [
  ...cropKeys.map((key) => [key, (selectedRace === "elf" ? "Plant " : selectedRace === "orc" && key === "pig" ? "Raise " : "Plant ") + crops[key].name]),
  ["water", race.care], ["harvest", selectedRace === "orc" ? "Harvest / slaughter" : selectedRace === "elf" ? "Pick fruit" : "Harvest"],
  ...(selectedRace === "dwarf" ? [["mine", "Mine rock"]] : [])
].map(([key, label]) => ({
  key, element: button(label, () => { tool = key; render(); }, $("tools"))
}));
const plots = state.plots.map((_, index) => {
  const element = button("", () => work(index), $("plots"));
  element.className = "plot";
  return element;
});

function work(index) {
  const status = $("farm-status");
  if (!state.energy) {
    status.textContent = "You're out of energy. Sleep to rest.";
    return;
  }
  const plot = state.plots[index];
  if (plot?.rock) {
    if (tool !== "mine") {
      status.textContent = "Mine this rock to open a mushroom bed.";
      return;
    }
    state.plots[index] = null;
    state.energy--;
    window.farmScene?.action("attack_heavy");
    status.textContent = "You mined a new underground bed.";
    commit();
    return;
  }
  if (tool === "mine") {
    status.textContent = "Choose a rocky plot to mine.";
    return;
  }
  if (tool === "harvest") {
    if (!plot || plot.age < crops[plot.crop].nights) {
      status.textContent = "This plot has nothing ready to harvest.";
      return;
    }
    state.stock[plot.crop]++;
    refillRaidEnergy(1);
    if (selectedRace === "elf") { plot.age = 0; plot.wet = false; }
    else state.plots[index] = null;
    status.textContent = "Harvest stored. Sell it at the farm store for coins.";
  } else if (tool === "water") {
    if (!plot || plot.wet || plot.age >= crops[plot.crop].nights) {
      status.textContent = "Choose a planted plot that needs water.";
      return;
    }
    plot.wet = true;
    status.textContent = "This crop will grow overnight.";
  } else {
    if (plot || !state.seeds[tool]) {
      status.textContent = plot ? "Choose an empty plot." : "Buy a seed bundle to plant more.";
      return;
    }
    state.seeds[tool]--;
    state.plots[index] = { crop: tool, age: 0, wet: selectedRace !== "dwarf" && rain(state.day) };
    status.textContent = selectedRace === "dwarf" ? "Spores planted. Tend them before bed." : rain(state.day) ? "Planted and watered by the rain." : "Planted. Tend it before bed.";
  }
  state.energy--;
  window.farmScene?.action(tool === "harvest" ? "attack_melee" : tool === "water" ? "cast_spell" : "attack_heavy");
  commit();
}

function harvestValue() {
  return Object.entries(crops).reduce((total, [key, crop]) => total + crop.price * state.stock[key], 0);
}

$("sell").onclick = () => {
  const value = harvestValue();
  if (!value) return;
  state.coins += value;
  if (value >= 20 && state.marketRefillDay !== state.day) {
    refillRaidEnergy(1);
    state.marketRefillDay = state.day;
  }
  state.stock = Object.fromEntries(cropKeys.map((key) => [key, 0]));
  $("farm-status").textContent = "Sold your harvest for " + value + " coins.";
  commit();
};
function needsSeedAid() {
  return state.coins < 8 && cropKeys.every((key) => !state.seeds[key])
    && !harvestValue() && state.plots.every((plot) => !plot || plot.rock);
}

$("supplies").onclick = () => {
  if (needsSeedAid()) {
    state.seeds[cropKeys[0]] += 2;
    $("farm-status").textContent = "The store gave you two basic supplies to get back on your feet.";
    commit();
    return;
  }
  if (state.coins < 8) return;
  state.coins -= 8;
  state.seeds[cropKeys[0]] += 3;
  state.seeds[cropKeys[1]] += 2;
  $("farm-status").textContent = "Bought 3 basic and 2 special supplies.";
  commit();
};
$("sleep").onclick = () => {
  state.day++;
  state.energy = 12;
  state.raidEnergy = maxRaidEnergy;
  for (const plot of state.plots) {
    if (!plot || plot.rock || plot.age >= crops[plot.crop].nights) continue;
    if (plot.wet) plot.age++;
    plot.wet = plot.age < crops[plot.crop].nights && selectedRace !== "dwarf" && rain(state.day);
  }
  results = [];
  raidRecap = null;
  $("raid-status").textContent = "";
  $("farm-status").textContent = selectedRace !== "dwarf" && rain(state.day) ? "Rain watered your growing crops." : "Good morning. Your energy is full.";
  commit();
};

const rivalSelect = $("rival");
rivals.forEach((rival, index) => {
  const option = document.createElement("option");
  option.value = index;
  option.textContent = rival.name;
  rivalSelect.append(option);
});
rivalSelect.value = "0";
rivalSelect.onchange = () => {
  rivalIndex = Number(rivalSelect.value);
  deployment = emptyDeployment();
  results = [];
  raidRecap = null;
  $("raid-status").textContent = "";
  render();
};

function available(unit) {
  return state.crew[unit] - deployment.reduce((sum, lane) => sum + lane[unit], 0);
}

function power(laneIndex) {
  const [defense] = rivals[rivalIndex].defenses[laneIndex];
  return Object.entries(units).reduce((sum, [unit, spec]) =>
    sum + deployment[laneIndex][unit] * (spec.counters === defense ? 2 : 1), 0);
}

function canDeploy() {
  return !state.wins.includes(rivalIndex);
}

function raidCost() {
  if (state.lifetimeRaids < freeRaids) return 0;
  return rivalIndex > state.wins.length ? 2 : 3;
}

function hasDeployment() {
  return deployment.some(({ scout, breaker }) => scout > 0 || breaker > 0);
}

function canAdjustDeployment(index, unit, delta) {
  return canDeploy() && (delta > 0 ? available(unit) > 0 : deployment[index][unit] > 0);
}

const lanes = deployment.map((_, index) => {
  const card = document.createElement("article");
  card.className = "lane";
  card.innerHTML = '<div class="lane-heading"><h3>Lane ' + (index + 1) + "</h3><p></p><p></p></div>";
  const [defense, tally] = card.querySelectorAll("p");
  const unitControls = document.createElement("div");
  unitControls.className = "lane-units";
  const controls = Object.entries(units).map(([unit, spec]) => {
    const row = document.createElement("div");
    row.className = "unit-row";
    const count = document.createElement("span");
    row.append(count);
    const change = (delta) => {
      if (!canAdjustDeployment(index, unit, delta)) return;
      if (raidRecap) results = [];
      deployment[index][unit] += delta;
      render();
    };
    const remove = button("−", () => change(-1), row);
    const add = button("+", () => change(1), row);
    remove.setAttribute("aria-label", "Remove " + spec.name + " from lane " + (index + 1));
    add.setAttribute("aria-label", "Deploy " + spec.name + " to lane " + (index + 1));
    unitControls.append(row);
    return { unit, count, remove, add };
  });
  card.append(unitControls);
  $("lanes").append(card);
  return { card, defense, tally, controls };
});

Object.entries(units).forEach(([unit, spec]) => {
  $(unit).onclick = () => {
    if (state.coins < spec.cost || state.crew[unit] >= 8) return;
    state.coins -= spec.cost;
    state.crew[unit]++;
    commit();
  };
});

$("launch").onclick = () => {
  const cost = raidCost();
  if (!canDeploy() || !hasDeployment() || state.raidEnergy < cost) return;
  const rival = rivals[rivalIndex];
  window.farmScene?.action("attack_melee");
  const attacks = rival.defenses.map((_, index) => power(index));
  results = rival.defenses.map(([, strength], index) => {
    const attack = attacks[index];
    return attack > 0 && attack >= strength ? "won" : "lost";
  });
  let losses = 0;
  for (const [index, result] of results.entries()) {
    if (result === "won") continue;
    for (const unit of Object.keys(units)) {
      losses += deployment[index][unit];
      state.crew[unit] -= deployment[index][unit];
    }
  }
  const captured = results.filter((result) => result === "won").length;
  if (captured >= 2) {
    state.wins.push(rivalIndex);
    state.coins += rival.reward;
  }
  state.raidEnergy -= cost;
  state.lifetimeRaids++;
  try { localStorage.setItem("arcade:completed-game", "yes"); } catch {}
  deployment = emptyDeployment();
  const outcome = captured >= 2 ? "Victory! Earned " + rival.reward + " coins." : "The rival farm held.";
  $("raid-status").textContent = outcome + " Captured " + captured + " of 3 lanes. Crew lost: " + losses + ".";
  if (state.lifetimeRaids === freeRaids) {
    $("raid-status").textContent += " Your next raid uses energy. Harvest crops to refill.";
  }
  raidRecap = {
    title: races[selectedRace].label + " raided " + rival.name,
    score: captured + " of 3 lanes captured · " + (captured >= 2 ? rival.reward : 0) + " coins · " + losses + " crew lost",
    lanes: rival.defenses.map(([defense, strength], index) =>
      defense + ": " + attacks[index] + " attack vs " + strength + " defense · " + results[index]
    ),
    day: state.day
  };
  raidCard = {
    title: "Fight of Farms",
    result: raidRecap.title,
    detail: "Day " + raidRecap.day + " · " + raidRecap.score,
    url: "https://games.givegigs.com/ggg/info/gravegain2dF",
    filename: "fight-of-farms.png",
    accent: "#aaff96"
  };
  raidImage = null;
  const preparing = raidCard;
  window.GGGResultShare?.createCard(preparing).then((image) => {
    if (raidCard === preparing) raidImage = image;
  }).catch(() => {});
  commit();
};

$("share-raid").onclick = async () => {
  if (!raidRecap) return;
  const card = raidCard;
  try {
    const status = await window.GGGResultShare.share(card, raidImage);
    if (raidRecap && card === raidCard) $("share-status").textContent = status;
  } catch {
    if (raidRecap && card === raidCard) $("share-status").textContent = card.detail + " " + card.url;
  }
};

function renderFarm() {
  const value = harvestValue();
  $("sell").textContent = value ? "Sell harvest · " + value + " coins" : "Sell harvest";
  $("sell").disabled = !value;
  const seedAid = needsSeedAid();
  $("supplies").textContent = seedAid ? "Collect 2 recovery seeds" : "Buy " + race.supplies + " · 8 coins";
  $("supplies").disabled = state.coins < 8 && !seedAid;
  $("forecast").textContent = selectedRace === "dwarf" ? "The caves stay dry. Tend your mushrooms each day." : rain(state.day + 1) ? "Rain tomorrow. Growing crops will be watered." : "Clear skies tomorrow.";
  $("weather").textContent = (selectedRace === "dwarf" ? "Underground" : rain(state.day) ? "Rain" : "Clear") + " · " + state.energy + "/12 energy";
  for (const { key, element } of tools) element.setAttribute("aria-pressed", key === tool);
  for (const [index, element] of plots.entries()) {
    const plot = state.plots[index];
    const crop = plot && !plot.rock && crops[plot.crop];
    const ready = !!crop && plot.age >= crop.nights;
    const label = !plot ? "Empty" : plot.rock ? "Rock" : crop.name + (ready ? " ready" : plot.wet ? " watered" : " dry");
    element.dataset.wet = !!plot?.wet;
    element.dataset.ready = ready;
    element.dataset.glow = !!plot && plot.crop === "glowcap";
    element.setAttribute("aria-label", "Plot " + (index + 1) + ", " + label);
    const icon = plot?.rock ? "🪨" : ready ? crop.icon : plot ? (selectedRace === "elf" ? "🌳" : "🌱") : "·";
    element.innerHTML = '<span aria-hidden="true">' + icon + "</span>" + label;
  }
}

function renderRaid() {
  const rival = rivals[rivalIndex];
  $("reward").textContent = "Win " + rival.reward + " coins";
  $("campaign").textContent = state.wins.length === rivals.length
    ? "You defeated every rival farm."
    : state.wins.length + "/" + rivals.length + " rival farms defeated";
  for (const [unit, spec] of Object.entries(units)) {
    $(unit).textContent = "Train " + spec.name + " · " + spec.cost + " coins";
    $(unit + "-reserve").textContent = available(unit) + " in reserve";
    $(unit).disabled = state.coins < spec.cost || state.crew[unit] >= 8;
  }
  for (const [index, lane] of lanes.entries()) {
    const [name, strength] = rival.defenses[index];
    lane.card.dataset.result = results[index] || "";
    lane.defense.textContent = name + " · " + strength + " defense";
    lane.tally.textContent = raidRecap && results[index] ? raidRecap.lanes[index] : "Attack " + power(index);
    for (const { unit, count, remove, add } of lane.controls) {
      count.textContent = units[unit].name + " ×" + deployment[index][unit];
      remove.disabled = !canAdjustDeployment(index, unit, -1);
      add.disabled = !canAdjustDeployment(index, unit, 1);
    }
  }
  const cost = raidCost();
  const needsEnergy = state.raidEnergy < cost;
  $("raid-energy").textContent = "Raid energy " + state.raidEnergy + "/" + maxRaidEnergy;
  $("launch").textContent = state.wins.includes(rivalIndex) ? "Farm defeated"
    : cost ? "Launch raid · " + cost + " energy" : "Launch raid · free";
  const needsCrew = canDeploy() && !hasDeployment();
  $("launch").disabled = !canDeploy() || needsCrew || needsEnergy;
  $("raid-hint").textContent = !canDeploy() ? "" : needsEnergy
    ? "Harvest crops to feed your crew (+1 per plot)." : needsCrew ? "Assign at least 1 unit." : "";
  $("share-raid").hidden = !raidRecap;
  $("share-status").textContent = "";
}

function render() {
  for (const tab of tabs) {
    const active = tab.dataset.view === view;
    tab.setAttribute("aria-pressed", active);
    $(tab.dataset.view).hidden = !active;
  }
  $("game-content").hidden = !selectedRace;
  $("race-description").textContent = selectedRace ? race.description : "Choose a race to start. Each race has its own saved farm.";
  document.body.dataset.race = selectedRace;
  document.body.dataset.view = view;
  $("day").textContent = selectedRace ? race.label + " · Day " + state.day : "Choose your race";
  $("resources").textContent = view === "raids" ? state.coins + " coins" : [
    state.coins + " coins", ...cropKeys.map((key) => state.seeds[key] + " " + crops[key].name + " supplies"),
    cropKeys.reduce((total, key) => total + state.stock[key], 0) + " harvest in storage"
  ].join("  ·  ");
  renderFarm();
  renderRaid();
  renderTutorial();
  window.farmScene?.update({ race: selectedRace, view, plots: state.plots, crew: state.crew, deployment, results, rival: rivalIndex });
}

render();

if (window.frameElement?.id === "game-frame" && new URLSearchParams(location.search).get("ggTester") === "1") {
  window.parent.GGGTestCheats?.register(window, {
    energy: ["Refill farm energy", () => {
      state.energy = 12;
      render();
    }],
    supplies: ["Add 20 of each farm supply", () => {
      for (const key of cropKeys) state.seeds[key] += 20;
      render();
    }],
    coins: ["Add 100 farm coins", () => {
      state.coins += 100;
      render();
    }],
  }, () => {
    if (state.energy < 12) {
      state.energy = 12;
      render();
    }
  });
}
