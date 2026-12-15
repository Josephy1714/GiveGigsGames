// GraveGain3dD civilian street-talk contract tests (Node, no browser).
// Covers the 10k-line Yes/No dialogue system: bank shape, data volume and
// uniqueness, persona/topic/grammar coverage, reply-path divergence, engine flow.
// Run: node tests/gravegain3dD/civilian-talk.unit.mjs
import { strict as assert } from 'node:assert';
import { PERSONAS, TOPICS, YES_FRAMES, NO_FRAMES, LEXICON } from '../../games/gravegain3dD/civilian-talk-bank.js';
import { CIVILIAN_TALK_10K, CIVILIAN_TALK_META } from '../../games/_stream/gravegain3dD/civilian-talk-10k.js';
import { CIVILIAN_TALK_YESNO_10K, CIVILIAN_TALK_YESNO_META } from '../../games/_stream/gravegain3dD/civilian-talk-yesno-10k.js';
import { pickOpener, createTalkSession, replyTo } from '../../games/gravegain3dD/civilian-talk.js';

const GTYPES = ['declarative', 'interrogative', 'exclamatory', 'imperative', 'conditional', 'rant'];

// --- Bank shape ---
assert.equal(PERSONAS.length, 12, 'bank holds 12 personas');
for (const p of PERSONAS) {
  for (const k of ['id', 'label', 'openers', 'asides', 'closers', 'slang', 'yesLead', 'noLead']) {
    assert.ok(p[k] !== undefined && p[k] !== null, `persona ${p.id} has ${k}`);
  }
  assert.equal(p.openers.length, 2, `persona ${p.id} openers`);
  assert.equal(p.asides.length, 2, `persona ${p.id} asides`);
  assert.equal(p.closers.length, 2, `persona ${p.id} closers`);
}
assert.equal(TOPICS.length, 24, 'bank holds 24 topics');
for (const t of TOPICS) {
  assert.equal(t.beats.length, 3, `topic ${t.id} beats`);
  assert.equal(t.hooks.length, 4, `topic ${t.id} hooks`);
}
assert.equal(YES_FRAMES.length, 18, 'yes frames');
assert.equal(NO_FRAMES.length, 18, 'no frames');
assert.equal(LEXICON.connectors.length, 10, 'connectors');
assert.equal(LEXICON.intensifiers.length, 10, 'intensifiers');

// --- Data volume: exactly 10,000 unique snippet paragraphs ---
assert.equal(CIVILIAN_TALK_10K.length, 10000, 'data holds 10000 entries');
assert.equal(CIVILIAN_TALK_META.count, 10000, 'meta count is 10000');
assert.equal(new Set(CIVILIAN_TALK_10K.map((e) => e.text)).size, 10000, 'all 10000 texts unique');
const ids = CIVILIAN_TALK_10K.map((e) => e.id);
assert.equal(new Set(ids).size, 10000, 'all ids unique');

// --- Yes/No emotion bank: another 10,000 spicy replies (5000 yes + 5000 no) ---
assert.equal(CIVILIAN_TALK_YESNO_10K.length, 10000, 'yes/no bank holds 10000 entries');
assert.equal(CIVILIAN_TALK_YESNO_META.count, 10000, 'yes/no meta count is 10000');
assert.equal(CIVILIAN_TALK_YESNO_META.perSide.yes, 5000, '5000 yes lines');
assert.equal(CIVILIAN_TALK_YESNO_META.perSide.no, 5000, '5000 no lines');
assert.equal(new Set(CIVILIAN_TALK_YESNO_10K.map((e) => e.text)).size, 10000, 'all yes/no texts unique');
const ynEmotions = new Set(CIVILIAN_TALK_YESNO_10K.map((e) => e.emotion));
assert.ok(ynEmotions.size >= 18, `yes/no covers many emotions (got ${ynEmotions.size})`);
for (const e of CIVILIAN_TALK_YESNO_10K) {
  assert.ok(e.reason && e.reason.length > 10, `yes/no ${e.id} has a reason`);
  assert.ok(e.emotion && e.emotion.length > 2, `yes/no ${e.id} has an emotion`);
  assert.ok(!/[{}]/.test(e.text), `yes/no ${e.id} has no leftover tokens`);
}

