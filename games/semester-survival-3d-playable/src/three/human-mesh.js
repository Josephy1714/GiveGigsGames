/**
 * Realistic human body mesh upgrade (BUILD-14).
 *
 * Procedural, engine-agnostic spec + LOD setup for Jay and NPC bodies.
 * Pure functions take no Three.js import so `node --test` can cover them;
 * pass THREE (or a fake with Group/LOD/CapsuleGeometry) into the builders.
 */

// Anthropometric segment lengths as fractions of standing height.
// Reference: ~7.5-heads-tall adult, head height = H / 7.5.
export const HEAD_DIVISOR = 7.5;

export const BODY_SEGMENTS = Object.freeze([
  { name: "head", lengthFraction: 1 / 7.5, radiusFraction: 0.069 },
  { name: "neck", lengthFraction: 0.055, radiusFraction: 0.038 },
  { name: "torso", lengthFraction: 0.30, radiusFraction: 0.095 },
  { name: "pelvis", lengthFraction: 0.10, radiusFraction: 0.088 },
  { name: "upperArm", lengthFraction: 0.172, radiusFraction: 0.032 },
  { name: "forearm", lengthFraction: 0.157, radiusFraction: 0.027 },
  { name: "hand", lengthFraction: 0.108, radiusFraction: 0.026 },
  { name: "thigh", lengthFraction: 0.245, radiusFraction: 0.052 },
  { name: "shin", lengthFraction: 0.246, radiusFraction: 0.038 },
  { name: "foot", lengthFraction: 0.152, radiusFraction: 0.032 },
]);

// Finger phalanx lengths as fractions of hand length (palm excluded).
export const HAND_DIGITS = Object.freeze([
  { name: "thumb", phalanges: [0.22, 0.16, 0.0], spreadDeg: 38, widthFraction: 0.30 },
  { name: "index", phalanges: [0.26, 0.17, 0.13], spreadDeg: -8, widthFraction: 0.21 },
  { name: "middle", phalanges: [0.28, 0.19, 0.14], spreadDeg: 0, widthFraction: 0.21 },
  { name: "ring", phalanges: [0.26, 0.18, 0.13], spreadDeg: 8, widthFraction: 0.20 },
  { name: "pinky", phalanges: [0.20, 0.14, 0.11], spreadDeg: 16, widthFraction: 0.17 },
]);

export const FACE_SPEC = Object.freeze({
  // Fractions of head height (top of cranium to chin).
  eyesAtFraction: 0.48,
  eyeSpacingFraction: 0.42,
  eyeSizeFraction: 0.13,
  noseLengthFraction: 0.22,
  mouthAtFraction: 0.76,
  mouthWidthFraction: 0.38,
  browAtFraction: 0.40,
  earHeightFraction: 0.30,
  jawTaperFraction: 0.72,
  craniumDepthFraction: 0.95,
});

// LOD triangle budgets (fraction of full-res) and switch distances in meters.
export const HUMAN_LOD_LEVELS = Object.freeze([
  { name: "high", detail: 1.0, distance: 0 },
  { name: "medium", detail: 0.45, distance: 12 },
  { name: "low", detail: 0.18, distance: 30 },
]);

export function buildBodySpec(height = 1.78) {
  if (!Number.isFinite(height) || height <= 0) {
    throw new TypeError("Standing height must be a positive number.");
  }
  const segments = BODY_SEGMENTS.map((segment) => ({
    ...segment,
    length: segment.lengthFraction * height,
    radius: segment.radiusFraction * height,
  }));
  const headHeight = height / HEAD_DIVISOR;
  return Object.freeze({ height, headHeight, segments: Object.freeze(segments) });
}

export function validateBodySpec(spec) {
  const issues = [];
  if (!spec || !Array.isArray(spec.segments) || spec.segments.length === 0) {
    return ["empty body spec"];
  }
  for (const segment of spec.segments) {
    if (!(segment.length > 0) || !(segment.radius > 0)) {
      issues.push(`non-positive dimensions for ${segment.name}`);
    }
    // Limbs must stay slender; torso/head may be wide.
    if (/arm|forearm|thigh|shin/i.test(segment.name) && segment.radius * 2 > segment.length * 0.6) {
      issues.push(`limb too thick for length: ${segment.name}`);
    }
  }
  const legLength = legLengthOf(spec);
  const torsoLength = torsoLengthOf(spec);
  // Legs (thigh+shin, no foot) are roughly half of standing height.
  if (Math.abs(legLength / spec.height - 0.49) > 0.06) issues.push("leg-to-height ratio outside 0.43-0.55");
  if (Math.abs(torsoLength / spec.height - 0.30) > 0.06) issues.push("torso-to-height ratio outside 0.24-0.36");
  return issues;
}

