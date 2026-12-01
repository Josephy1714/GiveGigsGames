// GraveGain3dD dynamic side-quest generator contract tests (Node, no browser).
// Covers games/gravegain3dD/quests.js: giver setup, deterministic generation,
// step-engine contract (validateQuest), reward sanity, and seed stability.
// Run: node tests/gravegain3dD/quests.unit.mjs
import { strict as assert } from 'node:assert';
import {
  QUEST_GIVERS,
  GIVER_BY_ID,
  QUEST_SPOTS,
  generateQuest,
  questId,
  questSeed,
  mulberry32,
  validateQuest,
  OFFER_LINES,
  ACCEPT_LINES,
  DECLINE_LINES,
} from '../../games/gravegain3dD/quests.js';

// --- Giver roster: 4 posts tied to the standing gig families ---
assert.equal(QUEST_GIVERS.length, 4, 'four quest givers');
const giverIds = new Set(QUEST_GIVERS.map((g) => g.id));
assert.ok(giverIds.has('sizzle') && giverIds.has('velocity') && giverIds.has('pale') && giverIds.has('warden'), 'giver ids');
for (const g of QUEST_GIVERS) {
  assert.ok(typeof g.name === 'string' && g.name.length > 0, `${g.id} name`);
  assert.ok(typeof g.title === 'string' && g.title.length > 0, `${g.id} title`);
  assert.ok(/^#[0-9a-f]{6}$/i.test(g.color), `${g.id} color`);
  assert.ok(typeof g.gigTie === 'string' && g.gigTie.length > 0, `${g.id} gig tie`);
  assert.ok(Array.isArray(g.kinds) && g.kinds.length > 0, `${g.id} kinds`);
  assert.ok(Number.isFinite(g.post.x) && Number.isFinite(g.post.z), `${g.id} post coords`);
  assert.ok(typeof g.pitch === 'string' && g.pitch.length > 0, `${g.id} pitch`);
  assert.equal(GIVER_BY_ID[g.id], g, `${g.id} lookup`);
  assert.ok(Array.isArray(OFFER_LINES[g.id]) && OFFER_LINES[g.id].length >= 2, `${g.id} offer lines`);
}
assert.ok(ACCEPT_LINES.length >= 2 && DECLINE_LINES.length >= 2, 'accept/decline banks');

// --- Spot pools reference real in-city coordinates ---
for (const spots of [QUEST_SPOTS.delivery, QUEST_SPOTS.hit]) {
  assert.ok(Array.isArray(spots) && spots.length >= 4, 'spot pool depth');
}
assert.ok(QUEST_SPOTS.delivery.every((s) => Number.isFinite(s.x) && Number.isFinite(s.z) && s.name), 'delivery spots');
assert.ok(QUEST_SPOTS.hit.every((s) => Number.isFinite(s.x) && Number.isFinite(s.z) && s.name), 'hit spots');
assert.ok(QUEST_SPOTS.race.every((c) => Array.isArray(c.gates) && c.gates.length >= 3), 'race circuits');

// --- questId + seed stability ---
assert.equal(questId('sizzle', 0), 'q-sizzle-0', 'quest id shape');
assert.equal(questSeed('sizzle', 3), questSeed('sizzle', 3), 'seed deterministic');
assert.notEqual(questSeed('sizzle', 3), questSeed('sizzle', 4), 'seed varies by cycle');
assert.notEqual(questSeed('sizzle', 0), questSeed('pale', 0), 'seed varies by giver');
const r1 = mulberry32(12345);
const r2 = mulberry32(12345);
assert.equal(r1(), r2(), 'prng deterministic');
assert.ok(r1() >= 0 && r1() < 1, 'prng range');

// --- Generation: every giver x cycles 0..7 produces a valid mission ---
const seenTitles = new Set();
for (const g of QUEST_GIVERS) {
  for (let c = 0; c < 8; c++) {
    const q = generateQuest(g.id, c);
    assert.ok(q, `${g.id}:${c} generates`);
    assert.deepEqual(validateQuest(q), [], `${g.id}:${c} valid: ${validateQuest(q).join(';')}`);
    assert.equal(q.id, `q-${g.id}-${c}`, 'id matches cycle');
    assert.equal(q.questGiver, g.id, 'giver backlink');
    assert.equal(q.type, 'gig', 'gig type for engine pay path');
    assert.ok(q.reward >= 200 && q.reward <= 5000, `${q.id} sane reward ${q.reward}`);
    assert.ok(q.steps.length >= 2, `${q.id} multi-step`);
    seenTitles.add(q.title);
    // Kind matches the giver's rotation.
    const expected = g.kinds.length === 1 ? g.kinds[0] : g.kinds[c % g.kinds.length];
    assert.equal(q.questKind, expected, `${q.id} kind rotation`);
  }
}
assert.ok(seenTitles.size >= 12, `quest variety (${seenTitles.size} unique titles)`);

// --- Kind-specific contracts ---
const del = generateQuest('sizzle', 0);
assert.equal(del.steps[0].type, 'reach', 'delivery starts with pickup');
assert.ok(del.steps.slice(1).every((s) => s.type === 'drive' && s.requireVehicle === 'any'), 'delivery drops are drives');
const race = generateQuest('velocity', 0);
assert.ok(race.steps.every((s) => s.type === 'checkpoint'), 'race is all checkpoints');
assert.ok(Number.isFinite(race.startX) && Number.isFinite(race.startZ), 'race has start gate');
const hit = generateQuest('pale', 0);
assert.equal(hit.steps[0].type, 'clear', 'hit starts with clear');
assert.equal(hit.steps[0].killCount, 1, 'single mark');
assert.equal(hit.steps[hit.steps.length - 1].type, 'lose_wanted', 'hit ends with escape');
const warden0 = generateQuest('warden', 0);
const warden1 = generateQuest('warden', 1);
assert.notEqual(warden0.questKind, warden1.questKind, 'warden alternates kinds');

// --- Determinism across calls ---
const a = generateQuest('pale', 5);
const b = generateQuest('pale', 5);
assert.deepEqual(a, b, 'same giver+cycle, same quest');

// --- Validation rejects junk ---
assert.ok(validateQuest(null).length > 0, 'null rejected');
assert.ok(validateQuest({ id: 'bogus' }).length > 0, 'shape rejected');
assert.ok(validateQuest({ ...generateQuest('sizzle', 1), reward: -5 }).length > 0, 'bad reward rejected');
const badSteps = generateQuest('velocity', 2);
badSteps.steps = [{ type: 'nuke', x: 0, z: 0, radius: 5, prompt: 'x', requireVehicle: 'any' }];
assert.ok(validateQuest(badSteps).length > 0, 'bad step type rejected');

// --- Unknown giver ---
assert.equal(generateQuest('nobody', 0), null, 'unknown giver -> null');

console.log('quests.unit: all assertions passed');
