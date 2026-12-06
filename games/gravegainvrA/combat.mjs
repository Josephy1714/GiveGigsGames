const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const scale = (v, s) => ({ x: v.x * s, y: v.y * s, z: v.z * s });
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const subtract = (a, b) => add(a, scale(b, -1));
const unit = v => scale(v, 1 / (Math.hypot(v.x, v.y, v.z) || 1));

export function shieldContact(from, to, center, normal, right, up, width, height) {
  const start = dot(subtract(from, center), normal);
  const end = dot(subtract(to, center), normal);
  if (start <= 0 || end > 0) return null;
  const fraction = start / (start - end);
  const point = add(from, scale(subtract(to, from), fraction));
  const offset = subtract(point, center);
  const x = dot(offset, right) / width;
  const y = dot(offset, up) / height;
  return x * x + y * y <= 1 ? { point, fraction } : null;
}

export function sphereEntryFraction(from, to, center, radius) {
  const relative = subtract(from,center);
  const outside = dot(relative,relative)-radius*radius;
  if (outside<=0) return 0;
  const segment = subtract(to,from);
  const lengthSquared = dot(segment,segment);
  const approach = dot(relative,segment);
  if (!lengthSquared || approach>=0) return null;
  const discriminant = approach*approach-lengthSquared*outside;
  if (discriminant<0) return null;
  const entry = (-approach-Math.sqrt(discriminant))/lengthSquared;
  return entry<=1 ? entry : null;
}

export function reflectShot(incoming, normal, impact, targets) {
  const reflected = unit(subtract(incoming, scale(normal, 2 * dot(incoming, normal))));
  // Only near misses within five degrees are candidates. Assistance turns at most two degrees.
  let bestDot = Math.cos(5 * Math.PI / 180);
  let best;
  for (const target of targets) {
    const direction = unit(subtract(target, impact));
    const alignment = dot(reflected, direction);
    if (alignment > bestDot) {
      bestDot = alignment;
      best = direction;
    }
  }
  if (!best) return reflected;
  const correction = Math.min(Math.acos(Math.min(1, bestDot)), 2 * Math.PI / 180);
  if (correction < 1e-6) return reflected;
  const tangent = unit(subtract(best, scale(reflected, bestDot)));
  return add(scale(reflected, Math.cos(correction)), scale(tangent, Math.sin(correction)));
}
