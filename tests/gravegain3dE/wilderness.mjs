import assert from 'node:assert/strict';
import {
  SLAYER_POOL, WILD_SPAWNS, WORLD_BOSSES, WORLD_EVENTS,
  assignSlayerTask, attachWilderness, nearestEngagedFoe,
  stepWilderness, triggerWorldEvent, wildernessSave
} from '../../games/gravegain3dE/wilderness.js';
import { createWorld } from '../../games/gravegain3dE/simulation.js';
import { attachChronicle } from '../../games/gravegain3dE/chronicle.js';
import { attachProfessions, levelForXp } from '../../games/gravegain3dE/professions.js';
import { attachTalents } from '../../games/gravegain3dE/talents.js';
import { WORLD_HALF } from '../../games/gravegain3dE/world.js';
import { isSafe } from '../../games/gravegain3dE/loot.js';

assert.equal(WILD_SPAWNS.length, 24);
assert.equal(WORLD_BOSSES.length, 3);
assert.equal(WORLD_EVENTS.length, 4);
assert.equal(SLAYER_POOL.length, 8);

for (const spawn of [...WILD_SPAWNS, ...WORLD_BOSSES]) {
  assert(Math.abs(spawn.x) <= WORLD_HALF && Math.abs(spawn.z) <= WORLD_HALF, 'out of bounds: ' + spawn.uid);
  assert(!isSafe(spawn), 'spawn inside town ward: ' + spawn.uid);
  assert(spawn.hp > 0 && spawn.speed > 0 && spawn.damage > 0, 'bad stats: ' + spawn.uid);
}

const world = createWorld('orc');
attachChronicle(world, 'orc');
attachProfessions(world);
attachTalents(world);
const wd = attachWilderness(world);

// While player rests in town, wild creatures stay un-aggroed and patrol near home.
stepWilderness(world, 0.25);
assert(wd.foes.every(f => !f._aggro));

// Moving near Tomb Spider in the vale triggers aggro; stepping back into town leashes it.
const spider = wd.foes.find(f => f.uid === 'vale-spider');
assert(spider);
world.player.x = spider.homeX;
world.player.z = spider.homeZ + 2;
stepWilderness(world, 0.1);
assert.equal(spider._aggro, true);
assert.equal(nearestEngagedFoe(world)?.uid, 'vale-spider');

world.player.x = 0;
world.player.z = 0;
stepWilderness(world, 0.1);
assert.equal(spider._aggro, false);

// Assign Slayer task (chapter 0, completed 0 -> tomb-spider) and defeat the spider.
const task = assignSlayerTask(world);
assert.equal(task.enemyId, 'tomb-spider');
world.player.x = spider.homeX;
world.player.z = spider.homeZ;
spider.hp = 0;
stepWilderness(world, 0.1);
assert.equal(wd.wildKills, 1);
assert.equal(task.done, 1);
assert(world.professions.xp.slayer > 0, 'slayer kill grants Slayer XP');
assert(world.piles.length >= 1, 'wild kill drops loot pile');

// Respawn restores HP and clears dead timer after respawn duration elapses.
stepWilderness(world, 31);
assert.equal(spider.hp, spider.maxHp);
assert.equal(spider._rewarded, false);

// Complete a kill-based World Event (North Road Boar Stampede, index 1).
const stampede = triggerWorldEvent(world, 1);
assert.equal(stampede.id, 'stampede');
const preCoin = world.carried.moonstone;
for (let i = 0; i < 3; i++) {
  const boar = wd.foes.find(f => f.uid === 'vale-boar');
  boar.hp = 0;
  stepWilderness(world, 0.1);
  stepWilderness(world, 31);
}
assert.equal(world.carried.moonstone, preCoin + 40, 'stampede world event paid 40 moonstone');
assert.equal(wd.eventIndex, 2, 'world event rotated after completion');

// World Boss defeat increments bossKills and drops unique boss trophy in pile.
const boss = wd.foes.find(f => f.uid === 'wb-leviathan');
const pilesBefore = world.piles.length;
boss.hp = 0;
stepWilderness(world, 0.1);
assert.equal(wd.bossKills, 1);
const bossPile = world.piles[pilesBefore];
assert(bossPile && bossPile.contents[boss.trophy] === 1, 'world boss dropped trophy');

// Complete remaining Slayer kills to verify completion payout.
for (let k = 1; k < task.count; k++) {
  spider.hp = 0;
  stepWilderness(world, 0.1);
  stepWilderness(world, 31);
}
assert.equal(wd.slayerCompleted, 1);
assert.equal(wd.slayer, null);
assert(levelForXp(world.professions.xp.slayer) >= 1);

// Save round-trip preserves counts, slayer task, and event index.
assignSlayerTask(world);
const saved = wildernessSave(world);
const world2 = createWorld('orc');
const wd2 = attachWilderness(world2, saved);
assert.equal(wd2.wildKills, wd.wildKills);
assert.equal(wd2.bossKills, 1);
assert.equal(wd2.slayerCompleted, 1);
assert.equal(wd2.eventIndex, wd.eventIndex);
assert.equal(wd2.slayer.enemyId, world.wilderness.slayer.enemyId);

console.log('Wilderness verified: 24 wild spawns, 3 world bosses, patrol/leash/respawn, Slayer, 4 world events & save.');
