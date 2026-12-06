import assert from 'node:assert/strict';
import { chapters } from '../../games/gravegain3dE/campaign.js';
import { advanceEnemies, chapterEnemies, createWorld, stepWorld } from '../../games/gravegain3dE/simulation.js';
import { attachTalents } from '../../games/gravegain3dE/talents.js';
import { attachWilderness, stepWilderness } from '../../games/gravegain3dE/wilderness.js';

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
assert.equal(world.enemies.filter(e => e.id === 'goblin-skeleton').length, 2, 'brood joins the Crown fight');

// Enrage summons a thematic brood once; unknown bosses rage alone.
const broodBoss = foe({ hp: 100 });
const broods = [];
advanceEnemies([broodBoss], [hero()], 0.016, false, null, (e, added) => broods.push(...added));
assert(broodBoss.enraged, 'table boss enrages');
assert.deepEqual(broods.map(b => b.id), ['goblin-skeleton', 'goblin-skeleton']);
assert.equal(broodBoss.summoned, true);
const before = broods.length;
advanceEnemies([broodBoss], [hero()], 5);
assert.equal(broods.length, before, 'no second brood');
const lone = foe({ id: 'mystery-beast', hp: 10, maxHp: 20, boss: true });
const loneAdds = [];
advanceEnemies([lone], [hero()], 0.016, false, null, (e, added) => loneAdds.push(...added));
assert(lone.enraged, 'unknown bosses still enrage');
assert.deepEqual(loneAdds, [], 'no table, no brood');

// The brood fights: minions wind up and land hits on their own.
const adds = [];
advanceEnemies([foe({ hp: 100 })], [hero()], 0.016, false, null, (e, a) => adds.push(...a));
const pup = adds[0];
const victim = hero();
Object.assign(victim, { x: pup.x, z: pup.z });
const dealt = [];
for (let i = 0; i < 40 && !dealt.length; i++) advanceEnemies([pup], [victim], 0.2, false, (t, amount) => dealt.push(amount));
assert(dealt.length > 0, 'summoned adds land hits');
assert(dealt.every(n => n === 9), 'adds hit at minion strength, not boss strength');

// Summoned wild foes stay dead instead of respawning at their ambush site.
const wild = createWorld('orc');
attachTalents(wild);
attachWilderness(wild);
Object.assign(wild.player, { x: 0, z: -290, hp: 500 });
wild.wilderness.foes.push(
  { id: 'goblin-skeleton', x: 0, z: -290, homeX: 0, homeZ: -290, hp: 0, maxHp: 55, _summoned: true, _rewarded: true, deadFor: 3, respawn: 0, windup: 0, hurt: 0, slow: 0, cooldown: 0, moving: false },
  { id: 'ash-boar', x: 0, z: -290, homeX: 0, homeZ: -290, hp: 0, maxHp: 68, _rewarded: true, deadFor: 3, respawn: 0, windup: 0, hurt: 0, slow: 0, cooldown: 0, moving: false }
);
stepWilderness(wild, 1);
const summoned = wild.wilderness.foes.find(f => f._summoned);
const natural = wild.wilderness.foes.find(f => f.id === 'ash-boar' && !f._summoned);
assert.equal(summoned.hp, 0, 'summons stay dead');
assert(natural.hp > 0, 'natural foes still respawn');

console.log('All MoonRock boss enrage checks passed.');
