import assert from 'node:assert/strict';
import { chapters, questPointTotal, questPoints } from '../../games/gravegain3dE/campaign.js';
import { createWorld, stepWorld } from '../../games/gravegain3dE/simulation.js';
import { journalEntries } from '../../games/gravegain3dE/chronicle.js';

const step = (world, input) => stepWorld(world, { x: 0, z: 0, ...input }, 1 / 60);

// Quest-point math: 1 + 2 + 2 + 3 = 8 across the four chapters.
assert.equal(questPointTotal(), 8);
assert.equal(questPoints(createWorld('orc')), 0);
assert.equal(questPoints({ chapter: 1 }), 1);
assert.equal(questPoints({ chapter: 2 }), 3);
assert.equal(questPoints({ chapter: 4 }), 8);
assert.equal(questPoints({}), 0);
assert.equal(questPoints(null), 0);

// Worlds without a professions track keep the legacy behavior (story starts).
const legacy = createWorld('orc');
legacy.chapter = 1;
Object.assign(legacy.player, { x: chapters[1].x, z: chapters[1].z });
step(legacy, { interact: true });
assert(legacy.active, 'legacy worlds without professions still start fights');

// Chapter 2 needs Woodcutting 3: denied, then allowed after training.
const w = createWorld('orc');
w.professions = { xp: {} };
w.chapter = 1;
Object.assign(w.player, { x: chapters[1].x, z: chapters[1].z });
step(w, { interact: true });
assert(!w.active, 'Roots shrine stays shut below Woodcutting 3');
assert.match(w.notice, /Woodcutting 3/);
w.professions.xp.woodcutting = 250;
step(w, { interact: true });
assert(w.active, 'Roots shrine opens at Woodcutting 3');
assert.match(w.notice, /Defend/);

// Chapter 4 needs Slayer 4; hunts (post-game repeats) stay open regardless.
const w4 = createWorld('orc');
w4.professions = { xp: { slayer: 260 } };
w4.chapter = 3;
Object.assign(w4.player, { x: chapters[3].x, z: chapters[3].z });
step(w4, { interact: true });
assert(!w4.active, 'Bone Crown stays shut below Slayer 4');
assert.match(w4.notice, /Slayer 4/);
w4.professions.xp.slayer = 300;
step(w4, { interact: true });
assert(w4.active, 'Bone Crown opens at Slayer 4');

// Journal shows quest points plus per-chapter requirements.
const rows = journalEntries({ chapter: 1, hunt: null, professions: { xp: { woodcutting: 0 } }, chronicle: { quests: {} } });
const qpRow = rows.find(r => r.title === 'Quest points');
assert(qpRow, 'journal has a quest-point row');
assert.match(qpRow.detail, /1 of 8/);
const rootsRow = rows.find(r => r.title === 'The Roots That Listen');
assert(rootsRow, 'journal lists the second chapter');
assert.match(rootsRow.detail, /Woodcutting 1\/3/);
assert.match(rootsRow.detail, /\+2 QP/);

console.log('All MoonRock quest requirement and quest-point checks passed.');
