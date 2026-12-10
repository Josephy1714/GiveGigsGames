import test from "node:test";
import assert from "node:assert/strict";
import {
  VEHICLE_VAULT,
  canStartVehicleVault,
  getVehicleVaultPose,
  getVaultInputStatus,
  getVaultTakeoffGap,
  isVehicleVaultClear,
  isVaultTarget,
  ownsReservedVaultVehicle
} from "../src/three/vehicle-vault.js";

test("vault timing predicts a moving compact car at roof contact, not at keypress", () => {
  const approachSpeed = 50.6;
  const vehicleHalfLength = 1.957;
  const timeToRoof = VEHICLE_VAULT.durationSeconds * VEHICLE_VAULT.takeoffFraction;
  const vehicleZ = 2 - approachSpeed * timeToRoof - vehicleHalfLength -
    VEHICLE_VAULT.roofClearance - 1.5;
  const takeoffGap = getVaultTakeoffGap({ vehicleZ, vehicleHalfLength, approachSpeed });

  assert.ok(Math.abs(takeoffGap - 1.5) < 1e-9);
  assert.equal(canStartVehicleVault({
    kind: "car",
    visible: true,
    smashed: false,
    laneAligned: true,
    takeoffGap
  }), true);
  assert.equal(canStartVehicleVault({
    kind: "car",
    visible: true,
    smashed: false,
    laneAligned: true,
    takeoffGap: getVaultTakeoffGap({ vehicleZ: -2, vehicleHalfLength, approachSpeed })
  }), false, "A car already at Jay cannot be intercepted at the roof phase.");
});

test("large or unrelated vehicles are never eligible for a roof vault", () => {
  const valid = { visible: true, smashed: false, laneAligned: true, takeoffGap: 1.5 };
  assert.equal(canStartVehicleVault({ ...valid, kind: "matatu" }), false);
  assert.equal(canStartVehicleVault({ ...valid, kind: "shuttle" }), false);
  assert.equal(canStartVehicleVault({ ...valid, kind: "car", laneAligned: false }), false);
  assert.equal(canStartVehicleVault({ ...valid, kind: "car", smashed: true }), false);
  assert.equal(canStartVehicleVault({ ...valid, kind: "car", active: true }), false);
});

test("early jump input stays buffered until the geometry-based interception window", () => {
  const playerZ = 2;
  const vehicleHalfLength = 1.957;
  const initialGap = 12;

  for (const approachSpeed of [25.3, 50.6, 101.2]) {
    const timeToRoof = VEHICLE_VAULT.durationSeconds * VEHICLE_VAULT.takeoffFraction;
    let vehicleZ = playerZ - initialGap - vehicleHalfLength -
      VEHICLE_VAULT.roofClearance - approachSpeed * timeToRoof;
    const gapAtInput = getVaultTakeoffGap({
      vehicleZ,
      vehicleHalfLength,
      approachSpeed,
      playerZ
    });
    assert.equal(getVaultInputStatus({ takeoffGap: gapAtInput, approachSpeed }), "buffered");

    vehicleZ += approachSpeed * ((initialGap - 2) / approachSpeed);
    const gapAtInterception = getVaultTakeoffGap({
      vehicleZ,
      vehicleHalfLength,
      approachSpeed,
      playerZ
    });
    assert.ok(Math.abs(gapAtInterception - 2) < 1e-9);
    assert.equal(getVaultInputStatus({
      takeoffGap: gapAtInterception,
      approachSpeed
    }), "ready");
  }
});

test("late presses and presses without approaching traffic do not arm a vault", () => {
  assert.equal(getVaultInputStatus({
    takeoffGap: VEHICLE_VAULT.minimumTakeoffGap - 0.01,
    approachSpeed: 50.6
  }), "late");
  assert.equal(getVaultInputStatus({
    takeoffGap: 1.5,
    approachSpeed: 0
  }), "not-approaching");
  assert.equal(getVaultInputStatus({
    takeoffGap: 1.5,
    approachSpeed: 50.6,
    laneAligned: false
  }), "lane-changed");
});

