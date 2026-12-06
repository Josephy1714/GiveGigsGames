import assert from 'node:assert/strict';
import { BAR, SKILLS, SPIRIT_MAX, SPIRIT_REGEN, canCast } from '../../games/gravegain3dE/skills.js';
import { createWorld, maxHealth, stepWorld, advanceEnemies } from '../../games/gravegain3dE/simulation.js';

// The bar is complete: strikes, specials, and six spirit skills on 1-8.
assert.deepEqual(BAR.map(entry => entry.key), ['1', '2', '3', '4', '5', '6', '7', '8']);
assert.equal(BAR[0].id, 'strike');
assert.equal(BAR[1].id, 'special');
assert.equal(SKILLS.length, 6);
for (const skill of SKILLS) {
  assert.match(skill.key, /^[3-8]$/);
  assert(skill.name && skill.icon && skill.desc, 'skill text: ' + skill.id);
  assert(skill.cost > 0 && skill.cooldown > 0, 'skill tuning: ' + skill.id);
}
assert.equal(new Set(SKILLS.map(s => s.id)).size, 6);
assert.equal(SPIRIT_MAX, 100);
assert.equal(SPIRIT_REGEN, 8);

const LIVING = { x: 0, z: 200 };
const FOE = { yaw: 0, cooldown: 0, windup: 0, hurt: 0, slow: 0, deadFor: 0, moving: false };
const PLAYER = { yaw: 0, dodge: 0 };
const step = (world, input = {}) => stepWorld(world, { x: 0, z: 0, ...input }, 1 / 60);

// A selected enemy takes the strike even when another foe is closer, and the
// lethal hit still reports the health removed before encounter state changes.
const aimedHero = createWorld('orc');
Object.assign(aimedHero.player, LIVING);
const closer = { ...FOE, id: 'ash-boar', x: 0, z: 201, hp: 68, reach: 1.8 };
const selected = { ...FOE, id: 'tomb-spider', x: 0, z: 203, hp: 12, reach: 1.7 };
aimedHero.wildFoes = [closer, selected];
const damage = [];
aimedHero.onDamage = (actor, amount, crit, hurt) => damage.push([actor.id, amount, crit, hurt]);
step(aimedHero, { attack: true, aimedEnemy: selected });
assert.equal(closer.hp, 68);
assert.equal(selected.hp, 0);
assert.deepEqual(damage, [['tomb-spider', 12, false, false]]);

// Casting gates: spirit, cooldowns, and dodging.
const hero = createWorld('orc');
assert.equal(hero.spirit, 100);
assert.deepEqual(canCast(hero, 'nope').ok, false);
hero.spirit = 10;
assert.equal(canCast(hero, 'starfall').ok, false);
assert.equal(canCast(hero, 'starfall').reason, 'Not enough spirit.');
hero.spirit = 100;
hero.skillCd['starfall'] = 5;
assert.equal(canCast(hero, 'starfall').ok, false);
hero.skillCd['starfall'] = 0;
hero.player.dodge = .1;
assert.equal(canCast(hero, 'starfall').ok, false);
hero.player.dodge = 0;
assert.equal(canCast(hero, 'starfall').ok, true);

// Second Wind heals to max and spends spirit with a cooldown.
Object.assign(hero.player, LIVING);
hero.player.hp = 40;
const before = hero.carried.moonstone;
step(hero, { skill: 'second-wind' });
assert(hero.player.hp > 40);
assert(hero.player.hp <= maxHealth(hero));
assert.equal(hero.carried.moonstone, before);
assert.equal(hero.spirit, 100 - 40);
assert(hero.skillCd['second-wind'] > 24);
const hp = hero.player.hp;
step(hero, { skill: 'second-wind' });
assert.equal(hero.player.hp, hp, 'cooldown blocks recast');
hero.player.hp = maxHealth(hero);
hero.skillCd['second-wind'] = 0;
hero.spirit = 100;
step(hero, { skill: 'second-wind' });
assert.equal(hero.spirit, 100, 'full health wastes nothing');

// Ghost Step blinks 8 metres and respects the world edge.
const scout = createWorld('elf');
scout.player.yaw = 0;
step(scout, { skill: 'ghost-step' });
assert(Math.abs(scout.player.z - 6) < .2, 'blink distance, got ' + scout.player.z);
scout.player.x = 478;
scout.player.yaw = Math.PI / 2;
scout.skillCd['ghost-step'] = 0;
scout.spirit = 100;
step(scout, { skill: 'ghost-step' });
assert(scout.player.x <= 480, 'blink clamps at the rim');

