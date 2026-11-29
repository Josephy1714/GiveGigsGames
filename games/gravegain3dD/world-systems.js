// GraveGain3dD: Skyline Flying Traffic, Metro-Sec Pursuit Drones, Neon Rain & Pooled 3D VFX
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { WORLD_BOUNDS } from './city-data.js';

const FULL_TURN = Math.PI * 2;

function buildDroneAltitudeProfile(route, city) {
  const samples = Math.ceil(FULL_TURN * Math.max(route.rx, route.rz) / 2.5);
  const heights = Array.from({ length: samples }, (_, i) => {
    const angle = i / samples * FULL_TURN;
    return Math.max(route.y, city.getSurfaceHeight(
      route.x + Math.cos(angle) * route.rx,
      route.z + Math.sin(angle) * route.rz,
      Infinity, 3.3
    ) + 6);
  });

  // Spread each climb and descent along the route so drones clear rooftops gradually.
  const climbPerSample = FULL_TURN * Math.min(route.rx, route.rz) / samples * 0.85;
  return heights.map((height, i) => {
    for (let j = 0; j < samples; j++) {
      const separation = Math.abs(i - j);
      const steps = Math.min(separation, samples - separation);
      height = Math.max(height, heights[j] - steps * climbPerSample);
    }
    return height;
  });
}

