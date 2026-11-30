// GraveGain3dD: 2847 Atmospheric Graphics Engine (100% verified babylon-arena.js exports)
// Atmospheric Sky, Celestial Sun/Moon, Twinkling Starfield, Dual Orbital Mega-Rings & Station Pods,
// Spaceport Tether Climber, Ionospheric Aurora, Horizon Mega-Citadel, Curved Water Shimmers & ACES Post-Processing
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { getPotomacCenterZ, TIDAL_BASIN, REFLECTING_POOL } from './city-data.js';
import { ACES_EXPOSURE, ACES_CONTRAST, computeDaylight, computeSunsetFactor } from './lighting-curves.js';
import { upgradeEnvironmentMaterials, updateEnvironmentMaterials } from './env-materials.js';

export function createAtmosphericSky(scene, options = {}) {
  const mkEmissive = (name, rgb, alpha = 1) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.emissiveColor = new BABYLON.Color3(...rgb);
    m.diffuseColor = new BABYLON.Color3(0, 0, 0);
    m.specularColor = new BABYLON.Color3(0, 0, 0);
    m.disableLighting = true;
    if (alpha < 1) m.alpha = alpha;
    return m;
  };

  // City materials already exist (main awaits detailReady before calling us).
  const envMats = upgradeEnvironmentMaterials(scene, { qualityTier: options.qualityTier || 0 });

  // Horizon haze — photoreal civic dusk slate-teal (no purple glow)
  const horizonMat = mkEmissive('sky-horizon-mat', [0.18, 0.36, 0.52], 0.26);
  horizonMat.backFaceCulling = false;
  const horizonRing = BABYLON.MeshBuilder.CreateCylinder('sky-horizon', {
    diameterTop: 2260,
    diameterBottom: 2320,
    height: 280,
    tessellation: 32,
    sideOrientation: 2
  }, scene);
  horizonRing.material = horizonMat;
  horizonRing.position.set(0, 44, 0);
  horizonRing.isPickable = false;
  horizonRing.applyFog = false;

  // Distant Horizon Mega-Citadel Silhouette Ring (outer ring arcologies on the 2847 horizon)
  const citadelMat = mkEmissive('horizon-citadel-mat', [0.06, 0.14, 0.24], 0.72);
  const citadelSrc = BABYLON.MeshBuilder.CreateBox('citadel-src', { size: 1 }, scene);
  citadelSrc.material = citadelMat;
  citadelSrc.isVisible = false;
  citadelSrc.setEnabled(false);
  citadelSrc.doNotSyncBoundingInfo = true;
  citadelSrc.freezeWorldMatrix();
  citadelSrc.isPickable = false;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const dist = 335 + (i % 3) * 14;
    const h = 38 + ((i * 29) % 55);
    const w = 14 + (i % 4) * 6;
    const c = citadelSrc.createInstance('hc-' + i);
    c.position.set(Math.cos(a) * dist, h * 0.5 - 4, Math.sin(a) * dist);
    c.scaling.set(w, h, w);
    c.rotation.y = -a;
    c.isPickable = false;
    c.freezeWorldMatrix();
  }

  // Celestial Sun / Moon — warmer civic dusk disk, cooler lunar fill (less billboard glow)
  const sunMat = mkEmissive('celestial-orb', [1.0, 0.88, 0.58]);
  const sunOrb = BABYLON.MeshBuilder.CreateSphere('sun-orb', { diameter: 22, segments: 14 }, scene);
  sunOrb.material = sunMat;
  sunOrb.isPickable = false;

  const haloMat = mkEmissive('celestial-halo', [1.0, 0.68, 0.32], 0.20);
  const sunHalo = BABYLON.MeshBuilder.CreateSphere('sun-halo', { diameter: 40, segments: 12 }, scene);
  sunHalo.material = haloMat;
  sunHalo.isPickable = false;
  sunOrb.applyFog = false;
  sunHalo.applyFog = false;

  // Pale civic moon + soft halo opposite the sun.
  const moonMat = mkEmissive('lunar-orb', [0.78, 0.84, 0.94]);
  moonMat.diffuseColor = new BABYLON.Color3(0.78, 0.84, 0.94);
  const moonOrb = BABYLON.MeshBuilder.CreateSphere('moon-orb', { diameter: 16, segments: 14 }, scene);
  moonOrb.material = moonMat;
  moonOrb.isPickable = false;
  moonOrb.applyFog = false;
  const moonHaloMat = mkEmissive('lunar-halo', [0.42, 0.56, 0.78], 0.14);
  const moonHalo = BABYLON.MeshBuilder.CreateSphere('moon-halo', { diameter: 28, segments: 12 }, scene);
  moonHalo.material = moonHaloMat;
  moonHalo.isPickable = false;
  moonHalo.applyFog = false;

  // Drifting cloud deck — soft slate-white, lower alpha so sky reads through
  const cloudMat = mkEmissive('cloud-mat', [0.72, 0.78, 0.88], 0.34);
  const cloudSrc = BABYLON.MeshBuilder.CreateBox('cloud-src', { size: 1 }, scene);
  cloudSrc.material = cloudMat;
  cloudSrc.isVisible = false;
  cloudSrc.setEnabled(false);
  cloudSrc.doNotSyncBoundingInfo = true;
  cloudSrc.freezeWorldMatrix();
  cloudSrc.isPickable = false;
  const clouds = [];
  for (let i = 0; i < 24; i++) {
    const r1 = ((i * 2654435761) >>> 0) / 4294967296;
    const r2 = ((i * 40503 + 7) % 1000) / 1000;
    const r3 = ((i * 1283 + 31) % 1000) / 1000;
    const m = cloudSrc.createInstance('cl-' + i);
    m.isPickable = false;
    const sx = 60 + r1 * 70;
    m.scaling.set(sx, 3 + r2 * 4, 22 + r3 * 22);
    m.position.set(-900 + r2 * 1800, 170 + (i % 5) * 18 + r3 * 10, -900 + r1 * 1800);
    clouds.push({ mesh: m, speed: 1.5 + r2 * 2.5 });
  }

  // Dual orbital mega-rings — muted teal / amber steel (quieter emissive)
  const orbRingMat1 = mkEmissive('orbital-ring-mat-1', [0.22, 0.58, 0.68], 0.14);
  const orbRing1 = BABYLON.MeshBuilder.CreateTorus('earth-orbital-ring-1', {
    diameter: 640,
    thickness: 2.8,
    tessellation: 64
  }, scene);
  orbRing1.material = orbRingMat1;
  orbRing1.position.set(0, 104, -30);
  orbRing1.rotation.x = Math.PI * 0.34;
  orbRing1.rotation.z = 0.22;
  orbRing1.isPickable = false;

  // Second ring: warm amber steel — satire civic infrastructure, not violet glow
  const orbRingMat2 = mkEmissive('orbital-ring-mat-2', [0.62, 0.50, 0.30], 0.11);
  const orbRing2 = BABYLON.MeshBuilder.CreateTorus('earth-orbital-ring-2', {
    diameter: 580,
    thickness: 1.9,
    tessellation: 64
  }, scene);
  orbRing2.material = orbRingMat2;
  orbRing2.position.set(0, 118, -22);
  orbRing2.rotation.x = Math.PI * 0.38;
  orbRing2.rotation.z = -0.18;
  orbRing2.isPickable = false;

  // 16 Instanced Orbital Station Pods riding the Primary 2847 Mega-Ring
  const podMat = mkEmissive('orbital-pod-mat', [0.65, 0.94, 1.0], 0.9);
  const podSrc = BABYLON.MeshBuilder.CreateBox('orb-pod-src', { width: 7.5, height: 3.2, depth: 12 }, scene);
  podSrc.material = podMat;
  podSrc.isVisible = false;
  podSrc.setEnabled(false);
  podSrc.doNotSyncBoundingInfo = true;
  podSrc.freezeWorldMatrix();
  podSrc.isPickable = false;
  const orbPods = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const pod = podSrc.createInstance('orb-pod-' + i);
    pod.position.set(Math.cos(a) * 320, 0, Math.sin(a) * 320);
    pod.rotation.y = -a;
    pod.isPickable = false;
    pod.parent = orbRing1;
    orbPods.push(pod);
  }

  // Thin ionospheric band — muted teal, very low alpha (atmosphere, not neon sign)
  const auroraMat = mkEmissive('aurora-mat', [0.14, 0.48, 0.46], 0.05);
  auroraMat.backFaceCulling = false;
  const auroraRing = BABYLON.MeshBuilder.CreateCylinder('ionosphere-aurora', {
    diameterTop: 610,
    diameterBottom: 670,
    height: 75,
    tessellation: 32,
    sideOrientation: 2
  }, scene);
  auroraRing.material = auroraMat;
  auroraRing.position.set(0, 195, 0);
  auroraRing.isPickable = false;

  // Distant Orbital Elevator Tether + Climber Beacon rising from Pad 420 Spaceport (158, -167)
  const tetherMat = mkEmissive('space-tether-mat', [0.28, 0.9, 1.0], 0.24);
  const tether = BABYLON.MeshBuilder.CreateCylinder('space-tether', {
    diameterTop: 0.9,
    diameterBottom: 3.4,
    height: 360,
    tessellation: 10
  }, scene);
  tether.material = tetherMat;
  tether.position.set(158, 180, -167);
  tether.isPickable = false;

  const climberMat = mkEmissive('tether-climber-mat', [1.0, 0.78, 0.24], 0.92);
  const climber = BABYLON.MeshBuilder.CreateSphere('tether-climber', { diameter: 5.5, segments: 10 }, scene);
  climber.material = climberMat;
  climber.position.set(158, 70, -167);
  climber.isPickable = false;

  // Twinkling 3D Starfield (80 instanced high-altitude stars visible at dusk & night)
  const starMat = mkEmissive('star-mat', [0.85, 0.95, 1.0], 0.85);
  const starSrc = BABYLON.MeshBuilder.CreateBox('star-src', { size: 1.4 }, scene);
  starSrc.material = starMat;
  starSrc.isVisible = false;
  starSrc.setEnabled(false);
  starSrc.doNotSyncBoundingInfo = true;
  starSrc.freezeWorldMatrix();
  starSrc.isPickable = false;
  const stars = [];
  for (let i = 0; i < 80; i++) {
    const a = (i / 80) * Math.PI * 2 + (i % 7) * 0.13;
    const elev = 0.28 + ((i * 37) % 100) / 145;
    const dist = 340;
    const st = starSrc.createInstance('st-' + i);
    st.position.set(Math.cos(a) * Math.cos(elev) * dist, Math.sin(elev) * dist + 30, Math.sin(a) * Math.cos(elev) * dist);
    const baseScale = 0.7 + (i % 4) * 0.35;
    st.scaling.setAll(baseScale);
    st.isPickable = false;
    stars.push({ mesh: st, base: baseScale, phase: i * 0.71 });
  }

  // Landmark shafts — civic teal / amber / bone, quieter so they don't flatten the night
  const beams = [
    { x: 0, z: 0, h: 170, d: 3.2, rgb: [0.28, 0.58, 0.64] },
    { x: 158, z: 0, h: 145, d: 3.6, rgb: [0.82, 0.64, 0.34] },
    { x: -146, z: 0, h: 115, d: 2.8, rgb: [0.36, 0.56, 0.70] },
    { x: -46, z: -97, h: 95, d: 2.4, rgb: [0.68, 0.54, 0.38] }
  ].map((b, idx) => {
    const bm = mkEmissive('skybeam-' + idx, b.rgb, 0.07);
    const mesh = BABYLON.MeshBuilder.CreateCylinder('beam-' + idx, {
      diameterTop: b.d * 2.1,
      diameterBottom: b.d,
      height: b.h,
      tessellation: 12
    }, scene);
    mesh.material = bm;
    mesh.position.set(b.x, b.h * 0.5 + 14, b.z);
    mesh.isPickable = false;
    return { mesh, mat: bm, baseAlpha: 0.07 };
  });

  // Soft specular water glints (pool / basin / Potomac) — less neon, more sun-catch
  const shimmerMat = mkEmissive('water-shimmer', [0.62, 0.78, 0.88], 0.22);
  const shimmerSrc = BABYLON.MeshBuilder.CreateBox('shimmer-src', { width: 1, height: 0.04, depth: 0.35 }, scene);
  shimmerSrc.material = shimmerMat;
  shimmerSrc.isVisible = false;
  shimmerSrc.setEnabled(false);
  shimmerSrc.doNotSyncBoundingInfo = true;
  shimmerSrc.freezeWorldMatrix();
  shimmerSrc.isPickable = false;
  const shimmers = [];
  for (let i = 0; i < 32; i++) {
    const m = shimmerSrc.createInstance('sh-' + i);
    m.isPickable = false;
    if (i < 9) {
      // Reflecting Pool (x: -108..-28, z: -5.5..5.5)
      const x = REFLECTING_POOL.x0 + 6 + i * 8.0;
      const z = ((i % 3) - 1) * 3.0;
      m.position.set(x, 0.19, z);
      m.scaling.set(4.5, 1, 1);
      shimmers.push({ mesh: m, baseX: x, zOff: z, mode: 'pool', phase: i * 0.9, span: 4.5 });
    } else if (i < 14) {
      // Tidal Basin (-46, -78)
      const k = i - 9;
      const ang = (k / 5) * Math.PI * 2;
      const x = TIDAL_BASIN.x + Math.cos(ang) * 14;
      const z = TIDAL_BASIN.z + Math.sin(ang) * 14;
      m.position.set(x, 0.18, z);
      m.scaling.set(4.8, 1, 1.1);
      shimmers.push({ mesh: m, baseX: x, zOff: z, mode: 'basin', phase: i * 1.1, span: 3.5 });
    } else {
      // Curved Potomac River
      const k = i - 14;
      const x = -210 + k * 24;
      const zOff = ((k % 3) - 1) * 5.0;
      const z = getPotomacCenterZ(x) + zOff;
      m.position.set(x, 0.09, z);
      m.scaling.set(10, 1, 1.4);
      shimmers.push({ mesh: m, baseX: x, zOff, mode: 'potomac', phase: i * 0.85, span: 12 });
    }
  }

  // Occasional meteors streaking across the night sky.
  const meteorMat = mkEmissive('meteor-mat', [0.85, 0.95, 1.0], 0.9);
  const meteors = [];
  for (let i = 0; i < 3; i++) {
    const m = BABYLON.MeshBuilder.CreateBox('meteor-' + i, { width: 0.5, height: 0.5, depth: 7 }, scene);
    m.material = meteorMat;
    m.isPickable = false;
    m.setEnabled(false);
    m.applyFog = false;
    meteors.push({ mesh: m, life: 0, vx: 0, vy: 0, vz: 0 });
  }
  let nextMeteor = 8;

  // High cirrus layer drifting against the low deck.
  const cirrusMat = mkEmissive('cirrus-mat', [0.7, 0.78, 0.92], 0.16);
  const cirrusSrc = BABYLON.MeshBuilder.CreateBox('cirrus-src', { size: 1 }, scene);
  cirrusSrc.material = cirrusMat;
  cirrusSrc.isVisible = false;
  cirrusSrc.setEnabled(false);
  cirrusSrc.doNotSyncBoundingInfo = true;
  cirrusSrc.freezeWorldMatrix();
  cirrusSrc.isPickable = false;
  const cirrus = [];
  for (let i = 0; i < 10; i++) {
    const r1 = ((i * 2654435761 + 11) >>> 0) / 4294967296;
    const r2 = ((i * 40503 + 101) % 1000) / 1000;
    const m = cirrusSrc.createInstance('cir-' + i);
    m.isPickable = false;
    m.scaling.set(120 + r1 * 130, 2 + r2 * 2.5, 34 + r1 * 30);
    m.position.set(-900 + r2 * 1800, 300 + (i % 4) * 22 + r1 * 14, -900 + r1 * 1800);
    cirrus.push({ mesh: m, speed: -(1.1 + r2 * 1.4) });
  }

  // Drone-towed advertising barges: flying billboards for 2847 goods.
  // Each barge = dark tug + glowing canvas-text banner, circling the skyline.
  const AD_COPY = [
    { brand: 'NECTAR-COLA ZERO-G', sub: 'Sip in every direction', bg: '#0f5c6b', fg: '#e8fbff' },
    { brand: 'LUNAR TIMESHARES', sub: 'Own a crater. From Cr99/mo', bg: '#0e7490', fg: '#e8fbff' },
    { brand: 'CHROME-DOC 24HR', sub: 'Walk in broken. Leave upgraded.', bg: '#15803d', fg: '#f2fff5' },
    { brand: 'GRIDBUSTER CELLS', sub: 'Blackouts fear us', bg: '#b45309', fg: '#fff7ed' },
    { brand: "PAY'N'CLOAK", sub: 'Disappear. Legally*', bg: '#1e3a4c', fg: '#e8fbff' }
  ];
  const barges = [];
  for (let i = 0; i < AD_COPY.length; i++) {
    const ad = AD_COPY[i];
    const tex = new BABYLON.DynamicTexture('adtex-' + i, { width: 512, height: 128 }, scene, true);
    const g2d = tex.getContext();
    g2d.fillStyle = ad.bg;
    g2d.fillRect(0, 0, 512, 128);
    g2d.fillStyle = 'rgba(255,255,255,0.16)';
    g2d.fillRect(0, 0, 512, 10);
    g2d.fillRect(0, 118, 512, 10);
    g2d.textAlign = 'center';
    g2d.fillStyle = ad.fg;
    g2d.font = 'bold 42px sans-serif';
    g2d.fillText(ad.brand, 256, 58);
    g2d.font = '26px sans-serif';
    g2d.fillText(ad.sub, 256, 96);
    tex.update();
    tex.hasAlpha = false;
    const bannerMat = new BABYLON.StandardMaterial('adbanner-mat-' + i, scene);
    // NOTE: emissiveTexture renders blank-white in this engine build
    // (verified headless); unlit diffuseTexture carries the ad copy.
    
    bannerMat.diffuseTexture = tex;
    bannerMat.emissiveTexture = tex;
    bannerMat.diffuseColor = new BABYLON.Color3(1, 1, 1);
    bannerMat.useAlphaFromDiffuseTexture = false;
    bannerMat.emissiveColor = new BABYLON.Color3(0, 0, 0);
    bannerMat.specularColor = new BABYLON.Color3(0, 0, 0);
    bannerMat.disableLighting = true;
    bannerMat.backFaceCulling = false;
    const banner = BABYLON.MeshBuilder.CreatePlane('adbanner-' + i, { width: 30, height: 7.5 }, scene);
    banner.material = bannerMat;
    banner.billboardMode = BABYLON.AbstractMesh?.BILLBOARDMODE_Y ?? BABYLON.Mesh?.BILLBOARDMODE_Y ?? 2;
    banner.isPickable = false;
    banner.applyFog = false;
    const tugMat = mkEmissive('adtug-mat-' + i, [0.12, 0.14, 0.2]);
    const tug = BABYLON.MeshBuilder.CreateBox('adtug-' + i, { width: 4, height: 1.2, depth: 1.6 }, scene);
    tug.material = tugMat;
    tug.isPickable = false;
    tug.applyFog = false;
    for (let s = -1; s <= 1; s += 2) {
      const lampMat = mkEmissive('adtug-lamp-' + i + (s < 0 ? 'L' : 'R'), s < 0 ? [1.0, 0.15, 0.15] : [0.2, 1.0, 0.4]);
      const lamp = BABYLON.MeshBuilder.CreateSphere('adtug-lamp-' + i + '_' + s, { diameter: 0.45, segments: 6 }, scene);
      lamp.material = lampMat;
      lamp.position.set(s * 2.1, 0.75, 0);
      lamp.isPickable = false;
      lamp.applyFog = false;
      lamp.parent = tug;
    }
    barges.push({
      banner, tug,
      cx: [0, 220, -260, 120, -120][i],
      cz: [60, 200, 120, -260, -180][i],
      r: [300, 220, 260, 340, 200][i],
      y: [62, 74, 55, 82, 66][i],
      ang: i * 1.256,
      spd: [0.030, -0.024, 0.036, -0.028, 0.033][i]
    });
  }

  // Occasional night firework shows from two launch barges (tidal + mall edge).
  // Pads sit on the water so no colliders are needed; rockets/sparks recycle.
  const FW_SITES = [
    { x: TIDAL_BASIN.x + TIDAL_BASIN.radius + 26, z: TIDAL_BASIN.z },
    { x: -40, z: 30 }
  ];
  const padMat = mkEmissive('fw-pad-mat', [0.16, 0.18, 0.24]);
  for (let i = 0; i < FW_SITES.length; i++) {
    const pad = BABYLON.MeshBuilder.CreateBox('fw-pad-' + i, { width: 5, height: 0.35, depth: 4 }, scene);
    pad.material = padMat;
    pad.position.set(FW_SITES[i].x, 0.35, FW_SITES[i].z);
    pad.isPickable = false;
    for (let k = 0; k < 3; k++) {
      const tube = BABYLON.MeshBuilder.CreateCylinder('fw-tube-' + i + '-' + k, {
        diameterTop: 0.28, diameterBottom: 0.34, height: 1.4, tessellation: 6
      }, scene);
      tube.material = padMat;
      tube.position.set(FW_SITES[i].x - 1.4 + k * 1.4, 1.0, FW_SITES[i].z);
      tube.isPickable = false;
    }
  }
  const flashMat = mkEmissive('fw-flash-mat', [1.0, 0.9, 0.6]);
  const sparkMatA = mkEmissive('fw-spark-a', [1.0, 0.75, 0.3]);
  const sparkMatB = mkEmissive('fw-spark-b', [0.45, 0.9, 1.0]);
  const sparks = [];
  function fwSpark(mat, prefix) {
    const m = BABYLON.MeshBuilder.CreateBox(prefix, { size: 0.55 }, scene);
    m.material = mat;
    m.isPickable = false;
    m.setEnabled(false);
    m.applyFog = false;
    return m;
  }
  for (let i = 0; i < 22; i++) sparks.push({ mesh: fwSpark(sparkMatA, 'fw-spa-' + i), vx: 0, vy: 0, vz: 0, life: 0 });
  for (let i = 0; i < 22; i++) sparks.push({ mesh: fwSpark(sparkMatB, 'fw-spb-' + i), vx: 0, vy: 0, vz: 0, life: 0 });
  const flashes = [];
  for (let i = 0; i < 3; i++) {
    const m = BABYLON.MeshBuilder.CreateSphere('fw-flash-' + i, { diameter: 2, segments: 8 }, scene);
    m.material = flashMat;
    m.isPickable = false;
    m.setEnabled(false);
    m.applyFog = false;
    flashes.push({ mesh: m, life: 0 });
  }
  const rocketMat = mkEmissive('fw-rocket-mat', [1.0, 0.95, 0.75]);
  const rocket = BABYLON.MeshBuilder.CreateSphere('fw-rocket', { diameter: 0.9, segments: 6 }, scene);
  rocket.material = rocketMat;
  rocket.isPickable = false;
  rocket.setEnabled(false);
  rocket.applyFog = false;
  const FW_COLORS = [[1.0, 0.78, 0.3], [0.45, 0.9, 1.0], [1.0, 0.45, 0.75], [0.55, 1.0, 0.5]];
  let nextFwShow = 50;
  let fwUntil = -1;
  let fwNextRocket = 0;
  let fwRocket = null;
  let fwBurstIdx = 0;
  let fwForced = false;
  let fwForceDebug = false;
  try {
    if (typeof location !== 'undefined' && /[?&]sky=fireworks/.test(location.search || '')) {
      fwForceDebug = true;
      nextFwShow = 2.5;
    }
  } catch { /* no query access */ }
  function triggerFireworks() {
    fwUntil = Math.max(fwUntil, lastSkyT + 14);
    fwNextRocket = Math.min(fwNextRocket, lastSkyT);
  }

  // Giant advertising blimps: civic teal / slate / amber envelopes (no magenta spam).
  const BLIMP_DEFS = [
    { tint: [0.12, 0.42, 0.52], fin: [0.92, 0.90, 0.84], x: -500, z: -300, dir: 0.6, spd: 9, y: 105 },
    { tint: [0.18, 0.28, 0.40], fin: [0.85, 0.68, 0.28], x: 200, z: 300, dir: 2.4, spd: 7, y: 120 },
    { tint: [0.78, 0.52, 0.22], fin: [0.12, 0.14, 0.18], x: 600, z: -100, dir: 4.1, spd: 11, y: 95 }
  ];
  const blimps = [];
  for (let i = 0; i < BLIMP_DEFS.length; i++) {
    const def = BLIMP_DEFS[i];
    const root = new BABYLON.TransformNode('blimp-' + i, scene);
    const envMat = mkEmissive('blimp-env-' + i, def.tint);
    envMat.diffuseColor = new BABYLON.Color3(def.tint[0], def.tint[1], def.tint[2]);
    const env = BABYLON.MeshBuilder.CreateSphere('blimp-envm-' + i, { diameter: 1, segments: 12 }, scene);
    env.material = envMat;
    env.scaling.set(38, 9.5, 9.5);
    env.isPickable = false;
    env.applyFog = false;
    env.parent = root;
    const finMat = mkEmissive('blimp-fin-' + i, def.fin);
    finMat.diffuseColor = new BABYLON.Color3(def.fin[0], def.fin[1], def.fin[2]);
    const finV = BABYLON.MeshBuilder.CreateBox('blimp-finv-' + i, { width: 0.6, height: 7, depth: 5 }, scene);
    finV.material = finMat;
    finV.position.set(-17, 2, 0);
    finV.isPickable = false;
    finV.applyFog = false;
    finV.parent = root;
    const finH = BABYLON.MeshBuilder.CreateBox('blimp-finh-' + i, { width: 5, height: 0.6, depth: 7 }, scene);
    finH.material = finMat;
    finH.position.set(-17, 0, 0);
    finH.isPickable = false;
    finH.applyFog = false;
    finH.parent = root;
    const gonMat = mkEmissive('blimp-gon-' + i, [0.08, 0.09, 0.13]);
    const gon = BABYLON.MeshBuilder.CreateBox('blimp-gon-' + i, { width: 7, height: 2, depth: 2.6 }, scene);
    gon.material = gonMat;
    gon.position.set(0, -6.5, 0);
    gon.isPickable = false;
    gon.applyFog = false;
    gon.parent = root;
    const bcnMat = mkEmissive('blimp-bcn-' + i, [1.0, 0.2, 0.2]);
    const bcn = BABYLON.MeshBuilder.CreateSphere('blimp-bcn-' + i, { diameter: 0.9, segments: 6 }, scene);
    bcn.material = bcnMat;
    bcn.position.set(0, -4.2, 0);
    bcn.isPickable = false;
    bcn.applyFog = false;
    bcn.parent = root;
    root.position.set(def.x, def.y, def.z);
    blimps.push({ root, bcn, ...def });
  }

  // Smooth biome tint state
  let activeBiomeTint = null;
  let curTintR = 0, curTintG = 0, curTintB = 0;

  // Dynamic thunder/lightning state during Neon Rain
  let lastSkyT = -1;
  let skyDt = 0;
  let lightningFlash = 0;
  let nextLightningTime = 4.5;
  let onLightningCb = null;

  // Diet: single bloom layer lives in main.js ('dc-glow', scene-wide). The
  // selective 'neo-dc-glow' layer here was a duplicate second fullscreen blur
  // pass, so it is removed; addGlowMesh/updateSky keep their (guarded) API.
  let glowLayer = options.glowLayer || null;
  let skyQualityTier = 0;
  let lastShowClouds = null;
  let lastShowStars = null;
  let lastShowAds = null;
  let lastShowBlimps = null;
  let skyFrame = 0;

  function addGlowMesh(mesh) {
    if (glowLayer && mesh && typeof glowLayer.addIncludedOnlyMesh === 'function') {
      try { glowLayer.addIncludedOnlyMesh(mesh); } catch { /* glow unavailable */ }
    }
  }

  function bindGlowLayer(layer) {
    glowLayer = layer || null;
    if (!glowLayer) return;
    addGlowMesh(sunHalo);
    addGlowMesh(sunOrb);
    addGlowMesh(moonOrb);
    addGlowMesh(moonHalo);
    for (let i = 0; i < flashes.length; i++) addGlowMesh(flashes[i].mesh);
    addGlowMesh(rocket);
    for (let i = 0; i < beams.length; i++) addGlowMesh(beams[i].mesh);
  }

  function setSkyQualityTier(tier) {
    const nextTier = Math.max(0, tier | 0);
    if (nextTier === skyQualityTier) return;
    skyQualityTier = nextTier;
    const heavyOff = skyQualityTier >= 2;
    const leanOff = skyQualityTier >= 3;
    try {
      orbRing1.setEnabled(!heavyOff);
      orbRing2.setEnabled(!heavyOff);
      auroraRing.setEnabled(!heavyOff);
      tether.setEnabled(!heavyOff);
      climber.setEnabled(!heavyOff);
      if (leanOff) {
        for (let i = 0; i < beams.length; i++) beams[i].mesh.setEnabled(false);
      } else {
        for (let i = 0; i < beams.length; i++) beams[i].mesh.setEnabled(true);
      }
    } catch { /* headless */ }
  }

  if (glowLayer) bindGlowLayer(glowLayer);

  function setOnLightning(cb) {
    onLightningCb = typeof cb === 'function' ? cb : null;
  }

  function triggerLightning(strength = 1) {
    lightningFlash = Math.max(lightningFlash, Math.min(1.5, strength));
    if (onLightningCb) onLightningCb(lightningFlash);
  }

  function setBiomeTint(biomeInfo) {
    if (!biomeInfo) {
      activeBiomeTint = null;
      return;
    }
    if (Array.isArray(biomeInfo)) {
      activeBiomeTint = biomeInfo;
    } else if (Array.isArray(biomeInfo.fogTint)) {
      activeBiomeTint = biomeInfo.fogTint;
    } else {
      activeBiomeTint = null;
    }
  }

  function updateSky(dayPhase, time, playerPos, biomeInfo = undefined, stormCover = 0, qualityTier = undefined) {
    skyFrame++;
    skyDt = lastSkyT < 0 ? 0 : Math.max(0, Math.min(0.25, time - lastSkyT));
    lastSkyT = time;
    if (biomeInfo !== undefined) setBiomeTint(biomeInfo);
    if (qualityTier !== undefined) setSkyQualityTier(qualityTier);
    updateNightWindows(dayPhase, stormCover);
    const wetAmt = Math.max(0, Math.min(1, stormCover * 0.92));
    setWetShimmer(wetAmt);
    updateEnvironmentMaterials(envMats, dayPhase, stormCover, wetAmt, skyQualityTier);

    const sunAngle = dayPhase * Math.PI * 2;
    const sunY = Math.sin(sunAngle);
    const daylight = computeDaylight(dayPhase);
    const darkness = 1 - daylight;
    const sunset = computeSunsetFactor(dayPhase);

    const sx = Math.cos(sunAngle) * 310;
    const sy = Math.max(36, Math.abs(sunY) * 230 + 30);
    const sz = -195;
    sunOrb.position.set(playerPos.x + sx, sy, playerPos.z + sz);
    sunHalo.position.copyFrom(sunOrb.position);

    if (sunY >= -0.08) {
      // Photoreal civic sun: noon white-gold → dusk amber peach
      sunMat.emissiveColor.set(1.0, 0.78 + daylight * 0.16 - sunset * 0.12, 0.42 + daylight * 0.38 - sunset * 0.18);
      haloMat.emissiveColor.set(1.0, 0.58 + daylight * 0.22 + sunset * 0.12, 0.28 + daylight * 0.28 - sunset * 0.06);
      haloMat.alpha = 0.16 + sunset * 0.28 + daylight * 0.06;
    } else {
      sunMat.emissiveColor.set(0.72, 0.84, 0.96);
      haloMat.emissiveColor.set(0.32, 0.52, 0.78);
      haloMat.alpha = 0.14;
    }

    sunOrb.visibility = daylight * (1 - stormCover * 0.85);
    haloMat.alpha *= daylight * (1 - stormCover * 0.9);

    // Pale moon rises opposite the sun and owns the night sky.
    const moonUp = 1 - daylight;
    const mAng = sunAngle + Math.PI;
    moonOrb.position.set(
      playerPos.x + Math.cos(mAng) * 310,
      Math.max(36, Math.abs(Math.sin(mAng)) * 230 + 30),
      playerPos.z + 195
    );
    moonHalo.position.copyFrom(moonOrb.position);
    moonOrb.visibility = moonUp * (1 - stormCover * 0.85);
    moonHaloMat.alpha = 0.20 * moonUp * (1 - stormCover * 0.9);

    // Cloud deck drifts east and wraps around the player.
    cloudMat.alpha = (0.08 + daylight * 0.26 + sunset * 0.06) * (1 - stormCover * 0.45);
    cloudMat.emissiveColor.set(
      0.62 + daylight * 0.16 + sunset * 0.18,
      0.68 + daylight * 0.12 + sunset * 0.06,
      0.78 + daylight * 0.08 - sunset * 0.12
    );
    const showClouds = cloudMat.alpha > 0.04;
    const cloudsFlipped = showClouds !== lastShowClouds;
    lastShowClouds = showClouds;
    if (showClouds || cloudsFlipped) {
      for (let i = 0; i < clouds.length; i++) {
        const cl = clouds[i];
        if (showClouds) {
          cl.mesh.position.x += cl.speed * skyDt;
          let dx = cl.mesh.position.x - playerPos.x;
          if (dx > 950) cl.mesh.position.x -= 1900;
          else if (dx < -950) cl.mesh.position.x += 1900;
          let dz = cl.mesh.position.z - playerPos.z;
          if (dz > 950) cl.mesh.position.z -= 1900;
          else if (dz < -950) cl.mesh.position.z += 1900;
        }
        if (cloudsFlipped) cl.mesh.setEnabled(showClouds);
      }
    }

    const tgtR = activeBiomeTint ? activeBiomeTint[0] : 0;
    const tgtG = activeBiomeTint ? activeBiomeTint[1] : 0;
    const tgtB = activeBiomeTint ? activeBiomeTint[2] : 0;
    curTintR += (tgtR - curTintR) * 0.06;
    curTintG += (tgtG - curTintG) * 0.06;
    curTintB += (tgtB - curTintB) * 0.06;

    // Dynamic thunder/lightning during Neon Rain
    if (stormCover > 0.35 && time >= nextLightningTime) {
      nextLightningTime = time + 3.2 + ((Math.sin(time * 17.3) * 0.5 + 0.5) * 6.5);
      triggerLightning(0.8 + stormCover * 0.5);
    }
    lightningFlash = Math.max(0, lightningFlash - 0.08);

    horizonRing.position.set(playerPos.x, 42, playerPos.z);
    // Photoreal civic dusk: amber peach → slate teal night (no purple crush)
    horizonMat.emissiveColor.set(
      0.08 + daylight * 0.22 + sunset * 0.62 + curTintR * 0.55 + lightningFlash * 0.28,
      0.18 + daylight * 0.34 + sunset * 0.28 + curTintG * 0.55 + lightningFlash * 0.40,
      0.32 + daylight * 0.38 + sunset * 0.08 + curTintB * 0.55 + lightningFlash * 0.58
    );
    horizonMat.alpha = 0.16 + sunset * 0.26 + (1 - daylight) * 0.12 + lightningFlash * 0.20;

    // Dual counter-rotating orbital mega-rings + station pods (muted)
    orbRing1.rotation.y = time * 0.018;
    orbRing2.rotation.y = -time * 0.012;
    orbRingMat1.alpha = 0.10 + (1 - daylight) * 0.18;
    orbRingMat2.alpha = 0.08 + (1 - daylight) * 0.14;

    // Ionospheric aurora & space tether climber beacon
    auroraRing.rotation.y = time * 0.008;
    auroraMat.alpha = 0.025 + (1 - daylight) * 0.09;
    auroraMat.emissiveColor.set(
      0.12 + Math.sin(time * 0.3) * 0.03 + curTintR * 0.18,
      0.46 + Math.sin(time * 0.22) * 0.05,
      0.44 + Math.cos(time * 0.25) * 0.08 + curTintB * 0.22
    );

    tetherMat.alpha = 0.10 + (1 - daylight) * 0.18;
    climber.position.y = 45 + ((time * 18) % 280);

    // Stars fade in smoothly at dusk/night
    const starAlpha = Math.max(0, (0.55 - daylight) * 1.85) * (1 - stormCover);
    starMat.alpha = starAlpha;
    const showStars = starAlpha > 0.04 && skyQualityTier < 2;
    const starsFlipped = showStars !== lastShowStars;
    lastShowStars = showStars;
    if (showStars || starsFlipped) {
      const parity = skyFrame & 1;
      for (let i = 0; i < stars.length; i++) {
        const entry = stars[i];
        if (starsFlipped) entry.mesh.setEnabled(showStars);
        if (showStars && (starsFlipped || (i & 1) === parity)) {
          const tw = entry.base * (0.72 + Math.sin(time * (2.0 + (i % 5) * 0.28) + entry.phase) * 0.28);
          entry.mesh.scaling.setAll(tw);
        }
      }
    }

    // Volumetric sky-beams pulse gently + sway + storm/lightning response
    const beamBoost = (0.6 + (1 - daylight) * 0.9) * (1 + stormCover * 0.35 + lightningFlash * 0.5);
    for (let i = 0; i < beams.length; i++) {
      beams[i].mat.alpha = beams[i].baseAlpha * beamBoost * (0.85 + Math.sin(time * 1.6 + i) * 0.15);
      beams[i].mesh.rotation.z = Math.sin(time * 0.22 + i * 1.3) * 0.035;
    }

    if (glowLayer) {
      // Keep bloom restrained so neon doesn't flatten civic stone / water.
      glowLayer.intensity = 0.38 + (1 - daylight) * 0.22 + sunset * 0.08 + lightningFlash * 0.32;
    }

    // Atmospheric fog polish (runs after city.updateTimeOfDay each frame).
    try {
      if (scene.fogColor) {
        const fr = 0.04 + daylight * 0.18 + sunset * 0.38 + curTintR * 0.22 + stormCover * 0.04;
        const fg = 0.07 + daylight * 0.36 + sunset * 0.16 + curTintG * 0.22 + stormCover * 0.05;
        const fb = 0.12 + daylight * 0.52 + sunset * 0.06 + curTintB * 0.22 + stormCover * 0.06;
        scene.fogColor.set(
          scene.fogColor.r * 0.55 + fr * 0.45,
          scene.fogColor.g * 0.55 + fg * 0.45,
          scene.fogColor.b * 0.55 + fb * 0.45
        );
      }
      if (typeof scene.fogStart === 'number') {
        const wantStart = 95 - stormCover * 55 - sunset * 12;
        scene.fogStart = scene.fogStart * 0.7 + wantStart * 0.3;
      }
      if (typeof scene.fogEnd === 'number') {
        const wantEnd = 1120 - (1 - daylight) * 110 - stormCover * 220 - sunset * 40;
        scene.fogEnd = scene.fogEnd * 0.7 + wantEnd * 0.3;
      }
    } catch { /* fog optional */ }

    // Water shimmer glints glide smoothly along curved Potomac, Tidal Basin & Reflecting Pool
    shimmerMat.emissiveColor.set(
      0.55 + sunset * 0.35 + daylight * 0.1,
      0.68 + daylight * 0.12 + sunset * 0.08,
      0.78 + (1 - daylight) * 0.12
    );
    const shimmerStride = skyQualityTier >= 3 ? 2 : 1;
    for (let i = 0; i < shimmers.length; i++) {
      if (shimmerStride > 1 && (i + ((time * 30) | 0)) % shimmerStride !== 0) continue;
      const sh = shimmers[i];
      const nx = sh.baseX + Math.sin(time * 0.55 + sh.phase) * sh.span;
      sh.mesh.position.x = nx;
      sh.mesh.position.y = (sh.mode === 'potomac' ? 0.09 : 0.185) + Math.sin(time * 2.1 + sh.phase) * 0.015;
      sh.mesh.scaling.z = 1.0 + Math.sin(time * 1.7 + sh.phase) * 0.25;
      if (sh.mode === 'potomac') {
        sh.mesh.position.z = getPotomacCenterZ(nx) + sh.zOff;
      }
    }

    // Drone ad barges: slow skyline circuits, towed banners face the player.
    const showAds = true;
    const adsFlipped = showAds !== lastShowAds;
    lastShowAds = showAds;
    for (let i = 0; i < barges.length; i++) {
      const b = barges[i];
      b.ang += b.spd * skyDt;
      const tx = -Math.sin(b.ang) * Math.sign(b.spd);
      const tz = Math.cos(b.ang) * Math.sign(b.spd);
      const bx = b.cx + Math.cos(b.ang) * b.r;
      const bz = b.cz + Math.sin(b.ang) * b.r;
      const by = b.y + Math.sin(time * 0.4 + i * 2.1) * 1.6;
      b.tug.position.set(bx, by, bz);
      b.tug.rotation.y = Math.atan2(tx, tz);
      b.banner.position.set(bx, by - 6.5, bz);
      b.banner.rotation.y = Math.atan2(playerPos.x - bx, playerPos.z - bz);
      if (adsFlipped) {
        b.tug.setEnabled(showAds);
        b.banner.setEnabled(showAds);
      }
    }

    // Giant blimps: slow straight patrols with blinking beacons.
    const showBlimps = stormCover < 0.95;
    const blimpsFlipped = showBlimps !== lastShowBlimps;
    lastShowBlimps = showBlimps;
    if (showBlimps || blimpsFlipped) {
      for (let i = 0; i < blimps.length; i++) {
        const b = blimps[i];
        if (showBlimps) {
          b.x += Math.cos(b.dir) * b.spd * skyDt;
          b.z += Math.sin(b.dir) * b.spd * skyDt;
          if (b.x > 950) b.x = -950; else if (b.x < -950) b.x = 950;
          if (b.z > 900) b.z = -900; else if (b.z < -900) b.z = 900;
          b.root.position.set(b.x, b.y + Math.sin(time * 0.35 + i * 2.4) * 1.2, b.z);
          b.root.rotation.y = Math.atan2(Math.cos(b.dir), Math.sin(b.dir));
          b.bcn.scaling.setAll(Math.sin(time * 4 + i * 2.1) > 0.4 ? 1 : 0.12);
        }
        if (blimpsFlipped) b.root.setEnabled(showBlimps);
      }
    }

    // Fireworks: occasional night shows from the launch barges.
    if (fwForceDebug && !fwForced) {
      nextFwShow = Math.min(nextFwShow, time + 2.5);
      fwForced = true;
    }
    if (time >= nextFwShow && (daylight < 0.25 || fwForceDebug)) {
      fwUntil = time + 14;
      fwNextRocket = time;
      nextFwShow = time + 45 + ((Math.abs(Math.sin(time * 12.9898)) * 65) | 0);
    }
    if (time >= fwUntil && fwRocket) {
      fwRocket = null;
      rocket.setEnabled(false);
    }
    if (fwUntil > time) {
      if (!fwRocket && time >= fwNextRocket) {
        const site = FW_SITES[fwBurstIdx % FW_SITES.length];
        fwRocket = {
          x: site.x, y: 2, z: site.z,
          vy: 34 + (fwBurstIdx % 3) * 4,
          apex: 62 + ((fwBurstIdx * 37) % 30),
          drift: (fwBurstIdx % 2 ? 1 : -1) * 1.5
        };
        rocket.setEnabled(true);
        rocket.position.set(fwRocket.x, fwRocket.y, fwRocket.z);
        fwNextRocket = time + 2.4;
        fwBurstIdx++;
      }
      if (fwRocket) {
        fwRocket.y += fwRocket.vy * skyDt;
        fwRocket.x += fwRocket.drift * skyDt;
        fwRocket.vy -= 26 * skyDt;
        rocket.position.set(fwRocket.x, fwRocket.y, fwRocket.z);
        if (fwRocket.vy <= 6 || fwRocket.y >= fwRocket.apex) {
          const col = FW_COLORS[fwBurstIdx % FW_COLORS.length];
          flashMat.emissiveColor.set(col[0], col[1], col[2]);
          const fl = flashes[fwBurstIdx % flashes.length];
          fl.mesh.position.copyFrom(rocket.position);
          fl.life = 0.4;
          fl.mesh.setEnabled(true);
          fl.mesh.scaling.setAll(1);
          for (let s = 0, n = 0; s < sparks.length && n < 16; s++) {
            const sp = sparks[(fwBurstIdx * 16 + s) % sparks.length];
            if (sp.life > 0) continue;
            const a = Math.random() * Math.PI * 2;
            const e = Math.random() * Math.PI - Math.PI / 2;
            const sp2 = 14 + Math.random() * 12;
            sp.vx = Math.cos(a) * Math.cos(e) * sp2;
            sp.vy = Math.sin(e) * sp2 + 4;
            sp.vz = Math.sin(a) * Math.cos(e) * sp2;
            sp.life = 0.9 + Math.random() * 0.5;
            sp.mesh.position.copyFrom(rocket.position);
            sp.mesh.setEnabled(true);
            n++;
          }
          fwRocket = null;
          rocket.setEnabled(false);
        }
      }
    }
    for (let i = 0; i < flashes.length; i++) {
      const fl = flashes[i];
      if (fl.life <= 0) continue;
      fl.life -= skyDt;
      if (fl.life <= 0) { fl.mesh.setEnabled(false); continue; }
      fl.mesh.scaling.setAll(1 + (0.4 - fl.life) * 22);
    }
    for (let i = 0; i < sparks.length; i++) {
      const sp = sparks[i];
      if (sp.life <= 0) continue;
      sp.life -= skyDt;
      if (sp.life <= 0) { sp.mesh.setEnabled(false); continue; }
      sp.vy -= 22 * skyDt;
      sp.mesh.position.x += sp.vx * skyDt;
      sp.mesh.position.y += sp.vy * skyDt;
      sp.mesh.position.z += sp.vz * skyDt;
      sp.mesh.scaling.setAll(0.4 + sp.life * 0.5);
    }
    // Meteors: rare fast streaks, night only.
    if (darkness > 0.5 && time >= nextMeteor) {
      const m = meteors.find((k) => k.life <= 0);
      if (m) {
        const a = Math.random() * Math.PI * 2;
        const r = 380 + Math.random() * 220;
        m.mesh.position.set(
          playerPos.x + Math.cos(a) * r,
          190 + Math.random() * 130,
          playerPos.z + Math.sin(a) * r
        );
        const tx = playerPos.x - Math.cos(a) * r * 0.4;
        const tz = playerPos.z - Math.sin(a) * r * 0.4;
        const dx = tx - m.mesh.position.x;
        const dz = tz - m.mesh.position.z;
        const dist = Math.max(1, Math.hypot(dx, dz));
        const spd = 260 + Math.random() * 120;
        m.vx = dx / dist * spd;
        m.vz = dz / dist * spd;
        m.vy = -60 - Math.random() * 40;
        m.life = 1.1;
        m.mesh.setEnabled(true);
        m.mesh.rotation.y = Math.atan2(m.vx, m.vz);
        m.mesh.rotation.x = 0.35;
      }
      nextMeteor = time + 7 + Math.random() * 14;
    }
    for (let i = 0; i < meteors.length; i++) {
      const m = meteors[i];
      if (m.life <= 0) continue;
      m.life -= skyDt;
      if (m.life <= 0) { m.mesh.setEnabled(false); continue; }
      m.mesh.position.x += m.vx * skyDt;
      m.mesh.position.y += m.vy * skyDt;
      m.mesh.position.z += m.vz * skyDt;
      m.mesh.scaling.set(1, 1, Math.max(0.2, m.life));
    }
    // High cirrus drifts against the low deck.
    cirrusMat.alpha = (0.08 + daylight * 0.10) * (1 - stormCover * 0.5);
    for (let i = 0; i < cirrus.length; i++) {
      const c = cirrus[i];
      c.mesh.position.x += c.speed * skyDt;
      if (c.mesh.position.x - playerPos.x > 1100) c.mesh.position.x -= 2200;
      else if (c.mesh.position.x - playerPos.x < -1100) c.mesh.position.x += 2200;
    }
    // Fireworks grand finale: rapid volley as the show closes.
    if (fwUntil > time && time > fwUntil - 3.5 && fwRocket === null && time >= fwNextRocket) {
      fwNextRocket = time + 0.7;
    }
    try {
      if (typeof window !== 'undefined' && (window.__skyDbgTick = ((window.__skyDbgTick || 0) + 1) % 30) === 0) {
        window.__skyDbg = {
          daylight: +daylight.toFixed(3),
          sunVis: +sunOrb.visibility.toFixed(2),
          moonVis: +moonOrb.visibility.toFixed(2),
          cloudsOn: clouds.filter((c) => c.mesh.isEnabled()).length,
          bannersOn: barges.filter((b) => b.banner.isEnabled()).length,
          blimpsOn: blimps.filter((b) => b.root.isEnabled()).length,
          fwUntil: +fwUntil.toFixed(1),
          fwRocket: !!fwRocket,
          liveSparks: sparks.filter((s) => s.life > 0).length,
          nextShow: +nextFwShow.toFixed(1),
          t: +time.toFixed(1),
          barges: barges.map((b) => [Math.round(b.banner.position.x), Math.round(b.banner.position.y), Math.round(b.banner.position.z)]),
          texProbe: (() => {
            try {
              const b0 = barges[0];
              const tx = b0.banner.material.emissiveTexture;
              const px = tx.getContext().getImageData(256, 64, 1, 1).data;
              return { ready: !!tx.isReady(), w: tx.getSize().width, px: [px[0], px[1], px[2], px[3]] };
            } catch (e) { return { err: String(e && e.message || e).slice(0, 120) }; }
          })(),
          blimps: blimps.map((b) => [Math.round(b.root.position.x), Math.round(b.root.position.y), Math.round(b.root.position.z)]),
          moon: [Math.round(moonOrb.position.x), Math.round(moonOrb.position.y), Math.round(moonOrb.position.z)],
          rocket: fwRocket ? [Math.round(fwRocket.x), Math.round(fwRocket.y), Math.round(fwRocket.z)] : null
        };
      }
    } catch { /* headless without window */ }
  }

  // ---- Slice 8: night-window uniform scalar + wet shimmer hook (additive) ----
  // Single scalar driven by dayPhase; no per-window work. main.js/city applies it
  // to shared window materials (one emissiveIntensity write, never per-window).
  const nightWindowState = { level: 0 };
  function updateNightWindows(dayPhase, stormCover = 0) {
    nightWindowState.level = computeNightWindowLevel(dayPhase, stormCover);
    return nightWindowState.level;
  }

  // Wet-road shimmer response: rain-slick reflections glow harder. Additive only.
  function debugSky() {
    const matInfo = (m) => {
      if (!m) return null;
      const c3 = (c) => (c ? [+c.r.toFixed(3), +c.g.toFixed(3), +c.b.toFixed(3)] : null);
      return { emissive: c3(m.emissiveColor), diffuse: c3(m.diffuseColor), alpha: (m.alpha == null ? null : +m.alpha.toFixed(3)), disableLighting: !!m.disableLighting, hasEmissiveTex: !!(m.emissiveTexture || m.diffuseTexture) };
    };
    const pos3 = (v) => [Math.round(v.x), Math.round(v.y), Math.round(v.z)];
    return {
      clouds: clouds.map((c) => ({ p: pos3(c.mesh.position), on: c.mesh.isEnabled(), vis: +c.mesh.visibility.toFixed(2) })),
      cloudMat: matInfo(typeof cloudMat !== 'undefined' ? cloudMat : null),
      sun: { p: pos3(sunOrb.position), vis: +sunOrb.visibility.toFixed(2) },
      moon: { p: pos3(moonOrb.position), vis: +moonOrb.visibility.toFixed(2) },
      cirrus: (typeof cirrus !== 'undefined' ? cirrus : []).map((c) => ({ p: pos3(c.mesh.position), on: c.mesh.isEnabled() })),
      barges: (typeof barges !== 'undefined' ? barges : []).map((b) => ({ p: pos3(b.banner.position), on: b.banner.isEnabled() })),
      blimps: (typeof blimps !== 'undefined' ? blimps : []).map((b) => ({ p: pos3(b.root.position), on: b.root.isEnabled() })),
      pods: (typeof orbPods !== 'undefined' ? orbPods : []).map((m) => { try { const p = m.getAbsolutePosition(); return { p: [Math.round(p.x), Math.round(p.y), Math.round(p.z)], on: m.isEnabled() }; } catch (e) { return { p: [0, 0, 0], on: false }; } })
    };
  }
  function setSkyGroupVisible(group, on) {
    const sets = {
      clouds: typeof clouds !== 'undefined' ? clouds.map((c) => c.mesh) : [],
      cirrus: typeof cirrus !== 'undefined' ? cirrus.map((c) => c.mesh) : [],
      barges: typeof barges !== 'undefined' ? barges.flatMap((b) => [b.banner, b.tug]) : [],
      blimps: typeof blimps !== 'undefined' ? blimps.map((b) => b.root) : [],
      pods: typeof orbPods !== 'undefined' ? orbPods : []
    };
    const list = sets[group] || [];
    for (const m of list) { try { m.setEnabled(!!on); } catch (e) { /* noop */ } }
    return list.length;
  }
  function setWetShimmer(wetness = 0) {
    const w = Math.max(0, Math.min(1, wetness));
    shimmerMat.alpha = 0.18 + w * 0.22;
    return shimmerMat.alpha;
  }

  return {
    debugSky,
    setSkyGroupVisible,
    updateSky,
    setBiomeTint,
    updateNightWindows,
    setWetShimmer,
    triggerFireworks,
    getFireworksState: () => ({ until: fwUntil, pending: fwRocket !== null, liveSparks: sparks.filter((s) => s.life > 0).length }),
    nightWindowState,
    glowLayer,
    addGlowMesh,
    bindGlowLayer,
    setSkyQualityTier,
    getSkyQualityTier: () => skyQualityTier,
    triggerLightning,
    setOnLightning,
    getLightningFlash: () => lightningFlash,
    envMaterials: envMats,
    getEnvMaterialMode: () => envMats?.mode || 'none'
  };
}

