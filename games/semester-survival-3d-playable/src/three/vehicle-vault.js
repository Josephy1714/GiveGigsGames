const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const VEHICLE_VAULT = Object.freeze({
  durationSeconds: 0.82,
  takeoffFraction: 0.22,
  roofStepFraction: 0.18,
  roofClearance: 0.28,
  playerHalfWidth: 0.82,
  playerHalfDepth: 0.82,
  minimumTakeoffGap: 0.35,
  maximumTakeoffGap: 3.2
});

export function getVaultTakeoffGap({
  vehicleZ,
  vehicleHalfLength,
  approachSpeed,
  playerZ = 2,
  durationSeconds = VEHICLE_VAULT.durationSeconds
}) {
  const timeToRoof = durationSeconds * VEHICLE_VAULT.takeoffFraction;
  return playerZ - (
    Number(vehicleZ) +
    Math.max(0, Number(approachSpeed) || 0) * timeToRoof +
    Math.max(0, Number(vehicleHalfLength) || 0) +
    VEHICLE_VAULT.roofClearance
  );
}

export function canStartVehicleVault({
  active = false,
  kind,
  visible,
  smashed,
  laneAligned,
  takeoffGap
}) {
  return !active &&
    kind === "car" &&
    visible === true &&
    !smashed &&
    laneAligned === true &&
    Number.isFinite(takeoffGap) &&
    takeoffGap >= VEHICLE_VAULT.minimumTakeoffGap &&
    takeoffGap <= VEHICLE_VAULT.maximumTakeoffGap;
}

export function isVaultTarget(vehicle, vault) {
  return Boolean(
    vehicle &&
    vault?.targetVehicle === vehicle &&
    vault.targetGeneration === vehicle.userData?.generation
  );
}

export function ownsReservedVaultVehicle(vehicle, activeVault, bufferedInput) {
  return isVaultTarget(vehicle, activeVault) || isVaultTarget(vehicle, bufferedInput);
}

export function getVaultInputStatus({
  takeoffGap,
  approachSpeed,
  laneAligned = true,
  targetValid = true
}) {
  if (!targetValid) return "target-lost";
  if (!laneAligned) return "lane-changed";
  if (!Number.isFinite(takeoffGap) || !Number.isFinite(approachSpeed) || approachSpeed <= 0) {
    return "not-approaching";
  }
  if (takeoffGap < VEHICLE_VAULT.minimumTakeoffGap) return "late";
  if (takeoffGap <= VEHICLE_VAULT.maximumTakeoffGap) return "ready";
  return "buffered";
}

export function getVehicleVaultPose({
  vehicleZ,
  vehicleHalfLength,
  roofHeight,
  elapsed,
  durationSeconds = VEHICLE_VAULT.durationSeconds,
  landingZ = 2
}) {
  const duration = Math.max(0.001, Number(durationSeconds) || VEHICLE_VAULT.durationSeconds);
  const progress = clamp((Number(elapsed) || 0) / duration, 0, 1);
  const takeoffEnd = VEHICLE_VAULT.takeoffFraction;
  const stepEnd = takeoffEnd + VEHICLE_VAULT.roofStepFraction;
  const frontZ = Number(vehicleZ) + Math.max(0, Number(vehicleHalfLength) || 0);
  const rearZ = Number(vehicleZ) - Math.max(0, Number(vehicleHalfLength) || 0);
  const roof = Math.max(0, Number(roofHeight) || 0);
  let phase;
  let playerZ;
  let height;

  if (progress < takeoffEnd) {
    phase = "takeoff";
    const phaseProgress = progress / takeoffEnd;
    playerZ = landingZ + (frontZ + VEHICLE_VAULT.roofClearance - landingZ) * phaseProgress;
    height = Math.sin(phaseProgress * Math.PI / 2) * roof;
  } else if (progress < stepEnd) {
    phase = "single-roof-step";
    const phaseProgress = (progress - takeoffEnd) / VEHICLE_VAULT.roofStepFraction;
    playerZ = frontZ + VEHICLE_VAULT.roofClearance +
      (rearZ - VEHICLE_VAULT.roofClearance - frontZ - VEHICLE_VAULT.roofClearance) * phaseProgress;
    height = roof;
  } else {
    phase = "landing";
    const phaseProgress = (progress - stepEnd) / (1 - stepEnd);
    playerZ = rearZ - VEHICLE_VAULT.roofClearance +
      (landingZ - rearZ + VEHICLE_VAULT.roofClearance) * phaseProgress;
    height = Math.max(0, roof * (1 - phaseProgress));
  }

  return { phase, progress, playerZ, height };
}

export function isVehicleVaultClear({
  elapsed,
  durationSeconds = VEHICLE_VAULT.durationSeconds,
  pose,
  vehicleVisible,
  vehicleZ,
  vehicleHalfLength,
  vehicleX,
  vehicleHalfWidth,
  playerX,
  playerZ,
  playerHalfWidth = VEHICLE_VAULT.playerHalfWidth,
  playerHalfDepth = VEHICLE_VAULT.playerHalfDepth
}) {
  if (!vehicleVisible) return true;
  if ((Number(elapsed) || 0) < durationSeconds || !pose || pose.height > 0.001) return false;
  const overlapsLaterally = Math.abs(vehicleX - playerX) <= vehicleHalfWidth + playerHalfWidth;
  const overlapsLongitudinally = Math.abs(vehicleZ - playerZ) <= vehicleHalfLength + playerHalfDepth;
  return !overlapsLaterally || !overlapsLongitudinally;
}
