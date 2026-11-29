// GraveGain3dD: Futuristic DC Vehicles, Arcade GTA Driving Physics & AI Traffic
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { buildRoadGraph, WORLD_BOUNDS, getTrafficSignalPhase } from './city-data.js';

export const MIN_BOOST_HULL = 0.18;

export const VEHICLE_TYPES = [
  // Regular Ground Cars
  { id: 'coupe', name: 'Potomac GT-99', maxSpeed: 54, accel: 34, turn: 2.35, hp: 120, w: 2.3, h: 1.15, l: 4.9, color: [0.10, 0.72, 0.96], glow: [0.06, 0.55, 0.9], hotwireTime: 0.6, alarmChance: 0.05 },
  { id: 'sedan', name: 'Capitol Mag-Sedan', maxSpeed: 42, accel: 26, turn: 2.15, hp: 140, w: 2.25, h: 1.3, l: 4.8, color: [0.82, 0.85, 0.90], glow: [0.15, 0.75, 1.0], hotwireTime: 1.2, alarmChance: 0.10 },
  { id: 'taxi', name: 'DC Cyber-Cab', maxSpeed: 44, accel: 28, turn: 2.3, hp: 140, w: 2.25, h: 1.35, l: 4.7, color: [0.98, 0.76, 0.12], glow: [1.0, 0.82, 0.2], isTaxi: true, taxiMeter: true, hotwireTime: 1.2, alarmChance: 0.10 },
  { id: 'suv', name: 'K-Street Exec SUV', maxSpeed: 39, accel: 24, turn: 1.9, hp: 200, w: 2.55, h: 1.65, l: 5.3, color: [0.14, 0.16, 0.21], glow: [0.7, 0.35, 1.0], hotwireTime: 1.2, alarmChance: 0.08 },
  { id: 'sports', name: 'Valkyrie Vector X', maxSpeed: 62, accel: 40, turn: 2.55, hp: 110, w: 2.35, h: 1.05, l: 5.0, color: [0.96, 0.22, 0.36], glow: [1.0, 0.28, 0.48], hotwireTime: 1.8, alarmChance: 0.25 },
  { id: 'police', name: 'Metro-Sec Interceptor', maxSpeed: 56, accel: 36, turn: 2.4, hp: 185, w: 2.35, h: 1.32, l: 5.0, color: [0.09, 0.12, 0.18], glow: [0.15, 0.65, 1.0], isPolice: true, hotwireTime: 1.8, alarmChance: 0 },
  { id: 'van', name: 'Exodus Cargo Hauler', maxSpeed: 34, accel: 20, turn: 1.75, hp: 240, w: 2.6, h: 2.15, l: 5.8, color: [0.22, 0.48, 0.38], glow: [0.2, 0.95, 0.55], hotwireTime: 0.6, alarmChance: 0.05 },
  { id: 'pickup', name: 'Anacostia Hauler 6x6', maxSpeed: 42, accel: 26, turn: 2.15, hp: 140, w: 2.45, h: 1.45, l: 5.2, color: [0.42, 0.32, 0.14], glow: [1.0, 0.62, 0.15], hotwireTime: 0.6, alarmChance: 0.05 },
  { id: 'muscle', name: 'Benning Road Bruiser', maxSpeed: 42, accel: 26, turn: 2.15, hp: 140, w: 2.4, h: 1.2, l: 5.0, color: [0.45, 0.08, 0.28], glow: [1.0, 0.25, 0.65], hotwireTime: 1.2, alarmChance: 0.15 },
  // Flying Hover-Cars (VTOL Spinners)
  { id: 'sky_coupe', name: 'Aero-Potomac Spinner', maxSpeed: 64, accel: 38, turn: 2.45, hp: 135, w: 2.45, h: 1.15, l: 5.1, color: [0.08, 0.78, 0.98], glow: [0.14, 0.96, 1.0], canFly: true, cruiseY: 22, hotwireTime: 0.6, alarmChance: 0.05 },
  { id: 'sky_taxi', name: 'Sky-Cab 2847', maxSpeed: 54, accel: 32, turn: 2.35, hp: 145, w: 2.4, h: 1.32, l: 4.9, color: [0.98, 0.78, 0.14], glow: [1.0, 0.88, 0.25], isTaxi: true, taxiMeter: true, canFly: true, cruiseY: 28, hotwireTime: 1.2, alarmChance: 0.10 },
  { id: 'sky_sports', name: 'Valkyrie Aero-X', maxSpeed: 74, accel: 44, turn: 2.65, hp: 120, w: 2.5, h: 1.05, l: 5.3, color: [0.94, 0.18, 0.56], glow: [1.0, 0.32, 0.80], canFly: true, cruiseY: 34, hotwireTime: 1.8, alarmChance: 0.25 },
  { id: 'sky_police', name: 'Metro-Sec Sky-Cruiser', maxSpeed: 66, accel: 40, turn: 2.5, hp: 195, w: 2.45, h: 1.3, l: 5.1, color: [0.10, 0.14, 0.22], glow: [0.18, 0.72, 1.0], isPolice: true, canFly: true, cruiseY: 26, hotwireTime: 1.8, alarmChance: 0 }
];

const TRAFFIC_LANE_OFFSET = 2.15;
// Slice 2 traffic tuning (additive constants).
const STOP_LINE_QUEUE_GAP = 3.2;
const HONK_INTERVAL = 4.0;
const OVERTAKE_LEADER_SPEED = 4.0;
const OVERTAKE_WAIT_TIME = 5.0;
const OVERTAKE_DURATION = 2.5;
const PANIC_RADIUS = 12.0;
const PANIC_DURATION = 6.0;

function getTrafficLane(from, to) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const length = Math.hypot(dx, dz) || 1;
  const forwardX = dx / length;
  const forwardZ = dz / length;
  return {
    forwardX,
    forwardZ,
    offsetX: forwardZ * TRAFFIC_LANE_OFFSET,
    offsetZ: -forwardX * TRAFFIC_LANE_OFFSET
  };
}

function getSignalSpeedLimit(vehicle, lane, node, time) {
  const phase = getTrafficSignalPhase(time, Math.abs(lane.forwardX) > Math.abs(lane.forwardZ));
  if (phase === 'green') return Infinity;
  const ahead = (node.x - vehicle.pos.x) * lane.forwardX + (node.z - vehicle.pos.z) * lane.forwardZ;
  const stopDistance = 8.4 + vehicle.spec.l * 0.5;
  if (ahead < stopDistance - 0.75) return Infinity;
  if (phase === 'amber' && vehicle.speed > 4 && ahead - stopDistance < vehicle.speed * 0.65) return Infinity;
  return Math.max(0, (ahead - stopDistance) * 1.6);
}

const _contactAxes = [
  { x: 0, z: 0 },
  { x: 0, z: 0 },
  { x: 0, z: 0 },
  { x: 0, z: 0 }
];
const _contactResult = { x: 0, z: 0, overlap: 0 };

function getVehicleContact(a, b, aForward, bForward) {
  if (a.pos.y >= b.pos.y + b.spec.h + 0.3 || b.pos.y >= a.pos.y + a.spec.h + 0.3) return null;
  const dx = b.pos.x - a.pos.x;
  const dz = b.pos.z - a.pos.z;
  const aRadius = Math.hypot(a.spec.l, a.spec.w) * 0.5;
  const bRadius = Math.hypot(b.spec.l, b.spec.w) * 0.5;
  if (dx * dx + dz * dz >= (aRadius + bRadius) ** 2) return null;

  _contactAxes[0].x = aForward.x;  _contactAxes[0].z = aForward.z;
  _contactAxes[1].x = aForward.z;  _contactAxes[1].z = -aForward.x;
  _contactAxes[2].x = bForward.x;  _contactAxes[2].z = bForward.z;
  _contactAxes[3].x = bForward.z;  _contactAxes[3].z = -bForward.x;

  let bestOverlap = Infinity;
  let bestX = 0;
  let bestZ = 0;
  for (let i = 0; i < 4; i++) {
    const axis = _contactAxes[i];
    const center = dx * axis.x + dz * axis.z;
    const aHalf = (a.spec.l * Math.abs(axis.x * aForward.x + axis.z * aForward.z)
      + a.spec.w * Math.abs(axis.x * aForward.z - axis.z * aForward.x)) * 0.5;
    const bHalf = (b.spec.l * Math.abs(axis.x * bForward.x + axis.z * bForward.z)
      + b.spec.w * Math.abs(axis.x * bForward.z - axis.z * bForward.x)) * 0.5;
    const overlap = aHalf + bHalf - Math.abs(center);
    if (overlap <= 0) return null;
    if (overlap < bestOverlap) {
      const sign = center < 0 ? -1 : 1;
      bestOverlap = overlap;
      bestX = axis.x * sign;
      bestZ = axis.z * sign;
    }
  }
  _contactResult.x = bestX;
  _contactResult.z = bestZ;
  _contactResult.overlap = bestOverlap;
  return _contactResult;
}