// Bulwark absorbs strikes, then breaks.
const tank = createWorld('dwarf', { chapter: 3 });
Object.assign(tank.player, LIVING);
step(tank, { skill: 'bulwark' });
assert(tank.player.ward.hp > 0, 'ward raised');
const foe = { id: 'orc-skirmisher', ...FOE, x: tank.player.x + 1, z: tank.player.z, hp: 95, speed: 4, damage: 14, reach: 2, windup: .01 };
const wardHp = tank.player.ward.hp;
advanceEnemies([foe], [tank.player], .02);
assert.equal(tank.player.hp, maxHealth(tank), 'ward eats the strike');
assert(tank.player.ward.hp < wardHp, 'ward takes the damage');
foe.windup = .01;
tank.player.ward.hp = 5;
advanceEnemies([foe], [tank.player], .02);
assert(tank.player.hp < maxHealth(tank), 'overflow leaks through a spent ward');

// Starfall hits everything in 8 metres and nothing beyond it.
const mage = createWorld('elf', { chapter: 2 });
Object.assign(mage.player, LIVING);
mage.active = true;
const mkFoe = (x, z) => ({ id: 'a', x, z, hp: 60, speed: 4, damage: 5, reach: 1.7, ...FOE });
mage.enemies = [mkFoe(3, 200), mkFoe(0, 207), mkFoe(30, 200)];
const far = mage.enemies[2].hp;
step(mage, { skill: 'starfall' });
assert(mage.enemies[0].hp < 60 && mage.enemies[1].hp < 60, 'starfall hits the pack');
assert.equal(mage.enemies[2].hp, far, 'starfall spares the horizon');

// Snare halves enemy speed; Rally magnifies the next hits.
const warden = createWorld('orc');
Object.assign(warden.player, LIVING);
const runner = { id: 'a', x: 0, z: 204, hp: 100, speed: 6, damage: 5, reach: 1.7, ...FOE, cooldown: 99 };
const plain = { ...runner };
advanceEnemies([plain], [{ ...PLAYER, x: 0, z: 200, hp: 100 }], .2);
warden.active = true;
warden.enemies = [{ id: 'a', x: 0, z: 204, hp: 100, speed: 6, damage: 5, reach: 1.7, ...FOE, cooldown: 99 }];
step(warden, { skill: 'snare' });
assert(warden.enemies[0].slow > 5 && warden.enemies[0].slow <= 6, 'snare sticks');
const slowed = { ...warden.enemies[0] };
advanceEnemies([slowed], [{ ...PLAYER, x: 0, z: 200, hp: 100 }], .2);
const plainMoved = 4 - Math.hypot(plain.x, plain.z - 200);
const slowedMoved = 4 - Math.hypot(slowed.x, slowed.z - 200);
assert(slowedMoved < plainMoved * .6, `snared enemies crawl: ${slowedMoved} vs ${plainMoved}`);

const striker = createWorld('orc');
Object.assign(striker.player, LIVING);
striker.active = true;
striker.enemies = [{ id: 'a', x: 2, z: 200, hp: 200, speed: 0, damage: 5, reach: 1.7, ...FOE }];
step(striker, { skill: 'rally' });
assert.equal(striker.player.rally, 8);
striker.player.attack = 0;
step(striker, { attack: true });
assert.equal(striker.enemies[0].hp, 200 - 54, 'rally magnifies the swing, hp=' + striker.enemies[0].hp);

// A perfectly timed dodge opens a riposte.
const dodger = createWorld('orc');
Object.assign(dodger.player, LIVING);
dodger.active = true;
dodger.enemies = [{ id: 'a', x: 1, z: 200, hp: 200, speed: 4, damage: 10, reach: 2, ...FOE, windup: .01 }];
dodger.player.dodge = .2;
advanceEnemies(dodger.enemies, [dodger.player], .02);
assert(dodger.player.riposte > 0, 'perfect dodge opens a riposte');
assert.equal(dodger.player.hp, maxHealth(dodger));

// Chained swings build a combo; taking a hit breaks it.
const chain = createWorld('orc');
Object.assign(chain.player, LIVING);
chain.active = true;
chain.enemies = [{ id: 'a', x: 2, z: 200, hp: 500, speed: 0, damage: 0, reach: 1, ...FOE }];
const hits = [];
for (let i = 0; i < 3; i++) {
  const beforeHp = chain.enemies[0].hp;
  chain.player.attack = 0;
  step(chain, { attack: true });
  hits.push(beforeHp - chain.enemies[0].hp);
}
assert(hits[0] === 36 && hits[1] > hits[0] && hits[2] > hits[1], `combo escalates: ${hits}`);
const brute = chain.enemies[0];
Object.assign(brute, { x: 1, z: 200, damage: 10, reach: 2, cooldown: 0, windup: .01, hurt: 0 });
chain.player.attack = 0;
step(chain, {});
assert(chain.player.hp < maxHealth(chain), 'enemy lands a hit');
chain.player.attack = 0;
const afterHit = chain.enemies[0].hp;
step(chain, { attack: true });
assert.equal(afterHit - chain.enemies[0].hp, 36, 'a broken combo restarts at base damage');

console.log('Skill bar verified: gating, six skills, ward, slow, rally, riposte, and combos.');
