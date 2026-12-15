// GraveGain3dD canvassing-gig contract tests (Node, no browser).
// Covers the g10 Ground Game: canvass content bank, side assignment,
// pitch resolution matrix, pay ladder, deterministic voter picks, and
// prompt/tally/encounter text used by the #npc-dialogue talk UI.
// Run: node tests/gravegain3dD/canvass-gig.unit.mjs
import { strict as assert } from 'node:assert';
import { CANVASS, MISSIONS, CAREERS } from '../../games/gravegain3dD/city-data.js';
import {
  CANVASS_VOTERS,
  CANVASS_REPLIES,
  CANVASS_ISSUES,
} from '../../games/gravegain3dD/canvass-lines.js';
import {
  CANVASS_VOTERS_5K,
  CANVASS_VOTERS_5K_META,
} from '../../games/_stream/gravegain3dD/canvass-voters-5k.js';
import {
  assignSide,
  pickVoter,
  pickVoterFrom,
  resolveVoter,
  canvassPrompt,
  tallyText,
  encounterText,
} from '../../games/gravegain3dD/canvass.js';

// --- Canon: Orange = Ember/Bex (order/markets/security), Green = Bloom/Sable (commons/care) ---
assert.equal(CANVASS.sides.orange.candidate, 'Bex Calloway', 'orange candidate');
assert.equal(CANVASS.sides.green.candidate, 'Sable Okafor', 'green candidate');
assert.equal(CANVASS.sides.orange.party, 'Ember Party', 'orange party');
assert.equal(CANVASS.sides.green.party, 'Bloom Party', 'green party');

// --- Bank shape: 64+ voters, 8 issues x both tones >= 4 each, 8+ replies per bank ---
assert.ok(CANVASS_VOTERS.length >= 64, `voter bank holds 64+ (got ${CANVASS_VOTERS.length})`);
assert.equal(CANVASS_ISSUES.length, 8, 'bank covers 8 issues');
assert.equal(new Set(CANVASS_ISSUES.map((i) => i.id)).size, 8, 'issue ids unique');
for (const issue of CANVASS_ISSUES) {
  for (const side of ['orange', 'green']) {
    assert.ok(typeof issue[side] === 'string' && issue[side].length > 10, `issue ${issue.id} has a ${side} plank`);
  }
  for (const tone of ['hope', 'anger']) {
    const n = CANVASS_VOTERS.filter((v) => v.issue === issue.id && v.tone === tone).length;
    assert.ok(n >= 4, `issue ${issue.id} x ${tone} has 4+ voters (got ${n})`);
  }
}
for (const v of CANVASS_VOTERS) {
  assert.ok(typeof v.text === 'string' && v.text.length >= 80, `voter ${v.issue}/${v.tone} is a paragraph`);
}
for (const [bank, lines] of Object.entries(CANVASS_REPLIES)) {
  assert.ok(lines.length >= 8, `reply bank ${bank} holds 8+ (got ${lines.length})`);
}

// --- Civilian-safe canon: no slurs, profanity at most damn/hell ---
const BANNED = /\b(fuck\w*|shit\w*|cunt\w*|nigg\w+|fagg?\w+|retard\w*|whore\w*|slut\w*|bitch\w*|bastard\w*)\b/i;
for (const text of [...CANVASS_VOTERS.map((v) => v.text), ...Object.values(CANVASS_REPLIES).flat()]) {
  assert.ok(!BANNED.test(text), `canon-safe line: ${text.slice(0, 60)}…`);
}

// --- assignSide: trailing side gets the clipboard, ties (and empty) go Green ---
assert.equal(assignSide({ orange: 0, green: 5 }), 'orange', 'orange trails -> canvass orange');
assert.equal(assignSide({ orange: 7, green: 2 }), 'green', 'green trails -> canvass green');
assert.equal(assignSide({ orange: 3, green: 3 }), 'green', 'tie -> green challenger energy');
assert.equal(assignSide({}), 'green', 'empty tally -> green');
assert.equal(assignSide(null), 'green', 'null tally -> green');
assert.equal(assignSide(undefined), 'green', 'undefined tally -> green');

// --- resolveVoter full matrix: hope+YES convinced, hope+NO miss, anger+NO convinced, anger+YES miss ---
const hope = CANVASS_VOTERS.find((v) => v.tone === 'hope');
const anger = CANVASS_VOTERS.find((v) => v.tone === 'anger');
assert.ok(hope && anger, 'bank has both tones');
const matrix = [
  [hope, 'green', true, true, 'hope + YES (tout) convinces'],
  [hope, 'green', false, false, 'hope + NO (smear) misses'],
  [anger, 'orange', false, true, 'anger + NO (smear) convinces'],
  [anger, 'orange', true, false, 'anger + YES (tout) misses'],
];
for (const [voter, side, agreed, convinced, label] of matrix) {
  const res = resolveVoter(voter, side, agreed);
  assert.equal(res.convinced, convinced, label);
  assert.equal(res.pay, convinced ? CANVASS.convincePay : CANVASS.pityPay, `${label} pay tier`);
}

// --- Pay ladder: convincePay > pityPay > 0 ---
assert.ok(CANVASS.convincePay > CANVASS.pityPay, 'flipped votes pay more than pity');
assert.ok(CANVASS.pityPay > 0, 'losers still get pity pay');

// --- Tokens fill cleanly: every voter x side x move leaves no {TOKEN} or undefined ---
for (const voter of CANVASS_VOTERS) {
  for (const side of ['orange', 'green']) {
    for (const agreed of [true, false]) {
      const { reply, convinced } = resolveVoter(voter, side, agreed);
      assert.ok(!/[{}]/.test(reply), `no leftover tokens (${voter.issue}/${voter.tone}/${side}/${agreed})`);
      assert.ok(!/undefined/.test(reply), `no undefined slots (${voter.issue}/${voter.tone}/${side}/${agreed})`);
      assert.ok(reply.length >= 40, 'reply is a full line');
      assert.ok(
        convinced ? reply.includes(CANVASS.sides[side].candidate) || reply.includes(CANVASS.sides[side].name) : true,
        'winning replies name your side'
      );
    }
  }
}

