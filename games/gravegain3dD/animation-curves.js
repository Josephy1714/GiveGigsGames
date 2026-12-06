// GraveGain3dD: Babylon-free animation curve helpers.
// Used by realistic-animation.js for gait, combat settle, death crumple, swim phase.

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, x) => (b === a ? 0 : (x - a) / (b - a));
export const remap = (a, b, c, d, x) => lerp(c, d, clamp(invLerp(a, b, x), 0, 1));

export function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a || 1e-9), 0, 1);
  return t * t * (3 - 2 * t);
}

export function smootherstep(a, b, x) {
  const t = clamp((x - a) / (b - a || 1e-9), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function easeInOutCubic(t) {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2;
}

export function easeOutCubic(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

export function easeInCubic(t) {
  const u = clamp(t, 0, 1);
  return u * u * u;
}

export function easeOutQuad(t) {
  const u = clamp(t, 0, 1);
  return 1 - (1 - u) * (1 - u);
}

export function easeInQuad(t) {
  const u = clamp(t, 0, 1);
  return u * u;
}

/** Hermite (Catmull-style) blend with optional tangents. */
export function hermite(y0, y1, t, m0 = 0, m1 = 0) {
  const u = clamp(t, 0, 1);
  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;
  return h00 * y0 + h10 * m0 + h01 * y1 + h11 * m1;
}

/** Exponential approach: rate is roughly "halves per second" when rate≈ln2. */
export function expApproach(current, target, rate, dt) {
  if (!(dt > 0) || rate <= 0) return target;
  const k = 1 - Math.exp(-rate * dt);
  return current + (target - current) * k;
}

/**
 * Critically-damped spring toward target.
 * Mutates state { v } (velocity). Returns new position.
 * omega ≈ natural frequency (rad/s); higher = snappier.
 */
export function springDamp(pos, target, state, dt, omega = 10) {
  if (!state) return target;
  if (!(dt > 0)) return pos;
  const w = Math.max(0.1, omega);
  const x = pos - target;
  const v = state.v || 0;
  // Critical damping: x'' + 2w x' + w^2 x = 0
  const a = -2 * w * v - w * w * x;
  state.v = v + a * dt;
  return pos + state.v * dt;
}

/** Raised-cosine pulse over [0,1] (attack→peak→release). */
export function raisedCosine(t) {
  const u = clamp(t, 0, 1);
  return 0.5 - 0.5 * Math.cos(Math.PI * u);
}

/**
 * ADSR-ish envelope. times in seconds; sustainLevel 0..1.
 * Returns { value, done }.
 */
export function envelope(t, attack = 0.08, decay = 0.12, sustain = 0.7, release = 0.35, hold = 0.4) {
  if (t < 0) return { value: 0, done: false };
  if (t < attack) return { value: easeOutQuad(t / (attack || 1e-6)), done: false };
  const t1 = t - attack;
  if (t1 < decay) {
    const k = t1 / (decay || 1e-6);
    return { value: lerp(1, sustain, easeInOutCubic(k)), done: false };
  }
  const t2 = t1 - decay;
  if (t2 < hold) return { value: sustain, done: false };
  const t3 = t2 - hold;
  if (t3 < release) {
    return { value: sustain * (1 - easeInQuad(t3 / (release || 1e-6))), done: false };
  }
  return { value: 0, done: true };
}

/** Piecewise keyframe sampler: keys = [[t, v], ...], t sorted ascending. */
export function sampleKeys(keys, t, ease = smootherstep) {
  if (!keys?.length) return 0;
  if (t <= keys[0][0]) return keys[0][1];
  if (t >= keys[keys.length - 1][0]) return keys[keys.length - 1][1];
  let i = 1;
  while (i < keys.length - 1 && t > keys[i][0]) i += 1;
  const a = keys[i - 1];
  const b = keys[i];
  const w = ease(a[0], b[0], t);
  return lerp(a[1], b[1], w);
}

/** Multi-channel keyframe row sampler: rows = [[t, ...vals]], returns vals[]. */
export function sampleKeyRow(rows, t, ease = smootherstep) {
  if (!rows?.length) return [];
  if (t <= rows[0][0]) return rows[0].slice(1);
  if (t >= rows[rows.length - 1][0]) return rows[rows.length - 1].slice(1);
  let i = 1;
  while (i < rows.length - 1 && t > rows[i][0]) i += 1;
  const a = rows[i - 1];
  const b = rows[i];
  const w = ease(a[0], b[0], t);
  const out = [];
  for (let c = 1; c < a.length; c += 1) out.push(lerp(a[c], b[c], w));
  return out;
}

/** Asymmetric ease: faster attack, softer release (good for gait enter/exit). */
export function asymBlend(current, target, dt, upRate, downRate) {
  const rate = target > current ? upRate : downRate;
  return expApproach(current, target, rate, dt);
}

/** Phase-lagged sinusoid (degrees of lag via lagRad). */
export function laggedSin(phase, lagRad = 0) {
  return Math.sin(phase - lagRad);
}

/** Triangle wave in [-1,1] from phase radians. */
export function triWave(phase) {
  const u = ((phase / (Math.PI * 2)) % 1 + 1) % 1;
  return u < 0.5 ? u * 4 - 1 : 3 - u * 4;
}

/** Soft clip toward ±limit. */
export function softClamp(v, limit) {
  const L = Math.abs(limit) || 1;
  return L * Math.tanh(v / L);
}
