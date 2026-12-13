// GraveGain3dD: Skyline Flying Traffic, Metro-Sec Pursuit Drones, Neon Rain & Pooled 3D VFX
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { WORLD_BOUNDS, ROADS } from './city-data.js';

const FULL_TURN = Math.PI * 2;

/** Shared ground sample for ambient movers (birds/wrecks/drones already fold this in). */
export function sampleNavSurface(city, x, z, fromY = 6, radius = 0.55) {
  if (city && typeof city.getSurfaceHeight === 'function') {
    try { return city.getSurfaceHeight(x, z, fromY, radius); } catch { /* fall through */ }
  }
  return 0;
}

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

// Fixed choke points on the six Potomac mag-bridges (derived from ROADS.bridgeZ midpoints).
function buildPotomacBridgeAnchors() {
  const anchors = [];
  for (const road of ROADS) {
    if (road.type !== 'bridge' || !road.bridgeZ || !road.bridgeZ.length) continue;
    const xs = road.points?.[0]?.x ?? road.x1 ?? 0;
    const zSum = road.bridgeZ.reduce((a, z) => a + z, 0);
    anchors.push({
      x: xs,
      z: zSum / road.bridgeZ.length,
      roadId: road.id,
      laneX: xs
    });
  }
  return anchors;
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
  // Slate-teal rain (photoreal civic storm) — less neon cyan streak spam
  const rainMat = mkMat('ws-rain', [0.42, 0.55, 0.68], [0.22, 0.34, 0.46], 0.32);
  const petalMat = mkMat('ws-petal', [0.92, 0.58, 0.68], [0.42, 0.18, 0.28], 0.68);
  const ashMat = mkMat('ws-ash', [0.52, 0.42, 0.30], [0.24, 0.15, 0.08], 0.52);
  const ionMat = mkMat('ws-ion', [0.32, 0.78, 0.82], [0.18, 0.55, 0.62], 0.55);
  const pollenMat = mkMat('ws-pollen', [0.90, 0.86, 0.52], [0.42, 0.38, 0.14], 0.45);
  const birdMat = mkMat('ws-bird', [0.12, 0.14, 0.18], [0.04, 0.05, 0.08]);
  const vfxFire = mkMat('ws-fire', [1.0, 0.48, 0.1], [1.0, 0.42, 0.08]);
  const vfxCyan = mkMat('ws-vcyan', [0.2, 0.95, 1.0], [0.2, 0.95, 1.0]);
  const vfxSmoke = mkMat('ws-smoke', [0.22, 0.24, 0.28], [0.12, 0.08, 0.06], 0.78);
  const vfxBlood = mkMat('ws-blood', [0.55, 0.04, 0.06], [0.42, 0.02, 0.04]);
  const bloodDecalMat = mkMat('ws-blood-decal', [0.42, 0.03, 0.05], [0.18, 0.01, 0.02], 0.82);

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
  // Aviation strobe: shared-source blinkers so distant couriers read as
  // aircraft (double-flash white), not sky smudges. Scaled per-instance.
  const strobeMat = mkMat('ws-strobe', [1, 1, 1], [2.2, 2.2, 2.4]);
  const courierStrobe = BABYLON.MeshBuilder.CreateSphere('ambient-drone-strobe', { diameter: 0.55, segments: 6 }, scene);
  courierStrobe.material = strobeMat;
  courierStrobe.isVisible = false;
  courierStrobe.isPickable = false;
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
      const strobe = courierStrobe.createInstance('ambient-drone-strobe-' + id);
      strobe.parent = root;
      strobe.position.set(0, 1.05, 0);
      strobe.isVisible = true;
      strobe.isPickable = false;
      root.setEnabled(false);
      ambientDrones.push({ root, route, altitude, phase: i / route.count * FULL_TURN, height: (i % 3) * 3.6, strobe });
    }
  }

  // ---- 2. Metro-Sec Aerial Pursuit Drones (activate at Wanted 3★-5★) ----
  const DRONE_COUNT = 2;
  const DRONE_DISPATCH_DELAY = 8;
  const DRONE_REINFORCEMENT_DELAY = 14;
  const DRONE_LAUNCH_DISTANCE = 160;
  const DRONE_CRUISE_SPEED = 9;
  const DRONE_HOVER_DISTANCE = 33;
  const DRONE_FIRE_DISTANCE = 43;
  let droneDispatchTimer = DRONE_DISPATCH_DELAY;
  const drones = [];
  for (let i = 0; i < DRONE_COUNT; i++) {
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

    const cone = BABYLON.MeshBuilder.CreateCylinder('dcone-' + i, {
      diameterTop: 0.55, diameterBottom: 8.2, height: 15, tessellation: 12
    }, scene);
    cone.material = coneMat;
    cone.position.set(0, -7.5, 0);
    cone.parent = root;
    cone.isPickable = false;

    // Pooled search SpotLight — world-updated each frame (perf: off at tier >= 2).
    const spot = new BABYLON.SpotLight('drone-spot-' + i,
      new BABYLON.Vector3(0, 12, 0), new BABYLON.Vector3(0, -1, 0.15),
      Math.PI / 4.2, 3, scene);
    spot.diffuse = new BABYLON.Color3(1.0, 0.22, 0.2);
    spot.specular = new BABYLON.Color3(0.9, 0.85, 0.85);
    spot.intensity = 0;
    spot.setEnabled(false);

    root.setEnabled(false);
    drones.push({
      root,
      core,
      ring,
      eye,
      cone,
      spot,
      pos: new BABYLON.Vector3(0, 16, 0),
      active: false,
      hp: 85,
      hovering: false,
      fireCd: 1.2,
      phase: i * 1.57,
      ringSpin: 0
    });
  }

  // ---- 3. Neon Rain Weather System ----
  // Diet: ambient density follows the renderScale quality tier (main.js forwards
  // the index via setRainDetail). Caps index [full, high, balanced, performance].
  let rainEnabled = false;
  let activeRainCount = 150;
  let qualityTier = 0;
  const BIRD_CAPS = [28, 20, 12, 6];
  const WISP_CAPS = [48, 36, 24, 12];
  const birdCap = () => BIRD_CAPS[qualityTier] ?? 28;
  const wispCap = () => WISP_CAPS[qualityTier] ?? 48;
  let roadWetness = 0;
  let rainCenter = null;
  const rainSpan = 52;
  const rainHalfSpan = rainSpan * 0.5;
  const wrapRainOffset = offset =>
    offset - rainSpan * Math.floor((offset + rainHalfSpan) / rainSpan);
  const rainSrc = BABYLON.MeshBuilder.CreateBox('rain-src', { width: 0.08, height: 1.55, depth: 0.08 }, scene);
  rainSrc.material = rainMat;
  rainSrc.isVisible = false;
  rainSrc.isPickable = false;
  rainSrc.setEnabled(false);
  rainSrc.doNotSyncBoundingInfo = true;
  rainSrc.freezeWorldMatrix();
  const raindrops = [];
  let rainSeq = 0;
  // Limit mesh allocation and disposal when rain or quality changes.
  const WEATHER_MESH_BATCH = 12;
  function resizeRainPool(n) {
    n = Math.max(raindrops.length - WEATHER_MESH_BATCH, Math.min(n, raindrops.length + WEATHER_MESH_BATCH));
    while (raindrops.length < n) {
      const m = rainSrc.createInstance('rd-' + (rainSeq++ % 1024));
      m.isPickable = false;
      m.rotation.z = 0.14;
      m.setEnabled(true);
      raindrops.push({
        mesh: m,
        ox: (Math.random() - 0.5) * 52,
        oy: Math.random() * 28,
        oz: (Math.random() - 0.5) * 52,
        spd: 24 + Math.random() * 12
      });
    }
    while (raindrops.length > n) {
      const slot = raindrops.pop();
      try { slot.mesh.dispose(); } catch { /* already gone */ }
    }
  }

  function setRain(on) {
    const next = !!on;
    if (rainEnabled === next) return next;
    rainEnabled = next;
    rainCenter = null;
    if (!next) {
      for (const r of raindrops) r.mesh.setEnabled(false);
      for (const splash of splashes) splash.mesh.setEnabled(false);
    }
    return next;
  }

  // ---- Ambient flock birds (near-camera flock loops) ----
  const birds = [];
  const birdSrc = BABYLON.MeshBuilder.CreateBox('ws-bird-src', { width: 0.55, height: 0.08, depth: 0.22 }, scene);
  birdSrc.material = birdMat;
  birdSrc.isVisible = false;
  birdSrc.isPickable = false;
  birdSrc.setEnabled(false);
  birdSrc.doNotSyncBoundingInfo = true;
  birdSrc.freezeWorldMatrix();
  let birdSeq = 0;
  // Birds are sized to the quality-tier cap: shrinking the tier disposes the
  // surplus instead of parking disabled 'ws-bird-*' meshes in the scene.
  function ensureBirdPool(n) {
    while (birds.length < n) {
      const m = birdSrc.createInstance('ws-bird-' + (birdSeq++ % 1024));
      m.isPickable = false;
      m.setEnabled(true);
      birds.push({
        mesh: m,
        phase: Math.random() * FULL_TURN,
        radius: 18 + Math.random() * 40,
        height: 10 + Math.random() * 22,
        speed: 0.55 + Math.random() * 0.55,
        ox: (Math.random() - 0.5) * 80,
        oz: (Math.random() - 0.5) * 80
      });
    }
    while (birds.length > n) {
      const slot = birds.pop();
      try { slot.mesh.dispose(); } catch { /* already gone */ }
    }
  }
  ensureBirdPool(birdCap());

  // ---- District weather wisps (petals / ash / ion / pollen) ----
  const biasMat = {
    blossom_petals: petalMat,
    clear_pollen: pollenMat,
    ash_amber: ashMat,
    ion_sparks: ionMat
  };
  const wispSrc = BABYLON.MeshBuilder.CreateBox('ws-wisp-src', { size: 0.28 }, scene);
  wispSrc.material = petalMat;
  wispSrc.isVisible = false;
  wispSrc.isPickable = false;
  wispSrc.setEnabled(false);
  wispSrc.doNotSyncBoundingInfo = true;
  wispSrc.freezeWorldMatrix();
  const wisps = [];
  let wispSeq = 0;
  // Wisps only exist while a weather bias is active, sized to the tier cap.
  function ensureWispPool(n) {
    while (wisps.length < n) {
      const m = wispSrc.createInstance('ws-wisp-' + (wispSeq++ % 1024));
      m.isPickable = false;
      m.setEnabled(true);
      wisps.push({
        mesh: m,
        ox: (Math.random() - 0.5) * 56,
        oy: Math.random() * 18,
        oz: (Math.random() - 0.5) * 56,
        spd: 1.2 + Math.random() * 2.4,
        phase: Math.random() * FULL_TURN
      });
    }
    while (wisps.length > n) {
      const slot = wisps.pop();
      try { slot.mesh.dispose(); } catch { /* already gone */ }
    }
  }
  let activeBias = 'clear';

  function setWeatherBias(bias) {
    activeBias = bias || 'clear';
    const mat = biasMat[activeBias] || null;
    const on = !!mat;
    if (on) {
      wispSrc.material = mat;
      ensureWispPool(wispCap());
      for (const w of wisps) w.mesh.setEnabled(true);
    } else {
      for (const w of wisps) { try { w.mesh.setEnabled(false); } catch { /* ignore */ } }
      ensureWispPool(0);
    }
  }

  // Diet: trim ambient pools to the tier cap so the per-frame loops never
  // re-enable parked meshes — surplus instances are disposed, not disabled.
  function applyAmbientCaps() {
    ensureBirdPool(birdCap());
    if (biasMat[activeBias]) ensureWispPool(wispCap());
    else ensureWispPool(0);
  }

  function setRainDetail(detail) {
    const count = [150, 125, 100, 78][detail] ?? 150;
    qualityTier = Math.max(0, Math.min(3, detail | 0));
    applyAmbientCaps();
    if (count === activeRainCount) return;
    activeRainCount = count;
  }

  // ---- Slice 8: pooled neon-rain splash quads (near-camera only, <= 40m) ----
  // Flat ground quads that flicker where streaks land. Positions are always
  // recycled within 30m of the camera, so nothing ever renders past 40m.
  const splashMat = mkMat('ws-splash', [0.52, 0.66, 0.76], [0.32, 0.48, 0.58], 0.42);
  const splashSrc = BABYLON.MeshBuilder.CreateGround('rd-splash-src', { width: 0.6, height: 0.6 }, scene);
  splashSrc.material = splashMat;
  splashSrc.isVisible = false;
  splashSrc.isPickable = false;
  splashSrc.setEnabled(false);
  splashSrc.doNotSyncBoundingInfo = true;
  splashSrc.freezeWorldMatrix();
  const SPLASH_CAP = 24;
  const splashes = [];
  let splashSeq = 0;
  function resizeSplashPool(n) {
    n = Math.max(splashes.length - WEATHER_MESH_BATCH, Math.min(n, splashes.length + WEATHER_MESH_BATCH));
    while (splashes.length < n) {
      const m = splashSrc.createInstance('rd-splash-' + (splashSeq++ % 1024));
      m.isPickable = false;
      m.setEnabled(true);
      splashes.push({
        mesh: m,
        ox: (Math.random() - 0.5) * 60,
        oz: (Math.random() - 0.5) * 60,
        life: Math.random() * 0.35,
        maxLife: 0.35
      });
    }
    while (splashes.length > n) {
      const slot = splashes.pop();
      try { slot.mesh.dispose(); } catch { /* already gone */ }
    }
  }

  function updateSplashes(dt, playerPos, camPos) {
    const cx = camPos ? camPos.x : playerPos.x;
    const cz = camPos ? camPos.z : playerPos.z;
    for (const s of splashes) {
      if (!rainEnabled) continue;
      if (!s.mesh.isEnabled()) s.mesh.setEnabled(true);
      s.life -= dt;
      if (s.life <= 0) {
        s.life = s.maxLife = 0.22 + Math.random() * 0.22;
        // Recycle strictly within 30m of the camera (never past 40m).
        const a = Math.random() * Math.PI * 2;
        const r = 4 + Math.random() * 26;
        s.ox = Math.cos(a) * r;
        s.oz = Math.sin(a) * r;
      }
      const frac = Math.max(0, s.life / s.maxLife);
      s.mesh.position.set(cx + s.ox, playerPos.y + 0.08, cz + s.oz);
      s.mesh.scaling.set(0.5 + (1 - frac) * 1.6, 1, 0.5 + (1 - frac) * 1.6);
    }
    splashMat.alpha = rainEnabled ? 0.28 + roadWetness * 0.22 : 0;
  }

  // ---- 4. Pooled 3D VFX Burst Particles (Explosions, Sparks, Boost Exhaust, Smoke, Blood) ----
  const vfxSrcFire = BABYLON.MeshBuilder.CreateBox('vfx-f', { size: 0.55 }, scene);
  vfxSrcFire.material = vfxFire; vfxSrcFire.isVisible = false; vfxSrcFire.isPickable = false;
  vfxSrcFire.setEnabled(false); vfxSrcFire.doNotSyncBoundingInfo = true; vfxSrcFire.freezeWorldMatrix();
  const vfxSrcCyan = BABYLON.MeshBuilder.CreateBox('vfx-c', { size: 0.42 }, scene);
  vfxSrcCyan.material = vfxCyan; vfxSrcCyan.isVisible = false; vfxSrcCyan.isPickable = false;
  vfxSrcCyan.setEnabled(false); vfxSrcCyan.doNotSyncBoundingInfo = true; vfxSrcCyan.freezeWorldMatrix();
  const vfxSrcSmoke = BABYLON.MeshBuilder.CreateBox('vfx-s', { size: 0.72 }, scene);
  vfxSrcSmoke.material = vfxSmoke; vfxSrcSmoke.isVisible = false; vfxSrcSmoke.isPickable = false;
  vfxSrcSmoke.setEnabled(false); vfxSrcSmoke.doNotSyncBoundingInfo = true; vfxSrcSmoke.freezeWorldMatrix();
  const vfxSrcBlood = BABYLON.MeshBuilder.CreateBox('vfx-b', { size: 0.28 }, scene);
  vfxSrcBlood.material = vfxBlood; vfxSrcBlood.isVisible = false; vfxSrcBlood.isPickable = false;
  vfxSrcBlood.setEnabled(false); vfxSrcBlood.doNotSyncBoundingInfo = true; vfxSrcBlood.freezeWorldMatrix();

  // Ground blood splatters — recycled pool, linger longer than burst particles.
  const bloodDecalSrc = BABYLON.MeshBuilder.CreateGround('vfx-blood-decal-src', { width: 1, height: 1 }, scene);
  bloodDecalSrc.material = bloodDecalMat;
  bloodDecalSrc.isVisible = false;
  bloodDecalSrc.isPickable = false;
  bloodDecalSrc.setEnabled(false);
  bloodDecalSrc.doNotSyncBoundingInfo = true;
  bloodDecalSrc.freezeWorldMatrix();
  const BLOOD_DECAL_CAP = 36;
  const bloodDecals = [];
  let bloodDecalSeq = 0;
  let bloodDecalCursor = 0;

  // ---- Slice 8: single pooled VFX free-list (cap 72 live, shared muzzle pool) ----
  // One free-list across the vfxFire/vfxCyan/vfxSmoke/vfxBlood mats; dead slots are
  // recycled via setEnabled(false). Gunfire/blood outranks explosions/smoke when full
  // (only a kind-mismatched steal disposes its single instance to rebuild it).
  const VFX_CAP = 72;
  const vfxLive = [];
  const vfxFree = [];
  let vfxSeq = 0;
  const vfxSrcFor = (kind) =>
    kind === 'cyan' ? vfxSrcCyan
      : kind === 'smoke' ? vfxSrcSmoke
        : kind === 'blood' ? vfxSrcBlood
          : vfxSrcFire;

  function vfxAcquire(kind) {
    for (let i = vfxFree.length - 1; i >= 0; i--) {
      if (vfxFree[i].kind === kind) return vfxFree.splice(i, 1)[0];
    }
    if (vfxLive.length + vfxFree.length < VFX_CAP) {
      const mesh = vfxSrcFor(kind).createInstance('vp-' + (vfxSeq++ % 512));
      mesh.isPickable = false;
      return { mesh, kind };
    }
    return null;
  }

  function vfxEvictForGunfire() {
    // Steal the oldest non-priority slot (smoke/explosion) so gunfire/blood stays live.
    for (let i = 0; i < vfxLive.length; i++) {
      if (!vfxLive[i].gunfire) return vfxLive.splice(i, 1)[0];
    }
    return vfxLive.length ? vfxLive.shift() : null;
  }

  function spawnParticle(kind, x, y, z, vx, vy, vz, life, scale = 1, gravity = -12) {
    const k = kind === 'cyan' ? 'cyan'
      : kind === 'smoke' ? 'smoke'
        : kind === 'blood' ? 'blood'
          : 'fire';
    // Priority: short-lived cyan tracers/muzzle, plus blood combat spray.
    const gunfire = k === 'cyan' || k === 'blood' || (k === 'fire' && life <= 0.3);
    let slot = vfxAcquire(k);
    if (!slot) {
      if (!gunfire) return; // explosions/smoke drop when the pool is full.
      slot = vfxEvictForGunfire();
      if (!slot) return;
      slot.mesh.dispose();
      const mesh = vfxSrcFor(k).createInstance('vp-' + (vfxSeq++ % 512));
      mesh.isPickable = false;
      slot = { mesh, kind: k };
    }
    slot.mesh.setEnabled(true);
    slot.mesh.position.set(x, y, z);
    slot.mesh.scaling.setAll(scale);
    slot.mesh.isPickable = false;
    slot.x = x; slot.y = y; slot.z = z;
    slot.vx = vx; slot.vy = vy; slot.vz = vz;
    slot.life = life; slot.maxLife = life;
    slot.scale = scale; slot.gravity = gravity;
    slot.gunfire = gunfire;
    vfxLive.push(slot);
  }

  // Idle VFX meshes used to pile up as disabled 'vp-*' objects in the
  // inspector. Keep a small hot free-list; dispose the rest outright.
  const VFX_IDLE_CAP = 16;
  function vfxRelease(i) {
    const slot = vfxLive.splice(i, 1)[0];
    if (vfxFree.length >= VFX_IDLE_CAP) {
      try { slot.mesh.dispose(); } catch { /* already gone */ }
      return;
    }
    slot.mesh.setEnabled(false);
    vfxFree.push(slot);
  }

  const particles = vfxLive;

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

  const wrecks = [];
  const WRECK_CAP = 12;
  const WRECK_LIFETIME = 100;
  const WRECK_BURN_TIME = 32;
  const WRECK_SMOKE_TIME = 55;
  const scorchedMetal = mkMat('wreck-charred-metal', [0.075, 0.058, 0.052], [0.024, 0.016, 0.012]);
  const exposedMetal = mkMat('wreck-exposed-metal', [0.23, 0.15, 0.11], [0.025, 0.015, 0.009]);
  const flameCore = mkMat('wreck-flame-core', [1, 0.72, 0.18], [1, 0.72, 0.18]);

  function makeVehicleWreck() {
    const root = new BABYLON.TransformNode(`vehicle-wreck-${wrecks.length}`, scene);
    const part = (name, material, x, y, z, width, height, depth) => {
      const mesh = BABYLON.MeshBuilder.CreateBox('wreck-' + name, { width, height, depth }, scene);
      mesh.parent = root;
      mesh.material = material;
      mesh.position.set(x, y, z);
      mesh.isPickable = false;
      return mesh;
    };
    part('chassis', scorchedMetal, 0, 0.3, -0.02, 0.92, 0.38, 0.96);
    part('roof', scorchedMetal, 0, 0.86, -0.13, 0.61, 0.08, 0.48).rotation.z = -0.17;
    part('engine', exposedMetal, 0, 0.53, 0.26, 0.55, 0.29, 0.3);
    part('hood', scorchedMetal, 0, 0.68, 0.38, 0.79, 0.09, 0.27).rotation.x = -0.42;
    const husks = [], pods = [];
    for (const side of [-1, 1]) {
      part('roof-pillar', exposedMetal, side * 0.28, 0.66, -0.3, 0.055, 0.41, 0.055).rotation.z = side * 0.16;
      part('sill', exposedMetal, side * 0.47, 0.32, -0.04, 0.08, 0.17, 0.76);
      for (const axle of [-0.3, 0.29]) {
        const wheel = BABYLON.MeshBuilder.CreateCylinder('wreck-wheel', { diameter: 1, height: 1, tessellation: 8 }, scene);
        wheel.material = scorchedMetal;
        wheel.parent = root;
        wheel.isPickable = false;
        wheel.position.set(side * 0.42, 0.25, axle);
        wheel.rotation.z = side * 1.4;
        wheel.scaling.set(0.23, 0.14, 0.15);
        husks.push(wheel);
      }
      pods.push(part('repulsor', scorchedMetal, side * 0.56, 0.23, 0, 0.22, 0.24, 0.65));
    }
    const fire = new BABYLON.TransformNode('wreck-fire', scene);
    fire.parent = root;
    const flames = [];
    for (let i = 0; i < 6; i++) {
      const mesh = BABYLON.MeshBuilder.CreateCylinder('wreck-flame', { diameterTop: 0, diameterBottom: 0.28, height: 1, tessellation: 4 }, scene);
      mesh.parent = fire;
      mesh.material = i % 2 === 0 ? vfxFire : flameCore;
      mesh.isPickable = false;
      mesh.position.x = (i % 3 - 1) * 0.24;
      mesh.position.z = i < 3 ? 0.26 : -0.19;
      flames.push(mesh);
    }
    return { root, husks, pods, fire, flames, collider: null, active: false };
  }

  function clearVehicleWreck(wreck) {
    if (wreck.collider) city.removeOBB(wreck.collider);
    wreck.collider = null;
    wreck.active = false;
    wreck.root.setEnabled(false);
  }

  function spawnVehicleWreck(vehicle) {
    let wreck = wrecks.find((slot) => !slot.active);
    if (!wreck && wrecks.length < WRECK_CAP) {
      wreck = makeVehicleWreck();
      wrecks.push(wreck);
    }
    if (!wreck) {
      wreck = wrecks.reduce((oldest, slot) => slot.age > oldest.age ? slot : oldest);
      clearVehicleWreck(wreck);
    }
    const { root } = wreck;
    const { w, h, l, canFly } = vehicle.spec;
    root.position.copyFrom(vehicle.pos);
    root.rotation.set(0.05, vehicle.rotY, -0.09);
    root.scaling.set(w, h, l);
    for (const wheel of wreck.husks) wheel.setEnabled(!canFly);
    for (const pod of wreck.pods) pod.setEnabled(!!canFly);
    wreck.age = 0;
    wreck.smokeTimer = 0;
    wreck.vy = Math.min(0, vehicle.vy || 0);
    wreck.settled = false;
    wreck.active = true;
    wreck.fire.setEnabled(true);
    root.setEnabled(true);
  }

  function updateVehicleWrecks(dt, time, playerPos) {
    for (const wreck of wrecks) {
      if (!wreck.active) continue;
      wreck.age += dt;
      if (wreck.age >= WRECK_LIFETIME) {
        clearVehicleWreck(wreck);
        continue;
      }
      const { position, scaling, rotation } = wreck.root;
      if (!wreck.settled) {
        const ground = city?.getSurfaceHeight(position.x, position.z, position.y, 0.32, 0.04) ?? 0;
        wreck.vy -= 24 * dt;
        position.y = Math.max(ground, position.y + wreck.vy * dt);
        if (position.y <= ground) {
          wreck.settled = true;
          if (city) wreck.collider = city.addOBB(position.x, position.z, scaling.x * 0.46, scaling.z * 0.47,
            rotation.y, ground, ground + scaling.y * 0.65, { kind: 'vehicle_wreck', vaultable: false });
        }
      }
      const burning = wreck.age < WRECK_BURN_TIME;
      wreck.fire.setEnabled(burning);
      if (BABYLON.Vector3.DistanceSquared(position, playerPos) > 105 ** 2) continue;
      if (burning) {
        const burn = Math.max(0.25, 1 - wreck.age / WRECK_BURN_TIME);
        for (let i = 0; i < wreck.flames.length; i++) {
          const flame = wreck.flames[i];
          const flicker = 0.63 + 0.33 * Math.sin(time * (13 + i) + i * 2.7);
          const height = (0.36 + burn * 1.02) * flicker;
          flame.position.y = 0.54 + height * 0.5;
          flame.scaling.set(0.6 + burn * 0.5, height, (0.6 + burn * 0.5) * scaling.x / scaling.z);
          flame.rotation.z = 0.24 * Math.sin(time * 8 + i);
        }
      }
      if (wreck.age >= WRECK_SMOKE_TIME) continue;
      wreck.smokeTimer -= dt;
      if (wreck.smokeTimer > 0) continue;
      wreck.smokeTimer = burning ? 0.23 : 0.65;
      spawnParticle('smoke', position.x + (Math.random() - 0.5) * scaling.x, position.y + scaling.y * 0.9,
        position.z + (Math.random() - 0.5) * scaling.z * 0.4, 0.65, 1.7 + Math.random(), 0.35, 1.7, 1.4, 0.2);
      if (burning) spawnParticle('fire', position.x, position.y + scaling.y, position.z, Math.random() - 0.5, 2.5, 0.4, 0.5, 0.37, -2);
    }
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

  // Directional arterial spray + mist. intensity 0.6 = graze, 1 = hit, 1.6+ = kill.
  function spawnBloodBurst(pos, dirX = 0, dirZ = 0, intensity = 1) {
    const len = Math.hypot(dirX, dirZ);
    const nx = len > 0.01 ? dirX / len : (Math.random() - 0.5);
    const nz = len > 0.01 ? dirZ / len : (Math.random() - 0.5);
    const count = Math.max(4, Math.round(7 + intensity * 10));
    const y = (pos.y ?? 0) + 1.05;
    for (let i = 0; i < count; i++) {
      const cone = (Math.random() - 0.5) * (0.9 + intensity * 0.35);
      const cx = nx * Math.cos(cone) - nz * Math.sin(cone);
      const cz = nx * Math.sin(cone) + nz * Math.cos(cone);
      const sp = (2.2 + Math.random() * 7.5) * (0.7 + intensity * 0.55);
      const vy = (1.2 + Math.random() * 5.5) * (0.55 + intensity * 0.5);
      spawnParticle(
        'blood',
        pos.x + (Math.random() - 0.5) * 0.22,
        y + (Math.random() - 0.5) * 0.35,
        pos.z + (Math.random() - 0.5) * 0.22,
        cx * sp + (Math.random() - 0.5) * 1.8,
        vy,
        cz * sp + (Math.random() - 0.5) * 1.8,
        0.28 + Math.random() * 0.42,
        0.28 + Math.random() * 0.55 * intensity,
        -22
      );
    }
    // Kill/heavy hits leave a ground puddle under the body + a few forward streaks.
    if (intensity >= 0.85) {
      spawnBloodDecal(pos.x, pos.z, 0.55 + intensity * 0.55);
      const streakN = intensity >= 1.35 ? 3 : 1;
      for (let s = 0; s < streakN; s++) {
        const d = 0.55 + s * 0.7 + Math.random() * 0.45;
        spawnBloodDecal(pos.x + nx * d, pos.z + nz * d, 0.35 + Math.random() * 0.45 * intensity);
      }
    }
  }

  function spawnBloodDecal(x, z, scale = 0.8) {
    let slot;
    if (bloodDecals.length < BLOOD_DECAL_CAP) {
      const mesh = bloodDecalSrc.createInstance('bd-' + (bloodDecalSeq++ % 256));
      mesh.isPickable = false;
      slot = { mesh, life: 0, maxLife: 1, sx: 1, sz: 1 };
      bloodDecals.push(slot);
    } else {
      slot = bloodDecals[bloodDecalCursor % bloodDecals.length];
      bloodDecalCursor = (bloodDecalCursor + 1) % bloodDecals.length;
    }
    const sc = Math.max(0.35, scale) * (0.85 + Math.random() * 0.35);
    slot.life = slot.maxLife = 9 + Math.random() * 7;
    slot.sx = sc;
    slot.sz = sc * (0.55 + Math.random() * 0.7);
    slot.mesh.setEnabled(true);
    slot.mesh.position.set(x, 0.06 + Math.random() * 0.02, z);
    slot.mesh.rotation.y = Math.random() * Math.PI * 2;
    slot.mesh.scaling.set(slot.sx, 1, slot.sz);
  }

  function updateBloodDecals(dt) {
    for (const d of bloodDecals) {
      if (d.life <= 0) { d.mesh.setEnabled(false); continue; }
      d.life -= dt;
      const frac = Math.max(0, d.life / d.maxLife);
      if (frac <= 0) { d.mesh.setEnabled(false); continue; }
      // Hold size most of the life, then shrink away in the last ~30%.
      const fade = frac > 0.3 ? 1 : frac / 0.3;
      d.mesh.scaling.set(d.sx * fade, 1, d.sz * fade);
      d.mesh.setEnabled(true);
    }
  }

  // ---- Slice 8: 2 pooled headlight SpotLights + translucent cones (alpha 0.20) ----
  // Slot 0 follows the player vehicle, slot 1 the nearest cop car. Reuses the
  // existing shuttle/drone palette; no new imports.
  const headConeMat = mkMat('ws-headcone', [1.0, 0.95, 0.82], [1.0, 0.92, 0.72], 0.14);
  headConeMat.disableLighting = true;
  headConeMat.disableDepthWrite = true;
  headConeMat.backFaceCulling = false;
  try { headConeMat.alphaMode = BABYLON.Engine.ALPHA_ADD; } catch { /* older bundles */ }
  const headSpots = [];
  const headCones = [];
  for (let i = 0; i < 2; i++) {
    const spot = new BABYLON.SpotLight('ws-headlight-' + i,
      new BABYLON.Vector3(0, -10, 0), new BABYLON.Vector3(0, -1, 0.2),
      Math.PI / 3.4, 2, scene);
    spot.diffuse = new BABYLON.Color3(1.0, 0.95, 0.82);
    spot.specular = new BABYLON.Color3(1.0, 1.0, 1.0);
    spot.intensity = 0;
    const cone = BABYLON.MeshBuilder.CreateCylinder('vfx-headcone-' + i, {
      diameterTop: 0.5, diameterBottom: 4.2, height: 9, tessellation: 10
    }, scene);
    cone.material = headConeMat;
    cone.isPickable = false;
    cone.renderingGroupId = 1;
    cone.setEnabled(false);
    headSpots.push(spot);
    headCones.push(cone);
  }

  // Duck-typed: works with player/cop vehicle objects ({ pos: Vector3, rotY }).
  function updateHeadlights(playerVeh, copVeh, daylight = 0.5) {
    const night = 1 - Math.max(0, Math.min(1, daylight));
    const on = night > 0.25 ? Math.min(1, (night - 0.25) * 2) : 0;
    const pair = [playerVeh, copVeh];
    for (let i = 0; i < 2; i++) {
      const v = pair[i];
      const spot = headSpots[i];
      const cone = headCones[i];
      if (!v || !v.pos || on <= 0) {
        spot.intensity = 0;
        cone.setEnabled(false);
        continue;
      }
      const rotY = v.rotY || 0;
      const fx = Math.sin(rotY);
      const fz = Math.cos(rotY);
      const py = v.pos.y || 0;
      spot.position.set(v.pos.x + fx * 2.2, py + 1.2, v.pos.z + fz * 2.2);
      spot.direction.set(fx, -0.18, fz);
      spot.intensity = 0.4 + 1.6 * on;
      cone.setEnabled(true);
      cone.position.set(v.pos.x + fx * 6.2, Math.max(0.6, py + 0.4), v.pos.z + fz * 6.2);
      cone.rotation.set(Math.PI / 2 - 0.18, rotY, 0);
    }
    return on;
  }

  // ---- Slice 8: Potomac bridge energy barricades (Metro-Sec choke points) ----
  const bridgeAnchors = buildPotomacBridgeAnchors();
  const potomacBarricades = [];
  const bridgeSurfaceY = (x, z) => {
    if (city && typeof city.getSurfaceHeight === 'function') {
      return Math.max(0.85, city.getSurfaceHeight(x, z, 0.85, 1.2));
    }
    return 1.05;
  };
  for (let i = 0; i < bridgeAnchors.length; i++) {
    const anchor = bridgeAnchors[i];
    const root = new BABYLON.TransformNode('potomac-barricade-' + i, scene);
    const y = bridgeSurfaceY(anchor.x, anchor.z);
    root.position.set(anchor.x, y, anchor.z);
    // Span east-west across the bridge deck (bridges run N-S).
    root.rotation.y = Math.PI / 2;

    const bar = BABYLON.MeshBuilder.CreateBox('drone-roadblock-' + i, {
      width: 10.5, height: 1.15, depth: 0.62
    }, scene);
    bar.material = i % 2 ? droneBody : shuttleBody;
    bar.parent = root;
    bar.isPickable = false;

    const strip = BABYLON.MeshBuilder.CreateBox('drone-roadblock-eye-' + i, {
      width: 10.7, height: 0.2, depth: 0.66
    }, scene);
    strip.material = i % 3 === 2 ? droneEye : shuttleCyan;
    strip.position.y = 0.52;
    strip.parent = root;
    strip.isPickable = false;

    const pillarL = BABYLON.MeshBuilder.CreateBox('drone-rb-pil-l-' + i, {
      width: 0.38, height: 3.4, depth: 0.38
    }, scene);
    pillarL.material = shuttleBody;
    pillarL.position.set(-5.1, 1.8, 0);
    pillarL.parent = root;
    pillarL.isPickable = false;

    const pillarR = pillarL.clone('drone-rb-pil-r-' + i);
    pillarR.position.x = 5.1;
    pillarR.parent = root;

    const field = BABYLON.MeshBuilder.CreateBox('drone-rb-field-' + i, {
      width: 9.6, height: 2.85, depth: 0.12
    }, scene);
    field.material = ionMat;
    field.position.y = 1.65;
    field.parent = root;
    field.isPickable = false;

    root.setEnabled(false);
    potomacBarricades.push({
      root,
      bar,
      strip,
      field,
      anchor,
      sparkCd: 0.8 + i * 0.22,
      deployed: false
    });
  }

  let roadblockPulse = 0;

  function barricadeHeatActive(heatState, wantedLevel) {
    if (wantedLevel < 4) return false;
    if (heatState === 'clean' || heatState === 'evaded') return false;
    if (heatState === 'pursuit') return true;
    if (wantedLevel >= 5 && (heatState === 'search' || heatState === 'witnessed')) return true;
    return wantedLevel >= 4 && heatState === 'search';
  }

  function updateRoadblocks(playerPos, heatState, wantedLevel, t = 0, dt = 0.016) {
    const siege = barricadeHeatActive(heatState, wantedLevel);
    roadblockPulse = siege ? 0.5 + 0.5 * Math.sin(t * 5.4) : 0;
    ionMat.alpha = siege ? 0.42 + roadblockPulse * 0.28 : 0.7;

    if (!siege) {
      for (const b of potomacBarricades) {
        b.deployed = false;
        b.root.setEnabled(false);
      }
      return false;
    }

    const wantAll = wantedLevel >= 5;
  // 4★: four nearest bridges; 5★: all six Potomac mag-bridges.
    const ranked = potomacBarricades
      .map((b, idx) => {
        const dx = playerPos.x - b.anchor.x;
        const dz = playerPos.z - b.anchor.z;
        return { b, idx, d2: dx * dx + dz * dz };
      })
      .sort((a, c) => a.d2 - c.d2);

    const showCount = wantAll ? ranked.length : Math.min(4, ranked.length);
    const showSet = new Set(ranked.slice(0, showCount).map(r => r.idx));

    for (let i = 0; i < potomacBarricades.length; i++) {
      const b = potomacBarricades[i];
      const on = showSet.has(i);
      b.deployed = on;
      b.root.setEnabled(on);
      if (!on) continue;
      const y = bridgeSurfaceY(b.anchor.x, b.anchor.z);
      b.root.position.y = y;
      b.field.scaling.y = 0.85 + roadblockPulse * 0.22;
      b.strip.position.y = 0.52 + Math.sin(t * 8 + i) * 0.03;
      b.sparkCd -= dt;
      if (b.sparkCd <= 0 && (playerPos.x - b.anchor.x) ** 2 + (playerPos.z - b.anchor.z) ** 2 < 140 ** 2) {
        b.sparkCd = 1.4 + Math.random() * 2.2;
        const fx = b.anchor.x + (Math.random() - 0.5) * 8;
        const fz = b.anchor.z + (Math.random() - 0.5) * 2;
        spawnSparks(new BABYLON.Vector3(fx, y + 1.7, fz), 'cyan', 2);
      }
    }
    return true;
  }

  // Pooled scratch: the single caller consumes rows synchronously each frame,
  // so no per-frame array/object garbage. Never retain the return value.
  const barricadeScratch = [];
  function getActiveBridgeBarricades() {
    let n = 0;
    for (const b of potomacBarricades) {
      if (!b.deployed) continue;
      let row = barricadeScratch[n];
      if (!row) row = barricadeScratch[n] = {};
      row.x = b.anchor.x;
      row.z = b.anchor.z;
      row.y = b.root.position.y;
      row.halfW = 5.4;
      row.halfD = 0.85;
      row.rotY = Math.PI / 2;
      row.roadId = b.anchor.roadId;
      n++;
    }
    barricadeScratch.length = n;
    return barricadeScratch;
  }

  // ---- Frame Update ----
  // ctx (6th, optional): heatState string ('clean'|'witnessed'|'pursuit'|
  // 'search'|'evaded') or an object carrying heatState. Backward compatible:
  // main.js already passes state.heatState positionally; older 5-arg calls
  // fall back to the wanted-int ladder.
  function update(dt, t, playerPos, wantedLevel, onDroneShot, ctx = undefined) {
    const heatState = typeof ctx === 'string' ? ctx : (ctx && ctx.heatState);
    const weatherBias = (ctx && typeof ctx === 'object' && ctx.weatherBias) ? ctx.weatherBias : null;
    if (weatherBias && weatherBias !== activeBias) setWeatherBias(weatherBias);
    else if (!weatherBias && activeBias !== 'clear' && activeBias !== 'neon_rain') setWeatherBias('clear');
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
      const { root, route, altitude, phase, height, strobe } = drone;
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
      // Double-flash aviation strobe (offset per drone so the skyline sparkles).
      if (strobe) {
        const cyc = (t * 1.1 + phase * 2.39) % 1;
        const flash = cyc < 0.05 ? 1 : (cyc > 0.11 && cyc < 0.17 ? 0.85 : 0.1);
        strobe.scaling.setAll(flash);
      }
    }

    // Dispatch air support only after sustained high heat. Reinforcements
    // fly in one at a time and hold their position to aim and fire.
    const airSupport = !heatState || heatState === 'pursuit' || heatState === 'search';
    const desiredDrones = !airSupport || wantedLevel < 3 ? 0 : wantedLevel >= 5 ? 2 : 1;
    const mayFire = !heatState || heatState === 'pursuit';
    const beamHeat = mayFire ? 1 : 0.72;
    coneMat.alpha = mayFire ? 0.34 : 0.26;
    const useDroneSpots = qualityTier < 2;
    let activeDrones = 0;
    for (const drone of drones) if (drone.active) activeDrones++;
    if (!desiredDrones) droneDispatchTimer = DRONE_DISPATCH_DELAY;
    else droneDispatchTimer = Math.max(0, droneDispatchTimer - dt);

    for (let i = drones.length - 1; i >= 0 && activeDrones > desiredDrones; i--) {
      const drone = drones[i];
      if (!drone.active) continue;
      drone.active = false;
      drone.root.setEnabled(false);
      activeDrones--;
    }
    if (activeDrones < desiredDrones && droneDispatchTimer <= 0) {
      const drone = drones.find((slot) => !slot.active);
      const heading = Math.atan2(-playerPos.x, -playerPos.z) + (Math.random() - 0.5) * 1.8;
      const x = playerPos.x + Math.sin(heading) * DRONE_LAUNCH_DISTANCE;
      const z = playerPos.z + Math.cos(heading) * DRONE_LAUNCH_DISTANCE;
      const ground = city?.getSurfaceHeight(x, z, Infinity, 2) ?? 0;
      drone.pos.set(x, Math.max(ground + 10, playerPos.y + 16, 22), z);
      drone.root.position.copyFrom(drone.pos);
      drone.root.setEnabled(true);
      drone.active = true;
      drone.hp = 70 + wantedLevel * 12;
      drone.hovering = false;
      drone.fireCd = 1.2;
      droneDispatchTimer = DRONE_REINFORCEMENT_DELAY;
    }

    for (const d of drones) {
      if (!d.active) {
        d.spot.intensity = 0;
        if (d.spot.isEnabled()) d.spot.setEnabled(false);
        continue;
      }

      const dx = playerPos.x - d.pos.x;
      const dz = playerPos.z - d.pos.z;
      const distH = Math.hypot(dx, dz);
      if (distH > DRONE_FIRE_DISTANCE || Math.abs(d.pos.y - playerPos.y) > 28) d.hovering = false;
      const travel = Math.min(DRONE_CRUISE_SPEED * dt, Math.max(0, distH - DRONE_HOVER_DISTANCE));
      if (!d.hovering) {
        const nx = distH > 0 ? dx / distH : 0;
        const nz = distH > 0 ? dz / distH : 0;
        const x = d.pos.x + nx * travel;
        const z = d.pos.z + nz * travel;
        const roof = city?.getSurfaceHeight(x + nx * 6, z + nz * 6, Infinity, 2) ?? 0;
        const altitude = Math.max(roof + 6, playerPos.y + (mayFire ? 12 : 17), 12);
        d.pos.x = x;
        d.pos.z = z;
        d.pos.y += Math.max(-5 * dt, Math.min(5 * dt, altitude - d.pos.y));
        if (distH <= DRONE_HOVER_DISTANCE + 0.25 && Math.abs(d.pos.y - playerPos.y) <= 28) {
          d.hovering = true;
          d.fireCd = 1.2;
        }
      }
      d.root.position.copyFrom(d.pos);
      d.root.rotation.y = Math.atan2(dx, dz);
      d.root.rotation.x = d.hovering ? 0 : 0.08;

      const beamScale = beamHeat * (0.72 + Math.min(1, 42 / Math.max(8, distH)) * 0.45);
      if (d.cone) d.cone.scaling.set(beamScale, 1, beamScale);
      if (d.ring) {
        d.ringSpin += dt * (2.8 + wantedLevel * 0.35);
        d.ring.rotation.y = d.ringSpin;
        d.ring.rotation.x = Math.sin(t * 2.4 + d.phase) * 0.16;
      }
      if (d.eye) {
        const pulse = 0.78 + 0.22 * Math.sin(t * 11 + d.phase);
        d.eye.scaling.setAll(pulse);
      }

      if (d.spot && useDroneSpots) {
        const night = heatState === 'pursuit' || heatState === 'search';
        const spotPow = night ? (0.35 + wantedLevel * 0.22) * (0.4 + Math.min(1, 55 / Math.max(10, distH))) : 0;
        const nextIntensity = spotPow * (0.85 + beamHeat * 0.25);
        d.spot.intensity = nextIntensity;
        if (nextIntensity > 0.005) {
          if (!d.spot.isEnabled?.()) d.spot.setEnabled(true);
          d.spot.position.set(d.pos.x, d.pos.y - 0.4, d.pos.z);
          const tx = playerPos.x - d.pos.x;
          const ty = (playerPos.y + 0.6) - d.pos.y;
          const tz = playerPos.z - d.pos.z;
          const len = Math.hypot(tx, ty, tz) || 1;
          d.spot.direction.set(tx / len, ty / len, tz / len);
          d.spot.angle = heatState === 'pursuit' ? Math.PI / 4.5 : Math.PI / 5.2;
        } else if (d.spot.isEnabled?.()) {
          d.spot.setEnabled(false);
        }
      } else if (d.spot) {
        d.spot.intensity = 0;
        if (d.spot.isEnabled?.()) d.spot.setEnabled(false);
      }

      if (mayFire && d.hovering) d.fireCd -= dt;
      if (mayFire && d.hovering && d.fireCd <= 0) {
        d.fireCd = 2.4;
        spawnMuzzleFlash(d.pos, new BABYLON.Vector3(
          playerPos.x - d.pos.x, playerPos.y - d.pos.y, playerPos.z - d.pos.z
        ).normalize(), 'fire');
        onDroneShot && onDroneShot(d);
      }
    }

    // Wet pavement builds up in the rain and dries gradually after it clears.
    const targetWetness = rainEnabled ? 1 : 0;
    roadWetness += (targetWetness - roadWetness) * (1 - Math.exp(-dt / (rainEnabled ? 4 : 13)));
    if (Math.abs(targetWetness - roadWetness) < 0.001) roadWetness = targetWetness;

    resizeRainPool(rainEnabled ? activeRainCount : 0);
    resizeSplashPool(rainEnabled ? SPLASH_CAP : 0);
    if (rainEnabled) {
      const dx = rainCenter ? playerPos.x - rainCenter.x : 0;
      const dy = rainCenter ? playerPos.y - rainCenter.y : 0;
      const dz = rainCenter ? playerPos.z - rainCenter.z : 0;
      if (!rainCenter) rainCenter = new BABYLON.Vector3();
      rainCenter.copyFrom(playerPos);
      const lowest = Math.max(0.3 - playerPos.y, -8);
      for (const r of raindrops) {
        if (!r.mesh.isEnabled()) r.mesh.setEnabled(true);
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

    // Ambient birds flock near the camera (diet: iterate only the tier cap)
    for (let i = 0; i < birdCap(); i++) {
      const b = birds[i];
      const ang = t * b.speed + b.phase;
      const x = playerPos.x + b.ox + Math.cos(ang) * b.radius;
      const z = playerPos.z + b.oz + Math.sin(ang) * b.radius;
      const y = playerPos.y + b.height + Math.sin(ang * 2.2) * 1.6;
      const visible = (x - playerPos.x) ** 2 + (z - playerPos.z) ** 2 < 120 ** 2;
      if (b.mesh.isEnabled() !== visible) b.mesh.setEnabled(visible);
      if (!visible) continue;
      b.mesh.position.set(x, y, z);
      b.mesh.rotation.y = ang + Math.PI * 0.5;
      b.mesh.scaling.x = 0.55 + Math.abs(Math.sin(t * 14 + b.phase)) * 0.55;
    }

    // District weather wisps (petals / ash / ion / pollen; diet: tier cap)
    if (biasMat[activeBias]) {
      for (let i = 0; i < wispCap(); i++) {
        const w = wisps[i];
        w.oy += (Math.sin(t + w.phase) * 0.4 - 0.15) * dt;
        w.ox += Math.cos(t * 0.4 + w.phase) * w.spd * dt;
        w.oz += Math.sin(t * 0.35 + w.phase) * w.spd * 0.7 * dt;
        if (w.oy < 0.4 || w.oy > 22 || Math.abs(w.ox) > 32 || Math.abs(w.oz) > 32) {
          w.oy = 4 + Math.random() * 12;
          w.ox = (Math.random() - 0.5) * 50;
          w.oz = (Math.random() - 0.5) * 50;
        }
        w.mesh.position.set(playerPos.x + w.ox, playerPos.y + w.oy, playerPos.z + w.oz);
        w.mesh.rotation.y = t * 1.5 + w.phase;
        w.mesh.scaling.setAll(0.35 + (activeBias === 'ion_sparks' ? 0.4 : 0.2) * Math.abs(Math.sin(t * 3 + w.phase)));
      }
    }

    // Slice 8: near-camera splash quads + high-heat roadblocks.
    const camPos = scene.activeCamera ? scene.activeCamera.position : null;
    updateSplashes(dt, playerPos, camPos);
    updateRoadblocks(playerPos, heatState, wantedLevel, t, dt);

    // 4. Update Pooled VFX Particles (free-list recycle) + lingering blood puddles
    updateVehicleWrecks(dt, t, playerPos);
    updateBloodDecals(dt);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        // Blood droplets that hit the floor leave a tiny ground mark.
        if (p.kind === 'blood' && p.y <= 0.22 && Math.random() < 0.35) {
          spawnBloodDecal(p.x, p.z, 0.22 + Math.random() * 0.28);
        }
        vfxRelease(i);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.12, p.y + p.vy * dt);
      p.z += p.vz * dt;
      // Blood sticks and smears once it hits the pavement.
      if (p.kind === 'blood' && p.y <= 0.14) {
        p.vx *= 0.55;
        p.vz *= 0.55;
        p.vy = Math.min(p.vy, 0);
      }
      const frac = p.life / p.maxLife;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.scaling.setAll(Math.max(0.05, p.scale * frac));
    }
  }

  function damageDrone(drone, dmg, onDestroyed) {
    if (!drone || !drone.active) return false;
    drone.hp -= dmg;
    spawnSparks(drone.pos, 'cyan', 4);
    if (drone.hp <= 0) {
      drone.active = false;
      drone.root.setEnabled(false);
      spawnExplosion(drone.pos, 1.25);
      onDestroyed && onDestroyed(drone);
      return true;
    }
    return false;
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
    potomacBarricades,
    damageDrone,
    nearestAmbientDrone,
    getActiveBridgeBarricades,
    setRain,
    setRainDetail,
    setWeatherBias,
    toggleRain: () => setRain(!rainEnabled),
    isRaining: () => rainEnabled,
    getRoadWetness: () => roadWetness,
    spawnExplosion,
    spawnVehicleWreck,
    spawnSparks,
    spawnSmokePuff,
    spawnBoostTrail,
    spawnDriftSmoke,
    spawnMuzzleFlash,
    spawnDustBurst,
    spawnBloodBurst,
    spawnBloodDecal,
    updateHeadlights,
    updateRoadblocks,
    update,
    VFX_CAP
  };
}
