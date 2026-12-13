// Camera-relative culling helpers for GraveGain3dD.
// Pure math (no Babylon) so Node unit tests can exercise it.

/**
 * Horizontal facing of a target relative to a view forward on XZ.
 * Returns cos(theta): +1 dead ahead, 0 side-on, -1 behind.
 */
export function facingDot(viewX, viewZ, forwardX, forwardZ, targetX, targetZ) {
  const dx = targetX - viewX;
  const dz = targetZ - viewZ;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return 1;
  const inv = 1 / Math.sqrt(lenSq);
  return dx * inv * forwardX + dz * inv * forwardZ;
}

/**
 * Whether a target should stay rendered given distance + facing.
 * Close targets always keep (instant turn-around). Hysteresis widens
 * the keep cone / range while already visible to avoid pop flicker.
 */
export function shouldRenderInView({
  distSq,
  facing,
  range,
  visible = false,
  keepClose = 48,
  frontDot = -0.28,
  keepDot = -0.55,
  rangeHysteresis = 28,
} = {}) {
  const closeSq = keepClose * keepClose;
  if (distSq <= closeSq) return true;
  const maxRange = visible ? range + rangeHysteresis : range;
  if (distSq > maxRange * maxRange) return false;
  const minFacing = visible ? keepDot : frontDot;
  return facing >= minFacing;
}

/**
 * Sort key for streaming: prefer nearer + more forward targets.
 * Lower score = higher priority (generate / enable first).
 */
export function streamPriority(distSq, facing) {
  // Facing in [-1,1] → bias [0, 2]; behind adds cost, ahead reduces it.
  const facingBias = (1 - Math.max(-1, Math.min(1, facing))) * 0.55;
  return distSq * (0.55 + facingBias);
}

/**
 * Extract a normalized XZ forward from a Babylon-like camera / yaw.
 */
export function forwardFromYaw(yaw) {
  const s = Math.sin(yaw);
  const c = Math.cos(yaw);
  return { x: s, z: c };
}

export function forwardFromCamera(camera) {
  try {
    if (camera?.getForwardRay) {
      const dir = camera.getForwardRay(1)?.direction;
      if (dir) {
        const len = Math.hypot(dir.x, dir.z) || 1;
        return { x: dir.x / len, z: dir.z / len };
      }
    }
    if (camera?.rotation) {
      return forwardFromYaw(camera.rotation.y || 0);
    }
  } catch { /* fall through */ }
  return { x: 0, z: 1 };
}
