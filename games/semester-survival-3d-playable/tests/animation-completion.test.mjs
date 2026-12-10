import test from "node:test";
import assert from "node:assert/strict";
import { createAnimationCompletionTracker } from "../src/three/animation-completion.js";

test("one-shot animation completion is recorded from the mixer finished event", () => {
  const tracker = createAnimationCompletionTracker();
  assert.equal(tracker.isFinished("fall"), false);
  tracker.markFinished("fall");
  assert.equal(tracker.isFinished("fall"), true);
});

test("replaying an animation clears its previous completion state", () => {
  const tracker = createAnimationCompletionTracker();
  tracker.markFinished("fall");
  tracker.markStarted("fall");
  assert.equal(tracker.isFinished("fall"), false);
  tracker.markFinished("fall");
  assert.equal(tracker.isFinished("fall"), true);
});

test("a fresh run clears all completed animation states", () => {
  const tracker = createAnimationCompletionTracker();
  tracker.markFinished("fall");
  tracker.markFinished("jump");
  tracker.reset();
  assert.equal(tracker.isFinished("fall"), false);
  assert.equal(tracker.isFinished("jump"), false);
});
