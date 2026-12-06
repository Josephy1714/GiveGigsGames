// GraveGain3dD: vehicle stunt + rollover math — PURE (no Babylon/DOM).
// Framework-free so browser code and Node unit tests share it.
// Conventions: +rollA tips the body toward +lateral (slide direction);
// angles in radians, unbounded internally (callers wrap for display/logic).

export const ROLL_SPRING_K = 6;
export const ROLL_DAMP_C = 2.0;
export const ROLL_TIP_ANGLE = 1.15; // |wrapped| beyond this = rolled/turtled
export const ROOF_ANGLE = 2.0; // |wrapped| beyond this counts as roof-down

export function wrapAngle(a) {
  const TAU = Math.PI * 2;
  return ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
}

export function clampTrip(v, lim = 3.4) {
  return Math.max(-lim, Math.min(lim, v));
}

// Smoothed climb rate of the ground under the car (m/s, >= 0).
export function trackClimb(prev, floorY, prevFloorY, dt) {
  if (!(dt > 0)) return prev || 0;
  const climb = Math.max(0, (floorY - prevFloorY) / dt);
  const base = Number.isFinite(prev) ? prev : climb;
  return base + (climb - base) * Math.min(1, dt * 10);
}

// Crest/edge launch: driving off a ledge or stair-top at speed carries the
// climb into a hop. Returns the vy to use (>= 0) or 0 for a plain drop-off.
export function crestLaunchVy({ climbVy = 0, drop = 0, speed = 0 }) {
  if (!(drop > 0.3) || !(Math.abs(speed) > 8)) return 0;
  return Math.max(0, Math.min(12, Math.max(climbVy * 0.9, Math.min(2.5, Math.abs(speed) * 0.06))));
}

// Step strike: slamming a tall step face at speed pops the nose up.
export function stepStrikePop({ rise = 0, speed = 0 }) {
  if (!(rise > 0.28) || !(Math.abs(speed) > 10)) return 0;
  return Math.min(7, 2 + Math.abs(speed) * 0.12);
}

// Trip impulse from lateral slide (callers pass slide-right-positive lateral
// velocity); body rolls INTO the slide (top follows momentum over the trip).
// A ~12 m/s sideways hit (~5-6 rad/s kick) clears the tip-over threshold;
// grinding contact re-trips every frame so wall-scrapes can build to full rolls.
export function rollTripFromLateral(lateralVel, speed) {
  if (!Number.isFinite(lateralVel) || Math.abs(speed) < 6) return 0;
  return clampTrip(lateralVel * 0.55, 7.0);
}

// One rollover integration step. Latches once tipped past ROLL_TIP_ANGLE so
// the body can't jitter across the threshold; unlatches upright + settled.
// Roof-down and nearly still: holds the turtle briefly (sparks fly), then the
// spring re-engages and barrel-rolls back onto the wheels — dramatic but
// never a permanent dead-end. Returns { a, v, latched, rolled, turtling }.
export function stepRollover(state, dt, trip = 0) {
  let a = Number.isFinite(state?.a) ? state.a : 0;
  let v = Number.isFinite(state?.v) ? state.v : 0;
  let latched = !!state?.latched;
  let turtleT = Number.isFinite(state?.turtleT) ? state.turtleT : 0;
  if (!(dt > 0)) {
    const w0 = wrapAngle(a);
    return { a, v, latched, turtling: false, rolled: latched || Math.abs(w0) > ROLL_TIP_ANGLE };
  }
  v += trip || 0;
  const TAU = Math.PI * 2;
  const w = wrapAngle(a);
  if (!latched && Math.abs(w) > ROLL_TIP_ANGLE) latched = true;
  // Hard cap: ~1.4 barrel-rolls/sec max, no physics explosions from stacked trips.
  v = Math.max(-9, Math.min(9, v));
  const roofDown = Math.abs(w) > ROOF_ANGLE;
  const slow = Math.abs(v) < 0.5;
  if (roofDown && slow) turtleT += dt; else turtleT = 0;
  // Hold the turtle briefly, then re-engage the spring.
  const holdTurtle = roofDown && slow && turtleT < 2.2;
  const target = !latched ? 0 : holdTurtle ? a : Math.round(a / TAU) * TAU;
  if (!holdTurtle) v += ((target - a) * ROLL_SPRING_K - v * ROLL_DAMP_C) * dt;
  else v *= Math.max(0, 1 - dt * 2);
  a += v * dt;
  const w1 = wrapAngle(a);
  if (latched && Math.abs(w1) < 0.25 && Math.abs(v) < 1.2) { latched = false; turtleT = 0; }
  return { a, v, latched, turtleT, turtling: holdTurtle, rolled: latched || Math.abs(w1) > ROLL_TIP_ANGLE };
}

// Roof-slam damage on landing upside-down. Returns integer HP damage (0 = none).
export function rolloverDamage({ impactVy = 0, rollVel = 0, angle = 0 }) {
  if (Math.abs(wrapAngle(angle)) < ROOF_ANGLE) return 0;
  const hard = Math.abs(impactVy) > 6 || Math.abs(rollVel) > 2;
  if (!hard) return 0;
  return Math.round(8 + Math.abs(impactVy) * 0.9 + Math.abs(rollVel) * 4);
}
