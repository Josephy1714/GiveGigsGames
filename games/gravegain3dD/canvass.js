// GraveGain 3dD — political canvassing gig logic (pure, DOM-free, testable).
// Orange (Ember Party) vs Green (Bloom Party). The player canvasses for the
// assigned side: YES touts your side's plank on the voter's issue, NO smears
// the rival's. Hopeful voters want promises (YES); angry voters want a target
// (NO). Both pitches are spin — that's the job. Losers still get pity pay.
import { CANVASS } from './city-data.js';
import { CANVASS_VOTERS, CANVASS_REPLIES, CANVASS_ISSUES } from './canvass-lines.js';

const SIDES = ['orange', 'green'];
const otherSide = (side) => (side === 'orange' ? 'green' : 'orange');

function issueById(id) {
  return CANVASS_ISSUES.find((i) => i.id === id) || CANVASS_ISSUES[0];
}

// Trailing side gets the clipboard: canvass for whoever is losing the tally.
// A tied tally goes to Green (challenger energy).
export function assignSide(votes) {
  const o = Math.max(0, Math.floor(Number(votes?.orange) || 0));
  const g = Math.max(0, Math.floor(Number(votes?.green) || 0));
  if (o === g) return 'green';
  return o < g ? 'orange' : 'green';
}

// Deterministic voter pick from a civilian index (stable across frames).
export function pickVoter(civIdx) {
  return pickVoterFrom(CANVASS_VOTERS, civIdx);
}

// Same pick over any voter list (the generated 5k bank shares the
// {issue, tone, text} shape, so resolution needs no changes).
export function pickVoterFrom(list, civIdx) {
  const len = Array.isArray(list) && list.length ? list.length : 1;
  const i = ((Math.floor(Number(civIdx) || 0) % len) + len) % len;
  return { voter: list[i], voterIdx: i };
}

// Resolve one pitch. agreed=true means YES (tout own plank), false means
// NO (smear the rival plank). Returns { convinced, pay, reply }.
export function resolveVoter(voter, side, agreed) {
  const mine = SIDES.includes(side) ? side : 'green';
  const foe = otherSide(mine);
  const issue = issueById(voter.issue);
  const tout = agreed && voter.tone === 'hope';
  const smear = !agreed && voter.tone === 'anger';
  const convinced = tout || smear;
  const bank = convinced ? (agreed ? CANVASS_REPLIES.toutOk : CANVASS_REPLIES.smearOk) : CANVASS_REPLIES.miss;
  const n = voter.text.length + voter.issue.length + issue.label.length;
  const tpl = bank[n % bank.length];
  const plank = agreed ? issue[mine] : issue[foe];
  const reply = tpl
    .replaceAll('{SIDE}', CANVASS.sides[mine].name)
    .replaceAll('{OTHER}', CANVASS.sides[foe].name)
    .replaceAll('{CAND}', CANVASS.sides[mine].candidate)
    .replaceAll('{RIVAL}', CANVASS.sides[foe].candidate)
    .replaceAll('{ISSUE}', issue.label)
    .replaceAll('{PLANK}', plank);
  return {
    convinced,
    pay: convinced ? CANVASS.convincePay : CANVASS.pityPay,
    reply,
  };
}

export function canvassPrompt(step, have) {
  const need = Math.max(1, step?.need || 2);
  const base = String(step?.prompt || 'Convince voters').replace(/\s*\(\d+\/\d+\)\s*$/, '');
  return `${base} (${Math.min(have, need)}/${need})`;
}

export function tallyText(votes) {
  const o = Math.max(0, Math.floor(Number(votes?.orange) || 0));
  const g = Math.max(0, Math.floor(Number(votes?.green) || 0));
  return `ORANGE ${o} — GREEN ${g}`;
}

// Panel copy for one encounter: belief paragraph + the two legal moves.
export function encounterText(voter, side) {
  const mine = SIDES.includes(side) ? side : 'green';
  const foe = otherSide(mine);
  const s = CANVASS.sides[mine].name;
  const o = CANVASS.sides[foe].name;
  return `${voter.text}\n\nTout the ${s} plan? [YES] · Smear ${o}? [NO]`;
}
