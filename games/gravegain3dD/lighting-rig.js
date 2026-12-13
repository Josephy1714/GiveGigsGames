// GraveGain3dD BUILD-17: cinematic lighting rig — rim/fill, tuned shadows,
// ACES (or equivalent) tone mapping, and contact AO for humans.
// Additive by design: the hemi key + dir sun stay owned by city-builder /
// main.js; this module only adds lights and drives their intensities.
import * as BABYLON from '../gravegain3dC/vendor/babylon-arena.js';
import {
  computeDaylight,
  computeRimIntensity,
  computeFillIntensity,
  computeBlobAlpha,
  computeRimDiffuse,
  computeFillDiffuse,
  computeExposureOffset,
  applyToneMappingDefaults,
  tuneShadowGenerator,
  ACES_EXPOSURE,
  MAX_EXPOSURE,
} from './lighting-curves.js';

const AO_BLOB_PREFIX = 'ao-blob-';

export function isAoBlobMesh(mesh) {
  try {
    return typeof mesh?.name === 'string' && mesh.name.startsWith(AO_BLOB_PREFIX);
  } catch {
    return false;
  }
}

function makeBlobTexture(scene) {
  const tex = new BABYLON.DynamicTexture('ao-blob-tex', { width: 128, height: 128 }, scene, true);
  try {
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,0.85)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.42)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    tex.update();
    tex.hasAlpha = true;
  } catch { /* headless canvas: keep unpainted texture */ }
  return tex;
}

export function createLightingRig(scene, { dirLight = null, shadowGen = null, camera = null } = {}) {
  if (!scene) return null;
  const rig = {
    rim: null,
    fill: null,
    bounce: null,
    ssao: null,
    blobMat: null,
    blobTex: null,
    blobCount: 0,
    toneMapping: null,
    shadowTune: {},
    shadowGen: shadowGen || null,
    _lastShadowDaylight: -1,
    _lastShadowStorm: -1,
    sceneIp: null,
    baseExposure: ACES_EXPOSURE,
    _exposureSmooth: ACES_EXPOSURE,
  };

  // Cool teal rim — Neo-DC silhouette edge, opposite the key sun.
  try {
    const rim = new BABYLON.DirectionalLight('build17-rim',
      new BABYLON.Vector3(0.58, -0.32, 0.58), scene);
    rim.diffuse = new BABYLON.Color3(0.34, 0.56, 0.82);
    rim.specular = new BABYLON.Color3(0.18, 0.30, 0.46);
    rim.intensity = 0.72;
    rig.rim = rim;
  } catch { /* minimal build without lights */ }

  // Soft warm fill so faces/stone never crush to black under civic haze.
  try {
    const fill = new BABYLON.DirectionalLight('build17-fill',
      new BABYLON.Vector3(-0.22, -0.58, 0.95), scene);
    fill.diffuse = new BABYLON.Color3(1.0, 0.93, 0.84);
    fill.specular = new BABYLON.Color3(0.16, 0.16, 0.14);
    fill.intensity = 0.44;
    rig.fill = fill;
  } catch { /* minimal build without lights */ }

  // Soft ground bounce — upward slate wash so asphalt/grass get ambient lift
  // without another full key light. Disabled on software GL / lean tiers later.
  try {
    const bounce = new BABYLON.HemisphericLight('build17-bounce',
      new BABYLON.Vector3(0, -1, 0), scene);
    bounce.diffuse = new BABYLON.Color3(0.22, 0.26, 0.30);
    bounce.groundColor = new BABYLON.Color3(0.42, 0.40, 0.36);
    bounce.intensity = 0.18;
    rig.bounce = bounce;
  } catch { /* minimal build without lights */ }

  // Shadow-map quality: tighten depth bounds + bias/darkness (guarded).
  try {
    if (dirLight && typeof dirLight.autoCalcShadowZBounds !== 'undefined') {
      dirLight.autoCalcShadowZBounds = true;
    }
  } catch { /* leave frustum alone */ }
  try {
    if (shadowGen) rig.shadowTune = tuneShadowGenerator(shadowGen, 1) || {};
  } catch { /* keep host shadow settings */ }

  // ACES (or equivalent): enable + type, never clobber artist exposure.
  try {
    const ip = scene.imageProcessingConfiguration;
    let aces = 1;
    try {
      const cfg = BABYLON.ImageProcessingConfiguration;
      if (cfg && Number.isFinite(cfg.TONEMAPPING_ACES)) aces = cfg.TONEMAPPING_ACES;
    } catch { /* fall back to numeric ACES id */ }
    rig.toneMapping = applyToneMappingDefaults(ip, aces);
    if (ip) {
      rig.sceneIp = ip;
      if (Number.isFinite(ip.exposure)) {
        rig.baseExposure = ip.exposure;
        rig._exposureSmooth = ip.exposure;
      }
    }
  } catch { /* no post-processing in this build */ }

  // Screen-space AO when the vendor bundle ships it; blob contact AO below
  // is the guaranteed path, so SSAO stays a guarded bonus (skipped on software GL).
  // Note: babylon-arena currently omits SSAO2 — keep the try for future vendor bumps.
  try {
    const Ctor = BABYLON.SSAO2RenderingPipeline;
    const renderer = String(scene.getEngine?.()?.getGlInfo?.()?.renderer || '');
    const isSoftware = /SwiftShader|llvmpipe|Software/i.test(renderer);
    if (typeof Ctor === 'function' && camera && !isSoftware) {
      const ssao = new Ctor('build17-ssao', scene, 0.7, [camera]);
      if (typeof ssao.totalStrength === 'number') ssao.totalStrength = 0.78;
      if (typeof ssao.radius === 'number') ssao.radius = 3.1;
      if (typeof ssao.base === 'number') ssao.base = 0.06;
      if (typeof ssao.expensiveBlur === 'boolean') ssao.expensiveBlur = false;
      rig.ssao = ssao;
    }
  } catch {
    rig.ssao = null;
  }

  // Shared blob-AO material for every human contact disc.
  try {
    rig.blobTex = typeof BABYLON.DynamicTexture === 'function' ? makeBlobTexture(scene) : null;
    const mat = new BABYLON.StandardMaterial('ao-blob-mat', scene);
    mat.diffuseColor = new BABYLON.Color3(0, 0, 0);
    mat.specularColor = new BABYLON.Color3(0, 0, 0);
    mat.disableLighting = true;
    mat.backFaceCulling = false;
    // Depth-write-off — otherwise contact discs punch jagged holes in the
    // heightfield wherever feet rest (classic transparent-plane acne).
    mat.disableDepthWrite = true;
    try { mat.transparencyMode = BABYLON.Material.MATERIAL_ALPHABLEND; } catch { /* older */ }
    if (rig.blobTex) {
      mat.diffuseTexture = rig.blobTex;
      mat.opacityTexture = rig.blobTex;
      try { mat.diffuseTexture.hasAlpha = true; } catch { /* optional */ }
    } else {
      mat.alpha = 0.4;
    }
    rig.blobMat = mat;
  } catch {
    rig.blobMat = null;
  }

  return rig;
}