export function createVehicleManager(scene, city) {
  const nodes = buildRoadGraph();
  const vehicles = [];

  const mkMat = (name, diff, emis = [0, 0, 0]) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = new BABYLON.Color3(...diff);
    m.emissiveColor = new BABYLON.Color3(...emis);
    m.specularColor = new BABYLON.Color3(0.45, 0.5, 0.55);
    return m;
  };

  const glassMat = mkMat('veh-glass', [0.05, 0.12, 0.20], [0.04, 0.18, 0.30]);
  const wheelMat = mkMat('veh-wheel', [0.07, 0.08, 0.10], [0.02, 0.02, 0.03]);
  const headMat = mkMat('veh-head', [1, 0.98, 0.85], [0.95, 0.95, 0.8]);
  const tailMat = mkMat('veh-tail', [0.75, 0.10, 0.08], [0.65, 0.08, 0.06]);
  const brakeMat = mkMat('veh-brake', [1.0, 0.18, 0.12], [1.65, 0.20, 0.12]);
  const sirenRed = mkMat('veh-sred', [1, 0.1, 0.1], [1, 0.15, 0.1]);
  const sirenBlue = mkMat('veh-sblu', [0.1, 0.45, 1], [0.15, 0.55, 1]);
  const taxiSignMat = mkMat('veh-taxi', [1, 0.85, 0.15], [1, 0.78, 0.1]);

  const headGlowMat = mkMat('veh-headglow', [0.92, 0.97, 1.0], [0.85, 0.94, 1.0]);
  headGlowMat.alpha = 0.22;
  headGlowMat.backFaceCulling = false;

  const boostCyanMat = mkMat('veh-boost-cyan', [0.12, 0.95, 1.0], [0.18, 1.0, 1.0]);
  boostCyanMat.alpha = 0.86;
  boostCyanMat.backFaceCulling = false;

  const boostPinkMat = mkMat('veh-boost-pink', [1.0, 0.22, 0.74], [1.0, 0.26, 0.82]);
  boostPinkMat.alpha = 0.92;
  boostPinkMat.backFaceCulling = false;

  const damageMat = mkMat('veh-dmg-glow', [0.85, 0.26, 0.04], [0.92, 0.28, 0.04]);
  damageMat.alpha = 0.72;
  damageMat.backFaceCulling = false;

  function buildVehicleMesh(spec, paintColor) {
    const root = new BABYLON.TransformNode('veh-' + spec.id, scene);
    const bodyMat = mkMat('vbody-' + Math.random().toString(36).slice(2, 7), paintColor || spec.color, [0.04, 0.05, 0.07]);
    const trimMat = mkMat('vtrim-' + Math.random().toString(36).slice(2, 7), spec.glow, spec.glow);
    trimMat.alpha = 0.86;
    trimMat.backFaceCulling = false;

    const part = (mesh, m, x, y, z) => {
      mesh.parent = root;
      mesh.material = m;
      mesh.position.set(x, y, z);
      mesh.isPickable = false;
      return mesh;
    };

    // Lower sleek chassis
    part(BABYLON.MeshBuilder.CreateBox('chassis', { width: spec.w, height: spec.h * 0.52, depth: spec.l }, scene), bodyMat, 0, spec.h * 0.42, 0);
    // Upper cabin
    const cabLen = spec.id === 'van' ? spec.l * 0.82 : spec.l * 0.52;
    const cabZ = spec.id === 'van' ? -0.15 : -0.22;
    part(BABYLON.MeshBuilder.CreateBox('cabin', { width: spec.w * 0.84, height: spec.h * 0.46, depth: cabLen }, scene), glassMat, 0, spec.h * 0.86, cabZ);
    // Roof cap
    part(BABYLON.MeshBuilder.CreateBox('roof', { width: spec.w * 0.8, height: 0.12, depth: cabLen * 0.85 }, scene), bodyMat, 0, spec.h * 1.12, cabZ);
    // Neon underglow / side trim strip
    part(BABYLON.MeshBuilder.CreateBox('trim', { width: spec.w + 0.08, height: 0.12, depth: spec.l * 0.92 }, scene), trimMat, 0, 0.32, 0);

    // Headlights, Taillights, Headlight Ground Glow Strips & Boost Thruster Flames
    const tailLights = [];
    const boostFlames = [];
    const hoverPods = [];
    const wheels = [];
    let wheelSrc = null;
    for (const sx of [-1, 1]) {
      part(BABYLON.MeshBuilder.CreateBox('hl', { width: 0.48, height: 0.18, depth: 0.1 }, scene), headMat, sx * (spec.w * 0.34), spec.h * 0.46, spec.l * 0.505);
      // Ground headlight glow strip projecting in front of regular ground vehicles
      if (!spec.canFly) {
        part(BABYLON.MeshBuilder.CreateBox('hlg', { width: 0.82, height: 0.02, depth: 3.3 }, scene), headGlowMat, sx * (spec.w * 0.33), 0.05, spec.l * 0.5 + 1.75);
      }
      const tl = part(BABYLON.MeshBuilder.CreateBox('tl', { width: 0.52, height: 0.18, depth: 0.1 }, scene), tailMat, sx * (spec.w * 0.34), spec.h * 0.48, -spec.l * 0.505);
      tailLights.push(tl);

      // Dual cyan/pink turbo boost thruster flame cones at rear
      const flame = part(
        BABYLON.MeshBuilder.CreateCylinder('bfl', { diameterTop: 0, diameterBottom: spec.canFly ? 0.42 : 0.34, height: spec.canFly ? 1.55 : 1.25, tessellation: 8 }, scene),
        boostCyanMat,
        sx * (spec.w * 0.23),
        spec.h * 0.34,
        -spec.l * 0.5 - (spec.canFly ? 0.78 : 0.62)
      );
      flame.rotation.x = -Math.PI / 2;
      const core = BABYLON.MeshBuilder.CreateCylinder('bfc', { diameterTop: 0, diameterBottom: 0.19, height: 0.85, tessellation: 8 }, scene);
      core.parent = flame;
      core.material = boostPinkMat;
      core.position.set(0, -0.14, 0);
      core.isPickable = false;
      flame.isVisible = false;
      core.isVisible = false;
      boostFlames.push({ outer: flame, core });

      if (spec.canFly) {
        // Swept aero-winglets, glowing leading-edge trim & rear stabilizer fins
        const wing = part(
          BABYLON.MeshBuilder.CreateBox('wing', { width: 1.05, height: 0.12, depth: spec.l * 0.48 }, scene),
          bodyMat,
          sx * (spec.w * 0.5 + 0.42),
          spec.h * 0.36,
          -spec.l * 0.06
        );
        wing.rotation.y = sx * -0.22;
        const wingTrim = part(
          BABYLON.MeshBuilder.CreateBox('wtrim', { width: 1.08, height: 0.08, depth: 0.18 }, scene),
          trimMat,
          sx * (spec.w * 0.5 + 0.44),
          spec.h * 0.38,
          spec.l * 0.14
        );
        wingTrim.rotation.y = sx * -0.22;
        const fin = part(
          BABYLON.MeshBuilder.CreateBox('fin', { width: 0.12, height: 0.68, depth: 1.05 }, scene),
          bodyMat,
          sx * (spec.w * 0.46),
          spec.h * 0.86,
          -spec.l * 0.36
        );
        fin.rotation.z = sx * -0.26;

        // 4 Horizontal VTOL Repulsor Hover-Pods underneath
        for (const sz of [-1, 1]) {
          part(
            BABYLON.MeshBuilder.CreateCylinder('hpod', { diameter: 0.88, height: 0.22, tessellation: 12 }, scene),
            wheelMat,
            sx * (spec.w * 0.48),
            0.22,
            sz * (spec.l * 0.31)
          );
          const glowDisc = part(
            BABYLON.MeshBuilder.CreateCylinder('hdisc', { diameter: 0.64, height: 0.14, tessellation: 12 }, scene),
            trimMat,
            sx * (spec.w * 0.48),
            0.09,
            sz * (spec.l * 0.31)
          );
          hoverPods.push(glowDisc);
        }
      } else {
        // 4 Futuristic Wheel / Mag-Pods (instanced cylinders; spun + front-steered in update)
        for (const sz of [-1, 1]) {
          const pivot = new BABYLON.TransformNode('wh-pivot', scene);
          pivot.parent = root;
          pivot.position.set(sx * (spec.w * 0.48), 0.36, sz * (spec.l * 0.31));
          let w;
          if (!wheelSrc) {
            wheelSrc = BABYLON.MeshBuilder.CreateCylinder('wh', { diameter: 0.72, height: 0.36, tessellation: 10 }, scene);
            wheelSrc.material = wheelMat;
            wheelSrc.parent = pivot;
            wheelSrc.isPickable = false;
            w = wheelSrc;
          } else {
            w = wheelSrc.createInstance('wh-' + (sx > 0 ? 'r' : 'l') + (sz > 0 ? 'f' : 'b'));
            w.parent = pivot;
            w.isPickable = false;
          }
          w.rotation.z = Math.PI / 2;
          w.doNotSyncBoundingInfo = true;
          wheels.push({ pivot, mesh: w, front: sz > 0 });
        }
      }
    }

    // Visual Damage Hood Warning Glow (shown when hp < 50% maxHp)
    const damageGlow = part(
      BABYLON.MeshBuilder.CreateBox('dmg-hood', { width: spec.w * 0.66, height: 0.09, depth: spec.l * 0.32 }, scene),
      damageMat,
      0,
      spec.h * 0.69,
      spec.l * 0.27
    );
    damageGlow.isVisible = false;

    let sirenL = null, sirenR = null, taxiSign = null;
    if (spec.isPolice) {
      sirenL = part(BABYLON.MeshBuilder.CreateBox('srL', { width: 0.55, height: 0.22, depth: 0.32 }, scene), sirenRed, -0.35, spec.h * 1.24, cabZ);
      sirenR = part(BABYLON.MeshBuilder.CreateBox('srR', { width: 0.55, height: 0.22, depth: 0.32 }, scene), sirenBlue, 0.35, spec.h * 1.24, cabZ);
    } else if (spec.isTaxi) {
      taxiSign = part(BABYLON.MeshBuilder.CreateBox('tx', { width: 0.72, height: 0.24, depth: 0.36 }, scene), taxiSignMat, 0, spec.h * 1.25, cabZ);
    }

    // Slice 2 mesh kit (additive: 3 boxes + 1 underglow plane, shared mats only,
    // no new StandardMaterials, statics frozen, isPickable=false via part()).
    const canopy = part(BABYLON.MeshBuilder.CreateBox('canopy', { width: spec.w * 0.7, height: spec.h * 0.1, depth: cabLen * 0.6 }, scene), glassMat, 0, spec.h * 1.17, cabZ);
    const frontBar = part(BABYLON.MeshBuilder.CreateBox('lbar-f', { width: spec.w * 0.72, height: 0.12, depth: 0.1 }, scene), headMat, 0, spec.h * 0.46, spec.l * 0.505);
    const rearBar = part(BABYLON.MeshBuilder.CreateBox('lbar-r', { width: spec.w * 0.72, height: 0.12, depth: 0.1 }, scene), tailMat, 0, spec.h * 0.48, -spec.l * 0.505);
    const underglow = part(BABYLON.MeshBuilder.CreateGround('uglow', { width: spec.w + 0.5, height: spec.l + 0.5 }, scene), trimMat, 0, 0.06, 0);
    for (const m of [canopy, frontBar, rearBar, underglow]) {
      m.freezeNormals();
      m.doNotSyncBoundingInfo = true;
    }

    return { root, bodyMat, trimMat, sirenL, sirenR, taxiSign, tailLights, boostFlames, hoverPods, rotorDiscs: hoverPods, wheels, frontBar, rearBar, underglow, damageGlow };
  }

  // Slice 2: shared police/taxi/alarm strobe callback (additive; preserves prior siren gating).
  function animateEmergencyLights(v, t, wantedLevel) {
    if (v.sirenL && v.sirenR) {
      const active = (v.sirenOn && (v.driver === 'player' || wantedLevel > 0)) || v.alarmOn;
      const blink = Math.floor(t * 9) % 2 === 0;
      v.sirenL.scaling.y = active && blink ? 1.45 : 0.7;
      v.sirenR.scaling.y = active && !blink ? 1.45 : 0.7;
    } else if (v.alarmOn) {
      // Siren-lite for alarmed civilian cars: pulse the tail lights.
      const blink = Math.floor(t * 6) % 2 === 0;
      for (const tl of v.tailLights || []) tl.scaling.set(blink ? 1.3 : 1, blink ? 1.4 : 1, 1);
    }
    if (v.taxiSign) {
      const blink = Math.floor(t * 2.2) % 2 === 0;
      v.taxiSign.scaling.set(1, blink ? 1.15 : 0.85, 1);
    }
  }

  function spawnVehicle(typeId, x, z, rotY = 0, ai = true, startY = null, opts = {}) {
    const spec = VEHICLE_TYPES.find(v => v.id === typeId) || VEHICLE_TYPES[0];
    const visual = buildVehicleMesh(spec);
    const initialY = startY !== null
      ? startY
      : spec.canFly
        ? (ai ? (spec.cruiseY || 24) + (vehicles.length % 3) * 4.5 : 0.85)
        : 0.2;
    const v = {
      id: vehicles.length,
      spec,
      root: visual.root,
      bodyMat: visual.bodyMat,
      sirenL: visual.sirenL,
      sirenR: visual.sirenR,
      taxiSign: visual.taxiSign,
      tailLights: visual.tailLights,
      boostFlames: visual.boostFlames,
      hoverPods: visual.hoverPods,
      rotorDiscs: visual.rotorDiscs,
      wheels: visual.wheels,
      frontBar: visual.frontBar,
      rearBar: visual.rearBar,
      underglow: visual.underglow,
      damageGlow: visual.damageGlow,
      pos: new BABYLON.Vector3(x, initialY, z),
      vel: new BABYLON.Vector3(0, 0, 0),
      rotY,
      speed: 0,
      vy: 0,
      hp: spec.hp,
      maxHp: spec.hp,
      driver: null, // 'player' | 'ai' | 'police' | null
      ai,
      occupied: opts.occupied ?? ai,
      driverEntity: opts.driverEntity ?? null,
      engineOn: opts.engineOn ?? ai,
      alarmOn: opts.alarmOn ?? false,
      heatLink: opts.heatLink ?? false,
      leadSpeed: Infinity,
      honkTimer: HONK_INTERVAL,
      overtakeWait: 0,
      overtakeT: 0,
      panicTimer: 0,
      alarmFxTimer: 0,
      smokeFxTimer: 0,
      steerVis: 0,
      bodyEmisBase: [0.04, 0.05, 0.07],
      targetNode: null,
      prevNode: null,
      sirenOn: !!spec.isPolice,
      boost: 1.0,
      airborne: !!spec.canFly && initialY > 1.2,
      stuntTimer: 0,
      grounded: !spec.canFly || initialY <= 1.2,
      visualRoll: 0,
      visualPitch: 0,
      suspensionDip: 0,
      suspensionVel: 0,
      isDrifting: false,
      isBoosting: false,
      isDrafting: false,
      draftTimer: 0,
      driftScore: 0,
      driftTimer: 0,
      nearMissCd: 0,
      headlightsOn: true,
      autopilot: false,
      airPitch: 0,
      airRoll: 0,
      bumpCd: 0,
      cruiseY: (spec.cruiseY || 24) + (vehicles.length % 3) * 4.5,
      hoverPhase: vehicles.length * 1.37
    };
    v.root.position.copyFrom(v.pos);
    v.root.rotation.y = rotY;
    if (ai) {
      v.driver = spec.isPolice ? 'police' : 'ai';
      if (!v.driverEntity) v.driverEntity = { kind: v.driver };
      pickNearestNode(v);
    }
    vehicles.push(v);
    return v;
  }

  function pickNearestNode(v) {
    let best = nodes[0], bestD = Infinity;
    for (const n of nodes) {
      const d = Math.hypot(n.x - v.pos.x, n.z - v.pos.z);
      if (d < bestD) { bestD = d; best = n; }
    }
    v.prevNode = best.id;
    const nextId = best.neighbors[Math.floor(Math.random() * best.neighbors.length)];
    v.targetNode = nodes[nextId] || best;
  }

  // Spawn curated starter cars near the National Mall / Launchpad + living DC AI traffic!
  // Parked regular ground cars ready to hop into right away
  spawnVehicle('coupe', -8, 26, Math.PI / 2, false);
  spawnVehicle('sports', 14, 28, Math.PI / 2, false);
  spawnVehicle('taxi', -26, 28, -Math.PI / 2, false);
  spawnVehicle('police', -36, 48, 0, false);
  spawnVehicle('suv', 120, -112, 0, false);
  spawnVehicle('sports', -132, 86, Math.PI / 2, false);

  // Parked flying cars (VTOL Spinners) ready to lift off right away!
  spawnVehicle('sky_coupe', 2, 32, Math.PI / 2, false);
  spawnVehicle('sky_taxi', -18, 36, -Math.PI / 2, false);
  spawnVehicle('sky_sports', 146, -152, -Math.PI / 4, false);
  spawnVehicle('sky_sports', -110, 26, Math.PI / 2, false);
  spawnVehicle('sky_police', -36, 62, 0, false);

  // 20 Regular AI Traffic Vehicles cruising DC avenues
  const trafficPool = ['sedan', 'taxi', 'coupe', 'suv', 'van', 'sports', 'police', 'pickup', 'muscle'];
  for (let i = 0; i < 20; i++) {
    const n = nodes[(i * 3) % nodes.length];
    const next = nodes[n.neighbors[0]];
    const t = 0.25 + (i % 3) * 0.22;
    const x = n.x + (next.x - n.x) * t;
    const z = n.z + (next.z - n.z) * t;
    const lane = getTrafficLane(n, next);
    const rot = Math.atan2(lane.forwardX, lane.forwardZ);
    const type = i % 7 === 0 ? 'police' : trafficPool[i % trafficPool.length];
    const v = spawnVehicle(type, x + lane.offsetX, z + lane.offsetZ, rot, true);
    v.prevNode = n.id;
    v.targetNode = next;
  }

  // 10 AI Flying Cars cruising DC sky lanes above the avenues
  const skyTrafficPool = ['sky_coupe', 'sky_taxi', 'sky_sports', 'sky_police'];
  for (let i = 0; i < 10; i++) {
    const n = nodes[(i * 5 + 2) % nodes.length];
    const next = nodes[n.neighbors[0]];
    const t = 0.2 + (i % 4) * 0.2;
    const x = n.x + (next.x - n.x) * t;
    const z = n.z + (next.z - n.z) * t;
    const rot = Math.atan2(next.x - n.x, next.z - n.z);
    const type = i % 4 === 3 ? 'sky_police' : skyTrafficPool[i % skyTrafficPool.length];
    const v = spawnVehicle(type, x, z, rot, true);
    v.prevNode = n.id;
    v.targetNode = next;
  }

  function resprayVehicle(v, opts = {}) {
    if (!v) return;
    const { repair = true } = opts;
    const colors = [
      [0.10, 0.82, 1.0], [1.0, 0.24, 0.56], [0.22, 0.96, 0.45],
      [1.0, 0.72, 0.12], [0.65, 0.32, 1.0], [0.95, 0.95, 0.98]
    ];
    const c = colors[Math.floor(Math.random() * colors.length)];
    v.bodyMat.diffuseColor.set(c[0], c[1], c[2]);
    if (repair) {
      v.hp = v.maxHp;
      if (v.damageGlow) v.damageGlow.isVisible = false;
    }
    v.alarmOn = false;
    v.heatLink = false;
  }

  // Slice 2: optional damage routing + panic broadcast (all additive).
  let onVehicleDamagedCb = null;
  let audioHook = null;
  let worldSysHook = null;

  function setOnVehicleDamaged(cb) {
    onVehicleDamagedCb = typeof cb === 'function' ? cb : null;
  }

  function emitVehicleDamaged(v, dmg, cause = 'impact') {
    if (typeof onVehicleDamagedCb === 'function') return onVehicleDamagedCb(v, dmg, cause);
    return undefined;
  }

  function damageVehicle(v, dmg, cause = 'impact') {
    if (!v) return;
    const handled = emitVehicleDamaged(v, dmg, cause);
    if (handled === true) return;
    v.hp = Math.max(0, v.hp - dmg);
    if (v.hp < v.maxHp * 0.5 && worldSysHook && typeof worldSysHook.spawnSmokePuff === 'function') {
      worldSysHook.spawnSmokePuff(v.pos);
    }
  }

  function panicTraffic(x, z, radius = PANIC_RADIUS) {
    for (const v of vehicles) {
      if (!v.driver || v.driver === 'player') continue;
      if (Math.hypot(v.pos.x - x, v.pos.z - z) <= radius) {
        v.panicTimer = PANIC_DURATION;
        v.overtakeWait = 0;
        v.honkTimer = HONK_INTERVAL;
      }
    }
  }

  function trafficSpeedLimit(vehicle, playerPos, playerVehicle, cruiseSpeed, civilians) {
    const forwardX = Math.sin(vehicle.rotY);
    const forwardZ = Math.cos(vehicle.rotY);
    const lookAhead = 7 + Math.max(vehicle.speed, cruiseSpeed) * 0.9;
    const halfLength = vehicle.spec.l * 0.5;
    const halfWidth = vehicle.spec.w * 0.5;
    let limit = cruiseSpeed;

    for (const other of vehicles) {
      if (other === vehicle || Math.abs(other.pos.y - vehicle.pos.y) >= 3) continue;
      const dx = other.pos.x - vehicle.pos.x;
      const dz = other.pos.z - vehicle.pos.z;
      const ahead = dx * forwardX + dz * forwardZ;
      if (ahead <= 0 || ahead >= lookAhead) continue;
      const side = Math.abs(dx * forwardZ - dz * forwardX);
      const headingCos = Math.cos(other.rotY - vehicle.rotY);
      const headingSin = Math.abs(Math.sin(other.rotY - vehicle.rotY));
      // The road graph has shared centerlines. Yield to traffic flowing in our direction
      // and stopped vehicles without locking both directions of a road in place.
      if (other !== playerVehicle && other.driver && headingCos < 0.5) continue;
      const otherHalfWidth = (other.spec.w * Math.abs(headingCos) + other.spec.l * headingSin) * 0.5;
      if (side > halfWidth + otherHalfWidth + 0.35) continue;
      const otherHalfLength = (other.spec.l * Math.abs(headingCos) + other.spec.w * headingSin) * 0.5;
      const gap = ahead - halfLength - otherHalfLength;
      const leadSpeed = Math.max(0, other.speed * headingCos);
      if (leadSpeed < vehicle.leadSpeed) vehicle.leadSpeed = leadSpeed;
      limit = Math.min(limit, Math.max(0, leadSpeed + (gap - STOP_LINE_QUEUE_GAP) / 0.8));
    }

    if (!playerVehicle && Math.abs(playerPos.y - vehicle.pos.y) < 2.5) {
      const dx = playerPos.x - vehicle.pos.x;
      const dz = playerPos.z - vehicle.pos.z;
      const ahead = dx * forwardX + dz * forwardZ;
      const side = Math.abs(dx * forwardZ - dz * forwardX);
      if (ahead > 0 && ahead < lookAhead && side < halfWidth + 0.8) {
        limit = Math.min(limit, Math.max(0, (ahead - halfLength - 2.5) / 0.8));
      }
    }
    if (!vehicle.spec.canFly) {
      for (const pedestrian of civilians) {
        if (!pedestrian.crossing?.entered || pedestrian.state !== 'walk' || Math.abs(pedestrian.pos.y - vehicle.pos.y) >= 1.8) continue;
        const dx = pedestrian.pos.x - vehicle.pos.x;
        const dz = pedestrian.pos.z - vehicle.pos.z;
        const ahead = dx * forwardX + dz * forwardZ;
        const side = Math.abs(dx * forwardZ - dz * forwardX);
        if (ahead > 0 && ahead < lookAhead && side < halfWidth + 1.25) {
          limit = Math.min(limit, Math.max(0, (ahead - halfLength - 2.5) / 0.8));
        }
      }
    }
    return limit;
  }

  const _headings = [];
  const _surfaceGrip = { gripMult: 1, dragMult: 1, maxSpeedMult: 1 };
  const _bailOutResult = { speed: 0, vx: 0, vz: 0, rotY: 0 };

  function getSurfaceGrip(x, z, roadWetness) {
    const surface = city.getSurfaceType ? city.getSurfaceType(x, z) : 'asphalt';
    let gripMult = 1 - roadWetness * 0.24;
    let dragMult = 1.0;
    let maxSpeedMult = 1.0;
    if (surface === 'grass' || surface === 'dirt') {
      gripMult *= 0.68;
      dragMult = 1.35;
      maxSpeedMult = 0.84;
    } else if (surface === 'water') {
      gripMult *= 0.45;
      dragMult = 1.8;
      maxSpeedMult = 0.55;
    } else if (surface === 'ramp') {
      gripMult *= 1.08;
    }
    _surfaceGrip.gripMult = gripMult;
    _surfaceGrip.dragMult = dragMult;
    _surfaceGrip.maxSpeedMult = maxSpeedMult;
    return _surfaceGrip;
  }

  function isSlipstreaming(v) {
    if (Math.abs(v.speed) < 14) return false;
    const fx = Math.sin(v.rotY);
    const fz = Math.cos(v.rotY);
    for (let i = 0; i < vehicles.length; i++) {
      const other = vehicles[i];
      if (other === v || other.speed < 12) continue;
      const dx = other.pos.x - v.pos.x;
      const dz = other.pos.z - v.pos.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < 36 || distSq > 784) continue; // 6m to 28m
      const dist = Math.sqrt(distSq);
      const dot = (dx * fx + dz * fz) / dist;
      if (dot > 0.92) return true;
    }
    return false;
  }

  function toggleSiren(v) {
    if (!v || !v.spec.isPolice) return false;
    v.sirenOn = !v.sirenOn;
    return v.sirenOn;
  }

  function toggleHeadlights(v) {
    if (!v) return false;
    v.headlightsOn = !v.headlightsOn;
    return v.headlightsOn;
  }

  function toggleAutopilot(v) {
    if (!v || !v.spec.canFly) return false;
    v.autopilot = !v.autopilot;
    return v.autopilot;
  }

  function bailOut(v) {
    if (!v) return null;
    v.driver = null;
    v.occupied = false;
    v.engineOn = false;
    v.autopilot = false;
    _bailOutResult.speed = v.speed;
    _bailOutResult.vx = v.vel.x;
    _bailOutResult.vz = v.vel.z;
    _bailOutResult.rotY = v.rotY;
    return _bailOutResult;
  }

  function update(dt, t, playerPos, playerVehicle, controls, wantedLevel, onStunt, onHitWall, onLand, onHitVehicle, roadWetness = 0, civilians = [], hooks = {}) {
    if (hooks) {
      if (typeof hooks.onVehicleDamaged === 'function') onVehicleDamagedCb = hooks.onVehicleDamaged;
      if (hooks.audio) audioHook = hooks.audio;
      if (hooks.worldSys) worldSysHook = hooks.worldSys;
    }
    // Pulse shared dark-orange hood damage material
    const dmgPulse = 0.5 + 0.5 * Math.sin(t * 8.5);
    damageMat.emissiveColor.set(0.68 + dmgPulse * 0.42, 0.18 + dmgPulse * 0.18, 0.02 + dmgPulse * 0.03);
    damageMat.alpha = 0.48 + dmgPulse * 0.34;

    for (const v of vehicles) {
      let isBoosting = false;
      const hullRatio = v.hp / v.maxHp;
      const engineWear = Math.max(0, Math.min(1, (0.60 - hullRatio) / 0.60));
      const speedFactorFromHull = 1 - engineWear * 0.38;
      const powerFactorFromHull = 1 - engineWear * 0.52;
      const boostAvailable = hullRatio > MIN_BOOST_HULL && v.boost > 0.05;
      let isBraking = false;
      if (v.bumpCd > 0) v.bumpCd = Math.max(0, v.bumpCd - dt);
      v.isDrifting = false;
      v.isBoosting = false;

      // Police / taxi / alarm strobes (Slice 2 shared callback).
      animateEmergencyLights(v, t, wantedLevel);

      if (v === playerVehicle && v.spec.canFly) {
        // ---- PLAYER FLYING CAR (VTOL SPINNER) 3D ARCADE FLIGHT PHYSICS ----
        if (controls.toggleAutopilot) toggleAutopilot(v);
        if (controls.toggleSiren) toggleSiren(v);
        if (controls.toggleHeadlights) toggleHeadlights(v);
        let throttle = (controls.forward ? 1 : 0) - (controls.back ? 1 : 0);
        const steer = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
        let climb = (controls.ascend ? 1 : 0) - (controls.descend ? 1 : 0);
        if (v.autopilot) {
          if (throttle === 0 && steer === 0 && climb === 0) {
            throttle = 0.65;
            const altDiff = v.cruiseY - v.pos.y;
            if (Math.abs(altDiff) > 1.0) climb = Math.max(-0.8, Math.min(0.8, altDiff * 0.15));
          } else if (Math.abs(steer) > 0 || throttle < 0) {
            v.autopilot = false;
          }
        }
        const boosting = controls.boost && boostAvailable && (throttle > 0 || climb > 0);
        isBoosting = boosting;
        isBraking = throttle < 0;
        v.isBoosting = boosting;
        v.isDrifting = false;

        if (boosting) v.boost = Math.max(0, v.boost - dt * 0.36);
        else v.boost = Math.min(1, v.boost + dt * 0.18);

        const maxSpd = v.spec.maxSpeed * speedFactorFromHull * (boosting ? 1.42 : 1.0);
        const acc = v.spec.accel * powerFactorFromHull * (boosting ? 1.7 : 1.0);

        if (throttle > 0) {
          v.speed = Math.min(maxSpd, v.speed + acc * dt);
        } else if (throttle < 0) {
          v.speed = Math.max(-v.spec.maxSpeed * speedFactorFromHull * 0.42, v.speed - acc * 1.15 * dt);
        } else {
          // Smooth air-drag damping to hover
          v.speed *= Math.pow(0.32, dt);
          if (Math.abs(v.speed) < 0.2) v.speed = 0;
        }

        // Responsive yaw steering even while hovering in place!
        const speedFactor = Math.min(1, Math.abs(v.speed) / 14);
        const dirSign = v.speed >= -0.5 ? 1 : -1;
        const yawFactor = 0.65 + 0.35 * speedFactor;
        v.rotY += steer * v.spec.turn * yawFactor * dirSign * dt;
        v.steerVis = steer * 0.45;

        const fx = Math.sin(v.rotY);
        const fz = Math.cos(v.rotY);
        const airGrip = 5.4;
        const blend = 1 - Math.exp(-airGrip * dt);
        v.vel.x += (fx * v.speed - v.vel.x) * blend;
        v.vel.z += (fz * v.speed - v.vel.z) * blend;

        v.pos.x += v.vel.x * dt;
        v.pos.z += v.vel.z * dt;

        // Vertical VTOL Thrusters + Automatic Altitude Hold
        const targetVy = climb > 0 ? (boosting ? 28 : 20) * speedFactorFromHull : climb < 0 ? -19 : 0;
        v.vy += (targetVy - v.vy) * Math.min(1, dt * (climb !== 0 ? 6.5 : 5.5));
        v.pos.y += v.vy * dt;

        const surfaceY = city.getSurfaceHeight ? city.getSurfaceHeight(v.pos.x, v.pos.z, v.pos.y, 1.8) : 0;
        const minY = surfaceY + 0.85;
        const maxY = 88;
        if (v.pos.y <= minY) {
          if (!v.grounded && Math.abs(v.vy) > 8) {
            onLand && onLand(0, Math.abs(v.vy), v.pos);
          }
          v.pos.y = minY;
          if (v.vy < 0) v.vy = 0;
          v.grounded = true;
          v.airborne = false;
        } else {
          if (v.pos.y > maxY) {
            v.pos.y = maxY;
            if (v.vy > 0) v.vy = 0;
          }
          v.grounded = false;
          v.airborne = true;
        }

        // World bounds & skyscraper/building side collisions
        v.pos.x = Math.max(WORLD_BOUNDS.minX + 6, Math.min(WORLD_BOUNDS.maxX - 6, v.pos.x));
        v.pos.z = Math.max(WORLD_BOUNDS.minZ + 6, Math.min(WORLD_BOUNDS.maxZ - 6, v.pos.z));
        if (city.resolveCircleCollision(v.pos, 2.3, 2.0, { skipLowVaultable: true })) {
          const hitSpd = Math.abs(v.speed);
          if (hitSpd > 10) {
            if (onHitWall) onHitWall(hitSpd);
          }
          v.speed *= -0.25;
          v.vel.scaleInPlace(0.35);
        }

        // Smooth aerial banking, climb/dive pitch & subtle hover bob
        const hoverBob = Math.sin(t * 3.1 + v.hoverPhase) * (v.grounded ? 0.08 : 0.16);
        const targetRoll = -steer * (0.12 + speedFactor * 0.24);
        const targetPitch = Math.max(-0.34, Math.min(0.34, -v.vy * 0.015 + throttle * 0.065 + (boosting ? -0.04 : 0)));
        const attBlend = 1 - Math.exp(-9 * dt);
        v.visualRoll += (targetRoll - v.visualRoll) * attBlend;
        v.visualPitch += (targetPitch - v.visualPitch) * attBlend;

        v.root.position.set(v.pos.x, v.pos.y + hoverBob, v.pos.z);
        v.root.rotation.y = v.rotY;
        v.root.rotation.z = v.visualRoll;
        v.root.rotation.x = v.visualPitch;
      } else if (v === playerVehicle) {
        // ---- PLAYER ARCADE GTA DRIVING PHYSICS (REGULAR GROUND CARS) ----
        if (controls.toggleSiren) toggleSiren(v);
        if (controls.toggleHeadlights) toggleHeadlights(v);
        if (v.nearMissCd > 0) v.nearMissCd = Math.max(0, v.nearMissCd - dt);

        const throttle = (controls.forward ? 1 : 0) - (controls.back ? 1 : 0);
        const steer = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
        const drifting = controls.handbrake;
        const boosting = controls.boost && boostAvailable && throttle > 0;
        const activeDrift = drifting && v.grounded && Math.abs(v.speed) > 9;
        const surf = getSurfaceGrip(v.pos.x, v.pos.z, roadWetness);
        const drafting = isSlipstreaming(v);

        isBoosting = boosting;
        isBraking = !!(controls.back || controls.handbrake || throttle < 0);
        v.isBoosting = boosting;
        v.isDrifting = activeDrift;
        v.isDrafting = drafting;
        v.draftTimer = drafting ? v.draftTimer + dt : 0;

        if (activeDrift) {
          v.driftTimer += dt;
          v.driftScore += Math.abs(v.speed) * (0.6 + Math.abs(steer) * 0.8) * 3.5 * dt;
        } else if (v.driftTimer > 0) {
          if (v.driftTimer > 0.4 && v.driftScore >= 25) {
            const pts = Math.round(v.driftScore);
            onStunt && onStunt(pts);
            hooks.onDriftScore && hooks.onDriftScore(pts);
          }
          v.driftTimer = 0;
          v.driftScore = 0;
        }

        if (boosting) v.boost = Math.max(0, v.boost - dt * 0.40);
        else {
          // Drifting around corners or slipstreaming recharges turbo capacitor faster!
          const driftRecharge = (activeDrift && steer !== 0) ? 0.24 : 0;
          const draftRecharge = drafting ? 0.18 : 0;
          v.boost = Math.min(1, v.boost + dt * (0.16 + driftRecharge + draftRecharge));
        }

        const maxSpd = v.spec.maxSpeed * speedFactorFromHull * surf.maxSpeedMult * (boosting ? 1.40 : 1.0) * (drafting ? 1.14 : 1.0);
        const acc = v.spec.accel * powerFactorFromHull * (boosting ? 1.72 : 1.0) * (drafting ? 1.20 : 1.0);

        if (throttle > 0) {
          v.speed = Math.min(maxSpd, v.speed + acc * dt);
        } else if (throttle < 0) {
          v.speed = Math.max(-v.spec.maxSpeed * speedFactorFromHull * 0.42, v.speed - acc * 1.18 * dt);
        } else {
          // Natural coasting friction
          v.speed *= Math.pow(0.28, dt);
          if (Math.abs(v.speed) < 0.2) v.speed = 0;
        }

        if (drifting) v.speed *= Math.pow(0.52, dt);

        // Steering scales with speed & reverses when backing up
        const speedFactor = Math.min(1, Math.abs(v.speed) / 8);
        const dirSign = v.speed >= -0.2 ? 1 : -1;
        const turnRate = v.spec.turn * (drifting ? 1.48 : 1.0);
        v.rotY += steer * turnRate * speedFactor * dirSign * dt;
        v.steerVis = steer * 0.45;

        const fx = Math.sin(v.rotY);
        const fz = Math.cos(v.rotY);
        // Drift lateral slip blend + surface grip
        const grip = (drifting ? 2.3 : 7.8) * surf.gripMult;
        const blend = 1 - Math.exp(-grip * dt);
        v.vel.x += (fx * v.speed - v.vel.x) * blend;
        v.vel.z += (fz * v.speed - v.vel.z) * blend;
        if (surf.dragMult > 1) {
          v.speed *= Math.pow(0.82, (surf.dragMult - 1) * dt * 5);
        }

        // Near-miss speed bonus when passing close to AI traffic at high speed
        if (Math.abs(v.speed) > 22 && v.nearMissCd <= 0 && v.bumpCd <= 0) {
          for (let ni = 0; ni < vehicles.length; ni++) {
            const other = vehicles[ni];
            if (other === v || other.spec.canFly) continue;
            const ndx = other.pos.x - v.pos.x;
            const ndz = other.pos.z - v.pos.z;
            const dSq = ndx * ndx + ndz * ndz;
            if (dSq > 6.5 && dSq < 23.0) { // ~2.5m to 4.8m
              v.nearMissCd = 1.6;
              v.boost = Math.min(1, v.boost + 0.15);
              onStunt && onStunt(150);
              hooks.onNearMiss && hooks.onNearMiss(150);
              break;
            }
          }
        }

        v.pos.x += v.vel.x * dt;
        v.pos.z += v.vel.z * dt;

        // Ramp / Jump Physics
        const rampHit = city.getRampHeight(v.pos.x, v.pos.z);
        const groundY = rampHit ? 0.2 + rampHit.height : 0.2;
        if (rampHit && v.speed > 20 && v.pos.y <= groundY + 0.6) {
          v.vy = Math.max(v.vy, Math.min(18.5, v.speed * 0.35));
          v.grounded = false;
        }
        v.vy -= 30 * dt;
        v.pos.y += v.vy * dt;
        if (v.pos.y <= groundY) {
          if (!v.grounded) {
            const impactVy = Math.abs(v.vy);
            if (impactVy > 5) {
              v.suspensionVel -= Math.min(5.5, impactVy * 0.32);
              onLand && onLand(v.stuntTimer, impactVy, v.pos);
            }
            if (v.stuntTimer > 0.65) {
              onStunt && onStunt(Math.round(v.stuntTimer * 180));
            }
          }
          v.pos.y = groundY;
          v.vy = 0;
          v.grounded = true;
          v.stuntTimer = 0;
        } else {
          v.grounded = false;
          v.stuntTimer += dt;
        }

        // World bounds & building collision
        v.pos.x = Math.max(WORLD_BOUNDS.minX + 6, Math.min(WORLD_BOUNDS.maxX - 6, v.pos.x));
        v.pos.z = Math.max(WORLD_BOUNDS.minZ + 6, Math.min(WORLD_BOUNDS.maxZ - 6, v.pos.z));
        if (city.resolveCircleCollision(v.pos, 2.2, 2.2, { skipLowVaultable: true })) {
          const hitSpd = Math.abs(v.speed);
          if (hitSpd > 10) {
            v.suspensionVel -= Math.min(3.0, hitSpd * 0.08);
            if (onHitWall) onHitWall(hitSpd);
          }
          v.speed *= -0.25;
          v.vel.scaleInPlace(0.35);
        }

        // Spring-damped suspension dip & smooth body pitch/roll for juicy GTA game feel!
        const springK = 140;
        const dampC = 14;
        v.suspensionVel += (-springK * v.suspensionDip - dampC * v.suspensionVel) * dt;
        v.suspensionDip = Math.max(-0.28, Math.min(0.22, v.suspensionDip + v.suspensionVel * dt));

        const targetRoll = v.grounded
          ? -steer * speedFactor * (drifting ? 0.16 : 0.075)
          : (v.airRoll = Math.max(-0.45, Math.min(0.45, v.airRoll - steer * 1.4 * dt)));
        const boostPitch = boosting ? -0.055 : 0;
        const brakePitch = (isBraking && v.speed > 5) ? 0.055 : 0;
        const targetPitch = v.grounded
          ? ((v.airPitch = 0), (v.airRoll = 0), (-throttle * 0.035 + boostPitch + brakePitch))
          : (v.airPitch = Math.max(-0.45, Math.min(0.45, v.airPitch - throttle * 1.2 * dt - v.vy * 0.008)));

        const attBlend = 1 - Math.exp(-12 * dt);
        v.visualRoll += (targetRoll - v.visualRoll) * attBlend;
        v.visualPitch += (targetPitch - v.visualPitch) * attBlend;

        v.root.position.set(v.pos.x, v.pos.y + v.suspensionDip, v.pos.z);
        v.root.rotation.y = v.rotY;
        v.root.rotation.z = v.visualRoll;
        v.root.rotation.x = v.visualPitch;
      } else if (v.driver === 'ai' || v.driver === 'police') {
        // ---- AI TRAFFIC & POLICE INTERCEPTORS (GROUND & FLYING) ----
        const chasing = v.driver === 'police' && wantedLevel >= (v.spec.canFly ? 3 : 2);
        let tx, tz, desiredSpeed;
        let signalBraking = false;
        if (chasing) {
          tx = playerPos.x;
          tz = playerPos.z;
          desiredSpeed = v.spec.canFly ? Math.min(54, 28 + wantedLevel * 5) : Math.min(44, 24 + wantedLevel * 5);
        } else {
          if (!v.targetNode) pickNearestNode(v);
          const node = v.targetNode;
          const lane = v.spec.canFly ? null : getTrafficLane(nodes[v.prevNode], node);
          tx = node.x + (lane?.offsetX ?? 0);
          tz = node.z + (lane?.offsetZ ?? 0);
          desiredSpeed = v.spec.canFly ? 25 : 16;
          if (v.panicTimer > 0) v.panicTimer = Math.max(0, v.panicTimer - dt);
          const panicking = v.panicTimer > 0;
          if (panicking) desiredSpeed *= 1.5;
          if (lane && !panicking && city.hasTrafficSignal(node.x, node.z)) {
            const limit = getSignalSpeedLimit(v, lane, node, t);
            signalBraking = limit < desiredSpeed;
            desiredSpeed = Math.min(desiredSpeed, limit);
          }
          const dx = tx - v.pos.x;
          const dz = tz - v.pos.z;
          const reached = lane
            ? dx * lane.forwardX + dz * lane.forwardZ < 3.8 && Math.hypot(dx, dz) < 8
            : Math.hypot(dx, dz) < 14;
          if (reached) {
            const choices = node.neighbors.filter(id => id !== v.prevNode);
            const nextId = choices.length ? choices[Math.floor(Math.random() * choices.length)] : node.neighbors[0];
            v.prevNode = node.id;
            v.targetNode = nodes[nextId];
            const nextLane = lane ? getTrafficLane(node, v.targetNode) : null;
            tx = v.targetNode.x + (nextLane?.offsetX ?? 0);
            tz = v.targetNode.z + (nextLane?.offsetZ ?? 0);
          }
          if (lane && !reached) {
            // Target a point a short distance ahead so cars return to their lane
            // after a shove instead of drifting back over the entire road segment.
            const along = dx * lane.forwardX + dz * lane.forwardZ;
            const remaining = Math.max(0, along - 12);
            tx -= lane.forwardX * remaining;
            tz -= lane.forwardZ * remaining;
          }
          // Slice 2: overtake a stalled leader (<4 m/s for 5s+) via the adjacent
          // lane (mirrored getTrafficLane offset), when that lane reads clear.
          if (lane && v.overtakeT <= 0) {
            if (v.leadSpeed < OVERTAKE_LEADER_SPEED && v.speed < OVERTAKE_LEADER_SPEED) v.overtakeWait += dt;
            else v.overtakeWait = 0;
            if (v.overtakeWait > OVERTAKE_WAIT_TIME) {
              const ax = v.pos.x - lane.offsetX * 2;
              const az = v.pos.z - lane.offsetZ * 2;
              let clear = true;
              for (const other of vehicles) {
                if (other === v || Math.abs(other.pos.y - v.pos.y) >= 3) continue;
                const ox = other.pos.x - v.pos.x;
                const oz = other.pos.z - v.pos.z;
                const ahead = ox * lane.forwardX + oz * lane.forwardZ;
                if (ahead < -2 || ahead > 10) continue;
                const sideAdj = Math.abs((other.pos.x - ax) * lane.forwardZ - (other.pos.z - az) * lane.forwardX);
                if (sideAdj < 2.2) { clear = false; break; }
              }
              if (clear) {
                v.overtakeT = OVERTAKE_DURATION;
                v.overtakeWait = 0;
              } else {
                v.overtakeWait = OVERTAKE_WAIT_TIME;
              }
            }
          }
          if (lane && v.overtakeT > 0) {
            v.overtakeT -= dt;
            tx -= lane.offsetX * 2;
            tz -= lane.offsetZ * 2;
          }
        }

        const desiredAngle = Math.atan2(tx - v.pos.x, tz - v.pos.z);
        let diff = desiredAngle - v.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (!chasing) {
          desiredSpeed *= 1 - 0.64 * Math.min(1, Math.abs(diff) / (Math.PI * 0.65));
          v.leadSpeed = Infinity;
          desiredSpeed = trafficSpeedLimit(v, playerPos, playerVehicle, desiredSpeed, civilians);
        }
        if (!chasing && !v.spec.canFly) {
          // Slice 2: panic-flee burst (x1.5 cruise floor; signals already ignored).
          if (v.panicTimer > 0) desiredSpeed = Math.max(desiredSpeed, 24);
          // Slice 2: 4s honk timer while queued at a stop line / behind a leader.
          const queued = desiredSpeed < 1.5 && v.speed < 1.5;
          if (queued) {
            v.honkTimer -= dt;
            if (v.honkTimer <= 0) {
              v.honkTimer = HONK_INTERVAL;
              const ah = audioHook || hooks.audio;
              if (ah && typeof ah.playHonk === 'function') ah.playHonk();
            }
          } else {
            v.honkTimer = HONK_INTERVAL;
          }
        }
        isBraking = desiredSpeed < v.speed - 2.5 || (signalBraking && desiredSpeed < 0.5);
        const turnDelta = Math.max(-2.4 * dt, Math.min(2.4 * dt, diff * 3.5 * dt));
        v.rotY += turnDelta;
        v.steerVis = Math.max(-0.5, Math.min(0.5, diff * 0.6));

        const speedResponse = signalBraking && desiredSpeed < v.speed ? 8 : 3;
        v.speed += (desiredSpeed - v.speed) * Math.min(1, dt * speedResponse);
        v.pos.x += Math.sin(v.rotY) * v.speed * dt;
        v.pos.z += Math.cos(v.rotY) * v.speed * dt;

        if (v.spec.canFly) {
          const targetY = chasing
            ? Math.max(10, playerPos.y + 4.5)
            : v.cruiseY + Math.sin(t * 1.15 + v.hoverPhase) * 1.4;
          v.pos.y += (targetY - v.pos.y) * Math.min(1, dt * 2.2);
          if (city.resolveCircleCollision(v.pos, 2.3, 2.0, { skipLowVaultable: true })) {
            v.pos.y += 8 * dt;
            v.rotY += 0.7 * dt;
          }
          const bank = Math.max(-0.28, Math.min(0.28, -diff * 0.35));
          v.root.position.copyFrom(v.pos);
          v.root.rotation.set(0.03, v.rotY, bank);
        } else {
          v.pos.y = 0.2;
          if (city.resolveCircleCollision(v.pos, 2.2, 2.2, { skipLowVaultable: true })) {
            v.rotY += 0.8 * dt;
            v.speed *= 0.5;
          }
          v.root.position.copyFrom(v.pos);
          v.root.rotation.set(0, v.rotY, 0);
        }
      } else {
        // Parked / empty vehicle coasts to a halt (flying cars gently auto-land & hover!)
        v.speed *= Math.pow(0.15, dt);
        if (Math.abs(v.speed) > 0.15) {
          v.pos.x += Math.sin(v.rotY) * v.speed * dt;
          v.pos.z += Math.cos(v.rotY) * v.speed * dt;
          city.resolveCircleCollision(v.pos, 2.2, 2.2, { skipLowVaultable: true });
        }
        if (v.spec.canFly) {
          const surfaceY = city.getSurfaceHeight ? city.getSurfaceHeight(v.pos.x, v.pos.z, v.pos.y, 1.8) : 0;
          const restY = surfaceY + 0.85;
          if (v.pos.y > restY + 0.05) {
            v.pos.y = Math.max(restY, v.pos.y - 7.5 * dt);
          } else {
            v.pos.y = restY;
          }
          v.grounded = v.pos.y <= restY + 0.1;
          v.airborne = !v.grounded;
          const bob = Math.sin(t * 2.8 + v.hoverPhase) * 0.11;
          v.root.position.set(v.pos.x, v.pos.y + bob, v.pos.z);
          v.root.rotation.x *= Math.pow(0.1, dt);
          v.root.rotation.z *= Math.pow(0.1, dt);
        } else if (Math.abs(v.speed) > 0.15) {
          v.root.position.copyFrom(v.pos);
        }
      }

      // ---- VTOL Hover-Pod Repulsor Pulse (Flying Cars) ----
      if (v.hoverPods && v.hoverPods.length) {
        const thrustBoost = (v === playerVehicle && (controls.ascend || isBoosting)) ? 1.38 : 1.0;
        const pulse = (0.9 + Math.sin(t * 14 + v.hoverPhase) * 0.12) * thrustBoost;
        for (const pod of v.hoverPods) {
          pod.scaling.set(pulse, thrustBoost, pulse);
        }
      }

      // ---- Turbo Boost Thruster Flames ----
      if (v.boostFlames) {
        for (let fi = 0; fi < v.boostFlames.length; fi++) {
          const fl = v.boostFlames[fi];
          fl.outer.isVisible = isBoosting;
          fl.core.isVisible = isBoosting;
          if (isBoosting) {
            const flicker = 1.05 + Math.sin(t * 44 + fi * 1.9) * 0.28;
            const widthPulse = 0.92 + Math.cos(t * 36 + fi) * 0.14;
            fl.outer.scaling.set(widthPulse, flicker * 1.35, widthPulse);
          } else {
            fl.outer.scaling.set(1, 1, 1);
          }
        }
      }

      // ---- Brake Light Flare ----
      if (v.tailLights) {
        const targetMat = isBraking ? brakeMat : tailMat;
        for (const tl of v.tailLights) {
          if (tl.material !== targetMat) tl.material = targetMat;
          if (isBraking) {
            tl.scaling.set(1.36, 1.48, 1.85);
          } else {
            tl.scaling.set(1, 1, 1);
          }
        }
      }

      // ---- Slice 2: wheel spin + front steering yaw (instanced mag-pods) ----
      if (v.wheels && v.wheels.length) {
        const spin = (v.speed / 0.36) * dt;
        for (const w of v.wheels) {
          w.mesh.rotate(BABYLON.Axis.Y, spin, BABYLON.Space.LOCAL);
          if (w.front) w.pivot.rotation.y = v.steerVis || 0;
        }
      }

      // ---- Slice 2: VTOL rotor-disc spin-up tied to grounded ----
      if (v.rotorDiscs && v.rotorDiscs.length) {
        const spinUp = v.grounded ? 0.25 : 1.0;
        for (const disc of v.rotorDiscs) {
          disc.rotation.y += dt * (6 + 26 * spinUp);
          const rs = 0.9 + 0.1 * spinUp;
          disc.scaling.set(rs, 1, rs);
        }
      }

      // ---- Slice 2: damage lerp (body emissive toward damage glow) + pooled smoke ----
      {
        const hull = v.maxHp > 0 ? Math.max(0, Math.min(1, v.hp / v.maxHp)) : 1;
        const wear = 1 - hull;
        const de = damageMat.emissiveColor;
        const be = v.bodyEmisBase || [0.04, 0.05, 0.07];
        v.bodyMat.emissiveColor.set(
          be[0] + (de.r - be[0]) * wear,
          be[1] + (de.g - be[1]) * wear,
          be[2] + (de.b - be[2]) * wear
        );
        if (v.driver === 'player') v.engineOn = true;
        if (hull < 0.60 && worldSysHook && typeof worldSysHook.spawnSmokePuff === 'function') {
          v.smokeFxTimer -= dt;
          if (v.smokeFxTimer <= 0) {
            v.smokeFxTimer = hull < 0.22 ? 0.10 : hull < 0.40 ? 0.22 : 0.42;
            worldSysHook.spawnSmokePuff(v.pos);
            if (hull < 0.22 && typeof worldSysHook.spawnSparks === 'function') {
              worldSysHook.spawnSparks(v.pos, 'fire', 3);
            }
          }
        }
      }

      // ---- Slice 2: alarmOn siren-lite audio loop (existence-guarded) ----
      if (v.alarmOn) {
        v.alarmFxTimer -= dt;
        if (v.alarmFxTimer <= 0) {
          v.alarmFxTimer = 0.9;
          const ah2 = audioHook || hooks.audio;
          if (ah2 && typeof ah2.playAlarm === 'function') ah2.playAlarm();
        }
      }

      // ---- Visual Damage Indicator (Pulsing Dark-Orange Hood Glow < 50% HP) ----
      if (v.damageGlow) {
        const damaged = v.hp < v.maxHp * 0.5;
        v.damageGlow.isVisible = damaged;
        if (damaged) {
          const s = 0.96 + dmgPulse * 0.1;
          v.damageGlow.scaling.set(s, 1 + dmgPulse * 0.35, s);
        }
      }
    }

    // Resolve vehicle contacts along the shallowest overlapping axis (zero-alloc).
    while (_headings.length < vehicles.length) _headings.push({ x: 0, z: 0 });
    for (let i = 0; i < vehicles.length; i++) {
      _headings[i].x = Math.sin(vehicles[i].rotY);
      _headings[i].z = Math.cos(vehicles[i].rotY);
    }
    for (let i = 0; i < vehicles.length; i++) {
      const a = vehicles[i];
      const fa = _headings[i];
      for (let j = i + 1; j < vehicles.length; j++) {
        const b = vehicles[j];
        const fb = _headings[j];
        const contact = getVehicleContact(a, b, fa, fb);
        if (!contact) continue;
        const { x: nx, z: nz, overlap } = contact;
        const massA = a.spec.l * a.spec.w * a.spec.h;
        const massB = b.spec.l * b.spec.w * b.spec.h;
        const shareA = massB / (massA + massB);
        const shareB = 1 - shareA;
        const contactX = (a.pos.x + b.pos.x) * 0.5;
        const contactZ = (a.pos.z + b.pos.z) * 0.5;
        a.pos.x -= nx * overlap * shareA;
        a.pos.z -= nz * overlap * shareA;
        b.pos.x += nx * overlap * shareB;
        b.pos.z += nz * overlap * shareB;
        a.root.position.x = a.pos.x;
        a.root.position.z = a.pos.z;
        b.root.position.x = b.pos.x;
        b.root.position.z = b.pos.z;

        if (a !== playerVehicle && b !== playerVehicle) continue;
        const avx = a === playerVehicle ? a.vel.x : fa.x * a.speed;
        const avz = a === playerVehicle ? a.vel.z : fa.z * a.speed;
        const bvx = b === playerVehicle ? b.vel.x : fb.x * b.speed;
        const bvz = b === playerVehicle ? b.vel.z : fb.z * b.speed;
        const closingSpeed = (avx - bvx) * nx + (avz - bvz) * nz;
        if (closingSpeed <= 0) continue;

        const impulse = closingSpeed * 1.15;
        const pv = a === playerVehicle ? a : b;
        const other = a === playerVehicle ? b : a;
        const playerImpulse = a === playerVehicle ? -impulse * shareA : impulse * shareB;
        const playerHeading = a === playerVehicle ? fa : fb;
        const otherHeading = a === playerVehicle ? fb : fa;
        pv.vel.x += nx * playerImpulse;
        pv.vel.z += nz * playerImpulse;
        pv.speed = pv.vel.x * playerHeading.x + pv.vel.z * playerHeading.z;
        const otherImpulse = a === playerVehicle ? impulse * shareB : -impulse * shareA;
        other.speed += (nx * otherHeading.x + nz * otherHeading.z) * otherImpulse;

        if (closingSpeed > 7 && pv.bumpCd <= 0) {
          pv.bumpCd = 0.22;
          pv.suspensionVel -= Math.min(2.6, closingSpeed * 0.07);
          onHitVehicle?.(closingSpeed, new BABYLON.Vector3(contactX, Math.max(a.pos.y, b.pos.y) + 0.7, contactZ), other);
        }
        // Slice 2: ramming a cop car reports cause 'ram-cop' through the damage callback.
        if (closingSpeed > 7 && other.spec && other.spec.isPolice) {
          emitVehicleDamaged(other, 0, 'ram-cop');
        }
      }
    }
  }

  const headlightBeam = BABYLON.MeshBuilder.CreateGround('player-headlight-beam', {
    width: 2, height: 1, subdivisions: 8
  }, scene);
  const beamVertices = headlightBeam.getVerticesData('position');
  const beamColors = [];
  for (let i = 0; i < beamVertices.length; i += 3) {
    const across = beamVertices[i];
    const along = beamVertices[i + 2] + 0.5;
    beamVertices[i] = across * (0.29 + along * 0.71);
    beamVertices[i + 2] = along;
    const edge = (1 - Math.abs(across)) ** 1.4;
    const fade = Math.min(1, along * 9) * (1 - along) ** 1.25;
    beamColors.push(1, 1, 1, edge * fade);
  }
  headlightBeam.setVerticesData('position', beamVertices);
  headlightBeam.setVerticesData('color', beamColors);
  headlightBeam.hasVertexAlpha = true;
  headlightBeam.isPickable = false;
  const beamMaterial = mkMat('player-headlight-beam-material', [0, 0, 0], [0.52, 0.47, 0.34]);
  beamMaterial.disableLighting = true;
  beamMaterial.disableDepthWrite = true;
  beamMaterial.alphaMode = BABYLON.Engine.ALPHA_ADD;
  beamMaterial.alpha = 0;
  headlightBeam.material = beamMaterial;
  headlightBeam.setEnabled(false);
  const beamOrigin = new BABYLON.Vector3();
  const beamTarget = new BABYLON.Vector3();

  function updateHeadlights(vehicle, dayPhase, stormCover) {
    const daylight = Math.max(0, Math.min(1, (Math.sin(dayPhase * Math.PI * 2) + 0.25) / 1.1));
    const intensity = Math.min(1, (1 - daylight) ** 1.5 + stormCover * 0.38);
    if (!vehicle || vehicle.spec.canFly || !vehicle.grounded || intensity < 0.025) {
      headlightBeam.setEnabled(false);
      return;
    }
    const dx = Math.sin(vehicle.rotY);
    const dz = Math.cos(vehicle.rotY);
    const length = 22 + Math.min(Math.abs(vehicle.speed) * 0.16, 7);
    const startX = vehicle.pos.x + dx * vehicle.spec.l * 0.53;
    const startZ = vehicle.pos.z + dz * vehicle.spec.l * 0.53;
    beamOrigin.set(startX, vehicle.pos.y + 0.52, startZ);
    beamTarget.set(startX + dx * length, beamOrigin.y, startZ + dz * length);
    const clear = city.raycastOcclusion(beamOrigin, beamTarget, 0.25, false);
    const distance = Math.hypot(clear.x - startX, clear.z - startZ);
    if (distance < 0.5) {
      headlightBeam.setEnabled(false);
      return;
    }
    const surface = city.getSurfaceHeight(startX, startZ, vehicle.pos.y + 0.25, 0.3);
    const endSurface = city.getSurfaceHeight(clear.x, clear.z, vehicle.pos.y + 0.25, 0.3);
    headlightBeam.position.set(startX, Math.max(0.20, surface + 0.035, vehicle.pos.y + 0.015), startZ);
    headlightBeam.rotation.set(-Math.atan2(endSurface - surface, distance), vehicle.rotY, 0);
    headlightBeam.scaling.set(Math.min(5.1, 1.9 + distance * 0.13), 1, distance);
    beamMaterial.alpha = intensity * 0.5;
    headlightBeam.setEnabled(true);
  }

  function findNearestVehicle(pos, maxDist = 7.5) {
    let best = null, bestD = maxDist;
    for (const v of vehicles) {
      if (Math.abs(v.pos.y - pos.y) > 4.5) continue;
      const d = Math.hypot(v.pos.x - pos.x, v.pos.z - pos.z);
      if (d < bestD) { bestD = d; best = v; }
    }
    return best;
  }

  return {
    vehicles,
    spawnVehicle,
    resprayVehicle,
    damageVehicle,
    setOnVehicleDamaged,
    panicTraffic,
    toggleSiren,
    toggleHeadlights,
    toggleAutopilot,
    bailOut,
    update,
    updateHeadlights,
    findNearestVehicle
  };
}
