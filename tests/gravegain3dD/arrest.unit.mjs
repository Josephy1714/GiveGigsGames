#!/usr/bin/env node
// Unit tests: arrest-struggle.js meter math. State shape matches main.js:
// { arrestTime, arrestEscape, arrestKeysPrev, arrestFirePrev, cuffTimer }.
import assert from 'node:assert/strict';
import {
  ARREST_TUNING,
  stepArrestMeters,
  resetArrestMeters,
} from '../../games/gravegain3dD/arrest-struggle.js';

const fresh = () => ({ arrestTime: 0, arrestEscape: 0, arrestKeysPrev: 0, arrestFirePrev: false, cuffTimer: 0 });

// Idle grab accrues contact, no escape without input.
{
  const s = fresh();
  for (let i = 0; i < 80; i++) assert.equal(stepArrestMeters(s, true, 0, false, 0.1), null);
  assert.equal(s.arrestEscape, 0);
  assert.ok(s.arrestTime >= 7.9 && s.arrestTime <= 8.1, `contact accrues, got ${s.arrestTime}`);
  assert.equal(stepArrestMeters(s, true, 0, false, 0.1), 'cuffed');
}

// Mashing new keys fills escape; holding one key does not.
{
  const s = fresh();
  const masks = [1, 4, 2, 8, 16, 1, 4, 2, 8, 16, 1];
  let freed = false;
  for (const m of masks) {
    if (stepArrestMeters(s, true, m, false, 0.05) === 'breakfree') { freed = true; break; }
  }
  assert.ok(freed, 'key rotation breaks free');
  assert.equal(s.arrestEscape, ARREST_TUNING.ESCAPE_MAX);
}
{
  const s = fresh();
  for (let i = 0; i < 40; i++) stepArrestMeters(s, true, 1, false, 0.05);
  assert.ok(s.arrestEscape < 20, `holding one key must not fill escape, got ${s.arrestEscape}`);
}

// Punch edges add escape.
{
  const s = fresh();
  stepArrestMeters(s, true, 0, true, 0.05);
  assert.ok(s.arrestEscape > 0, 'punch edge adds escape');
  const before = s.arrestEscape;
  stepArrestMeters(s, true, 0, true, 0.05);
  assert.ok(s.arrestEscape <= before, 'held punch does not repeat');
}

// Decay drains idle escape; release decays faster.
{
  const s = fresh();
  s.arrestEscape = 60;
  stepArrestMeters(s, true, 0, false, 1.0);
  assert.equal(s.arrestEscape, 60 - ARREST_TUNING.DECAY_PER_SEC);
  stepArrestMeters(s, false, 0, false, 1.0);
  assert.equal(s.arrestEscape, 60 - ARREST_TUNING.DECAY_PER_SEC - ARREST_TUNING.IDLE_DECAY_PER_SEC);
}

// Cuff countdown books; reset clears meters.
{
  const s = fresh();
  s.cuffTimer = ARREST_TUNING.CUFF_SECONDS;
  let evt = null;
  for (let i = 0; i < 20 && !evt; i++) evt = stepArrestMeters(s, false, 0, false, 0.1);
  assert.equal(evt, 'booked');
  resetArrestMeters(s);
  assert.deepEqual([s.arrestTime, s.arrestEscape, s.arrestKeysPrev, s.arrestFirePrev], [0, 0, 0, false]);
}

// Non-positive dt is a no-op.
{
  const s = fresh();
  assert.equal(stepArrestMeters(s, true, 1, true, 0), null);
  assert.equal(s.arrestTime, 0);
}

console.log('arrest.unit: all assertions passed');
