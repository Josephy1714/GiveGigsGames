import assert from 'node:assert/strict';
import { createWorld } from '../../games/gravegain3dE/simulation.js';
import { attachTalents } from '../../games/gravegain3dE/talents.js';
import {
  assignSlayerTask, attachWilderness, recordKill, skipSlayerTask, wildernessSave
} from '../../games/gravegain3dE/wilderness.js';

function slayerWorld() {
  const world = createWorld('orc');
  attachTalents(world);
  attachWilderness(world);
  return world;
}
function completeTask(world) {
  const task = assignSlayerTask(world);
  for (let i = 0; i < task.count; i++) recordKill(world, task.enemyId, false, () => 0.999);
}

// Fresh track: zero streak, zero points, skip refused without a task.
const fresh = slayerWorld();
assert.equal(fresh.wilderness.slayerStreak, 0);
assert.equal(fresh.wilderness.slayerPoints, 0);
assert.equal(skipSlayerTask(fresh), false);

// Completing tasks builds the streak and pays 15 points each.
const w = slayerWorld();
completeTask(w);
assert.equal(w.wilderness.slayerCompleted, 1);
assert.equal(w.wilderness.slayerStreak, 1);
assert.equal(w.wilderness.slayerPoints, 15);
assert.match(w.notice, /\+15 points/);
completeTask(w);
assert.equal(w.wilderness.slayerStreak, 2);
assert.equal(w.wilderness.slayerPoints, 30);

// Skipping costs 30, clears the task, keeps the streak.
assert.equal(skipSlayerTask(w), false, 'nothing active to skip');
assignSlayerTask(w);
assert.equal(skipSlayerTask(w), true);
assert.equal(w.wilderness.slayer, null);
assert.equal(w.wilderness.slayerPoints, 0);
assert.equal(w.wilderness.slayerStreak, 2);
assert.match(w.notice, /streak stands/);

// Skipping is refused when points run short.
assignSlayerTask(w);
assert.equal(skipSlayerTask(w), false);
assert.match(w.notice, /30 Slayer points/);

// Milestone: the 10th consecutive task pays 150 instead of 15.
const v = slayerWorld();
v.wilderness.slayerStreak = 9;
completeTask(v);
assert.equal(v.wilderness.slayerStreak, 10);
assert.equal(v.wilderness.slayerPoints, 150);
assert.match(v.notice, /10-task streak/);

// Save round-trip preserves streak and points.
const saved = wildernessSave(v);
const w2 = createWorld('orc');
const wd2 = attachWilderness(w2, saved);
assert.equal(wd2.slayerStreak, 10);
assert.equal(wd2.slayerPoints, 150);

console.log('All MoonRock slayer streak and point checks passed.');