export function createWorldSystems(scene, city = null) {
  const mkMat = (name, diff, emis, alpha = 1) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = new BABYLON.Color3(...diff);
    m.emissiveColor = new BABYLON.Color3(...emis);
    m.specularColor = new BABYLON.Color3(0.2, 0.25, 0.3);
    if (alpha < 1) m.alpha = alpha;
    return m;
  };

  const shuttleBody = mkMat('ws-shuttle', [0.14, 0.18, 0.25], [0.05, 0.08, 0.14]);
  const shuttleCyan = mkMat('ws-scyan', [0.15, 0.9, 1.0], [0.2, 0.9, 1.0]);
  const shuttlePink = mkMat('ws-spink', [1.0, 0.35, 0.72], [0.95, 0.25, 0.6]);
  const shuttleGold = mkMat('ws-sgold', [1.0, 0.82, 0.2], [0.95, 0.75, 0.15]);
  const droneBody = mkMat('ws-drone', [0.1, 0.12, 0.18], [0.04, 0.05, 0.09]);
  const droneEye = mkMat('ws-deye', [1.0, 0.18, 0.15], [1.0, 0.18, 0.15]);
  const coneMat = mkMat('ws-cone', [1.0, 0.25, 0.25], [0.95, 0.18, 0.22], 0.22);
  const rainMat = mkMat('ws-rain', [0.55, 0.85, 1.0], [0.45, 0.78, 1.0], 0.45);
  const vfxFire = mkMat('ws-fire', [1.0, 0.48, 0.1], [1.0, 0.42, 0.08]);
  const vfxCyan = mkMat('ws-vcyan', [0.2, 0.95, 1.0], [0.2, 0.95, 1.0]);
  const vfxSmoke = mkMat('ws-smoke', [0.22, 0.24, 0.28], [0.12, 0.08, 0.06], 0.78);

  // ---- 1. Skyline Flying Hover-Traffic (14 aerial shuttles cruising DC air lanes) ----
  const flyers = [];
  const trimMats = [shuttleCyan, shuttlePink, shuttleGold];
  const airLanes = [
    { axis: 'x', coord: 120, y: 42, dir: 1, spd: 26 },
    { axis: 'x', coord: 155, y: 54, dir: -1, spd: 31 },
    { axis: 'x', coord: 20, y: 34, dir: 1, spd: 22 },
    { axis: 'x', coord: -22, y: 46, dir: -1, spd: 25 },
    { axis: 'x', coord: -116, y: 32, dir: 1, spd: 24 },
    { axis: 'z', coord: -118, y: 38, dir: 1, spd: 24 },
    { axis: 'z', coord: 22, y: 48, dir: -1, spd: 28 },
    { axis: 'z', coord: 124, y: 40, dir: 1, spd: 25 }
  ];

  for (let i = 0; i < 14; i++) {
    const lane = airLanes[i % airLanes.length];
    const root = new BABYLON.TransformNode('flyer-' + i, scene);
    const hull = BABYLON.MeshBuilder.CreateBox('fh-' + i, { width: 2.2, height: 1.0, depth: 5.4 }, scene);
    hull.material = shuttleBody;
    hull.parent = root;
    hull.isPickable = false;

    const strip = BABYLON.MeshBuilder.CreateBox('fs-' + i, { width: 2.4, height: 0.26, depth: 4.8 }, scene);
    strip.material = trimMats[i % trimMats.length];
    strip.parent = root;
    strip.isPickable = false;

    const t = -210 + ((i * 63) % 420);
    const x = lane.axis === 'x' ? t : lane.coord + ((i % 2) ? 6 : -6);
    const z = lane.axis === 'z' ? t : lane.coord + ((i % 2) ? 6 : -6);
    const y = lane.y + (i % 3) * 4.5;
    root.position.set(x, y, z);
    root.rotation.y = lane.axis === 'x' ? (lane.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (lane.dir > 0 ? 0 : Math.PI);
    flyers.push({ root, lane, baseY: y, phase: i * 1.1 });
  }

  // Civilian drones use shared geometry and fixed routes across several districts.
  const ambientDrones = [];
  const droneRoutes = [
    { x: -44, z: 12, rx: 64, rz: 15, y: 16, speed: 0.65, count: 8 },
    { x: 47, z: 28, rx: 59, rz: 14, y: 24, speed: -0.58, count: 7 },
    { x: -134, z: 57, rx: 34, rz: 28, y: 29, speed: 0.68, count: 6 },
    { x: -167, z: 119, rx: 35, rz: 35, y: 38, speed: -0.53, count: 5 },
    { x: 21, z: 114, rx: 60, rz: 9, y: 34, speed: 0.52, count: 6 },
    { x: 66, z: 153, rx: 85, rz: 36, y: 68, speed: -0.38, count: 6 },
    { x: 151, z: 37, rx: 30, rz: 32, y: 43, speed: 0.54, count: 5 },
    { x: -61, z: -75, rx: 52, rz: 31, y: 31, speed: -0.48, count: 5 },
    { x: 101, z: -116, rx: 56, rz: 27, y: 46, speed: 0.44, count: 6 },
    { x: -92, z: -150, rx: 62, rz: 32, y: 47, speed: -0.41, count: 6 }
  ];
  const courierCore = BABYLON.MeshBuilder.CreateSphere('ambient-drone-core', { diameter: 1.35, segments: 6 }, scene);
  courierCore.material = droneBody;
  const courierDuct = BABYLON.MeshBuilder.CreateTorus('ambient-drone-duct', {
    diameter: 2.4, thickness: 0.34, tessellation: 10
  }, scene);
  courierDuct.material = shuttleBody;
  const courierLights = trimMats.map((material, index) => {
    const light = BABYLON.MeshBuilder.CreateBox('ambient-drone-lights-' + index, {
      width: 1.75, height: 0.13, depth: 0.48
    }, scene);
    light.material = material;
    return light;
  });
  for (const mesh of [courierCore, courierDuct, ...courierLights]) {
    mesh.isVisible = false;
    mesh.isPickable = false;
  }
  for (const route of droneRoutes) {
    const altitude = city ? buildDroneAltitudeProfile(route, city) : [route.y];
    for (let i = 0; i < route.count; i++) {
      const id = ambientDrones.length;
      const root = new BABYLON.TransformNode('ambient-drone-' + id, scene);
      for (const source of [courierCore, courierDuct, courierLights[id % courierLights.length]]) {
        const part = source.createInstance(source.name + '-' + id);
        part.parent = root;
        part.isVisible = true;
        part.isPickable = false;
      }
      root.setEnabled(false);
      ambientDrones.push({ root, route, altitude, phase: i / route.count * FULL_TURN, height: (i % 3) * 3.6 });
    }
  }

  // ---- 2. Metro-Sec Aerial Pursuit Drones (activate at Wanted 3★-5★) ----
  const drones = [];
  for (let i = 0; i < 4; i++) {
    const root = new BABYLON.TransformNode('drone-' + i, scene);
    const core = BABYLON.MeshBuilder.CreateSphere('dc-' + i, { diameter: 2.2, segments: 10 }, scene);
    core.material = droneBody;
    core.parent = root;
    core.isPickable = false;

    const ring = BABYLON.MeshBuilder.CreateTorus('dr-' + i, { diameter: 3.1, thickness: 0.26, tessellation: 16 }, scene);
    ring.material = shuttleCyan;
    ring.parent = root;
    ring.isPickable = false;

    const eye = BABYLON.MeshBuilder.CreateSphere('de-' + i, { diameter: 0.72, segments: 8 }, scene);
    eye.material = droneEye;
    eye.position.set(0, -0.35, 0.95);
    eye.parent = root;
    eye.isPickable = false;

    const cone = BABYLON.MeshBuilder.CreateCylinder('dcone-' + i, { diameterTop: 0.6, diameterBottom: 7.5, height: 14, tessellation: 12 }, scene);
    cone.material = coneMat;
    cone.position.set(0, -7.2, 0);
    cone.parent = root;
    cone.isPickable = false;

    root.setEnabled(false);
    drones.push({
      root,
      pos: new BABYLON.Vector3(0, 16, 0),
      active: false,
      hp: 85,
      orbitAngle: i * (Math.PI / 2),
      fireCd: 1.5 + i * 0.4
    });
  }

  // ---- 3. Neon Rain Weather System ----
  let rainEnabled = false;
  let activeRainCount = 150;
  let roadWetness = 0;
  let rainCenter = null;
  const rainSpan = 52;
  const rainHalfSpan = rainSpan * 0.5;
  const wrapRainOffset = offset =>
    offset - rainSpan * Math.floor((offset + rainHalfSpan) / rainSpan);
  const rainSrc = BABYLON.MeshBuilder.CreateBox('rain-src', { width: 0.05, height: 1.55, depth: 0.05 }, scene);
  rainSrc.material = rainMat;
  rainSrc.isVisible = false;
  rainSrc.isPickable = false;
  const raindrops = [];
  for (let i = 0; i < 150; i++) {
    const m = rainSrc.createInstance('rd-' + i);
    m.isPickable = false;
    m.setEnabled(false);
    m.rotation.z = 0.14;
    raindrops.push({
      mesh: m,
      ox: (Math.random() - 0.5) * 52,
      oy: Math.random() * 28,
      oz: (Math.random() - 0.5) * 52,
      spd: 24 + Math.random() * 12
    });
  }

  function setRain(on) {
    rainEnabled = !!on;
    rainCenter = null;
    for (let i = 0; i < raindrops.length; i++) raindrops[i].mesh.setEnabled(rainEnabled && i < activeRainCount);
    return rainEnabled;
  }

  function setRainDetail(detail) {
    const count = [150, 125, 100, 78][detail] ?? 150;
    if (count === activeRainCount) return;
    activeRainCount = count;
    if (rainEnabled) {
      for (let i = 0; i < raindrops.length; i++) raindrops[i].mesh.setEnabled(i < activeRainCount);
    }
  }

  // ---- 4. Pooled 3D VFX Burst Particles (Explosions, Sparks, Boost Exhaust, Smoke) ----
  const vfxSrcFire = BABYLON.MeshBuilder.CreateBox('vfx-f', { size: 0.55 }, scene);
  vfxSrcFire.material = vfxFire; vfxSrcFire.isVisible = false; vfxSrcFire.isPickable = false;
  const vfxSrcCyan = BABYLON.MeshBuilder.CreateBox('vfx-c', { size: 0.42 }, scene);
  vfxSrcCyan.material = vfxCyan; vfxSrcCyan.isVisible = false; vfxSrcCyan.isPickable = false;
  const vfxSrcSmoke = BABYLON.MeshBuilder.CreateBox('vfx-s', { size: 0.72 }, scene);
  vfxSrcSmoke.material = vfxSmoke; vfxSrcSmoke.isVisible = false; vfxSrcSmoke.isPickable = false;

  const particles = [];

  function spawnParticle(kind, x, y, z, vx, vy, vz, life, scale = 1, gravity = -12) {
    if (particles.length > 140) return;
    const src = kind === 'cyan' ? vfxSrcCyan : kind === 'smoke' ? vfxSrcSmoke : vfxSrcFire;
    const mesh = src.createInstance('vp');
    mesh.position.set(x, y, z);
    mesh.scaling.setAll(scale);
    mesh.isPickable = false;
    particles.push({ mesh, x, y, z, vx, vy, vz, life, maxLife: life, scale, gravity });
  }

  function spawnExplosion(pos, power = 1) {
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (4 + Math.random() * 14) * power;
      const vy = (5 + Math.random() * 12) * power;
      spawnParticle(i % 3 === 0 ? 'smoke' : 'fire', pos.x, pos.y + 0.9, pos.z, Math.cos(a) * sp, vy, Math.sin(a) * sp, 0.55 + Math.random() * 0.55, (1.1 + Math.random() * 1.4) * power, -16);
    }
  }

  function spawnSparks(pos, kind = 'cyan', count = 6) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 3 + Math.random() * 7;
      spawnParticle(kind, pos.x, pos.y, pos.z, Math.cos(a) * sp, 2 + Math.random() * 5, Math.sin(a) * sp, 0.25 + Math.random() * 0.25, 0.65, -14);
    }
  }

  function spawnSmokePuff(pos) {
    spawnParticle('smoke', pos.x + (Math.random() - 0.5) * 0.8, pos.y + 1.1, pos.z + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 1.2, 3.2 + Math.random() * 1.8, (Math.random() - 0.5) * 1.2, 0.85, 1.15, 0.5);
  }

  function spawnBoostTrail(pos, rotY) {
    const bx = pos.x - Math.sin(rotY) * 2.6;
    const bz = pos.z - Math.cos(rotY) * 2.6;
    spawnParticle('cyan', bx + (Math.random() - 0.5) * 0.6, pos.y + 0.45, bz + (Math.random() - 0.5) * 0.6, -Math.sin(rotY) * 6, 0.6, -Math.cos(rotY) * 6, 0.24, 0.8, 0);
  }

  function spawnDriftSmoke(pos, rotY, width = 2.2) {
    const sin = Math.sin(rotY), cos = Math.cos(rotY);
    const rx = cos, rz = -sin;
    for (const sx of [-1, 1]) {
      const wx = pos.x - sin * 1.65 + rx * sx * (width * 0.42);
      const wz = pos.z - cos * 1.65 + rz * sx * (width * 0.42);
      spawnParticle('smoke', wx, pos.y + 0.22, wz, (Math.random() - 0.5) * 2.2, 1.4 + Math.random() * 1.2, (Math.random() - 0.5) * 2.2, 0.42, 0.72, 1.5);
      if (Math.random() < 0.45) {
        spawnParticle('fire', wx, pos.y + 0.18, wz, -sin * 4 + (Math.random() - 0.5) * 3, 1.8 + Math.random() * 2.2, -cos * 4 + (Math.random() - 0.5) * 3, 0.18, 0.36, -12);
      }
    }
  }

  function spawnMuzzleFlash(pos, dir, kind = 'cyan') {
    for (let i = 0; i < 4; i++) {
      spawnParticle(
        kind,
        pos.x + (Math.random() - 0.5) * 0.14,
        pos.y + (Math.random() - 0.5) * 0.14,
        pos.z + (Math.random() - 0.5) * 0.14,
        dir.x * (6 + Math.random() * 6) + (Math.random() - 0.5) * 2.4,
        dir.y * (6 + Math.random() * 6) + (Math.random() - 0.5) * 2.4,
        dir.z * (6 + Math.random() * 6) + (Math.random() - 0.5) * 2.4,
        0.09 + Math.random() * 0.05,
        0.52,
        0
      );
    }
  }

  function spawnDustBurst(pos, count = 6, spread = 3.5) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const sp = 1.5 + Math.random() * spread;
      spawnParticle('smoke', pos.x + Math.cos(a) * 0.3, pos.y + 0.15, pos.z + Math.sin(a) * 0.3, Math.cos(a) * sp, 1.2 + Math.random() * 1.5, Math.sin(a) * sp, 0.36 + Math.random() * 0.18, 0.65, -3);
    }
  }

  // ---- Frame Update ----
  function update(dt, t, playerPos, wantedLevel, onDroneShot) {
    // 1. Update Skyline Hover-Traffic
    for (const f of flyers) {
      if (f.lane.axis === 'x') {
        f.root.position.x += f.lane.dir * f.lane.spd * dt;
        if (f.root.position.x > WORLD_BOUNDS.maxX + 25) f.root.position.x = WORLD_BOUNDS.minX - 25;
        if (f.root.position.x < WORLD_BOUNDS.minX - 25) f.root.position.x = WORLD_BOUNDS.maxX + 25;
      } else {
        f.root.position.z += f.lane.dir * f.lane.spd * dt;
        if (f.root.position.z > WORLD_BOUNDS.maxZ + 25) f.root.position.z = WORLD_BOUNDS.minZ - 25;
        if (f.root.position.z < WORLD_BOUNDS.minZ - 25) f.root.position.z = WORLD_BOUNDS.maxZ + 25;
      }
      f.root.position.y = f.baseY + Math.sin(t * 1.6 + f.phase) * 0.8;
    }

    for (const drone of ambientDrones) {
      const { root, route, altitude, phase, height } = drone;
      const angle = t * route.speed + phase;
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      const x = route.x + cos * route.rx;
      const z = route.z + sin * route.rz;
      const visible = (x - playerPos.x) ** 2 + (z - playerPos.z) ** 2 < 185 ** 2;
      if (root.isEnabled() !== visible) root.setEnabled(visible);
      if (!visible) continue;
      const cycle = ((angle / FULL_TURN) % 1 + 1) % 1;
      const sample = cycle * altitude.length;
      const index = Math.floor(sample);
      const nextAltitude = altitude[(index + 1) % altitude.length];
      const baseY = altitude[index] + (nextAltitude - altitude[index]) * (sample - index);
      root.position.set(x, baseY + height + Math.sin(angle * 2 + phase) * 2.1, z);
      root.rotation.y = Math.atan2(-sin * route.rx * route.speed, cos * route.rz * route.speed);
      root.rotation.z = Math.sign(route.speed) * (0.10 + 0.06 * Math.sin(angle));
    }

    // 2. Update Metro-Sec Aerial Pursuit Drones (3★ -> 1, 4★ -> 2, 5★ -> 4)
    const desiredDrones = wantedLevel >= 5 ? 4 : wantedLevel === 4 ? 2 : wantedLevel === 3 ? 1 : 0;
    let activeDrones = 0;
    for (const d of drones) if (d.active) activeDrones++;

    for (let i = 0; i < drones.length; i++) {
      const d = drones[i];
      if (!d.active) {
        if (activeDrones < desiredDrones) {
          d.active = true;
          d.hp = 70 + wantedLevel * 10;
          d.orbitAngle = t + i * 1.57;
          d.pos.set(playerPos.x + Math.cos(d.orbitAngle) * 34, 18, playerPos.z + Math.sin(d.orbitAngle) * 34);
          d.root.position.copyFrom(d.pos);
          d.root.setEnabled(true);
          activeDrones++;
        }
        continue;
      }
      if (desiredDrones === 0) {
        d.active = false;
        d.root.setEnabled(false);
        continue;
      }
      d.orbitAngle += dt * (0.75 + i * 0.12);
      const targetX = playerPos.x + Math.cos(d.orbitAngle) * 18;
      const targetZ = playerPos.z + Math.sin(d.orbitAngle) * 18;
      const targetY = 14.5 + Math.sin(t * 2.2 + i) * 1.8;
      d.pos.x += (targetX - d.pos.x) * Math.min(1, dt * 2.4);
      d.pos.y += (targetY - d.pos.y) * Math.min(1, dt * 2.4);
      d.pos.z += (targetZ - d.pos.z) * Math.min(1, dt * 2.4);
      d.root.position.copyFrom(d.pos);
      d.root.rotation.y = Math.atan2(playerPos.x - d.pos.x, playerPos.z - d.pos.z);

      d.fireCd -= dt;
      if (d.fireCd <= 0 && Math.hypot(playerPos.x - d.pos.x, playerPos.z - d.pos.z) < 42) {
        d.fireCd = Math.max(0.85, 2.0 - wantedLevel * 0.22);
        onDroneShot && onDroneShot(d);
      }
    }

    // Wet pavement builds up in the rain and dries gradually after it clears.
    const targetWetness = rainEnabled ? 1 : 0;
    roadWetness += (targetWetness - roadWetness) * (1 - Math.exp(-dt / (rainEnabled ? 4 : 13)));
    if (Math.abs(targetWetness - roadWetness) < 0.001) roadWetness = targetWetness;

    if (rainEnabled) {
      const dx = rainCenter ? playerPos.x - rainCenter.x : 0;
      const dy = rainCenter ? playerPos.y - rainCenter.y : 0;
      const dz = rainCenter ? playerPos.z - rainCenter.z : 0;
      if (!rainCenter) rainCenter = new BABYLON.Vector3();
      rainCenter.copyFrom(playerPos);
      const lowest = Math.max(0.3 - playerPos.y, -8);
      for (let i = 0; i < activeRainCount; i++) {
        const r = raindrops[i];
        r.ox = wrapRainOffset(r.ox + r.spd * 0.14 * dt - dx);
        r.oz = wrapRainOffset(r.oz - dz);
        r.oy -= r.spd * dt + dy;
        if (r.oy < lowest || r.oy > 32) {
          r.oy = 26 + Math.random() * 6;
          r.ox = (Math.random() - 0.5) * rainSpan;
          r.oz = (Math.random() - 0.5) * rainSpan;
        }
        r.mesh.position.set(playerPos.x + r.ox, playerPos.y + r.oy, playerPos.z + r.oz);
      }
    }

    // 4. Update Pooled VFX Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.dispose();
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.15, p.y + p.vy * dt);
      p.z += p.vz * dt;
      const frac = p.life / p.maxLife;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.scaling.setAll(Math.max(0.05, p.scale * frac));
    }
  }

  function nearestAmbientDrone(listener) {
    let closest = null;
    let bestDistance = 42 ** 2;
    for (const drone of ambientDrones) {
      if (!drone.root.isEnabled()) continue;
      const distance = BABYLON.Vector3.DistanceSquared(listener, drone.root.position);
      if (distance < bestDistance) {
        closest = drone.root;
        bestDistance = distance;
      }
    }
    return closest;
  }

  return {
    drones,
    nearestAmbientDrone,
    setRain,
    setRainDetail,
    toggleRain: () => setRain(!rainEnabled),
    isRaining: () => rainEnabled,
    getRoadWetness: () => roadWetness,
    spawnExplosion,
    spawnSparks,
    spawnSmokePuff,
    spawnBoostTrail,
    spawnDriftSmoke,
    spawnMuzzleFlash,
    spawnDustBurst,
    update
  };
}
