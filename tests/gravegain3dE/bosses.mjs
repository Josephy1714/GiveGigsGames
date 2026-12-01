import assert from 'node:assert/strict';
import { chapters } from '../../games/gravegain3dE/campaign.js';
import { advanceEnemies, chapterEnemies, createWorld, stepWorld } from '../../games/gravegain3dE/simulation.js';

const step = (world, input) => stepWorld(world, { x: 0, z: 0, ...input }, 1 / 60);

// The final campaign boss carries the boss flag; lesser foes do not.
const goliath = chapters[3].enemies.find(e => e.id === 'bone-goliath');
assert(goliath, 'Bone Goliath present in chapter 4');
assert.equal(goliath.boss, true);
for (const site of chapters) {
  for (const e of site.enemies) {
    if (e.id !== 'bone-goliath') assert(!e.boss, e.id + ' is not a boss');
  }
}

const foe = (over = {}) => ({
  id: 'bone-goliath', x: 0, z: -290, hp: 200, maxHp: 200, speed: 3.2,
  damage: 20, reach: 3.5, yaw: 0, cooldown: 0, windup: 0, hurt: 0,
  slow: 0, deadFor: 0, moving: false, boss: true, ...over
});
const hero = () => ({ x: 0, z: -288, hp: 500, dodge: 0, ward: null, hurt: 0 });
const strike = (enemy, player, hits = []) => {
  enemy.windup = 0.01;
  enemy.cooldown = 0;
  advanceEnemies([enemy], [player], 1, false, (t, amount) => hits.push(amount));
};

// Above half health: no enrage, normal damage and cadence.
let enemy = foe();
let player = hero();
let enraged = 0;
advanceEnemies([enemy], [player], 0.016, false, null, () => enraged++);
assert(!enemy.enraged, 'calm above half health');
assert.equal(enraged, 0);
const calm = [];
strike(enemy, player, calm);
assert.deepEqual(calm, [20]);

// Cadence is set when a fresh windup starts: slow when calm, fast enraged.
const calm2 = foe();
advanceEnemies([calm2], [hero()], 0.016);
assert(calm2.windup > 0, 'calm boss winds up');
assert.equal(calm2.cooldown, 1.6);
const mad = foe({ hp: 100 });
advanceEnemies([mad], [hero()], 0.016);
assert(mad.enraged, 'enrage precedes the windup');
assert.equal(mad.cooldown, 1.1);

// At half health the boss enrages exactly once: faster, harder hits.
enemy = foe({ hp: 100 });
enraged = 0;
advanceEnemies([enemy], [player], 0.016, false, null, () => enraged++);
assert(enemy.enraged, 'enraged at half health');
assert.equal(enraged, 1);
advanceEnemies([enemy], [player], 0.016, false, null, () => enraged++);
assert.equal(enraged, 1, 'enrage fires once');
const hits = [];
strike(enemy, player, hits);
assert.deepEqual(hits, [30], 'enraged strikes hit 50% harder');

// Non-bosses never enrage, even near death.
const rat = foe({ id: 'ash-boar', hp: 5, boss: false });
enraged = 0;
advanceEnemies([rat], [player], 0.016, false, null, () => enraged++);
assert(!rat.enraged);
assert.equal(enraged, 0);

// Full fight through stepWorld: the Goliath enrages mid-fight with notice.
const world = createWorld('orc');
world.chapter = 3;
world.enemies = chapterEnemies(3);
Object.assign(world.player, { x: 0, z: -290, hp: 1000 });
step(world, { interact: true });
assert(world.active, 'Bone Crown fight starts');
let sawRage = false;
for (let i = 0; i < 900 && world.active; i++) {
  world.player.hp = 1000;
  step(world, { attack: true, special: true });
  if (/rage/i.test(world.notice)) { sawRage = true; break; }
}
assert(sawRage, 'enrage notice fires during the Bone Crown fight');
const boss = world.enemies.find(e => e.id === 'bone-goliath');
assert(boss?.enraged, 'Goliath flagged enraged');

console.log('All MoonRock boss enrage checks passed.');