// --- pickVoter: deterministic + always in range (negative and huge indices wrap) ---
for (const idx of [0, 1, 63, 64, 1000, -1, -9999]) {
  const a = pickVoter(idx);
  const b = pickVoter(idx);
  assert.equal(a.voterIdx, b.voterIdx, `pickVoter(${idx}) deterministic`);
  assert.equal(a.voter, b.voter, `pickVoter(${idx}) stable voter`);
  assert.ok(Number.isInteger(a.voterIdx) && a.voterIdx >= 0 && a.voterIdx < CANVASS_VOTERS.length, `pickVoter(${idx}) in range`);
  assert.equal(a.voter, CANVASS_VOTERS[a.voterIdx], 'returned voter matches index');
}

// --- Prompt / tally / encounter text sanity (talk UI: Y/1=yes, N/2=no, E=leave) ---
assert.equal(canvassPrompt({ prompt: 'Precinct 1 (0/2)', need: 2 }, 0), 'Precinct 1 (0/2)', 'prompt at zero');
assert.equal(canvassPrompt({ prompt: 'Precinct 1 (0/2)', need: 2 }, 9), 'Precinct 1 (2/2)', 'prompt clamps at need');
assert.ok(tallyText({ orange: 1, green: 2 }).includes('ORANGE 1'), 'tally names orange count');
assert.ok(tallyText({ orange: 1, green: 2 }).includes('GREEN 2'), 'tally names green count');
assert.equal(tallyText({}), 'ORANGE 0 — GREEN 0', 'empty tally renders zeros');
const encounter = encounterText(hope, 'green');
assert.ok(encounter.includes(hope.text), 'encounter shows the voter belief paragraph');
assert.ok(encounter.includes('[YES]') && encounter.includes('[NO]'), 'encounter lists the two legal moves');

// --- g10 mission wiring: 3 canvass steps needing 2 each, plus a CANVASSER career ---
const g10 = MISSIONS.find((m) => m.id === 'g10');
assert.ok(g10 && g10.type === 'gig', 'g10 is a side gig');
assert.equal(g10.steps.length, 3, 'g10 canvasses 3 precincts');
for (const step of g10.steps) {
  assert.equal(step.type, 'canvass', 'g10 step is a canvass step');
  assert.equal(step.need, 2, 'each precinct needs 2 convinces');
}
assert.ok(CAREERS.some((c) => c.id === 'g10' && c.profession === 'CANVASSER'), 'g10 has a CANVASSER career');

// --- 5k generated bank: 5000+ unique voter paragraphs, balanced cells ---
assert.equal(CANVASS_VOTERS_5K_META.count, CANVASS_VOTERS_5K.length, '5k meta count matches data');
assert.ok(CANVASS_VOTERS_5K.length >= 5000, `5k bank holds 5000+ (got ${CANVASS_VOTERS_5K.length})`);
assert.equal(new Set(CANVASS_VOTERS_5K.map((e) => e.text)).size, CANVASS_VOTERS_5K.length, 'all 5k texts unique');
assert.equal(new Set(CANVASS_VOTERS_5K.map((e) => e.id)).size, CANVASS_VOTERS_5K.length, 'all 5k ids unique');
for (const issue of CANVASS_ISSUES) {
  for (const tone of ['hope', 'anger']) {
    const n = CANVASS_VOTERS_5K.filter((v) => v.issue === issue.id && v.tone === tone).length;
    assert.ok(n >= 300, `5k cell ${issue.id} x ${tone} has 300+ (got ${n})`);
  }
}
for (const e of CANVASS_VOTERS_5K) {
  assert.ok(typeof e.text === 'string' && e.text.length >= 80, `5k entry ${e.id} is a paragraph`);
  assert.ok(!/[{}]/.test(e.text), `5k entry ${e.id} has no leftover tokens`);
  assert.ok(!/undefined/.test(e.text), `5k entry ${e.id} has no undefined slots`);
}
for (const text of CANVASS_VOTERS_5K.map((v) => v.text)) {
  assert.ok(!BANNED.test(text), `canon-safe 5k line: ${text.slice(0, 60)}…`);
}
// 5k resolution sweep: every generated voter resolves cleanly on both moves.
for (const voter of CANVASS_VOTERS_5K) {
  for (const side of ['orange', 'green']) {
    for (const agreed of [true, false]) {
      const { reply } = resolveVoter(voter, side, agreed);
      assert.ok(!/[{}]/.test(reply) && !/undefined/.test(reply), `5k reply clean (${voter.id}/${side}/${agreed})`);
    }
  }
}
// pickVoterFrom works over any list, deterministically.
for (const idx of [0, 7, 4999, 5000, 123456, -3]) {
  const a = pickVoterFrom(CANVASS_VOTERS_5K, idx);
  const b = pickVoterFrom(CANVASS_VOTERS_5K, idx);
  assert.equal(a.voterIdx, b.voterIdx, `pickVoterFrom(${idx}) deterministic`);
  assert.equal(a.voter, CANVASS_VOTERS_5K[a.voterIdx], `pickVoterFrom(${idx}) in range`);
}

console.log(
  `canvass-gig.unit.mjs: passed (${CANVASS_VOTERS.length} hand voters + ${CANVASS_VOTERS_5K.length} generated, 8 issues x 2 tones, 3 reply banks; matrix + pay + prompt/tally ok).`
);