test("the moving roof trajectory has one roof-step phase and lands beyond the vehicle", () => {
  const vehicleHalfLength = 1.957;
  const roofHeight = 1.58;
  const speed = 50.6;
  const poseAt = elapsed => {
    const vehicleZ = -10.8 + speed * elapsed;
    return {
      vehicleZ,
      ...getVehicleVaultPose({
        vehicleZ,
        vehicleHalfLength,
        roofHeight,
        elapsed
      })
    };
  };
  const stepStart = poseAt(VEHICLE_VAULT.durationSeconds * (VEHICLE_VAULT.takeoffFraction + 0.001));
  const stepMiddle = poseAt(VEHICLE_VAULT.durationSeconds * (VEHICLE_VAULT.takeoffFraction + VEHICLE_VAULT.roofStepFraction / 2));
  const stepEnd = poseAt(VEHICLE_VAULT.durationSeconds * (VEHICLE_VAULT.takeoffFraction + VEHICLE_VAULT.roofStepFraction));
  const landing = poseAt(VEHICLE_VAULT.durationSeconds);
  assert.equal(stepStart.phase, "single-roof-step");
  assert.equal(stepMiddle.phase, "single-roof-step");
  assert.equal(stepEnd.phase, "landing");
  assert.equal(stepMiddle.height, roofHeight);
  assert.ok(stepMiddle.playerZ - stepMiddle.vehicleZ < stepStart.playerZ - stepStart.vehicleZ);
  assert.ok(stepMiddle.playerZ - stepMiddle.vehicleZ > stepEnd.playerZ - stepEnd.vehicleZ);
  assert.equal(landing.phase, "landing");
  assert.equal(landing.playerZ, 2);
  assert.equal(landing.height, 0);
  assert.equal(isVehicleVaultClear({
    elapsed: VEHICLE_VAULT.durationSeconds,
    pose: landing,
    vehicleVisible: true,
    vehicleZ: landing.vehicleZ,
    vehicleHalfLength,
    vehicleX: 0,
    vehicleHalfWidth: 1.15,
    playerX: 0,
    playerZ: landing.playerZ
  }), true);
});

test("collision protection persists until the grounded player and target no longer intersect", () => {
  const pose = { playerZ: 2, height: 0 };
  const common = {
    elapsed: VEHICLE_VAULT.durationSeconds,
    pose,
    vehicleVisible: true,
    vehicleZ: 0,
    vehicleHalfLength: 1.957,
    vehicleX: 0,
    vehicleHalfWidth: 1.15,
    playerX: 0,
    playerZ: pose.playerZ
  };
  assert.equal(isVehicleVaultClear(common), false);
  assert.equal(isVehicleVaultClear({ ...common, elapsed: VEHICLE_VAULT.durationSeconds - 0.01 }), false);
  assert.equal(isVehicleVaultClear({ ...common, vehicleZ: 5 }), true);
  assert.equal(isVehicleVaultClear({ ...common, vehicleX: 3 }), true);
  assert.equal(isVehicleVaultClear({ ...common, vehicleVisible: false }), true);
});

test("a buffered input reserves its exact pooled vehicle generation until interception", () => {
  const vehicle = { userData: { generation: 7 } };
  const reservation = { targetVehicle: vehicle, targetGeneration: 7 };

  assert.equal(ownsReservedVaultVehicle(vehicle, null, reservation), true);
  assert.equal(ownsReservedVaultVehicle({ userData: { generation: 7 } }, null, reservation), false);
  vehicle.userData.generation += 1;
  assert.equal(ownsReservedVaultVehicle(vehicle, null, reservation), false);
});

test("vault protection follows one traffic generation and never shields its recycled replacement", () => {
  const vehicle = { userData: { generation: 4 } };
  const vault = { targetVehicle: vehicle, targetGeneration: 4 };
  assert.equal(isVaultTarget(vehicle, vault), true);
  assert.equal(isVaultTarget({ userData: { generation: 4 } }, vault), false);
  vehicle.userData.generation += 1;
  assert.equal(isVaultTarget(vehicle, vault), false);
  assert.equal(getVaultInputStatus({
    takeoffGap: 1.5,
    approachSpeed: 50.6,
    targetValid: isVaultTarget(vehicle, vault)
  }), "target-lost");
});
