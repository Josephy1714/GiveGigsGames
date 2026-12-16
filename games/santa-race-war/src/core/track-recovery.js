export const WRONG_WAY_RECOVERY_SECONDS = 4;
export const OFF_TRACK_RECOVERY_SECONDS = 2.5;

// Called at a fixed interval with the nearest valid main/branch projection.
export function updateTrackRecovery(recovery, projection, position, forward, direction, dt, velocity = null) {
  if (!projection || !Number.isFinite(projection.distanceToCenterline)) return false;
  const offTrack = projection.distanceToCenterline > projection.halfWidth + 8 ||
    Math.abs(position.y - projection.pos.y) > 14;
  const tangent = projection.tangent;
  const alignment = forward && tangent
    ? (forward.x * tangent.x + forward.y * tangent.y + forward.z * tangent.z) * direction
    : 0;
  const travel = velocity && tangent
    ? (velocity.x * tangent.x + velocity.y * tangent.y + velocity.z * tangent.z) * direction
    : 0;
  const wrongWay = !offTrack && (alignment < -0.35 || travel < -2.5);
  recovery.offTrackTime = offTrack ? recovery.offTrackTime + dt : 0;
  recovery.wrongWayTime = wrongWay ? recovery.wrongWayTime + dt : 0;
  if (!offTrack && alignment >= 0 && travel >= -2.5 && projection.source === 'main' && Number.isFinite(projection.s)) {
    recovery.safeS = projection.s;
  }
  return recovery.offTrackTime >= OFF_TRACK_RECOVERY_SECONDS || recovery.wrongWayTime >= WRONG_WAY_RECOVERY_SECONDS;
}

export function createTrackRecovery() {
  return { offTrackTime: 0, wrongWayTime: 0, safeS: null, sampleTime: 0 };
}
