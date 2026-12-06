import test from "node:test";
import assert from "node:assert/strict";
import {
  BODY_SEGMENTS,
  HAND_DIGITS,
  HUMAN_LOD_LEVELS,
  buildBodySpec,
  buildFaceSpec,
  buildHandSpec,
  createHumanLod,
  lodTriangleBudget,
  selectLodLevel,
  validateBodySpec,
} from "../src/three/human-mesh.js";

test("body spec follows 7.5-heads proportions at 1.78m", () => {
  const spec = buildBodySpec(1.78);
  assert.equal(spec.headHeight, 1.78 / 7.5);
  assert.deepEqual(validateBodySpec(spec), []);
  const byName = new Map(spec.segments.map((s) => [s.name, s]));
  assert.ok(Math.abs(byName.get("thigh").length + byName.get("shin").length - 1.78 * 0.49) < 0.11);
});

test("body spec rejects non-positive heights and flags thick limbs", () => {
  assert.throws(() => buildBodySpec(0), TypeError);
  assert.deepEqual(validateBodySpec(null), ["empty body spec"]);
  const spec = buildBodySpec(1.78);
  const bad = {
    ...spec,
    segments: spec.segments.map((s) => (s.name === "forearm" ? { ...s, radius: s.length } : s)),
  };
  assert.ok(validateBodySpec(bad).some((issue) => /forearm/i.test(issue)));
});

test("hands have five articulated digits with positive phalanx lengths", () => {
  for (const side of ["left", "right"]) {
    const hand = buildHandSpec(side);
    assert.equal(hand.digits.length, 5);
    assert.deepEqual(hand.digits.map((d) => d.name), HAND_DIGITS.map((d) => d.name));
    for (const digit of hand.digits) {
      assert.ok(digit.phalanges.length >= 2, digit.name);
      for (const bone of digit.phalanges) assert.ok(bone.length > 0 && bone.radius > 0);
    }
    assert.ok(hand.palmLength > 0 && hand.palmWidth > 0);
  }
  assert.throws(() => buildHandSpec("middle"), TypeError);
});

test("face spec places eyes above nose above mouth with sane sizes", () => {
  const face = buildFaceSpec(0.24);
  assert.ok(face.eyeY < face.mouthY);
  assert.ok(face.browY < face.eyeY);
  assert.ok(face.eyeSize > 0 && face.mouthWidth > face.eyeSize);
  assert.ok(face.jawWidth < 0.24 && face.craniumDepth > 0);
  assert.throws(() => buildFaceSpec(-1), TypeError);
});

class FakeLOD {
  constructor() { this.levels = []; this.userData = {}; }
  addLevel(object, distance) { this.levels.push({ object, distance }); }
}

test("LOD setup exposes high/medium/low tiers at increasing distances", () => {
  assert.deepEqual(HUMAN_LOD_LEVELS.map((l) => l.name), ["high", "medium", "low"]);
  const lod = createHumanLod({ LOD: FakeLOD }, (detail, name) => ({ name, detail }));
  assert.deepEqual(lod.levels.map((l) => l.object.name), ["high", "medium", "low"]);
  assert.deepEqual(lod.levels.map((l) => l.distance), [0, 12, 30]);
  assert.equal(selectLodLevel(0), "high");
  assert.equal(selectLodLevel(11.9), "high");
  assert.equal(selectLodLevel(12), "medium");
  assert.equal(selectLodLevel(29.9), "medium");
  assert.equal(selectLodLevel(30), "low");
  assert.equal(selectLodLevel(120), "low");
  assert.throws(() => selectLodLevel(-1), TypeError);
  assert.throws(() => createHumanLod({}, () => ({})), TypeError);
});

test("triangle budgets shrink monotonically across tiers", () => {
  const full = 48000;
  const [high, medium, low] = HUMAN_LOD_LEVELS.map((l) => lodTriangleBudget(full, l.detail));
  assert.equal(high, full);
  assert.ok(medium < high && low < medium);
  assert.ok(low >= 1000);
});

test("segment catalogue covers torso, arms, legs, hands, feet and face inputs", () => {
  const names = BODY_SEGMENTS.map((s) => s.name);
  for (const needed of ["head", "torso", "upperArm", "forearm", "hand", "thigh", "shin", "foot"]) {
    assert.ok(names.includes(needed), needed);
  }
});
