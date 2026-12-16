/**
 * Pure math, Catmull-Rom 3D spline evaluation, parallel-transport frames, and scratch vector helpers.
 * Zero dependency on Babylon so it runs identically in Node unit tests and browser runtime.
 */

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export function clamp(v, min, max) {
  if (!Number.isFinite(v)) return min;
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function damp(a, b, lambda, dt) {
  return lerp(a, b, 1 - Math.exp(-lambda * dt));
}

export function wrapAngle(rad) {
  if (!Number.isFinite(rad)) return 0;
  const twoPi = Math.PI * 2;
  const a = ((((rad + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
  return a === -Math.PI ? Math.PI : a;
}

export function vec3(x = 0, y = 0, z = 0) {
  return { x, y, z };
}

export function addTo(out, a, b) {
  out.x = a.x + b.x;
  out.y = a.y + b.y;
  out.z = a.z + b.z;
  return out;
}

export function subTo(out, a, b) {
  out.x = a.x - b.x;
  out.y = a.y - b.y;
  out.z = a.z - b.z;
  return out;
}

export function scaleTo(out, a, s) {
  out.x = a.x * s;
  out.y = a.y * s;
  out.z = a.z * s;
  return out;
}

export function dot3(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function crossTo(out, a, b) {
  const ax = a.x, ay = a.y, az = a.z;
  const bx = b.x, by = b.y, bz = b.z;
  out.x = ay * bz - az * by;
  out.y = az * bx - ax * bz;
  out.z = ax * by - ay * bx;
  return out;
}

export function len3(a) {
  return Math.hypot(a.x, a.y, a.z);
}

export function distSq3(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

export function dist3(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export function normalizeTo(out, a, fallback = { x: 0, y: 0, z: 1 }) {
  const l = Math.hypot(a.x, a.y, a.z);
  if (!Number.isFinite(l) || l < 1e-7) {
    out.x = fallback.x;
    out.y = fallback.y;
    out.z = fallback.z;
    return out;
  }
  const inv = 1 / l;
  out.x = a.x * inv;
  out.y = a.y * inv;
  out.z = a.z * inv;
  return out;
}

/**
 * Evaluate a 3D Catmull-Rom segment (centripetal/uniform tension 0.5) at local u in [0, 1].
 */
export function catmullRomPointTo(out, p0, p1, p2, p3, u) {
  const u2 = u * u;
  const u3 = u2 * u;
  out.x = 0.5 * (
    2 * p1.x +
    (-p0.x + p2.x) * u +
    (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u2 +
    (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u3
  );
  out.y = 0.5 * (
    2 * p1.y +
    (-p0.y + p2.y) * u +
    (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u2 +
    (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u3
  );
  out.z = 0.5 * (
    2 * p1.z +
    (-p0.z + p2.z) * u +
    (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * u2 +
    (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * u3
  );
  return out;
}

/**
 * Evaluate derivative of Catmull-Rom segment at u in [0, 1].
 */
export function catmullRomTangentTo(out, p0, p1, p2, p3, u) {
  const u2 = u * u;
  out.x = 0.5 * (
    (-p0.x + p2.x) +
    2 * (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u +
    3 * (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u2
  );
  out.y = 0.5 * (
    (-p0.y + p2.y) +
    2 * (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u +
    3 * (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u2
  );
  out.z = 0.5 * (
    (-p0.z + p2.z) +
    2 * (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * u +
    3 * (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * u2
  );
  return normalizeTo(out, out);
}

/**
 * Build twist-free parallel-transport frames with banking around tangents.
 * @param {Array<{ pos: {x:number,y:number,z:number}, tangent: {x:number,y:number,z:number}, bankRad?: number }>} samples
 */
export function buildParallelTransportFrames(samples) {
  if (!samples || samples.length === 0) return samples;
  const worldUp = { x: 0, y: 1, z: 0 };
  const tmpRight = { x: 1, y: 0, z: 0 };
  const tmpUp = { x: 0, y: 1, z: 0 };
  const prevUp = { x: 0, y: 1, z: 0 };

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const t = s.tangent;
    if (i === 0) {
      crossTo(tmpRight, worldUp, t);
      if (len3(tmpRight) < 1e-4) {
        tmpRight.x = 1; tmpRight.y = 0; tmpRight.z = 0;
      } else {
        normalizeTo(tmpRight, tmpRight);
      }
      crossTo(tmpUp, t, tmpRight);
      normalizeTo(tmpUp, tmpUp);
    } else {
      // Project prevUp orthogonal to new tangent
      const proj = dot3(prevUp, t);
      tmpUp.x = prevUp.x - t.x * proj;
      tmpUp.y = prevUp.y - t.y * proj;
      tmpUp.z = prevUp.z - t.z * proj;
      // Gently blend toward worldUp to avoid accumulated roll on closed tracks
      tmpUp.x = tmpUp.x * 0.94;
      tmpUp.y = tmpUp.y * 0.94 + 0.06;
      tmpUp.z = tmpUp.z * 0.94;
      const proj2 = dot3(tmpUp, t);
      tmpUp.x -= t.x * proj2;
      tmpUp.y -= t.y * proj2;
      tmpUp.z -= t.z * proj2;
      normalizeTo(tmpUp, tmpUp, worldUp);
      crossTo(tmpRight, tmpUp, t);
      normalizeTo(tmpRight, tmpRight);
    }

    prevUp.x = tmpUp.x;
    prevUp.y = tmpUp.y;
    prevUp.z = tmpUp.z;

    // Apply banking angle around tangent: positive bank lifts +binormal (outside of CCW turn)
    const bank = s.bankRad || 0;
    const cb = Math.cos(bank);
    const sb = Math.sin(bank);
    s.normal = {
      x: tmpUp.x * cb - tmpRight.x * sb,
      y: tmpUp.y * cb - tmpRight.y * sb,
      z: tmpUp.z * cb - tmpRight.z * sb,
    };
    normalizeTo(s.normal, s.normal, worldUp);
    s.binormal = {
      x: tmpRight.x * cb + tmpUp.x * sb,
      y: tmpRight.y * cb + tmpUp.y * sb,
      z: tmpRight.z * cb + tmpUp.z * sb,
    };
    normalizeTo(s.binormal, s.binormal);
  }
  return samples;
}

/**
 * Rotate vector v around unit axis k by angle rad (Rodrigues' formula).
 */
export function rotateAroundAxisTo(out, v, k, rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const kv = dot3(k, v);
  const cx = k.y * v.z - k.z * v.y;
  const cy = k.z * v.x - k.x * v.z;
  const cz = k.x * v.y - k.y * v.x;
  out.x = v.x * c + cx * s + k.x * kv * (1 - c);
  out.y = v.y * c + cy * s + k.y * kv * (1 - c);
  out.z = v.z * c + cz * s + k.z * kv * (1 - c);
  return out;
}
