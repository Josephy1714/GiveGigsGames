import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { createContext, runInContext } from "node:vm";

const sources = await Promise.all(["daily-game", "arcade-progress"].map((file) =>
  readFile(new URL(`../games/_shared/${file}.js`, import.meta.url), "utf8")
));

function setup(initial = "2026-12-14T20:00:00Z") {
  const data = new Map();
  const location = new URL("https://games.givegigs.com/games/neonbreaker/index.html");
  let now = Date.parse(initial);
  const window = {};
  const localStorage = {
    get length() { return data.size; },
    key(index) { return [...data.keys()][index] ?? null; },
    getItem(key) { return data.get(key) ?? null; },
    setItem(key, value) { data.set(key, value); }
  };
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
  }
  const context = createContext({ window, localStorage, Date: Clock, URL, URLSearchParams, location });
  for (const source of sources) runInContext(source, context);
  return { ...window, localStorage, location, setTime: (time) => { now = Date.parse(time); } };
}

test("weekly progress retains the highest score and resets at Monday midnight Eastern", () => {
  const { GGGProgress: progress, setTime } = setup();
  assert.equal(progress.weekly().slug, "neonbreaker");
  assert.equal(progress.reportWeekly("neonsnake", "points", 6000), undefined);
  assert.equal(progress.reportWeekly("neonbreaker", "stage", 6000), undefined);
  assert.equal(progress.reportWeekly("neonbreaker", "points", 4000).done, false);
  assert.equal(progress.reportWeekly("neonbreaker", "points", 5100).done, true);
  assert.equal(progress.reportWeekly("neonbreaker", "points", 3000).best, 5100);
  setTime("2026-12-21T04:59:59Z");
  assert.equal(progress.weekly().best, 5100);
  setTime("2026-12-21T05:00:00Z");
  assert.equal(progress.weekly().slug, "gridlock-city-escape");
  assert.equal(progress.weekly().best, 0);
  assert.equal(progress.weekly("2026-12-14").done, true);
});

test("a matching archived run and automated runs do not advance the weekly score", () => {
  const { GGGProgress: progress, location } = setup("2026-12-20T20:00:00Z");
  location.hash = "#daily-2026-12-09";
  assert.equal(progress.reportWeekly("neonbreaker", "points", 7000), undefined);
  location.hash = "";
  location.search = "?ggTester=1";
  assert.equal(progress.reportWeekly("neonbreaker", "points", 7000), undefined);
  assert.equal(progress.weekly().best, 0);
});

test("the passport counts unique curated games, derives stamps and keeps awarded badges", () => {
  const { GGGProgress: progress, localStorage, setTime } = setup();
  const games = [
    { slug: "neonbreaker", genre: "Arcade", shelf: "canonical" },
    { slug: "neonsnake", genre: "Arcade", shelf: "canonical" },
    { slug: "gridlock-city-escape", genre: "Puzzle", shelf: "lab" }
  ];
  progress.recordPlay("neonbreaker");
  progress.recordPlay("neonbreaker");
  let passport = progress.passport(games, ["gridlock-city-escape"]);
  assert.equal(passport.explored, 1);
  assert.equal(passport.shelfSize, 2);
  assert.equal(passport.plays, 3);
  assert.equal(passport.genres.join(","), "Arcade,Puzzle");
  assert.ok(passport.badges.some(([id]) => id === "lab-rat"));
  assert.equal(progress.passport(games).newlyEarned.length, 0);
  progress.reportWeekly("neonbreaker", "points", 5100);
  progress.recordShare();
  setTime("2026-12-22T20:00:00Z");
  progress.recordPlay("neonsnake");
  localStorage.setItem("gg:weekly:broken", JSON.stringify({ best: 1 }));
  passport = progress.passport(games);
  assert.equal(passport.explored, 2);
  for (const expected of ["first-play", "lab-rat", "weekly-winner", "comeback", "sharer"]) {
    assert.ok(passport.badges.some(([id]) => id === expected), expected);
  }
});
