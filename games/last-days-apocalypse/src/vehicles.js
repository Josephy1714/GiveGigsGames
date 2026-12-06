/**
 * Modular vehicles — 9 parts (GDD §8.3)
 * Engine Block, Battery, Alternator, Fuel Tank, Radiator, Brakes, 4 Tires (as one wear pool + count),
 * Windshield/Doors, Trunk.
 */

import { Color3, MeshBuilder, StandardMaterial, Vector3, TransformNode } from '../vendor/babylon-lda.js';
import { groundMeshY } from './env-terrain.js';

export const VEHICLE_PARTS = [
  'engine', 'battery', 'alternator', 'fuelTank', 'radiator',
  'brakes', 'tires', 'body', 'trunk',
];

export function createPartState(condition = 70) {
  const parts = {};
  for (const id of VEHICLE_PARTS) {
    parts[id] = {
      id,
      conditionPct: condition + Math.floor(Math.random() * 25),
      present: true,
    };
  }
  return parts;
}

export function createVehicle(scene, {
  id = 'sedan1',
  x = 6,
  z = 10,
  yaw = 0,
  label = 'Abandoned Sedan',
} = {}) {
  const root = new TransformNode(`veh_${id}`, scene);
  root.position = new Vector3(x, groundMeshY(x, z), z);
  root.rotation.y = yaw;

  const bodyMat = new StandardMaterial(`vehBody_${id}`, scene);
  bodyMat.diffuseColor = new Color3(0.25, 0.28, 0.45);
  bodyMat.specularColor = new Color3(0.15, 0.15, 0.15);
  const glassMat = new StandardMaterial(`vehGlass_${id}`, scene);
  glassMat.diffuseColor = new Color3(0.4, 0.5, 0.55);
  glassMat.alpha = 0.5;
  const wheelMat = new StandardMaterial(`vehWheel_${id}`, scene);
  wheelMat.diffuseColor = new Color3(0.1, 0.1, 0.1);

  const body = MeshBuilder.CreateBox(`vehBodyMesh_${id}`, { width: 2.0, height: 0.7, depth: 4.4 }, scene);
  body.parent = root;
  body.position.y = 0.55;
  body.material = bodyMat;

  const cabin = MeshBuilder.CreateBox(`vehCabin_${id}`, { width: 1.8, height: 0.7, depth: 2.0 }, scene);
  cabin.parent = root;
  cabin.position.set(0, 1.15, -0.2);
  cabin.material = glassMat;

  const hood = MeshBuilder.CreateBox(`vehHood_${id}`, { width: 1.85, height: 0.18, depth: 1.3 }, scene);
  hood.parent = root;
  hood.position.set(0, 0.95, 1.35);
  hood.material = bodyMat;

  const bumper = MeshBuilder.CreateBox(`vehBump_${id}`, { width: 2.05, height: 0.22, depth: 0.25 }, scene);
  bumper.parent = root;
  bumper.position.set(0, 0.4, 2.25);
  bumper.material = wheelMat;

  const lightMat = new StandardMaterial(`vehLight_${id}`, scene);
  lightMat.diffuseColor = new Color3(0.95, 0.9, 0.7);
  lightMat.emissiveColor = new Color3(0.35, 0.32, 0.15);
  for (const lx of [-0.65, 0.65]) {
    const lamp = MeshBuilder.CreateBox(`vehLamp_${id}_${lx}`, { width: 0.28, height: 0.16, depth: 0.12 }, scene);
    lamp.parent = root;
    lamp.position.set(lx, 0.55, 2.15);
    lamp.material = lightMat;
  }

  const wheels = [];
  for (const [wx, wz] of [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]]) {
    const w = MeshBuilder.CreateCylinder(`wheel_${id}_${wheels.length}`, {
      height: 0.28,
      diameter: 0.65,
      tessellation: 10,
    }, scene);
    w.parent = root;
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.32, wz);
    w.material = wheelMat;
    wheels.push(w);
  }

  const trunk = MeshBuilder.CreateBox(`trunk_${id}`, { width: 1.8, height: 0.5, depth: 0.9 }, scene);
  trunk.parent = root;
  trunk.position.set(0, 0.7, -2.0);
  trunk.material = bodyMat;

  return {
    id,
    label,
    root,
    body,
    wheels,
    x,
    z,
    yaw,
    speed: 0,
    fuelL: 18 + Math.random() * 20,
    fuelCapL: 50,
    parts: createPartState(55),
    occupied: false,
    locked: false,
    trunkIntact: true,
    hornCd: 0,
  };
}