// --- Coverage: every persona / topic / grammar type, with minimums ---
const perPersona = new Map();
const perTopic = new Map();
const perGtype = new Map();
const personaIds = new Set(PERSONAS.map((p) => p.id));
const topicIds = new Set(TOPICS.map((t) => t.id));
for (const e of CIVILIAN_TALK_10K) {
  assert.ok(personaIds.has(e.persona), `entry ${e.id} persona is banked`);
  assert.ok(topicIds.has(e.topic), `entry ${e.id} topic is banked`);
  assert.ok(GTYPES.includes(e.gtype), `entry ${e.id} gtype is known`);
  assert.ok(typeof e.hook === 'string' && e.hook.length > 0, `entry ${e.id} has a hook`);
  assert.ok(typeof e.text === 'string' && e.text.length >= 80, `entry ${e.id} is a paragraph`);
  assert.ok(!/[{}]/.test(e.text), `entry ${e.id} has no leftover tokens`);
  perPersona.set(e.persona, (perPersona.get(e.persona) || 0) + 1);
  perTopic.set(e.topic, (perTopic.get(e.topic) || 0) + 1);
  perGtype.set(e.gtype, (perGtype.get(e.gtype) || 0) + 1);
}
assert.equal(perPersona.size, 12, 'all 12 personas covered');
assert.equal(perTopic.size, 24, 'all 24 topics covered');
assert.equal(perGtype.size, 6, 'all 6 grammar types covered');
for (const [k, v] of perPersona) assert.ok(v >= 700, `persona ${k} has ${v} (>=700)`);
for (const [k, v] of perTopic) assert.ok(v >= 350, `topic ${k} has ${v} (>=350)`);
for (const [k, v] of perGtype) assert.ok(v >= 1500, `gtype ${k} has ${v} (>=1500)`);

// --- Engine: opener selection honours persona + seen set ---
const seen = [];
const opener = pickOpener(seen, 'noodle-vendor', null);
assert.equal(opener.persona, 'noodle-vendor', 'opener matches persona');
seen.push(opener.id);
const opener2 = pickOpener(seen, 'noodle-vendor', null);
assert.equal(opener2.persona, 'noodle-vendor', 'second opener matches persona');
assert.notEqual(opener2.id, opener.id, 'seen opener is not repeated');

// --- Engine: Yes vs No send the talk down different paths ---
const session = createTalkSession(opener.id);
assert.deepEqual(session, { entryId: opener.id, depth: 0, path: [opener.id] }, 'session shape');
const yes = replyTo(session, seen, true);
const no = replyTo({ entryId: opener.id, depth: 0, path: [opener.id] }, seen, false);
for (const [label, r] of [['yes', yes], ['no', no]]) {
  assert.ok(r.replyText && r.replyText.length >= 40, `${label} reply is a paragraph`);
  assert.ok(!/[{}]/.test(r.replyText), `${label} reply has no leftover tokens`);
  assert.ok(!/undefined/.test(r.replyText), `${label} reply has no undefined slots`);
  assert.notEqual(r.replyText, opener.text, `${label} reply differs from opener`);
}
assert.notEqual(yes.replyText, no.replyText, 'agree and disagree diverge');
assert.ok(yes.replyText.includes(opener.hook), 'yes reply references the topic hook');
assert.ok(no.replyText.includes(opener.hook), 'no reply references the topic hook');

// --- Engine: deterministic replies, topic-aware follow-ups, clean finish ---
const yesAgain = replyTo({ entryId: opener.id, depth: 0, path: [opener.id] }, seen, true);
assert.equal(yesAgain.replyText, yes.replyText, 'same entry + choice gives same reply');
if (!yes.done) {
  assert.ok(yes.nextEntryId, 'yes path continues while unfinished');
  const next = CIVILIAN_TALK_10K.find((e) => e.id === yes.nextEntryId);
  assert.ok(next, 'next entry exists');
  assert.equal(next.topic, opener.topic, 'agreeing stays on the same topic');
}
if (!no.done) {
  const nextNo = CIVILIAN_TALK_10K.find((e) => e.id === no.nextEntryId);
  assert.ok(nextNo, 'disagree next entry exists');
  assert.notEqual(nextNo.topic, opener.topic, 'disagreeing pivots to a contrasting topic');
}
let walk = { entryId: opener.id, depth: 0, path: [opener.id] };
let walkSeen = seen.slice();
let steps = 0;
for (;;) {
  const r = replyTo(walk, walkSeen, steps % 2 === 0);
  walk = r.session;
  if (r.nextEntryId) walkSeen.push(r.nextEntryId);
  steps += 1;
  if (r.done) break;
  assert.ok(steps <= 4, 'conversation terminates');
}
assert.ok(steps <= 3, `conversation ends within 3 exchanges (took ${steps})`);

console.log(
  `civilian-talk.unit.mjs: passed (10000 openers + 10000 yes/no, 12 personas, 24 topics, 6 gtypes; yes/no diverge, terminate in ${steps}).`,
);
