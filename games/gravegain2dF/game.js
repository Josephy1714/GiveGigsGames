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
let selectedRace = "";
try { selectedRace = localStorage.getItem("gravegain2dF-race") || ""; } catch { /* A race can still be chosen for this session. */ }
if (!races[selectedRace]) selectedRace = "";
const race = races[selectedRace] || races.orc;
const crops = race.crops;
const cropKeys = Object.keys(crops);
raceSelect.value = selectedRace;
raceSelect.onchange = () => {
  if (!races[raceSelect.value]) return;
  try { localStorage.setItem("gravegain2dF-race", raceSelect.value); } catch {
    $("race-description").textContent = "Browser storage is unavailable. Enable it to select and save a race.";
    return;
  }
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
let state = {
  day: 1, energy: 12, coins: 6, seeds: { ...race.seeds },
  stock: Object.fromEntries(cropKeys.map((key) => [key, 0])), crew: { scout: 0, breaker: 0 },
  plots: Array.from({ length: 12 }, (_, index) => index >= 12 - race.blocked ? { rock: true } : null), lastRaid: 0, wins: []
};
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved?.plots?.length === state.plots.length) state = saved;
} catch {
  $("save-status").textContent = "Progress could not be loaded from this browser.";
}

let view = "farm";
let tool = cropKeys[0];
let rivalIndex = 0;
let deployment = emptyDeployment();
let results = [];
const rain = (day) => day % 4 === 3;

function emptyDeployment() {
  return Array.from({ length: 3 }, () => ({ scout: 0, breaker: 0 }));
}

function commit() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    $("save-status").textContent = "Progress saves in this browser.";
  } catch {
    $("save-status").textContent = "Browser storage is unavailable. Progress could not be saved.";
  }
  render();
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
  for (const plot of state.plots) {
    if (!plot || plot.rock || plot.age >= crops[plot.crop].nights) continue;
    if (plot.wet) plot.age++;
    plot.wet = plot.age < crops[plot.crop].nights && selectedRace !== "dwarf" && rain(state.day);
  }
  results = [];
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
  return state.lastRaid !== state.day && !state.wins.includes(rivalIndex);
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
  if (!canDeploy() || !hasDeployment()) return;
  const rival = rivals[rivalIndex];
  window.farmScene?.action("attack_melee");
  results = rival.defenses.map(([, strength], index) => {
    const attack = power(index);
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
  state.lastRaid = state.day;
  deployment = emptyDeployment();
  const outcome = captured >= 2 ? "Victory! Earned " + rival.reward + " coins." : "The rival farm held.";
  $("raid-status").textContent = outcome + " Captured " + captured + " of 3 lanes. Crew lost: " + losses + ".";
  commit();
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
    lane.tally.textContent = results[index] ? (results[index] === "won" ? "Captured" : "Held") : "Attack " + power(index);
    for (const { unit, count, remove, add } of lane.controls) {
      count.textContent = units[unit].name + " ×" + deployment[index][unit];
      remove.disabled = !canAdjustDeployment(index, unit, -1);
      add.disabled = !canAdjustDeployment(index, unit, 1);
    }
  }
  $("launch").textContent = state.wins.includes(rivalIndex) ? "Farm defeated"
    : state.lastRaid === state.day ? "Next raid tomorrow" : "Launch raid";
  const needsCrew = canDeploy() && !hasDeployment();
  $("launch").disabled = !canDeploy() || needsCrew;
  $("raid-hint").textContent = needsCrew ? "Assign at least 1 unit." : "";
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