export function legLengthOf(spec) {
  return sumFractions(spec, ["thigh", "shin"]) * spec.height;
}

export function torsoLengthOf(spec) {
  return sumFractions(spec, ["torso"]) * spec.height;
}

function sumFractions(spec, names) {
  const wanted = new Set(names);
  return spec.segments.filter((s) => wanted.has(s.name)).reduce((acc, s) => acc + s.lengthFraction, 0);
}

export function buildHandSpec(side = "left", handLength = 0.192) {
  if (side !== "left" && side !== "right") throw new TypeError('side must be "left" or "right"');
  if (!Number.isFinite(handLength) || handLength <= 0) throw new TypeError("handLength must be positive.");
  const mirror = side === "left" ? -1 : 1;
  const digits = HAND_DIGITS.map((digit, index) => ({
    name: digit.name,
    spreadRad: (digit.spreadDeg * Math.PI) / 180,
    baseX: mirror * (index - 2) * handLength * 0.16,
    phalanges: digit.phalanges.filter((p) => p > 0).map((fraction, joint) => ({
      joint,
      length: fraction * handLength,
      radius: digit.widthFraction * handLength * 0.28,
    })),
  }));
  return Object.freeze({
    side,
    palmLength: handLength * 0.52,
    palmWidth: handLength * 0.46,
    digits: Object.freeze(digits),
  });
}

export function buildFaceSpec(headHeight = 0.237) {
  if (!Number.isFinite(headHeight) || headHeight <= 0) throw new TypeError("headHeight must be positive.");
  const at = (fraction) => fraction * headHeight;
  return Object.freeze({
    headHeight,
    eyeY: at(FACE_SPEC.eyesAtFraction),
    eyeSpacing: FACE_SPEC.eyeSpacingFraction * headHeight,
    eyeSize: FACE_SPEC.eyeSizeFraction * headHeight,
    noseLength: FACE_SPEC.noseLengthFraction * headHeight,
    mouthY: at(FACE_SPEC.mouthAtFraction),
    mouthWidth: FACE_SPEC.mouthWidthFraction * headHeight,
    browY: at(FACE_SPEC.browAtFraction),
    earHeight: FACE_SPEC.earHeightFraction * headHeight,
    jawWidth: FACE_SPEC.jawTaperFraction * headHeight,
    craniumDepth: FACE_SPEC.craniumDepthFraction * headHeight,
  });
}

/**
 * LOD switch helper: given camera distance, pick the level name.
 * Thresholds come from HUMAN_LOD_LEVELS so renderer and tests agree.
 */
export function selectLodLevel(distance) {
  const d = Number(distance);
  if (!Number.isFinite(d) || d < 0) throw new TypeError("distance must be a non-negative number.");
  let level = HUMAN_LOD_LEVELS[0].name;
  for (const entry of HUMAN_LOD_LEVELS) {
    if (d >= entry.distance) level = entry.name;
  }
  return level;
}

/**
 * Build a THREE.LOD holding high/medium/low human meshes.
 * `makeLevel(detail, levelName)` constructs each tier; the LOD object only
 * needs `addLevel(object, distance)`.
 */
export function createHumanLod(THREE, makeLevel) {
  if (!THREE || typeof THREE.LOD !== "function") throw new TypeError("THREE.LOD is required.");
  if (typeof makeLevel !== "function") throw new TypeError("makeLevel(detail, levelName) is required.");
  const lod = new THREE.LOD();
  for (const entry of HUMAN_LOD_LEVELS) {
    lod.addLevel(makeLevel(entry.detail, entry.name), entry.distance);
  }
  lod.userData.humanLodLevels = HUMAN_LOD_LEVELS.map((entry) => entry.name);
  return lod;
}

/** Triangle budget for a tier: full-res count scaled by the tier detail. */
export function lodTriangleBudget(fullTriangles, detail) {
  if (!Number.isFinite(fullTriangles) || fullTriangles <= 0) throw new TypeError("fullTriangles must be positive.");
  if (!Number.isFinite(detail) || detail <= 0 || detail > 1) throw new TypeError("detail must be in (0, 1].");
  return Math.max(1, Math.round(fullTriangles * detail));
}
