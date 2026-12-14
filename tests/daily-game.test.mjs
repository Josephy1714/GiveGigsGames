import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = await readFile(new URL("../games/_shared/daily-game.js", import.meta.url), "utf8");

function loadDaily() {
  const entries = new Map();
  const window = {};
  const localStorage = {
    get length() { return entries.size; },
    key(index) { return [...entries.keys()][index]; },
    getItem(key) { return entries.get(key) ?? null; },
    setItem(key, value) { entries.set(key, value); }
  };
  runInNewContext(source, { window, localStorage, URL });
  return { daily: window.GGGDaily, localStorage };
}

test("the daily changes at Eastern midnight in standard time and daylight time", () => {
  const { daily } = loadDaily();
  assert.equal(daily.today(new Date("2026-12-15T04:59:59Z")), "2026-12-14");
  assert.equal(daily.today(new Date("2026-12-15T05:00:00Z")), "2026-12-15");
  assert.equal(daily.today(new Date("2027-03-15T03:59:59Z")), "2027-03-14");
  assert.equal(daily.today(new Date("2027-03-15T04:00:00Z")), "2027-03-15");
});

test("all five titles rotate in order and a date has the same seed across reloads", () => {
  const { daily } = loadDaily();
  const first = daily.dayNumber("2026-12-15");
  const pool = Array.from({ length: 5 }, (_, offset) => daily.challenge(daily.dateAt(first + offset)));
  assert.deepEqual(pool.map(({ slug }) => slug),
    ["country-generalizer", "aiwhackamole", "neonsnake", "gridlock-city-escape", "neonbreaker"]);
  assert.equal(daily.challenge("2026-12-20").slug, pool[0].slug);
  assert.notEqual(daily.challenge("2026-12-20").seed, pool[0].seed);
  assert.equal(daily.challenge("2026-02-30"), null);
  const a = daily.random(pool[2].seed);
  const b = loadDaily().daily.random(pool[2].seed);
  assert.deepEqual(Array.from({ length: 40 }, a), Array.from({ length: 40 }, b));
});

test("a seven-day streak earns one freeze and a longer gap resets the current streak", () => {
  const { daily, localStorage } = loadDaily();
  const first = daily.dayNumber("2026-12-15");
  function record(offset) {
    const { date, slug } = daily.challenge(daily.dateAt(first + offset));
    localStorage.setItem("gg:daily:" + date, JSON.stringify({ slug, score: 0 }));
  }
  for (let offset = 0; offset < 7; offset++) record(offset);
  assert.equal(daily.streak(daily.dateAt(first + 6)).freezes, 1);
  record(8);
  assert.equal(daily.streak(daily.dateAt(first + 8)).current, 8);
  assert.equal(daily.streak(daily.dateAt(first + 8)).freezes, 0);
  record(10);
  assert.equal(daily.streak(daily.dateAt(first + 10)).current, 1);
  assert.equal(daily.streak(daily.dateAt(first + 10)).best, 8);
});

test("links reject future dates, impossible dates, and the wrong game slug", () => {
  const { daily } = loadDaily();
  const past = daily.challenge(daily.dateAt(daily.dayNumber(daily.today()) - 1));
  assert.equal(daily.selected(past.slug, "https://games.givegigs.com" + daily.href(past)).seed, past.seed);
  assert.equal(daily.selected("invalid", "https://games.givegigs.com" + daily.href(past)), null);
  assert.equal(daily.selected(past.slug, "https://games.givegigs.com/games/index.html#daily-9999-01-01"), null);
  assert.equal(daily.selected(past.slug, "https://games.givegigs.com/games/index.html#daily-2026-02-30"), null);
});
