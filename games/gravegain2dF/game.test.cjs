const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "game.js"), "utf8");

function loadGame({ coins, saved } = {}) {
  const element = () => ({
    children: [],
    dataset: {},
    append(child) { this.children.push(child); },
    setAttribute() {},
    querySelectorAll() { return [element(), element()]; },
  });
  const elements = new Map();
  const document = {
    body: element(),
    createElement: element,
    querySelectorAll: () => [],
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, element());
      return elements.get(id);
    },
  };
  const storage = new Map([["gravegain2dF-race", "orc"]]);
  if (saved) storage.set("gravegain2dF-v1-orc", saved);
  const context = vm.createContext({
    document,
    window: {},
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
  });
  const read = (expression) => vm.runInContext(expression, context);
  read(source);
  if (coins !== undefined) read(`state.coins = ${coins}; render();`);
  return { get: document.getElementById, read };
}

test("training charges coins and adds an unassigned unit only when affordable", () => {
  const { get, read } = loadGame();
  assert.equal(get("scout").textContent, "Train Scout · 5 coins");
  assert.equal(get("scout-reserve").textContent, "0 in reserve");
  get("scout").onclick();
  get("scout").onclick();
  get("breaker").onclick();
  assert.equal(read("state.coins"), 1);
  assert.equal(read("state.crew.scout"), 1);
  assert.equal(read("state.crew.breaker"), 0);
  assert.equal(get("scout-reserve").textContent, "1 in reserve");
});

test("assignment cannot exceed reserves or remove units from an empty lane", () => {
  const { get, read } = loadGame();
  get("scout").onclick();
  const first = read("lanes[0].controls[0]");
  const second = read("lanes[1].controls[0]");
  first.add.onclick();
  assert.equal(get("scout-reserve").textContent, "0 in reserve");
  assert.equal(second.add.disabled, true);
  second.add.onclick();
  second.remove.onclick();
  assert.equal(read("deployment[1].scout"), 0);
  first.remove.onclick();
  first.remove.onclick();
  assert.equal(get("scout-reserve").textContent, "1 in reserve");
  assert.equal(read("deployment[0].scout"), 0);
  assert.equal(get("launch").disabled, true);
});

test("an empty launch leaves the raid and saved state untouched", () => {
  const { get, read } = loadGame();
  assert.equal(get("launch").disabled, true);
  assert.equal(get("raid-hint").textContent, "Assign at least 1 unit.");
  get("launch").onclick();
  assert.equal(read("state.lifetimeRaids"), 0);
  assert.equal(read("results.length"), 0);
  assert.equal(read("localStorage.getItem(storageKey)"), null);
});

test("counter units match defense, empty lanes hold, and failed crews are lost", () => {
  const { get, read } = loadGame({ coins: 17 });
  get("scout").onclick();
  get("scout").onclick();
  get("breaker").onclick();
  read("lanes[0].controls[0].add.onclick(); lanes[1].controls[1].add.onclick();");
  assert.equal(get("launch").disabled, false);
  get("launch").onclick();
  assert.equal(read("results.join(',')"), "won,won,lost");
  assert.equal(read("state.coins"), 28);
  assert.equal(get("scout-reserve").textContent, "2 in reserve");
  assert.equal(get("launch").disabled, true);

  get("sleep").onclick();
  get("rival").value = "1";
  get("rival").onchange();
  read("lanes[0].controls[0].add.onclick();");
  get("launch").onclick();
  assert.equal(read("results.join(',')"), "lost,lost,lost");
  assert.equal(read("state.crew.scout"), 1);
  assert.equal(read("state.crew.breaker"), 1);
  assert.match(get("raid-status").textContent, /Captured 0 of 3 lanes. Crew lost: 1/);
});

test("an empty lane cannot capture even if its defense is zero", () => {
  const { get, read } = loadGame();
  read("rivals[0].defenses[1][1] = 0;");
  get("scout").onclick();
  read("lanes[0].controls[0].add.onclick();");
  get("launch").onclick();
  assert.equal(read("results.join(',')"), "won,lost,lost");
  assert.equal(read("state.wins.length"), 0);
});

test("the first raid guide can be followed with ordinary crops and recruits", () => {
  const { get, read } = loadGame();
  read("work(0); work(1);");
  assert.equal(read("state.tutorialStep"), "tend");
  read('tool = "water"; work(0); work(1);');
  assert.equal(read("state.tutorialStep"), "sleep");
  get("sleep").onclick();
  assert.equal(read("state.tutorialStep"), "harvest");
  read('tool = "harvest"; work(0); work(1);');
  assert.equal(read("state.tutorialStep"), "sell");
  get("sell").onclick();
  assert.equal(read("state.tutorialStep"), "train");
  get("scout").onclick();
  get("breaker").onclick();
  assert.equal(read("state.tutorialStep"), "deploy");
  read("lanes[0].controls[0].add.onclick(); lanes[1].controls[1].add.onclick();");
  get("launch").onclick();
  assert.equal(read("state.tutorialStep"), "done");
  assert.equal(read("state.wins.length"), 1);
});

test("first three raids are free and a fourth can spend energy on the same day", () => {
  const { get, read } = loadGame();
  for (let raid = 1; raid <= 4; raid++) {
    read("state.crew.scout = 1; lanes[2].controls[0].add.onclick();");
    get("launch").onclick();
    assert.equal(read("state.lifetimeRaids"), raid);
    assert.equal(read("state.day"), 1);
    assert.equal(read("state.raidEnergy"), raid <= 3 ? 6 : 3);
  }
});

test("legacy saves retain progress and get raid energy without relaunching the guide", () => {
  const { read } = loadGame();
  const saved = read(`JSON.stringify({
    ...state, day: 8, coins: 80, wins: [0, 1], lastRaid: 8,
    raidEnergy: undefined, lifetimeRaids: undefined, tutorialStep: undefined
  })`);
  const legacy = loadGame({ saved });
  assert.equal(legacy.read("state.coins"), 80);
  assert.equal(legacy.read("state.day"), 8);
  assert.equal(legacy.read("state.wins.join(',')"), "0,1");
  assert.equal(legacy.read("state.raidEnergy"), 6);
  assert.equal(legacy.read("state.lifetimeRaids"), 2);
  assert.equal(legacy.read("state.tutorialStep"), "done");
});