export function vehicleDrivable(vehicle) {
  const p = vehicle.parts;
  if (!p.engine.present || p.engine.conditionPct < 15) return { ok: false, reason: 'Engine dead.' };
  if (!p.battery.present || p.battery.conditionPct < 10) return { ok: false, reason: 'Battery dead.' };
  if (vehicle.fuelL <= 0 || !p.fuelTank.present) return { ok: false, reason: 'No fuel.' };
  if (p.tires.conditionPct < 10) return { ok: false, reason: 'Tires shredded.' };
  return { ok: true };
}

export function maxVehicleSpeed(vehicle) {
  const engine = vehicle.parts.engine.conditionPct / 100;
  const tires = vehicle.parts.tires.conditionPct / 100;
  return 18 * engine * (0.5 + 0.5 * tires);
}

/**
 * Drive step. keys: forward, back, left, right
 * Returns noise dB if moving.
 */
export function updateVehicle(vehicle, dt, input, { offRoad = false } = {}) {
  vehicle.root.position.y = groundMeshY(vehicle.x, vehicle.z);
  if (!vehicle.occupied) {
    vehicle.speed *= 0.9;
    return { noiseDb: 0 };
  }
  const check = vehicleDrivable(vehicle);
  if (!check.ok) {
    vehicle.speed *= 0.85;
    return { noiseDb: 0, stall: check.reason };
  }

  const maxSp = maxVehicleSpeed(vehicle);
  if (input.forward) vehicle.speed = Math.min(maxSp, vehicle.speed + 8 * dt);
  else if (input.back) vehicle.speed = Math.max(-maxSp * 0.4, vehicle.speed - 6 * dt);
  else vehicle.speed *= 1 - 1.8 * dt;

  const turn = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  if (Math.abs(vehicle.speed) > 0.4) {
    vehicle.yaw += turn * 1.4 * dt * Math.sign(vehicle.speed);
  }

  const brakeFactor = vehicle.parts.brakes.conditionPct / 100;
  if (input.brake) vehicle.speed *= 1 - (2.5 * brakeFactor) * dt;

  vehicle.x += Math.sin(vehicle.yaw) * vehicle.speed * dt;
  vehicle.z += Math.cos(vehicle.yaw) * vehicle.speed * dt;
  vehicle.root.position.x = vehicle.x;
  vehicle.root.position.z = vehicle.z;
  vehicle.root.position.y = groundMeshY(vehicle.x, vehicle.z);
  vehicle.root.rotation.y = vehicle.yaw;

  // Fuel burn & wear
  const burn = (Math.abs(vehicle.speed) / 18) * 0.35 * dt; // L/sec-ish scaled
  vehicle.fuelL = Math.max(0, vehicle.fuelL - burn);
  if (offRoad && Math.abs(vehicle.speed) > 2) {
    vehicle.parts.tires.conditionPct = Math.max(0, vehicle.parts.tires.conditionPct - 2 * dt);
    vehicle.parts.suspensionWear = (vehicle.parts.suspensionWear || 0) + dt;
  }
  if (Math.abs(vehicle.speed) > 1) {
    vehicle.parts.engine.conditionPct = Math.max(0, vehicle.parts.engine.conditionPct - 0.02 * dt);
    vehicle.parts.radiator.conditionPct = Math.max(0, vehicle.parts.radiator.conditionPct - 0.01 * dt);
  }

  for (const w of vehicle.wheels) {
    w.rotation.x += vehicle.speed * dt * 2;
  }

  const noiseDb = 55 + Math.min(40, Math.abs(vehicle.speed) * 2.2);
  return { noiseDb, stall: null };
}

export function damageVehicleFromImpact(vehicle, amount = 10) {
  vehicle.parts.body.conditionPct = Math.max(0, vehicle.parts.body.conditionPct - amount);
  vehicle.parts.radiator.conditionPct = Math.max(0, vehicle.parts.radiator.conditionPct - amount * 0.5);
  if (Math.random() < 0.3) {
    vehicle.parts.tires.conditionPct = Math.max(0, vehicle.parts.tires.conditionPct - amount);
  }
}

export function serializeVehicle(v) {
  return {
    id: v.id,
    label: v.label,
    x: v.x,
    z: v.z,
    yaw: v.yaw,
    fuelL: v.fuelL,
    fuelCapL: v.fuelCapL,
    parts: v.parts,
    locked: v.locked,
    trunkIntact: v.trunkIntact,
  };
}

export function applyVehicleSave(vehicle, data) {
  if (!data) return;
  vehicle.x = data.x;
  vehicle.z = data.z;
  vehicle.yaw = data.yaw;
  vehicle.fuelL = data.fuelL;
  vehicle.parts = data.parts || vehicle.parts;
  vehicle.locked = data.locked;
  vehicle.trunkIntact = data.trunkIntact;
  vehicle.root.position.x = vehicle.x;
  vehicle.root.position.z = vehicle.z;
  vehicle.root.position.y = groundMeshY(vehicle.x, vehicle.z);
  vehicle.root.rotation.y = vehicle.yaw;
}