// Idempotent: rigs already carrying a blob (metadata flag) are skipped, so
// respawned civilians can be re-scanned with refreshCharacterAO().
export function attachCharacterAO(scene, rig, charMgr) {
  if (!scene || !rig || !rig.blobMat || !charMgr) return 0;
  const roots = [];
  try {
    if (charMgr.playerAvatar?.root) roots.push({ root: charMgr.playerAvatar.root, size: 1.5 });
    for (const c of charMgr.civilians || []) {
      const r = c?.rig?.root || c?.root;
      if (r) roots.push({ root: r, size: 1.35 });
    }
    for (const c of charMgr.cops || []) {
      const r = c?.rig?.root || c?.root;
      if (r) roots.push({ root: r, size: 1.45 });
    }
  } catch {
    return 0;
  }
  let added = 0;
  for (const { root, size } of roots) {
    try {
      if (!root || root.metadata?.aoBlob) continue;
      const blob = BABYLON.MeshBuilder.CreatePlane(AO_BLOB_PREFIX + added, { size }, scene);
      blob.material = rig.blobMat;
      blob.parent = root;
      blob.position.set(0, -0.02, 0);
      blob.rotation.x = Math.PI / 2;
      blob.isPickable = false;
      try { blob.receiveShadows = false; } catch { /* optional flag */ }
      root.metadata = { ...(root.metadata || {}), aoBlob: true };
      added++;
    } catch { /* keep upgrading the rest */ }
  }
  rig.blobCount += added;
  return added;
}

export function refreshCharacterAO(scene, rig, charMgr) {
  return attachCharacterAO(scene, rig, charMgr);
}

export function setRigQualityTier(rig, tierIndex) {
  if (!rig) return;
  const tier = tierIndex | 0;
  try {
    const enableAuxLights = tier < 3;
    if (rig.rim && typeof rig.rim.setEnabled === 'function' && rig.rim.isEnabled?.() !== enableAuxLights) {
      rig.rim.setEnabled(enableAuxLights);
    }
    if (rig.fill && typeof rig.fill.setEnabled === 'function' && rig.fill.isEnabled?.() !== enableAuxLights) {
      rig.fill.setEnabled(enableAuxLights);
    }
    // Bounce only on Ultra/High — soft-GL and lean tiers stay on hemi alone.
    if (rig.bounce && typeof rig.bounce.setEnabled === 'function') {
      const bounceOn = tier < 2;
      if (rig.bounce.isEnabled?.() !== bounceOn) rig.bounce.setEnabled(bounceOn);
    }
  } catch { /* keep host lights */ }
  try {
    if (rig.ssao && typeof rig.ssao.dispose === 'function' && tier >= 2) {
      // Lowest tiers drop full-screen SSAO; blob AO keeps grounding humans.
      rig.ssao.dispose();
      rig.ssao = null;
    }
  } catch { /* keep rendering without SSAO */ }
}

