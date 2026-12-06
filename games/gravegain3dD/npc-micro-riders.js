// GraveGain3dD: NPC microvehicle rider helpers (poses + mount/dismount glue).
// Characters own the civilian entity; vehicles.js owns the ride physics via
// vehicleMgr.spawnVehicle / AI road-graph pathing. Agent 3 may wire
// charMgr.bindVehicleManager(vehicleMgr) from main.js.

export const MICRO_NPC_TYPES = [
  'bike', 'ebike', 'escooter', 'scooter', 'esk8', 'eskate',
  'hoverboard', 'hoverbike', 'hover_surf'
];

/** Fraction of non-protester civilians that spawn already riding a micro. */
export const MICRO_CIVILIAN_FRACTION = 0.28;

/** Ambient AI micro share REQUEST for Agent 3 traffic pool (documentation only). */
export const MICRO_TRAFFIC_HINT = {
  pool: MICRO_NPC_TYPES.filter((id) => id !== 'hoverbike' && id !== 'hover_surf'),
  everyNth: 5,
  sidewalkOffsetNote: 'Prefer curb-side lane offset (~road halfW - 1.2) for isMicro AI'
};

export function pickMicroType(seed = Math.random()) {
  return MICRO_NPC_TYPES[Math.floor(seed * MICRO_NPC_TYPES.length) % MICRO_NPC_TYPES.length];
}

/**
 * Board-stance poses mirrored from main.js poseMicroRider (NPC-safe subset).
 * Does not touch player-only aim/fire/trick layers.
 */
export function poseNpcMicroRider(rig, specId, s, t) {
  if (!rig?.root || !rig.torso || !rig.armL || !rig.armR || !rig.legL || !rig.legR) return;
  const style = specId === 'bike' || specId === 'ebike' ? 'cycle'
    : specId === 'escooter' || specId === 'scooter' ? 'scoot'
    : specId === 'esk8' || specId === 'eskate' ? 'board'
    : specId === 'hoverbike' ? 'bike-tuck' : 'surf';
  const lean = s ? Math.min(1, s.spdN || 0) : 0;
  const steer = s ? (s.steer || 0) : 0;
  const mount = s ? (s.mountT ?? 1) : 1;
  const crouch = 1 - mount;
  const crashT = s ? (s.crashT || 0) : 0;
  if (crashT > 0) {
    const amp = Math.min(1, crashT * 1.4);
    rig.root.rotation.x = Math.sin(crashT * 9) * 0.45 * crashT;
    rig.root.rotation.z = Math.cos(crashT * 7.3) * 0.5 * crashT;
    rig.torso.rotation.set(Math.sin(crashT * 11) * 0.4 * amp, 0, Math.cos(crashT * 8.2) * 0.35 * amp);
    rig.armL.rotation.set(Math.sin(t * 28) * 1.1 * amp, 0, 1.0 * amp);
    rig.armR.rotation.set(Math.sin(t * 33 + 1.7) * 1.1 * amp, 0, -1.0 * amp);
    rig.legL.rotation.set(Math.sin(t * 37) * 0.9 * amp, 0, 0);
    rig.legR.rotation.set(Math.sin(t * 31 + 2) * 0.9 * amp, 0, 0);
    return;
  }
  rig.root.position.y -= crouch * 0.45;
  if (style === 'cycle') {
    rig.torso.rotation.set(0.18 + lean * 0.25 + crouch * 0.45, 0, 0);
    rig.armL.rotation.set(-0.9 - lean * 0.25, 0, 0.08);
    rig.armR.rotation.set(-0.9 - lean * 0.25, 0, -0.08);
    const ped = t * (4 + lean * 9);
    rig.legL.rotation.set(Math.sin(ped) * 0.8 - crouch * 0.8, 0, 0);
    rig.legR.rotation.set(-Math.sin(ped) * 0.8 - crouch * 0.8, 0, 0);
  } else if (style === 'scoot') {
    rig.torso.rotation.set(0.12 + lean * 0.18 + crouch * 0.5, 0, 0);
    rig.armL.rotation.set(-0.85, 0, 0.06);
    rig.armR.rotation.set(-0.85 - steer * 0.2, 0, -0.06);
    const kick = Math.sin(t * 6.5) > 0.55 ? 0.5 : 0.1;
    rig.legL.rotation.set(-0.08, 0, 0);
    rig.legR.rotation.set(kick - crouch * 0.65, 0, 0);
  } else if (style === 'board') {
    const push = Math.sin(t * 6.2) > 0.55 ? 0.85 : -0.3;
    rig.torso.rotation.set(0.28 + lean * 0.22 + crouch * 0.35, 0.5, -steer * 0.22);
    rig.armL.rotation.set(-0.28 - steer * 0.4, 0, 0.65);
    rig.armR.rotation.set(-0.28 + steer * 0.4, 0, -0.65);
    rig.legL.rotation.set(-0.48, 0, 0);
    rig.legR.rotation.set(push, 0, 0);
  } else if (style === 'bike-tuck') {
    rig.torso.rotation.set(0.58 + crouch * 0.28, 0, 0);
    rig.armL.rotation.set(-1.05, 0, 0.05);
    rig.armR.rotation.set(-1.05, 0, -0.05);
    const tb = -0.88 - lean * 0.2 - crouch * 0.35;
    rig.legL.rotation.set(tb, 0, 0);
    rig.legR.rotation.set(tb, 0, 0);
  } else {
    rig.torso.rotation.set(0.32 + lean * 0.18 + crouch * 0.4, 0.55, -steer * 0.25);
    rig.armL.rotation.set(-0.22, 0, 0.8);
    rig.armR.rotation.set(-0.22, 0, -0.8);
    rig.legL.rotation.set(-0.5 - lean * 0.15 - crouch * 0.4, 0, 0);
    rig.legR.rotation.set(-0.42 - lean * 0.15 - crouch * 0.4, 0, 0);
    rig.root.position.y += Math.sin(t * 3.2) * 0.025;
  }
}

/** Sync civilian root onto vehicle.micro.rider and apply stance. */
export function syncNpcToMicroMount(civ, vehicle, t) {
  if (!civ?.rig?.root || !vehicle?.micro?.rider || !vehicle.spec) return;
  const mount = vehicle.micro.rider;
  const wp = mount.getAbsolutePosition();
  civ.pos.copyFrom(wp);
  civ.rotY = vehicle.rotY + (
    vehicle.spec.microStyle === 'board' || String(vehicle.spec.id).indexOf('hover') === 0 ? 0.55 : 0
  );
  civ.rig.root.position.copyFrom(wp);
  civ.rig.root.rotation.y = civ.rotY;
  civ.rig.root.rotation.x = 0;
  civ.rig.root.rotation.z = 0;
  if (vehicle.micro.mountT == null) vehicle.micro.mountT = 1;
  else vehicle.micro.mountT = Math.min(1, vehicle.micro.mountT + 0.08);
  const maxSpd = Math.max(1, vehicle.spec.maxSpeed || 20);
  poseNpcMicroRider(civ.rig, vehicle.spec.id, {
    spdN: Math.min(1, Math.abs(vehicle.speed || 0) / maxSpd),
    steer: vehicle.steerVis || 0,
    mountT: vehicle.micro.mountT,
    crashT: vehicle.crashT || 0
  }, t);
}
