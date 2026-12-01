import assert from 'node:assert/strict';
import { chapters, questPointTotal, questPoints } from '../../games/gravegain3dE/campaign.js';
import { createWorld, stepWorld } from '../../games/gravegain3dE/simulation.js';
import { journalEntries } from '../../games/gravegain3dE/chronicle.js';
import { attachActivities, checkAchievements, claimClue, currentClueTarget, digClue, unlockedTitles } from '../../games/gravegain3dE/activities.js';
import { attachTalents } from '../../games/gravegain3dE/talents.js';
import { attachWilderness, recordKill, wildernessSave } from '../../games/gravegain3dE/wilderness.js';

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

// Master capes: crossing 99 awards the cape, the fanfare text, and events.
const capeWorld = { professions: { xp: {}, bag: {} }, chronicle: { events: [] }, notice: '' };
const { grantSkillXp, xpForLevel } = await import('../../games/gravegain3dE/professions.js');
assert.equal(grantSkillXp(capeWorld, 'mining', 100), true);
assert.equal(capeWorld.professions.bag.cape_mining, undefined);
assert.match(capeWorld.notice, /Mining reached level/);
assert.deepEqual(capeWorld.chronicle.events, ['level']);
capeWorld.chronicle.events = [];
assert.equal(grantSkillXp(capeWorld, 'mining', xpForLevel(99)), true);
assert.equal(capeWorld.professions.bag.cape_mining, 1, '99 awards the master cape once');
assert.match(capeWorld.notice, /MASTER! Mining level 99/);
assert.deepEqual(capeWorld.chronicle.events, ['quest', 'level']);
assert.equal(grantSkillXp(capeWorld, 'mining', 5000), false, 'no levels past 99');
assert.equal(capeWorld.professions.bag.cape_mining, 1, 'no second cape past 99');
const { ACHIEVEMENTS } = await import('../../games/gravegain3dE/activities.js');
const cape99 = ACHIEVEMENTS.find(a => a.id === 'cape-99');
assert(cape99, '99 achievement registered');
assert.equal(cape99.test({}), false);
assert.equal(cape99.test(capeWorld), true);

// Level-ups feed the celebration drain on both XP tracks.
const chron = { skills: { woodcut: 0 }, events: [] };
const { addXp } = await import('../../games/gravegain3dE/skilling.js');
assert.equal(addXp(chron, 'woodcut', 10), '');
assert.deepEqual(chron.events, []);
const text = addXp(chron, 'woodcut', 50);
assert.match(text, /Level up! Woodcutting level 2/);
assert.deepEqual(chron.events, ['level']);

// Clue tiers gate on quest points and scale steps and caskets.
const tiered = createWorld('orc');
attachTalents(tiered);
attachActivities(tiered);
assert.equal(claimClue(tiered, 'hard'), null, 'hard trails need 3 QP');
assert.match(tiered.notice, /3 quest points/);
assert.equal(claimClue(tiered, 'master'), null, 'master trails need 8 QP');
const easy = claimClue(tiered);
assert.equal(easy.steps.length, 2);

const hard = createWorld('orc');
attachTalents(hard);
attachActivities(hard);
hard.chapter = 2;
const hardClue = claimClue(hard, 'hard');
assert.equal(hardClue.steps.length, 3);
assert.equal(new Set(hardClue.steps.map(s => s.id)).size, 3);
for (let i = 0; i < 3; i++) {
  const target = currentClueTarget(hard);
  hard.player.x = target.x;
  hard.player.z = target.z;
  assert.equal(digClue(hard), true);
}
assert.equal(hard.activities.cluesSolved, 1);
assert.equal(hard.activities.clue, null);
assert.equal(hard.carried.moonstone, 100, 'hard casket pays its tier coin');