function lerpChannel(cur, target, ease) {
  return cur + (target - cur) * ease;
}

export function updateLightingRig(rig, dayPhase, { stormCover = 0, exposureEase = 0.1 } = {}) {
  if (!rig) return null;
  const daylight = computeDaylight(dayPhase);
  const s = Math.max(0, Math.min(1, Number(stormCover) || 0));
  const phase = Number(dayPhase);
  try {
    if (rig.rim && (typeof rig.rim.isEnabled !== 'function' || rig.rim.isEnabled())) {
      rig.rim.intensity = computeRimIntensity(daylight, s, phase);
      const rd = computeRimDiffuse(phase, daylight, s);
      rig.rim.diffuse.r = lerpChannel(rig.rim.diffuse.r, rd.r, 0.14);
      rig.rim.diffuse.g = lerpChannel(rig.rim.diffuse.g, rd.g, 0.14);
      rig.rim.diffuse.b = lerpChannel(rig.rim.diffuse.b, rd.b, 0.14);
      const spec = 0.22 + (1 - daylight) * 0.18;
      rig.rim.specular.r = lerpChannel(rig.rim.specular.r, rd.r * spec, 0.12);
      rig.rim.specular.g = lerpChannel(rig.rim.specular.g, rd.g * spec, 0.12);
      rig.rim.specular.b = lerpChannel(rig.rim.specular.b, rd.b * spec, 0.12);
    }
  } catch { /* frozen light */ }
  try {
    if (rig.fill && (typeof rig.fill.isEnabled !== 'function' || rig.fill.isEnabled())) {
      rig.fill.intensity = computeFillIntensity(daylight, s, phase);
      const fd = computeFillDiffuse(phase, daylight, s);
      rig.fill.diffuse.r = lerpChannel(rig.fill.diffuse.r, fd.r, 0.12);
      rig.fill.diffuse.g = lerpChannel(rig.fill.diffuse.g, fd.g, 0.12);
      rig.fill.diffuse.b = lerpChannel(rig.fill.diffuse.b, fd.b, 0.12);
    }
  } catch { /* frozen light */ }
  try {
    if (rig.shadowGen && (
      Math.abs(daylight - rig._lastShadowDaylight) > 0.02 ||
      Math.abs(s - rig._lastShadowStorm) > 0.03
    )) {
      rig._lastShadowDaylight = daylight;
      rig._lastShadowStorm = s;
      rig.shadowTune = tuneShadowGenerator(rig.shadowGen, daylight, phase, s) || {};
    }
  } catch { /* host shadow frozen */ }
  try {
    const ip = rig.sceneIp;
    if (ip && Number.isFinite(ip.exposure)) {
      const ease = Math.max(0.02, Math.min(0.35, Number(exposureEase) || 0.1));
      const target = Math.min(
        MAX_EXPOSURE,
        Math.max(0.85, (rig.baseExposure ?? ACES_EXPOSURE) + computeExposureOffset(daylight, phase, s)),
      );
      rig._exposureSmooth = lerpChannel(rig._exposureSmooth ?? ip.exposure, target, ease);
      // Writing ip.exposure calls scene.markAllMaterialsAsDirty on every submesh;
      // update only past a 0.02 deadband so smooth easing never triggers per-frame stalls.
      if (Math.abs(rig._exposureSmooth - ip.exposure) >= 0.02) {
        ip.exposure = rig._exposureSmooth;
      }
    }
  } catch { /* no IP in this build */ }
  try {
    if (rig.blobMat && !rig.blobTex) rig.blobMat.alpha = computeBlobAlpha(daylight, s);
    else if (rig.blobMat && rig.blobTex) {
      // Texture path: drive the shared material level instead of per-mesh alpha.
      rig.blobMat.alpha = 0.35 + computeBlobAlpha(daylight, s) * 0.65;
    }
  } catch { /* headless material */ }
  try {
    if (rig.bounce && (typeof rig.bounce.isEnabled !== 'function' || rig.bounce.isEnabled())) {
      // Bounce tracks daylight lightly so night doesn't lift shadows too much.
      rig.bounce.intensity = 0.10 + daylight * 0.14 * (1 - s * 0.4);
      const warmth = Number.isFinite(phase) ? Math.max(0, 1 - Math.abs(Math.sin(phase * Math.PI * 2)) * 4.5) : 0;
      rig.bounce.groundColor.r = lerpChannel(rig.bounce.groundColor.r, 0.38 + warmth * 0.18, 0.1);
      rig.bounce.groundColor.g = lerpChannel(rig.bounce.groundColor.g, 0.36 + warmth * 0.08, 0.1);
      rig.bounce.groundColor.b = lerpChannel(rig.bounce.groundColor.b, 0.32 - warmth * 0.06 + (1 - daylight) * 0.06, 0.1);
    }
  } catch { /* frozen bounce */ }
  return { daylight, rim: rig.rim?.intensity ?? 0, fill: rig.fill?.intensity ?? 0 };
}
