// GraveGain3dD: 2847 Atmospheric Graphics Engine (100% verified babylon-arena.js exports)
// Atmospheric Sky, Celestial Sun/Moon, Twinkling Starfield, Dual Orbital Mega-Rings & Station Pods,
// Spaceport Tether Climber, Ionospheric Aurora, Horizon Mega-Citadel, Curved Water Shimmers & ACES Post-Processing
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import { getPotomacCenterZ, TIDAL_BASIN, REFLECTING_POOL } from './city-data.js';
import { ACES_EXPOSURE, ACES_CONTRAST } from './lighting-curves.js';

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

  // Glowing Horizon Haze Ring wrapping the 2847 Neo-DC skyline
  const horizonMat = mkEmissive('sky-horizon-mat', [0.18, 0.55, 0.85], 0.32);
  horizonMat.backFaceCulling = false;
  const horizonRing = BABYLON.MeshBuilder.CreateCylinder('sky-horizon', {
    diameterTop: 720,
    diameterBottom: 740,
    height: 110,
    tessellation: 32,
    sideOrientation: 2
  }, scene);
  horizonRing.material = horizonMat;
  horizonRing.position.set(0, 44, 0);
  horizonRing.isPickable = false;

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

  // Glowing Celestial Sun / Moon Orb + Outer Corona Halo
  const sunMat = mkEmissive('celestial-orb', [1.0, 0.86, 0.52]);
  const sunOrb = BABYLON.MeshBuilder.CreateSphere('sun-orb', { diameter: 24, segments: 14 }, scene);
  sunOrb.material = sunMat;
  sunOrb.isPickable = false;

  const haloMat = mkEmissive('celestial-halo', [1.0, 0.62, 0.28], 0.28);
  const sunHalo = BABYLON.MeshBuilder.CreateSphere('sun-halo', { diameter: 44, segments: 12 }, scene);
  sunHalo.material = haloMat;
  sunHalo.isPickable = false;

  // Dual Counter-Rotating 2847 Orbital Mega-Rings arching high across Earth 2847!
  const orbRingMat1 = mkEmissive('orbital-ring-mat-1', [0.22, 0.84, 1.0], 0.28);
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

  const orbRingMat2 = mkEmissive('orbital-ring-mat-2', [0.62, 0.42, 1.0], 0.20);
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
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const pod = podSrc.createInstance('orb-pod-' + i);
    pod.position.set(Math.cos(a) * 320, 0, Math.sin(a) * 320);
    pod.rotation.y = -a;
    pod.isPickable = false;
    pod.parent = orbRing1;
  }

  // Subtle High-Altitude Ionospheric Aurora Glow Ring
  const auroraMat = mkEmissive('aurora-mat', [0.16, 0.88, 0.72], 0.10);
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

  // Volumetric Sky-Beams over DC's signature 2847 landmarks
  const beams = [
    { x: 0, z: 0, h: 170, d: 3.2, rgb: [0.18, 0.88, 1.0] },
    { x: 158, z: 0, h: 145, d: 3.6, rgb: [1.0, 0.78, 0.28] },
    { x: -146, z: 0, h: 115, d: 2.8, rgb: [0.32, 0.85, 1.0] },
    { x: -46, z: -97, h: 95, d: 2.4, rgb: [1.0, 0.42, 0.76] }
  ].map((b, idx) => {
    const bm = mkEmissive('skybeam-' + idx, b.rgb, 0.14);
    const mesh = BABYLON.MeshBuilder.CreateCylinder('beam-' + idx, {
      diameterTop: b.d * 2.1,
      diameterBottom: b.d,
      height: b.h,
      tessellation: 12
    }, scene);
    mesh.material = bm;
    mesh.position.set(b.x, b.h * 0.5 + 14, b.z);
    mesh.isPickable = false;
    return { mesh, mat: bm, baseAlpha: 0.14 };
  });

  // Animated Water Shimmer Glints aligned with Reflecting Pool, Tidal Basin & Curved Potomac!
  const shimmerMat = mkEmissive('water-shimmer', [0.55, 0.9, 1.0], 0.36);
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

  // Smooth biome tint state
  let activeBiomeTint = null;
  let curTintR = 0, curTintG = 0, curTintB = 0;

  // Dynamic thunder/lightning state during Neon Rain
  let lightningFlash = 0;
  let nextLightningTime = 4.5;
  let onLightningCb = null;

  // Diet: single bloom layer lives in main.js ('dc-glow', scene-wide). The
  // selective 'neo-dc-glow' layer here was a duplicate second fullscreen blur
  // pass, so it is removed; addGlowMesh/updateSky keep their (guarded) API.
  let glowLayer = options.glowLayer || null;
  let skyQualityTier = 0;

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
    for (let i = 0; i < beams.length; i++) addGlowMesh(beams[i].mesh);
  }

  function setSkyQualityTier(tier) {
    skyQualityTier = Math.max(0, tier | 0);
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
    if (biomeInfo !== undefined) setBiomeTint(biomeInfo);
    if (qualityTier !== undefined) setSkyQualityTier(qualityTier);
    updateNightWindows(dayPhase, stormCover);
    setWetShimmer(Math.max(0, Math.min(1, stormCover * 0.92)));

    const sunAngle = dayPhase * Math.PI * 2;
    const sunY = Math.sin(sunAngle);
    const daylight = Math.max(0, Math.min(1, (sunY + 0.25) / 1.1));
    const sunset = Math.max(0, 1 - Math.abs(sunY) * 4.2);

    const sx = Math.cos(sunAngle) * 310;
    const sy = Math.max(36, Math.abs(sunY) * 230 + 30);
    const sz = -195;
    sunOrb.position.set(playerPos.x + sx, sy, playerPos.z + sz);
    sunHalo.position.copyFrom(sunOrb.position);

    if (sunY >= -0.08) {
      sunMat.emissiveColor.set(1.0, 0.72 + daylight * 0.24, 0.36 + daylight * 0.44);
      haloMat.emissiveColor.set(1.0, 0.52 + daylight * 0.32, 0.22 + daylight * 0.38);
      haloMat.alpha = 0.24 + sunset * 0.22;
    } else {
      sunMat.emissiveColor.set(0.76, 0.90, 1.0);
      haloMat.emissiveColor.set(0.28, 0.62, 1.0);
      haloMat.alpha = 0.22;
    }

    sunOrb.visibility = 1 - stormCover * 0.85;
    haloMat.alpha *= 1 - stormCover * 0.9;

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
    horizonMat.emissiveColor.set(
      0.08 + daylight * 0.24 + sunset * 0.68 + curTintR * 0.8 + lightningFlash * 0.45,
      0.24 + daylight * 0.40 + sunset * 0.18 + curTintG * 0.8 + lightningFlash * 0.62,
      0.48 + daylight * 0.42 + sunset * 0.20 + curTintB * 0.8 + lightningFlash * 0.85
    );
    horizonMat.alpha = 0.22 + sunset * 0.24 + (1 - daylight) * 0.12 + lightningFlash * 0.28;

    // Dual counter-rotating orbital mega-rings + station pods
    orbRing1.rotation.y = time * 0.018;
    orbRing2.rotation.y = -time * 0.012;
    orbRingMat1.alpha = 0.16 + (1 - daylight) * 0.28;
    orbRingMat2.alpha = 0.12 + (1 - daylight) * 0.24;

    // Ionospheric aurora & space tether climber beacon
    auroraRing.rotation.y = time * 0.008;
    auroraMat.alpha = 0.04 + (1 - daylight) * 0.14;
    auroraMat.emissiveColor.set(
      0.14 + Math.sin(time * 0.3) * 0.06 + curTintR * 0.4,
      0.85,
      0.72 + Math.cos(time * 0.25) * 0.14 + curTintB * 0.4
    );

    tetherMat.alpha = 0.14 + (1 - daylight) * 0.26;
    climber.position.y = 45 + ((time * 18) % 280);

    // Stars fade in smoothly at dusk/night
    const starAlpha = Math.max(0, (0.55 - daylight) * 1.85) * (1 - stormCover);
    starMat.alpha = starAlpha;
    const showStars = starAlpha > 0.04 && skyQualityTier < 2;
    for (let i = 0; i < stars.length; i++) {
      const entry = stars[i];
      entry.mesh.setEnabled(showStars);
      if (showStars) {
        const tw = entry.base * (0.72 + Math.sin(time * (2.0 + (i % 5) * 0.28) + entry.phase) * 0.28);
        entry.mesh.scaling.setAll(tw);
      }
    }

    // Volumetric sky-beams pulse gently + sway + storm/lightning response
    const beamBoost = (0.6 + (1 - daylight) * 0.9) * (1 + stormCover * 0.35 + lightningFlash * 0.5);
    for (let i = 0; i < beams.length; i++) {
      beams[i].mat.alpha = beams[i].baseAlpha * beamBoost * (0.85 + Math.sin(time * 1.6 + i) * 0.15);
      beams[i].mesh.rotation.z = Math.sin(time * 0.22 + i * 1.3) * 0.035;
    }

    if (glowLayer) {
      glowLayer.intensity = 0.5 + (1 - daylight) * 0.35 + lightningFlash * 0.45;
    }

    // Water shimmer glints glide smoothly along curved Potomac, Tidal Basin & Reflecting Pool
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
  function setWetShimmer(wetness = 0) {
    const w = Math.max(0, Math.min(1, wetness));
    shimmerMat.alpha = 0.36 + w * 0.22;
    return shimmerMat.alpha;
  }

  return {
    updateSky,
    setBiomeTint,
    updateNightWindows,
    setWetShimmer,
    nightWindowState,
    glowLayer,
    addGlowMesh,
    bindGlowLayer,
    setSkyQualityTier,
    getSkyQualityTier: () => skyQualityTier,
    triggerLightning,
    setOnLightning,
    getLightningFlash: () => lightningFlash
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
    if (typeof ip.saturation === 'number') ip.saturation = 1.06;
  } catch { /* older bundle */ }
  ip.vignetteEnabled = true;
  ip.vignetteWeight = 1.22;
  ip.vignetteStretch = 0.5;
  ip.vignetteColor = new BABYLON.Color4(0.01, 0.03, 0.08, 1);
}
