import assert from 'node:assert/strict';
import { createWorld } from '../../games/gravegain3dE/simulation.js';
import { attachChronicle } from '../../games/gravegain3dE/chronicle.js';
import { attachProfessions } from '../../games/gravegain3dE/professions.js';
import { attachWilderness } from '../../games/gravegain3dE/wilderness.js';
import {
  DAILY_KINDS, attachActivities, activitiesSave, claimDaily,
  dailyChallenge, dailyProgress, dailyText
} from '../../games/gravegain3dE/activities.js';

const DAY = 86400000;
const fresh = () => {
  const world = createWorld('orc');
  attachChronicle(world, 'orc');
  attachProfessions(world);
  attachWilderness(world);
  attachActivities(world);
  return world;
};

// Rotation is deterministic per UTC day; kinds cycle gather/slay/clue/dungeon.
const kinds = [0, 1, 2, 3].map(i => dailyChallenge(fresh(), i * DAY).kind);
assert.deepEqual(kinds, ['gather', 'slay', 'clue', 'dungeon']);
assert.equal(dailyChallenge(fresh(), 4 * DAY).kind, 'gather', 'rotation wraps');

// A fresh gather day starts at zero and refuses early claims.
const w = fresh();
const d0 = dailyChallenge(w, 0);
assert.equal(d0.kind, 'gather');
assert.equal(d0.need, 12);
assert.equal(dailyProgress(w), 0);
assert.equal(claimDaily(w, 0), false);
assert.match(w.notice, /Daily: Gather 12 resources \(0\/12\)/);

// Meeting the quota pays out once, with fanfare.
w.professions.gathered = 12;
assert.equal(dailyProgress(w), 12);
assert.equal(claimDaily(w, 0), true);
assert.equal(w.carried.moonstone, 60);
assert.equal(w.activities.daily.done, true);
assert(w.chronicle.events.includes('quest'), 'daily completion fanfares');
assert.equal(claimDaily(w, 0), false, 'no double claims');
assert.match(w.notice, /already claimed/);

// Other kinds track their own counters and rewards.
const slay = fresh();
assert.equal(dailyChallenge(slay, DAY).kind, 'slay');
slay.wilderness.wildKills = 15;
assert.equal(claimDaily(slay, DAY), true);
assert.equal(slay.carried.moonstone, 60);

const clue = fresh();
assert.equal(dailyChallenge(clue, 2 * DAY).kind, 'clue');
clue.activities.cluesSolved = 1;
assert.equal(claimDaily(clue, 2 * DAY), true);
assert.equal(clue.carried.moonstone, 80);

const dung = fresh();
assert.equal(dailyChallenge(dung, 3 * DAY).kind, 'dungeon');
dung.activities.dungeonClears = 1;
assert.equal(claimDaily(dung, 3 * DAY), true);
assert.equal(dung.carried.moonstone, 100);

// Save round-trips the daily; garbage restores to a fresh roll.
const w2 = createWorld('orc');
attachActivities(w2, activitiesSave(w));
assert.equal(w2.activities.daily.done, true);
const w3 = createWorld('orc');
attachActivities(w3, { daily: { kind: 'bogus' } });
assert.equal(w3.activities.daily, null);

// A new day deals a fresh, unclaimed challenge.
const rolled = dailyChallenge(w, DAY);
assert.equal(rolled.done, false);
assert.notEqual(rolled.date, d0.date);
assert.equal(dailyText(null), 'No challenge today.');
assert.equal(DAILY_KINDS.length, 4);

console.log('All MoonRock daily challenge checks passed.');
