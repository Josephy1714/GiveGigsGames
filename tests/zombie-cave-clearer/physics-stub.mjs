// Headless physics stand-in for the logic simulator (mirrors physics.js exports).
import { PhysicsAggregate, PhysicsShapeType, Vector3 } from "./babylon-stub.mjs";

export function disposeAggregate(agg) {
  if (!agg) return;
  const mesh = agg.transformNode;
  try { agg.dispose(); } catch { /* already released */ }
  if (mesh && mesh.isDisposed?.() !== true) {
    try { mesh.dispose(); } catch { /* already released */ }
  }
}

export async function enableHavok() {
  // The boot shell needs a backend object; the headless harness integrates it.
  return {
    plugin: { name: "havok-stub", setGravity() {}, executeStep() {} },
    gravity: new Vector3(0, -9.81, 0),
    PhysicsAggregate,
    PhysicsShapeType,
  };
}