const master = createWorld('orc');
attachTalents(master);
attachActivities(master);
master.chapter = 4;
const masterClue = claimClue(master, 'master');
assert.equal(masterClue.steps.length, 4);
assert.equal(new Set(masterClue.steps.map(s => s.id)).size, 4);
for (let i = 0; i < 4; i++) {
  const target = currentClueTarget(master);
  master.player.x = target.x;
  master.player.z = target.z;
  assert.equal(digClue(master), true);
}
assert.equal(master.activities.clue, null);
assert.equal(master.carried.moonstone, 175, 'master casket pays its tier coin');

// Collection log: boss slays are tracked, saved, and tallied in the journal.
const cw = createWorld('orc');
attachWilderness(cw);
assert.deepEqual(cw.wilderness.bossSlain, {});
recordKill(cw, 'ash-boar', false);
assert.deepEqual(cw.wilderness.bossSlain, {}, 'ordinary kills leave no mark');
recordKill(cw, 'dwarven-thane', true);
assert.deepEqual(cw.wilderness.bossSlain, { 'dwarven-thane': true });
const cw2 = createWorld('orc');
attachWilderness(cw2, wildernessSave(cw));
assert.deepEqual(cw2.wilderness.bossSlain, { 'dwarven-thane': true }, 'slay marks survive saves');

const logWorld = {
  chapter: 4, complete: true, hunt: null,
  professions: { xp: {}, bag: { cape_mining: 1, cape_slayer: 1 } },
  chronicle: { quests: {}, tunes: ['lantern-road', 'ember-choir', 'bone-dirge'] },
  wilderness: { bossSlain: { 'dwarven-thane': true }, slayerCompleted: 5, slayerStreak: 3 },
  activities: { cluesSolved: 2, dungeonClears: 1 }
};
const logRows = journalEntries(logWorld);
const logHead = logRows.find(r => r.title === 'Collection log');
assert(logHead, 'journal carries the collection log');
assert.match(logHead.detail, /2\/4 bosses · 2\/8 capes · 3\/6 tunes/);
const bossRow = logRows.find(r => r.title === 'Bosses');
assert.match(bossRow.detail, /Highland Colossus ✓/);
assert.match(bossRow.detail, /Bone Goliath ✓/);
const capeRow = logRows.find(r => r.title === 'Master capes');
assert.match(capeRow.detail, /Mining.*Slayer/);
const freshRows = journalEntries({ chapter: 0, hunt: null, professions: { xp: {} }, chronicle: { quests: {}, tunes: [] }, wilderness: {}, activities: {} });
assert.match(freshRows.find(r => r.title === 'Collection log').detail, /0\/4 bosses · 0\/8 capes · 0\/6 tunes/);

// Completionist: every pillar at once earns the title and the cape.
const comp = {
  chapter: 4, complete: true, carried: { moonstone: 0 },
  chronicle: { xp: 0, events: [], tunes: ['a', 'b', 'c', 'd', 'e', 'f'], quests: {} },
  professions: { xp: { mining: 113680 }, bag: {} },
  wilderness: { bossSlain: { 'dwarven-thane': true, 'mire-beast': true, 'void-overlord': true } }
};
attachActivities(comp);
const unlocked = checkAchievements(comp);
assert(unlocked.some(a => a.id === 'completionist'), 'full house unlocks completionist');
assert.equal(comp.professions.bag.cape_completionist, 1, 'completionist cape awarded');
assert(unlockedTitles(comp).some(t => t.id === 'completionist'), 'title wearable');
const lacking = [
  { ...comp, chapter: 3, complete: false },
  { ...comp, chronicle: { ...comp.chronicle, tunes: ['a'] } },
  { ...comp, wilderness: { bossSlain: {} } },
  { ...comp, professions: { xp: {}, bag: {} } }
];
for (const variant of lacking) {
  attachActivities(variant);
  assert(!checkAchievements(variant).some(a => a.id === 'completionist'), 'each pillar is required');
}

console.log('All MoonRock quest requirement and quest-point checks passed.');
