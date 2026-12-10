export function createAnimationCompletionTracker() {
  const finished = new Set();
  return {
    markFinished(state) { if (state) finished.add(state); },
    markStarted(state) { if (state) finished.delete(state); },
    isFinished(state) { return finished.has(state); },
    reset() { finished.clear(); }
  };
}
