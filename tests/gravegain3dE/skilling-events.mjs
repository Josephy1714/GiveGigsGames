import assert from 'node:assert/strict';
import { createWorld } from '../../games/gravegain3dE/simulation.js';
import {
  attachProfessions, craftRecipe, gatherNode, maybeSkillingEvent
} from '../../games/gravegain3dE/professions.js';
import { attachWilderness, stepWilderness } from '../../games/gravegain3dE/wilderness.js';
import { attachTalents } from '../../games/gravegain3dE/talents.js';

function workWorld(x = -52, z = 42) {
  const world = createWorld('orc');
  attachProfessions(world);
  attachWilderness(world);
  world.wilderness.event = null;
  Object.assign(world.player, { x, z });
  return world;
}
const foes = world => world.wilderness.foes.length;

// Rich find doubles the haul.
const rich = workWorld();
gatherNode(rich, 'mine-vale-1', () => 0.0);
assert.equal(rich.professions.bag.slate_ore, 2, 'rich find doubles ore');
assert.equal(rich.professions.xp.mining, 36, 'rich find doubles XP');
assert.match(rich.notice, /^Rich find!/);

// Ordinary gathers are untouched and spawn nothing.
const plain = workWorld();
const plainBefore = foes(plain);
gatherNode(plain, 'mine-vale-1', () => 0.5);
assert.equal(plain.professions.bag.slate_ore, 1);
assert.equal(foes(plain), plainBefore, 'no ambush on an ordinary gather');

// Ambush spawns a live themed foe and warns the player.
const danger = workWorld();
const before = foes(danger);
gatherNode(danger, 'mine-vale-1', () => 0.99);
assert.equal(foes(danger), before + 1);
const foe = danger.wilderness.foes[danger.wilderness.foes.length - 1];
assert.equal(foe._ambush, true);
assert.equal(foe.id, 'iron-beetle');
assert(foe.hp > 0 && foe.maxHp === foe.hp, 'ambush foe arrives fighting fit');
assert.match(danger.notice, /ambush.*Iron beetle/);

// Towns stay safe: no ambushes inside wards even on a sinister roll.
const townNode = workWorld(-52, 42);
Object.assign(townNode.player, { x: 0, z: -2 });
const cleared = townNode.wilderness.foes.filter(f => f._ambush).length;
assert.equal(maybeSkillingEvent(townNode, 'mining', () => 0.99), null);
assert.equal(townNode.wilderness.foes.filter(f => f._ambush).length, cleared);

// At most two live ambushers at once.
const capped = workWorld();
capped.wilderness.foes.push({ _ambush: true, hp: 10 }, { _ambush: true, hp: 5 });
assert.equal(maybeSkillingEvent(capped, 'mining', () => 0.99), null);

// Field cooking can draw blood too.
const cook = workWorld(0, -290);
cook.professions.bag.mire_eel = 1;
cook.professions.bag.glowcap_herb = 1;
assert.equal(craftRecipe(cook, 'cook_rootsoup', () => 0.99), true);
const last = cook.wilderness.foes[cook.wilderness.foes.length - 1];
assert.equal(last._ambush, true);
assert.equal(last.id, 'spore-bat');
assert.match(cook.notice, /ambush/);

// Missing systems degrade to nothing instead of throwing.
const bare = createWorld('orc');
assert.equal(maybeSkillingEvent(bare, 'mining', () => 0.99), null);

// A spawned ambusher joins the wilderness loop and engages the player.
const hunt = workWorld();
attachTalents(hunt);
gatherNode(hunt, 'mine-vale-1', () => 0.99);
const ambusher = hunt.wilderness.foes.find(f => f._ambush);
assert(ambusher, 'ambush foe spawned');
for (let i = 0; i < 30 && !ambusher._aggro; i++) stepWilderness(hunt, 0.05);
assert(ambusher._aggro, 'ambusher engages the gatherer');

console.log('All MoonRock skilling-event checks passed.');
