// GraveGain3dD mission ID / step contract tests (Node).
// Run: node tests/gravegain3dD/missions.unit.mjs
import { strict as assert } from 'node:assert';
import { MISSIONS, CAREERS } from '../../games/gravegain3dD/city-data.js';
import { CAMPAIGN, auditAgainstCityData } from '../../games/gravegain3dD/campaign/campaign.js';

const STEP_TYPES = new Set(['reach', 'drive', 'checkpoint', 'race_start', 'lose_wanted', 'clear', 'photo', 'channel', 'canvass']);
const REQUIRE_VEHICLE = new Set(['any', 'none', 'ground']);

const storyIds = MISSIONS.filter((m) => /^m\d+$/.test(m.id)).map((m) => m.id);
const gigIds = MISSIONS.filter((m) => /^g\d+$/.test(m.id)).map((m) => m.id);

assert.equal(storyIds.length, 10, 'expected 10 story missions m1–m10');
assert.equal(gigIds.length, 10, 'expected 10 side gigs g1–g10');
assert.equal(MISSIONS.length, storyIds.length + gigIds.length, 'MISSIONS must be story + gigs only');

for (let i = 1; i <= 10; i++) {
  assert.equal(MISSIONS.findIndex((m) => m.id === `m${i}`), i - 1, `m${i} must sit at engine index ${i - 1}`);
}
assert.equal(MISSIONS[0].id, 'm1', 'campaign starts at m1');
assert.equal(CAMPAIGN.missions.length, 10, 'campaign pack exports 10 script rows');

// g10 Ground Game: canvassing gig — 3 canvass steps plus a CANVASSER career.
const g10 = MISSIONS.find((m) => m.id === 'g10');
assert.ok(g10 && g10.type === 'gig', 'g10 is a side gig');
assert.equal(g10.steps.filter((s) => s.type === 'canvass').length, 3, 'g10 canvasses 3 precincts');
for (const step of g10.steps) {
  assert.ok(Number.isInteger(step.need) && step.need >= 1, 'g10 step needs convinces');
}
assert.ok(CAREERS.some((c) => c.id === 'g10'), 'g10 has a career ladder entry');

const ids = new Set(MISSIONS.map((m) => m.id));
assert.equal(ids.size, MISSIONS.length, 'mission ids must be unique');

for (const mission of MISSIONS) {
  assert.ok(typeof mission.title === 'string' && mission.title.length > 0, `${mission.id} needs title`);
  assert.ok(['story', 'gig'].includes(mission.type), `${mission.id} type story|gig`);
  assert.ok(Number.isFinite(mission.reward) && mission.reward >= 0, `${mission.id} reward`);
  assert.ok(Number.isFinite(mission.wantedDelta), `${mission.id} wantedDelta`);
  assert.ok(Array.isArray(mission.steps) && mission.steps.length > 0, `${mission.id} needs steps`);
  for (let si = 0; si < mission.steps.length; si++) {
    const step = mission.steps[si];
    assert.ok(STEP_TYPES.has(step.type), `${mission.id} step ${si} type`);
    assert.ok(Number.isFinite(step.x) && Number.isFinite(step.z), `${mission.id} step ${si} coords`);
    assert.ok(Number.isFinite(step.radius) && step.radius > 0, `${mission.id} step ${si} radius`);
    assert.ok(
      REQUIRE_VEHICLE.has(step.requireVehicle),
      `${mission.id} step ${si} requireVehicle`
    );
    if (step.timeLimit != null) {
      assert.ok(Number.isFinite(step.timeLimit) && step.timeLimit > 0, `${mission.id} step ${si} timeLimit`);
    }
  }
  if (mission.timeLimit != null) {
    assert.ok(Number.isFinite(mission.timeLimit) && mission.timeLimit > 0, `${mission.id} mission timeLimit`);
  }
}

const audit = auditAgainstCityData(MISSIONS);
const fatal = audit.filter((i) => i.level === 'error');
assert.deepEqual(
  fatal,
  [],
  `campaign vs city-data errors: ${fatal.map((i) => `${i.id}:${i.msg}`).join('; ')}`
);

const actMissions = CAMPAIGN.acts.flatMap((a) => a.missions);
assert.deepEqual(actMissions, storyIds, 'saga acts must list m1–m10 in order');

console.log(
  `missions.unit.mjs: passed (${MISSIONS.length} missions, ${audit.length} audit notes, 0 errors).`
);