// ---- Slice 8: pure night-window level helper (dayPhase uniform scalar) ----
export function computeNightWindowLevel(dayPhase, stormCover = 0) {
  const sunY = Math.sin(dayPhase * Math.PI * 2);
  const daylight = Math.max(0, Math.min(1, (sunY + 0.25) / 1.1));
  const night = Math.max(0, Math.min(1, (0.62 - daylight) * 2.2));
  return night * (1 - Math.max(0, Math.min(1, stormCover)) * 0.35);
}

// ---- ACES Filmic Tone Mapping, Contrast & Cinematic Vignette ----
export function configurePostProcessing(scene) {
  const ip = scene.imageProcessingConfiguration;
  if (!ip) return;
  ip.toneMappingEnabled = true;
  // 1 = TONEMAPPING_ACES in Babylon.js ImageProcessingConfiguration
  ip.toneMappingType = 1;
  // Match lighting-curves headroom so BUILD-17 exposure animation does not clip pale stone.
  ip.exposure = ACES_EXPOSURE;
  ip.contrast = ACES_CONTRAST;
  try {
    // Slight desat keeps teal/slate civic dusk photoreal (avoids neon candy).
    if (typeof ip.saturation === 'number') ip.saturation = 0.96;
  } catch { /* older bundle */ }
  ip.vignetteEnabled = true;
  ip.vignetteWeight = 1.55;
  ip.vignetteStretch = 0.48;
  // Deep slate-teal vignette — civic dusk, not purple crush
  ip.vignetteColor = new BABYLON.Color4(0.015, 0.035, 0.055, 1);
  try {
    if (typeof ip.vignetteCameraFov === 'number') ip.vignetteCameraFov = 0.55;
  } catch { /* older bundle */ }
  try {
    if (typeof ip.colorCurvesEnabled === 'boolean') {
      ip.colorCurvesEnabled = false;
    }
  } catch { /* older bundle */ }
  try {
    // Prefer multiply vignette so highlights keep ACES headroom.
    if (typeof ip.vignetteBlendMode === 'number') ip.vignetteBlendMode = 0;
  } catch { /* older bundle */ }
}

/** Re-export for callers that want a one-shot env upgrade without sky. */
export { upgradeEnvironmentMaterials, updateEnvironmentMaterials } from './env-materials.js';
