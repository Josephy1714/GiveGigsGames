// GraveGain3dD: fightable arrest struggle — pure meter math (zero imports).
//
// The on-foot grab is a tug-of-war: cuff progress climbs over CONTACT_SECONDS
// while mashing NEW movement keys (bitmask changes) or punching fills escape.
// Break free at ESCAPE_MAX; the cuff timer ends in booking. Bitmask edges
// (not key counts) keep mashing productive at any frame rate: rotating keys
// always progresses, holding one key does not.
//
// s is the live game state object. Field names match state exactly:
// arrestTime, arrestEscape, arrestKeysPrev, arrestFirePrev, cuffTimer.

export const ARREST_TUNING = {
  CONTACT_SECONDS: 8,
  CUFF_SECONDS: 1.6,
  ESCAPE_MAX: 100,
  EDGE_GAIN: 11,
  PUNCH_GAIN: 14,
  DECAY_PER_SEC: 20,
  IDLE_DECAY_PER_SEC: 40,
};

// Returns 'breakfree' | 'cuffed' | 'booked' | null.
export function stepArrestMeters(s, active, mashMask, firing, dt, contactSeconds = ARREST_TUNING.CONTACT_SECONDS) {
  if (!(dt > 0)) return null;
  if (s.cuffTimer > 0) {
    s.cuffTimer -= dt;
    if (s.cuffTimer <= 0) {
      s.cuffTimer = 0;
      return 'booked';
    }
    return null;
  }
  if (!active) {
    s.arrestEscape = Math.max(0, (s.arrestEscape || 0) - ARREST_TUNING.IDLE_DECAY_PER_SEC * dt);
    return null;
  }
  s.arrestTime = (s.arrestTime || 0) + dt;
  // Decay first so a fresh edge can always close the last point (decay-after
  // -cap asymptotes at MAX-1 and would make breaking free unreachable).
  s.arrestEscape = Math.max(0, (s.arrestEscape || 0) - ARREST_TUNING.DECAY_PER_SEC * dt);
  const newly = (mashMask || 0) & ~(s.arrestKeysPrev || 0);
  if (newly) {
    let bits = 0;
    for (let b = newly; b; b &= b - 1) bits++;
    s.arrestEscape = Math.min(ARREST_TUNING.ESCAPE_MAX, s.arrestEscape + bits * ARREST_TUNING.EDGE_GAIN);
  }
  if (firing && !s.arrestFirePrev) s.arrestEscape = Math.min(ARREST_TUNING.ESCAPE_MAX, s.arrestEscape + ARREST_TUNING.PUNCH_GAIN);
  s.arrestKeysPrev = mashMask || 0;
  s.arrestFirePrev = !!firing;
  if (s.arrestEscape >= ARREST_TUNING.ESCAPE_MAX) return 'breakfree';
  if (s.arrestTime >= contactSeconds) return 'cuffed';
  return null;
}

export function resetArrestMeters(s) {
  s.arrestTime = 0;
  s.arrestEscape = 0;
  s.arrestKeysPrev = 0;
  s.arrestFirePrev = false;
}
