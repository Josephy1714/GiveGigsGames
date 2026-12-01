import assert from 'node:assert/strict';
import { createWorld } from '../../games/gravegain3dE/simulation.js';
import { attachTalents } from '../../games/gravegain3dE/talents.js';
import { attachProfessions } from '../../games/gravegain3dE/professions.js';
import {
  SLAYER_MASTERS, WILD_SPAWNS, assignSlayerTask, attachWilderness, recordKill, skipSlayerTask, wildernessSave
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

// Masters: three hunters, three difficulties, three point rates.
const spawnIds = WILD_SPAWNS.map(s => s.id);
for (const [key, master] of Object.entries(SLAYER_MASTERS)) {
  assert(master.name && master.pool.length >= 4, 'master shape: ' + key);
  for (const task of master.pool) {
    assert(spawnIds.includes(task.enemyId), 'task species roams: ' + task.enemyId);
  }
}
assert.deepEqual(Object.keys(SLAYER_MASTERS), ['pell', 'nix', 'dora']);

function masterTask(master, slayerXp = 0) {
  const world = createWorld('orc');
  attachTalents(world);
  attachWilderness(world);
  attachProfessions(world);
  world.professions.xp.slayer = slayerXp;
  return { world, task: assignSlayerTask(world, master) };
}
const easy = masterTask('pell');
assert.equal(easy.task.points, 8);
assert(SLAYER_MASTERS.pell.pool.some(t => t.enemyId === easy.task.enemyId));
const bogus = masterTask('nex');
assert.equal(bogus.task.points, 15, 'unknown masters fall back to Nix');
const gated = masterTask('dora', 0);
assert.equal(gated.task, null, 'Dora needs Slayer 5');
assert.match(gated.world.notice, /needs Slayer 5/);
const elite = masterTask('dora', 500);
assert.equal(elite.task.points, 25);
for (let i = 0; i < elite.task.count; i++) recordKill(elite.world, elite.task.enemyId, false, () => 0.999);
assert.equal(elite.world.wilderness.slayerPoints, 25, 'elite tasks pay elite points');
const easyDone = masterTask('pell');
for (let i = 0; i < easyDone.task.count; i++) recordKill(easyDone.world, easyDone.task.enemyId, false, () => 0.999);
assert.equal(easyDone.world.wilderness.slayerPoints, 8, 'garden tasks pay garden points');

console.log('All MoonRock slayer streak and point checks passed.');
