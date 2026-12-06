// GraveGain3dD vehicle stunt/rollover math tests (Node, no browser).
// Run: node tests/gravegain3dD/vehicle-stunts.unit.mjs
import { strict as assert } from 'node:assert';
import {
  wrapAngle, clampTrip, trackClimb, crestLaunchVy, stepStrikePop,
  rollTripFromLateral, stepRollover, rolloverDamage,
  ROLL_TIP_ANGLE, ROOF_ANGLE,
} from '../../games/gravegain3dD/vehicle-stunts.js';

// wrapAngle basics.
assert.equal(wrapAngle(0), 0, 'wrap 0');
assert.ok(Math.abs(wrapAngle(Math.PI * 3) - -Math.PI) < 1e-9, 'wrap 3pi');
assert.ok(Math.abs(Math.abs(wrapAngle(-Math.PI * 3)) - Math.PI) < 1e-9, 'wrap -3pi');

// Crest launch: needs a real ledge (>0.3m drop) and speed.
assert.equal(crestLaunchVy({ climbVy: 0, drop: 0.1, speed: 30 }), 0, 'curb drop: no pop');
assert.equal(crestLaunchVy({ climbVy: 3, drop: 1.2, speed: 5 }), 0, 'too slow: no pop');
const pop = crestLaunchVy({ climbVy: 2.5, drop: 1.5, speed: 24 });
assert.ok(pop > 1.5 && pop <= 12, `stair-top pop scales (got ${pop})`);
assert.ok(crestLaunchVy({ climbVy: 0, drop: 2, speed: 30 }) > 0, 'fast ledge hops even flat');

// Step strike.
assert.equal(stepStrikePop({ rise: 0.1, speed: 30 }), 0, 'small lip: no pop');
assert.equal(stepStrikePop({ rise: 0.5, speed: 5 }), 0, 'slow: no pop');
const sp = stepStrikePop({ rise: 0.4, speed: 20 });
assert.ok(sp > 2 && sp <= 7, `step strike pops (got ${sp})`);

// Climb tracking follows rising ground, ignores drops.
let c = trackClimb(0, 1.0, 0, 0.5);
assert.ok(c > 0, 'climb tracked');
c = trackClimb(c, 0.2, 1.0, 0.5);
assert.ok(c >= 0, 'never negative');

// Rollover: small nudge recovers, big trip rolls past 90 degrees.
let st = { a: 0, v: 0 };
for (let i = 0; i < 120; i++) st = stepRollover(st, 1 / 60, i === 0 ? 0.6 : 0);
assert.ok(Math.abs(wrapAngle(st.a)) < 0.2 && !st.rolled, 'nudge recovers');
st = { a: 0, v: 0 };
for (let i = 0; i < 30; i++) st = stepRollover(st, 1 / 60, i === 0 ? 6.0 : 0);
assert.ok(st.latched || Math.abs(wrapAngle(st.a)) > ROLL_TIP_ANGLE, 'hard trip rolls over');
// …and eventually self-rights (never stuck).
for (let i = 0; i < 1200; i++) st = stepRollover(st, 1 / 60, 0);
assert.ok(!st.rolled && Math.abs(wrapAngle(st.a)) < 0.3, 'self-rights after roll');
// Roof-down holds the turtle briefly instead of snapping back.
let t2 = stepRollover({ a: Math.PI, v: 0 }, 1 / 60, 0);
assert.ok(t2.turtling === true, 'turtle hold engages upside-down');
// Trip sign follows slide direction.
assert.ok(rollTripFromLateral(8, 20) > 0, 'slides trip the same way');
assert.ok(rollTripFromLateral(-8, 20) < 0, 'sign follows slide');
assert.equal(rollTripFromLateral(8, 3), 0, 'slow slide: no trip');
assert.ok(Math.abs(rollTripFromLateral(40, 40)) <= 7.0 + 1e-9, 'trip clamped');

// Roof-slam damage only when actually roof-down and hard.
assert.equal(rolloverDamage({ impactVy: 3, rollVel: 0.5, angle: 0.5 }), 0, 'no damage right-side-up');
assert.equal(rolloverDamage({ impactVy: 2, rollVel: 0.3, angle: Math.PI }), 0, 'gentle roof rest: no damage');
assert.ok(rolloverDamage({ impactVy: 12, rollVel: 0, angle: Math.PI }) > 10, 'roof slam hurts');
assert.ok(rolloverDamage({ impactVy: 2, rollVel: 5, angle: 2.6 }) > 10, 'violent roll hurts');

console.log('vehicle-stunts.unit.mjs: passed (launch, steps, rollover, roof-slam).');
