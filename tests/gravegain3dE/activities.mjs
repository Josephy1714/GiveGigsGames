import assert from 'node:assert/strict';
import {
  ACHIEVEMENTS, CLUE_POOL, CONTRACTS, DUNGEONS, TITLES,
  achievementPoints, activitiesSave, atClueSpot, attachActivities,
  checkAchievements, claimClue, completeContract, currentClueTarget,
  digClue, setTitle, startDungeon, stepDungeon, unlockedTitles
} from '../../games/gravegain3dE/activities.js';
import { createWorld } from '../../games/gravegain3dE/simulation.js';
import { attachChronicle } from '../../games/gravegain3dE/chronicle.js';
import { attachProfessions } from '../../games/gravegain3dE/professions.js';
import { attachTalents } from '../../games/gravegain3dE/talents.js';
import { attachWilderness } from '../../games/gravegain3dE/wilderness.js';
import { WORLD_HALF, placeById } from '../../games/gravegain3dE/world.js';
import { isSafe } from '../../games/gravegain3dE/loot.js';

assert.equal(DUNGEONS.length, 3);
assert.equal(CLUE_POOL.length, 12);
assert.equal(CONTRACTS.length, 6);
assert.equal(TITLES.length, 10);
assert.equal(ACHIEVEMENTS.length, 26);

for (const dg of DUNGEONS) {
  assert(Math.abs(dg.x) <= WORLD_HALF && Math.abs(dg.z) <= WORLD_HALF, 'dungeon out of bounds: ' + dg.id);
  assert(!isSafe(dg), 'dungeon inside town ward: ' + dg.id);
  assert.equal(dg.waves.length, 3);
}
for (const clue of CLUE_POOL) {
  assert(placeById(clue.id), 'missing landmark for clue: ' + clue.id);
}

const world = createWorld('orc');
attachChronicle(world, 'orc');
attachProfessions(world);
attachTalents(world);
attachWilderness(world);
const act = attachActivities(world);

// 1. Repeatable Wave Dungeon: teleport from Three Roads -> clear 3 waves -> rewards.
assert.equal(startDungeon(world, 'ashen-depths', false), false, 'requires proximity unless teleporting from town');
assert.equal(startDungeon(world, 'ashen-depths', true), true, 'teleports from Three Roads');
assert.equal(world.dungeon.active, true);
assert.equal(world.dungeon.wave, 0);

const coinBeforeDungeon = world.carried.moonstone;
for (let w = 0; w < 3; w++) {
  assert(world.dungeon.enemies.length > 0);
  for (const e of world.dungeon.enemies) e.hp = 0;
  stepDungeon(world, 0.1);
}
assert.equal(world.dungeon.active, false);
assert.equal(act.dungeonClears, 1);
assert.equal(world.carried.moonstone, coinBeforeDungeon + 45);
assert.equal(world.carried.blade_ember, 1);

// 2. Treasure Trail Clue Scroll (2 steps -> Casket payout).
const clue = claimClue(world);
assert.equal(clue.step, 0);
const spot1 = currentClueTarget(world);
assert(spot1);
assert.equal(digClue(world), false, 'too far from clue spot');
world.player.x = spot1.x;
world.player.z = spot1.z;
assert(atClueSpot(world));
assert.equal(digClue(world), true);
assert.equal(act.clue.step, 1);

const spot2 = currentClueTarget(world);
world.player.x = spot2.x;
world.player.z = spot2.z;
const coinBeforeClue = world.carried.moonstone;
assert.equal(digClue(world), true);
assert.equal(act.cluesSolved, 1);
assert.equal(act.clue, null);
assert.equal(world.carried.moonstone, coinBeforeClue + 45);
assert.equal(world.carried.blade_crown, 1);

// 3. Town Supply Contract delivery.
world.professions.bag.slate_ore = 3;
assert.equal(completeContract(world, 'c_slate'), false, 'blocked outside town');
world.player.x = 0;
world.player.z = 0;
const coinBeforeContract = world.carried.moonstone;
assert.equal(completeContract(world, 'c_slate'), true);
assert.equal(act.contractsDone, 1);
assert.equal(world.professions.bag.slate_ore, 0);
assert.equal(world.carried.moonstone, coinBeforeContract + 20);
assert.equal(world.professions.xp.mining, 40);

// 4. Achievements, Points, Titles & Grandmaster Talent Bonus.
world.complete = true;
const unlocked = checkAchievements(world);
assert(unlocked.some(a => a.id === 'dungeon-one'));
assert(unlocked.some(a => a.id === 'clue-one'));
assert(unlocked.some(a => a.id === 'contract-one'));
assert(unlocked.some(a => a.id === 'moonrock-champ'));
assert(achievementPoints(world) >= 95);
assert(world.talents.bonus >= 1, 'grandmaster achievement granted +1 bonus talent point');

const titles = unlockedTitles(world);
assert(titles.some(t => t.id === 'delver'));
assert(titles.some(t => t.id === 'champion'));
assert.equal(setTitle(world, 'delver'), true);
assert.equal(act.title, 'delver');
assert.equal(setTitle(world, 'angler'), false, 'locked title rejected');

// 5. Save round-trip preserves achievements, title, clears, clues & contracts.
claimClue(world);
const saved = activitiesSave(world);
const world2 = createWorld('orc');
const act2 = attachActivities(world2, saved);
assert.equal(act2.title, 'delver');
assert.equal(act2.dungeonClears, 1);
assert.equal(act2.cluesSolved, 1);
assert.equal(act2.contractsDone, 1);
assert.deepEqual(act2.achievements, act.achievements);
assert.equal(act2.clue.steps.length, 2);

console.log('Activities verified: 3 wave dungeons, 12 clue trails, 6 contracts, 10 titles, 26 achievements & save.');
